import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, createUser, one, type Db } from "./db";

let db: Db;
let decks: number[];
let a1Topic: number;
let b1Topics: number[];

beforeAll(async () => {
  db = await createDb();
  decks = (await db.query<{ id: number }>("select id from public.decks order by id limit 8")).rows.map((r) => r.id);
  a1Topic = (await one<{ id: number }>(db, "select id from public.grammar_topics where level::text = 'A1' limit 1"))!.id;
  b1Topics = (
    await db.query<{ id: number }>("select id from public.grammar_topics where level::text not in ('A1', 'A2') order by id limit 2")
  ).rows.map((r) => r.id);
});

const start = (userId: string, deck: number) => as(db, userId, "select public.start_deck($1)", [deck]);
const activeDecks = async (userId: string) =>
  (await one<{ n: number }>(db, "select count(*)::int n from public.user_decks where user_id = $1", [userId]))!.n;

describe("active deck limit", () => {
  it("free: 1 deck, restarting the active one is fine", async () => {
    const u = await createUser(db);
    await start(u.id, decks[0]);
    await expect(start(u.id, decks[1])).rejects.toThrow("max_active_decks");
    await start(u.id, decks[0]);
    expect(await activeDecks(u.id)).toBe(1);
  });

  it("pro: 5 decks", async () => {
    const u = await createUser(db, "pro", "2099-01-01");
    for (const d of decks.slice(0, 5)) await start(u.id, d);
    await expect(start(u.id, decks[5])).rejects.toThrow("max_active_decks");
  });

  it("gold: unlimited", async () => {
    const u = await createUser(db, "gold");
    for (const d of decks) await start(u.id, d);
    expect(await activeDecks(u.id)).toBe(decks.length);
  });

  it("an expired plan counts as free", async () => {
    const u = await createUser(db, "pro", "2020-01-01");
    await start(u.id, decks[0]);
    await expect(start(u.id, decks[1])).rejects.toThrow("max_active_decks");
  });

  it("decks above the limit after a downgrade stay active", async () => {
    const u = await createUser(db, "pro", "2099-01-01");
    for (const d of decks.slice(0, 3)) await start(u.id, d);
    await db.query("update public.profiles set plan = 'free' where id = $1", [u.id]);
    expect(await activeDecks(u.id)).toBe(3);
    await expect(start(u.id, decks[3])).rejects.toThrow("max_active_decks");
    await as(db, u.id, "select public.complete_deck_session($1, '{}')", [decks[0]]);
  });
});

describe("grammar", () => {
  it("free: A1–A2 only", async () => {
    const u = await createUser(db);
    await as(db, u.id, "select public.complete_grammar_section($1, 1)", [a1Topic]);
    await expect(as(db, u.id, "select public.complete_grammar_section($1, 1)", [b1Topics[0]])).rejects.toThrow(
      "plan_required",
    );
  });

  it("free: a B1 topic started earlier keeps working", async () => {
    const u = await createUser(db, "pro", "2099-01-01");
    await as(db, u.id, "select public.complete_grammar_section($1, 1)", [b1Topics[1]]);
    await db.query("update public.profiles set plan = 'free' where id = $1", [u.id]);
    await as(db, u.id, "select public.complete_grammar_section($1, 2)", [b1Topics[1]]);
  });

  it("pro: every level", async () => {
    const u = await createUser(db, "pro", null);
    await as(db, u.id, "select public.complete_grammar_section($1, 1)", [b1Topics[0]]);
  });
});

describe("duels", () => {
  it("free: one open duel; the opponent's duels don't count", async () => {
    const u = await createUser(db);
    const other = await createUser(db);
    await as(db, u.id, "select public.create_duel($1)", [other.username]);
    await expect(as(db, u.id, "select public.create_duel($1)", [other.username])).rejects.toThrow("plan_required_duel");
    await as(db, other.id, "select public.create_duel($1)", [u.username]);
  });

  it("pro: more than one", async () => {
    const u = await createUser(db, "pro", null);
    const other = await createUser(db);
    await as(db, u.id, "select public.create_duel($1)", [other.username]);
    await as(db, u.id, "select public.create_duel($1)", [other.username]);
  });
});

describe("the plan itself", () => {
  it("users cannot change their own plan", async () => {
    const u = await createUser(db);
    await expect(as(db, u.id, "update public.profiles set plan = 'gold' where id = $1", [u.id])).rejects.toThrow(
      "permission denied",
    );
  });

  it("users cannot call plan_of", async () => {
    const u = await createUser(db);
    await expect(as(db, u.id, "select public.plan_of($1)", [u.id])).rejects.toThrow("permission denied");
  });

  it("the plans migration can run again", async () => {
    const { readFileSync } = await import("node:fs");
    const sql = readFileSync(`${__dirname}/../migrations/20261108001600_plans.sql`, "utf8");
    await db.exec(`begin; ${sql} commit;`);
  });
});
