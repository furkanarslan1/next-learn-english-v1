// Late reviews and leaving/resuming decks (migration 1700).
import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, createUser, one, type Db } from "./db";

let db: Db;
let deck: { id: number; w: number[] };
let otherDecks: number[];

beforeAll(async () => {
  db = await createDb();
  deck = (await one<{ id: number; w: number[] }>(
    db,
    "select deck_id id, array_agg(word_id order by position) w from public.deck_words group by deck_id order by deck_id limit 1",
  ))!;
  otherDecks = (await db.query<{ id: number }>("select id from public.decks where id <> $1 order by id limit 2", [deck.id])).rows.map(
    (r) => r.id,
  );
});

type Result = { advanced: boolean; lapsed: boolean; stage: number; known_count: number };

const session = async (userId: string, known: number[] = [], deckId = deck.id) =>
  (await as<{ r: Result }>(db, userId, "select public.complete_deck_session($1, $2) r", [deckId, known]))!.r;

/** Puts the deck at `stage`, due `lateHours` ago. */
const setState = (userId: string, stage: number, lateHours: number) =>
  db.query(
    "update public.user_decks set stage = $1, next_review_at = now() - make_interval(hours => $2) where user_id = $3",
    [stage, lateHours, userId],
  );

const state = async (userId: string) =>
  (await one<{ stage: number; h: number }>(
    db,
    "select stage, extract(epoch from next_review_at - now()) / 3600 h from public.user_decks where user_id = $1",
    [userId],
  ))!;

describe("late reviews", () => {
  it("a little late still moves on", async () => {
    const u = await createUser(db, "gold");
    await as(db, u.id, "select public.start_deck($1)", [deck.id]);
    await setState(u.id, 3, 48); // 3-day step, 2 days late (limit: 3 days)
    const r = await session(u.id);
    expect(r).toMatchObject({ advanced: true, lapsed: false, stage: 4 });
    expect(Math.round((await state(u.id)).h / 24)).toBe(7);
  });

  it("later than the step itself goes one step back", async () => {
    const u = await createUser(db, "gold");
    await as(db, u.id, "select public.start_deck($1)", [deck.id]);
    await setState(u.id, 3, 24 * 30); // 3-day step, a month late
    const r = await session(u.id, [deck.w[0]]);
    expect(r).toMatchObject({ advanced: false, lapsed: true, stage: 2, known_count: 1 }); // known words are kept
    expect(Math.round((await state(u.id)).h)).toBe(24); // stage 2 comes after 1 day
    const count = await one<{ n: number }>(db, "select success_count n from public.user_decks where user_id = $1", [u.id]);
    expect(count!.n).toBe(0);
  });

  it("the first step never drops below 4 hours", async () => {
    const u = await createUser(db, "gold");
    await as(db, u.id, "select public.start_deck($1)", [deck.id]);
    await setState(u.id, 1, 24 * 5);
    expect(await session(u.id)).toMatchObject({ lapsed: true, stage: 1 });
    expect(Math.round((await state(u.id)).h)).toBe(4);
  });

  it("the first session of a new deck is never late", async () => {
    const u = await createUser(db, "gold");
    await as(db, u.id, "select public.start_deck($1)", [deck.id]);
    await setState(u.id, 0, 24 * 60);
    expect(await session(u.id)).toMatchObject({ advanced: true, lapsed: false, stage: 1 });
  });

  it("knowing every word still finishes the deck", async () => {
    const u = await createUser(db, "gold");
    await as(db, u.id, "select public.start_deck($1)", [deck.id]);
    await setState(u.id, 4, 24 * 90);
    expect(await session(u.id, deck.w)).toEqual({ learned: true });
  });
});

describe("leaving a deck", () => {
  it("frees the slot and resumes with its progress", async () => {
    const u = await createUser(db); // free plan: one active deck
    await as(db, u.id, "select public.start_deck($1)", [deck.id]);
    await session(u.id, [deck.w[0], deck.w[1]]);
    await expect(as(db, u.id, "select public.start_deck($1)", [otherDecks[0]])).rejects.toThrow("max_active_decks");

    await as(db, u.id, "select public.leave_deck($1)", [deck.id]);
    const sorted = (ids: number[]) => [...ids].sort((x, y) => x - y);
    const paused = await as<{ deck_id: number; known_word_ids: number[] }>(db, u.id, "select deck_id, known_word_ids from public.paused_decks");
    expect(paused!.deck_id).toBe(deck.id);
    expect(sorted(paused!.known_word_ids)).toEqual(sorted([deck.w[0], deck.w[1]]));
    await as(db, u.id, "select public.start_deck($1)", [otherDecks[0]]); // slot is free

    // Resuming needs a free slot again.
    await expect(as(db, u.id, "select public.start_deck($1)", [deck.id])).rejects.toThrow("max_active_decks");
    await as(db, u.id, "select public.leave_deck($1)", [otherDecks[0]]);
    await as(db, u.id, "select public.start_deck($1)", [deck.id]);
    const row = await one<{ stage: number; known: number[] }>(
      db,
      "select stage, known_word_ids known from public.user_decks where user_id = $1 and deck_id = $2",
      [u.id, deck.id],
    );
    expect(row!.stage).toBe(1);
    expect(sorted(row!.known)).toEqual(sorted([deck.w[0], deck.w[1]]));
    expect(await as(db, u.id, "select count(*)::int n from public.paused_decks where deck_id = $1", [deck.id])).toEqual({ n: 0 });
  });

  it("only an active deck can be left", async () => {
    const u = await createUser(db);
    await expect(as(db, u.id, "select public.leave_deck($1)", [deck.id])).rejects.toThrow("deck_not_active");
  });

  it("finishing a deck removes its paused copy", async () => {
    const u = await createUser(db, "gold");
    await as(db, u.id, "select public.start_deck($1)", [otherDecks[1]]);
    await as(db, u.id, "select public.leave_deck($1)", [otherDecks[1]]);
    await as(db, u.id, "select public.start_deck($1)", [deck.id]);
    await as(db, u.id, "select public.learn_deck($1)", [otherDecks[1]]);
    expect(await as(db, u.id, "select count(*)::int n from public.paused_decks")).toEqual({ n: 0 });
  });

  it("users see only their own paused decks", async () => {
    const a = await createUser(db, "gold");
    const b = await createUser(db, "gold");
    await as(db, a.id, "select public.start_deck($1)", [deck.id]);
    await as(db, a.id, "select public.leave_deck($1)", [deck.id]);
    expect(await as(db, b.id, "select count(*)::int n from public.paused_decks")).toEqual({ n: 0 });
  });
});

describe("progress is written only through the functions", () => {
  it("direct writes are refused", async () => {
    const u = await createUser(db, "gold");
    await as(db, u.id, "select public.start_deck($1)", [deck.id]);
    for (const sql of [
      "update public.user_decks set stage = 6",
      "delete from public.user_decks",
      `insert into public.user_decks (user_id, deck_id) values ('${u.id}', ${otherDecks[0]})`,
      "update public.user_grammar set stage = 6",
      `insert into public.paused_decks (user_id, deck_id, stage, next_review_at, success_count, known_word_ids, started_at)
         values ('${u.id}', ${otherDecks[0]}, 6, now(), 0, '{}', now())`,
    ]) {
      await expect(as(db, u.id, sql), sql).rejects.toThrow("permission denied");
    }
  });
});
