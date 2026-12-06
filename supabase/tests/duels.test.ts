// Random opponents and recorded games (migration 1800).
import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, createUser, one, type Db } from "./db";

let db: Db;
beforeAll(async () => {
  db = await createDb();
});

type Find = { status: "waiting" | "matched"; duel_id?: string };
type DuelRow = {
  kind: string;
  status: string;
  opponent_nickname: string;
  their_finished: boolean;
  their_score: number | null;
};

const find = async (userId: string) => (await as<{ r: Find }>(db, userId, "select public.find_random_duel() r", []))!.r;
const replay = async (userId: string) => (await as<{ id: string }>(db, userId, "select public.replay_duel() id", []))!.id;
const myDuel = (userId: string, duelId: string) =>
  as<DuelRow>(db, userId, "select * from public.my_duels($1)", [duelId]);
const stats = (userId: string) =>
  one<Record<string, number>>(
    db,
    "select duel_wins, duel_losses, duel_draws, replay_wins, replay_losses, replay_draws from public.profiles where id = $1",
    [userId],
  );

/** Plays a duel answering the first `right` questions correctly. */
async function play(userId: string, duelId: string, right: number) {
  await as(db, userId, "select public.start_duel($1)", [duelId]);
  const d = (await one<{ q: number[]; o: number[] }>(db, "select question_word_ids q, option_ids o from public.duels where id = $1", [duelId]))!;
  const answers = d.q.map((qid, i) => {
    const correct = d.o.slice(i * 4, i * 4 + 4).indexOf(qid);
    return i < right ? correct : (correct + 1) % 4;
  });
  return (await as<{ s: number }>(db, userId, "select public.submit_duel($1, $2) s", [duelId, answers]))!.s;
}

describe("matchmaking", () => {
  it("matches two players searching at the same time", async () => {
    const a = await createUser(db);
    const b = await createUser(db);
    expect(await find(a.id)).toEqual({ status: "waiting" });
    const matched = await find(b.id);
    expect(matched.status).toBe("matched");
    // A learns about it on the next poll.
    expect(await find(a.id)).toEqual({ status: "matched", duel_id: matched.duel_id });
    expect((await one<{ n: number }>(db, "select count(*)::int n from public.duel_queue"))!.n).toBe(0);

    const id = matched.duel_id!;
    expect(await myDuel(a.id, id)).toMatchObject({ kind: "random", status: "active", opponent_nickname: b.username });
    expect(await myDuel(b.id, id)).toMatchObject({ kind: "random", opponent_nickname: a.username });

    // A live match counts for both players' records.
    expect(await play(a.id, id, 8)).toBe(8);
    expect(await play(b.id, id, 5)).toBe(5);
    expect(await myDuel(b.id, id)).toMatchObject({ status: "finished", their_score: 8 });
    expect(await stats(a.id)).toMatchObject({ duel_wins: 1, replay_wins: 0 });
    expect(await stats(b.id)).toMatchObject({ duel_losses: 1 });
  });

  it("never matches a player who stopped searching", async () => {
    const a = await createUser(db);
    const b = await createUser(db);
    await find(a.id);
    await db.query("update public.duel_queue set seen_at = now() - interval '20 seconds' where user_id = $1", [a.id]);
    expect(await find(b.id)).toEqual({ status: "waiting" });
    await as(db, b.id, "select public.cancel_random_duel()");
  });

  it("cancelling hands over a match made at the last moment", async () => {
    const a = await createUser(db);
    const b = await createUser(db);
    await find(a.id);
    const matched = await find(b.id);
    expect(await as(db, a.id, "select public.cancel_random_duel() id")).toEqual({ id: matched.duel_id });
  });

  it("removes entries of closed apps", async () => {
    const a = await createUser(db);
    const b = await createUser(db);
    await find(a.id);
    await db.query("update public.duel_queue set seen_at = now() - interval '5 minutes' where user_id = $1", [a.id]);
    await find(b.id);
    expect(await one(db, "select count(*)::int n from public.duel_queue where user_id = $1", [a.id])).toEqual({ n: 0 });
    await as(db, b.id, "select public.cancel_random_duel()");
  });

  it("the queue is not reachable directly", async () => {
    const a = await createUser(db);
    await expect(as(db, a.id, "select * from public.duel_queue")).rejects.toThrow("permission denied");
  });
});

