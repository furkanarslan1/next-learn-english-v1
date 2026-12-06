// The study rules that run in the database: deck sessions, grammar tests, streak.
import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, createUser, one, type Db } from "./db";

let db: Db;
beforeAll(async () => {
  db = await createDb();
});

type SessionResult = { advanced: boolean; learned: boolean; stage: number; known_count: number };
type TestResult = { passed: boolean; scheduled: boolean; correct: number };

const hoursUntilReview = async (userId: string, table: "user_decks" | "user_grammar") =>
  (await one<{ h: number }>(db, `select extract(epoch from next_review_at - now()) / 3600 h from public.${table} where user_id = $1`, [userId]))!.h;

describe("deck sessions", () => {
  it("move through the review steps and finish the deck", async () => {
    const u = await createUser(db, "gold");
    const deck = (await one<{ id: number; w: number[] }>(
      db,
      "select deck_id id, array_agg(word_id order by position) w from public.deck_words group by deck_id order by deck_id limit 1",
    ))!;
    const session = async (known: number[]) =>
      (await as<{ r: SessionResult }>(db, u.id, "select public.complete_deck_session($1, $2) r", [deck.id, known]))!.r;

    await as(db, u.id, "select public.start_deck($1)", [deck.id]);

    // First session is due: stage 1, back in 4 hours. Unknown word ids are ignored.
    let r = await session([deck.w[0], 999999]);
    expect(r).toMatchObject({ advanced: true, stage: 1, known_count: 1 });
    expect(Math.round(await hoursUntilReview(u.id, "user_decks"))).toBe(4);

    // Not due yet: extra practice saves known words but keeps the schedule.
    r = await session([deck.w[1]]);
    expect(r).toMatchObject({ advanced: false, stage: 1, known_count: 2 });

    // Due again: stage 2, one day later.
    await db.query("update public.user_decks set next_review_at = now() - interval '1 minute' where user_id = $1", [u.id]);
    r = await session([]);
    expect(r.stage).toBe(2);
    expect(Math.round((await hoursUntilReview(u.id, "user_decks")) / 24)).toBe(1);

    // Every word known: learned, leaves the schedule, counts for the streak.
    r = await session(deck.w);
    expect(r.learned).toBe(true);
    const p = (await one<{ learned: boolean; streak: number }>(
      db,
      "select $1 = any(learned_deck_ids) learned, streak_count streak from public.profiles where id = $2",
      [deck.id, u.id],
    ))!;
    expect(p).toEqual({ learned: true, streak: 1 });
    expect((await one<{ n: number }>(db, "select count(*)::int n from public.user_decks where user_id = $1", [u.id]))!.n).toBe(0);

    await expect(as(db, u.id, "select public.start_deck($1)", [deck.id])).rejects.toThrow("deck_learned");
    await expect(as(db, u.id, "select public.complete_deck_session($1, '{}')", [deck.id])).rejects.toThrow(
      "deck_not_active",
    );
  });

  it("users only see their own progress", async () => {
    const a = await createUser(db, "gold");
    const b = await createUser(db, "gold");
    const deck = (await one<{ id: number }>(db, "select id from public.decks order by id offset 1 limit 1"))!.id;
    await as(db, a.id, "select public.start_deck($1)", [deck]);
    expect(await as(db, b.id, "select count(*)::int n from public.user_decks")).toEqual({ n: 0 });
    expect(await as(db, a.id, "select count(*)::int n from public.user_decks")).toEqual({ n: 1 });
  });
});

describe("grammar", () => {
  it("sections, test, review schedule", async () => {
    const u = await createUser(db, "gold");
    const t = (await one<{ id: number; n: number; ex: { answer: number }[] }>(
      db,
      "select id, jsonb_array_length(content->'exercises') n, content->'exercises' ex from public.grammar_topics where jsonb_array_length(content->'exercises') > 3 order by id limit 1",
    ))!;
    const test = async (answers: number[]) =>
      (await as<{ r: TestResult }>(db, u.id, "select public.complete_grammar_test($1, $2) r", [t.id, answers]))!.r;
    const row = () =>
      one<{ stage: number; sections_done: number; success_count: number; next_review_at: string | null }>(
        db,
        "select stage, sections_done, success_count, next_review_at from public.user_grammar where user_id = $1",
        [u.id],
      );

    await as(db, u.id, "select public.complete_grammar_section($1, 2)", [t.id]);
    await as(db, u.id, "select public.complete_grammar_section($1, 1)", [t.id]);
    expect(await row()).toMatchObject({ sections_done: 2, next_review_at: null }); // never goes back

    const right = t.ex.map((e) => e.answer);
    expect(await test(right)).toMatchObject({ passed: true, scheduled: true, correct: t.n });
    expect(await row()).toMatchObject({ stage: 1, sections_done: 2, success_count: 1 });

    expect((await test(right)).scheduled).toBe(false); // retest before it's due

    await db.query("update public.user_grammar set next_review_at = now() - interval '1 minute' where user_id = $1", [u.id]);
    expect((await test(right.map((a) => ((a + 1) % 2) + 5))).passed).toBe(false);
    expect((await row())!.stage).toBe(0); // one stage back
    expect(Math.round(await hoursUntilReview(u.id, "user_grammar"))).toBe(4);

    await expect(test([1])).rejects.toThrow("invalid_answers");
  });
});
