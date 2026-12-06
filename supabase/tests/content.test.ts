// Content invariants, and adding words/decks without disturbing anyone's progress.
import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, createUser, migrate, one, type Db } from "./db";

describe("content", () => {
  let db: Db;
  beforeAll(async () => {
    db = await createDb();
  });

  it("every word is in exactly one deck and has a rich card", async () => {
    expect(await one(db, "select count(*)::int n from public.words")).toEqual({ n: 314 });
    expect(
      await one(db, "select count(*)::int n from public.words w where (select count(*) from public.deck_words d where d.word_id = w.id) <> 1"),
    ).toEqual({ n: 0 });
    expect(
      await one(
        db,
        `select count(*)::int n from public.words
         where details is null or jsonb_array_length(details -> 'meanings') = 0
            or jsonb_array_length(details -> 'examples') < 2 or coalesce(details ->> 'when', '') = ''`,
      ),
    ).toEqual({ n: 0 });
  });

  it("no word appears twice", async () => {
    expect(await one(db, "select count(*)::int n from (select english from public.words group by english having count(*) > 1) d")).toEqual({
      n: 0,
    });
  });

  it("decks have 4–5 words and unique titles", async () => {
    expect(await one(db, "select count(*)::int n from public.decks")).toEqual({ n: 66 });
    const sizes = await one<{ min: number; max: number }>(
      db,
      "select min(c)::int min, max(c)::int max from (select count(*) c from public.deck_words group by deck_id) s",
    );
    expect(sizes).toEqual({ min: 4, max: 5 });
    expect(await one(db, "select count(distinct title)::int n from public.decks")).toEqual({ n: 66 });
  });

  it("every tense has a topic", async () => {
    const slugs = (await db.query<{ slug: string }>("select slug from public.grammar_topics")).rows.map((r) => r.slug);
    for (const s of [
      "present-simple", "present-continuous", "present-perfect", "present-perfect-continuous",
      "past-simple", "past-continuous", "past-perfect", "past-perfect-continuous",
      "future-will-going-to", "future-continuous", "future-perfect", "future-perfect-continuous",
    ])
      expect(slugs).toContain(s);
  });

  it("every grammar topic has a test", async () => {
    expect(
      await one(db, "select count(*)::int n from public.grammar_topics where jsonb_array_length(coalesce(content -> 'exercises', '[]')) < 5"),
    ).toEqual({ n: 0 });
  });
});

describe("adding words and decks", () => {
  it("keeps existing decks, active and paused progress", async () => {
    const db = await createDb("20261108002000");
    const u = await createUser(db, "gold");
    const [a, b] = (await db.query<{ id: number }>("select id from public.decks order by id limit 2")).rows.map((r) => r.id);
    const firstWord = (await one<{ w: number }>(db, "select min(word_id) w from public.deck_words where deck_id = $1", [a]))!.w;
    await as(db, u.id, "select public.start_deck($1)", [a]);
    await as(db, u.id, "select public.complete_deck_session($1, $2)", [a, [firstWord]]);
    await as(db, u.id, "select public.start_deck($1)", [b]);
    await as(db, u.id, "select public.leave_deck($1)", [b]);
    const before = await one(db, "select stage, known_word_ids, next_review_at from public.user_decks where user_id = $1", [u.id]);

    await migrate(db, "20261108002000");
    await migrate(db, "20261108002100");
    await migrate(db, "20261108002000"); // again: nothing changes
    await migrate(db, "20261108002100");

    expect(await one(db, "select stage, known_word_ids, next_review_at from public.user_decks where user_id = $1", [u.id])).toEqual(before);
    expect(await one(db, "select deck_id from public.paused_decks where user_id = $1", [u.id])).toEqual({ deck_id: b });
    expect(await one(db, "select count(*)::int n from public.words")).toEqual({ n: 314 });
  });
});