describe("recorded games", () => {
  it("plays a real player's recorded game as practice", async () => {
    // A finished friend duel gives two recordings.
    const x = await createUser(db);
    const y = await createUser(db);
    const friend = (await as<{ id: string }>(db, x.id, "select public.create_duel($1) id", [y.username]))!.id;
    await play(x.id, friend, 6);
    await play(y.id, friend, 6);

    const me = await createUser(db);
    await find(me.id); // searched, nobody came
    const id = await replay(me.id);
    expect(await one(db, "select count(*)::int n from public.duel_queue where user_id = $1", [me.id])).toEqual({ n: 0 });

    const row = (await myDuel(me.id, id))!;
    expect(row).toMatchObject({ kind: "replay", status: "active", their_finished: true, their_score: null });

    // The recording: a real game of that player, with the same questions and score.
    const g = (await one<{ ghost: string; score: number; name: string }>(
      db,
      "select d.ghost_id ghost, d.opponent_score score, p.username name from public.duels d join public.profiles p on p.id = d.ghost_id where d.id = $1",
      [id],
    ))!;
    expect(g.ghost).not.toBe(me.id);
    expect(row.opponent_nickname).toBe(g.name);
    const source = await one<{ n: number }>(
      db,
      `select count(*)::int n from public.duels f, public.duels r
       where r.id = $1 and f.id <> r.id and f.question_word_ids = r.question_word_ids
         and ((f.creator_id = $2 and f.creator_score = $3) or (f.opponent_id = $2 and f.opponent_score = $3))`,
      [id, g.ghost, g.score],
    );
    expect(source!.n).toBeGreaterThan(0);

    const ghostBefore = await stats(g.ghost);
    await play(me.id, id, 10);
    expect(await myDuel(me.id, id)).toMatchObject({ status: "finished", their_score: g.score });
    const mine = await stats(me.id);
    expect(mine!.duel_wins + mine!.duel_losses + mine!.duel_draws).toBe(0);
    expect(mine!.replay_wins + mine!.replay_losses + mine!.replay_draws).toBe(1);
    // The recorded player's record and list are untouched.
    expect(await stats(g.ghost)).toEqual(ghostBefore);
    expect(await as(db, g.ghost, "select count(*)::int n from public.my_duels() where id = $1", [id])).toEqual({ n: 0 });
  });

  it("never replays my own games or a recording", async () => {
    const fresh = await createDb();
    const solo = async (sql: string, userId: string, params: unknown[] = []) => as(fresh, userId, sql, params);
    const a = await createUser(fresh);
    await expect(solo("select public.replay_duel()", a.id)).rejects.toThrow("no_opponent_found");

    // b plays a recording of a... there is none yet; a friend duel a played alone:
    const b = await createUser(fresh);
    const id = (await solo("select public.create_duel($1) id", a.id, [b.username]))!.id as string;
    await solo("select public.start_duel($1)", a.id, [id]);
    await solo("select public.submit_duel($1, $2)", a.id, [id, Array(10).fill(0)]);
    // a's only finished side is a's own: nothing to replay for a.
    await expect(solo("select public.replay_duel()", a.id)).rejects.toThrow("no_opponent_found");
    // b can replay a's side; then a still can't (b's replay is a recording of a).
    const r = (await solo("select public.replay_duel() id", b.id))!.id as string;
    await solo("select public.start_duel($1)", b.id, [r]);
    await solo("select public.submit_duel($1, $2)", b.id, [r, Array(10).fill(0)]);
    // b's replay side is real (b played it): a may now replay b.
    const ar = (await solo("select public.replay_duel() id", a.id))!.id as string;
    const src = await one<{ ghost: string }>(fresh, "select ghost_id ghost from public.duels where id = $1", [ar]);
    expect(src!.ghost).toBe(b.id);
  });

  it("free plan: random and recorded duels don't count toward the open-duel limit", async () => {
    const a = await createUser(db);
    const friend = await createUser(db);
    await as(db, a.id, "select public.create_duel($1)", [friend.username]); // the one open friend duel
    await replay(a.id);
    const other = await createUser(db);
    await find(other.id);
    expect((await find(a.id)).status).toBe("matched");
    await expect(as(db, a.id, "select public.create_duel($1)", [friend.username])).rejects.toThrow("plan_required_duel");
  });
});
