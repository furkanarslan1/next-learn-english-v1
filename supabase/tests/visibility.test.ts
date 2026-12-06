// Hidden nicknames (migration 1900).
import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, createUser, one, type Db } from "./db";

let db: Db;
beforeAll(async () => {
  db = await createDb();
});

const hide = (userId: string, visible = false) => as(db, userId, "select public.set_nickname_visible($1)", [visible]);

/** A finished friend duel, so both players have a recording. */
async function finishedDuel(a: { id: string }, b: { id: string; username: string }) {
  const id = (await as<{ id: string }>(db, a.id, "select public.create_duel($1) id", [b.username]))!.id;
  for (const p of [a, b]) {
    await as(db, p.id, "select public.start_duel($1)", [id]);
    await as(db, p.id, "select public.submit_duel($1, $2)", [id, Array(10).fill(0)]);
  }
  return id;
}

describe("hidden nickname", () => {
  it("can't be found for a friend duel (looks like an unknown nickname)", async () => {
    const a = await createUser(db);
    const hidden = await createUser(db);
    await hide(hidden.id);
    await expect(as(db, a.id, "select public.create_duel($1)", [hidden.username])).rejects.toThrow("opponent_not_found");
    await hide(hidden.id, true);
    await as(db, a.id, "select public.create_duel($1)", [hidden.username]);
  });

  it("can still challenge a friend", async () => {
    const hidden = await createUser(db);
    const friend = await createUser(db);
    await hide(hidden.id);
    await as(db, hidden.id, "select public.create_duel($1)", [friend.username]);
  });

  it("can't play random opponents", async () => {
    const hidden = await createUser(db);
    await hide(hidden.id);
    await expect(as(db, hidden.id, "select public.find_random_duel()")).rejects.toThrow("nickname_hidden");
    await expect(as(db, hidden.id, "select public.replay_duel()")).rejects.toThrow("nickname_hidden");
  });

  it("hiding while searching leaves the queue and is never matched", async () => {
    const hidden = await createUser(db);
    const other = await createUser(db);
    await as(db, hidden.id, "select public.find_random_duel()");
    await hide(hidden.id);
    expect(await one(db, "select count(*)::int n from public.duel_queue where user_id = $1", [hidden.id])).toEqual({ n: 0 });
    expect(await as(db, other.id, "select public.find_random_duel() r")).toEqual({ r: { status: "waiting" } });
    await as(db, other.id, "select public.cancel_random_duel()");
  });

  it("their games are not used as recordings; old recordings say Gizli oyuncu", async () => {
    const hidden = await createUser(db);
    const friend = await createUser(db);
    await finishedDuel(hidden, friend);

    const me = await createUser(db);
    // Hide everyone except `hidden`, so a recording must be of `hidden`.
    await db.query("update public.profiles set nickname_visible = (id = $1 or id = $2)", [hidden.id, me.id]);
    const replay = (await as<{ id: string }>(db, me.id, "select public.replay_duel() id"))!.id;
    expect(await as(db, me.id, "select opponent_nickname n from public.my_duels($1)", [replay])).toEqual({ n: hidden.username });

    await hide(hidden.id);
    expect(await as(db, me.id, "select opponent_nickname n from public.my_duels($1)", [replay])).toEqual({ n: "Gizli oyuncu" });
    await expect(as(db, me.id, "select public.replay_duel()")).rejects.toThrow("no_opponent_found");
    await db.query("update public.profiles set nickname_visible = true");
  });

  it("users can't change the flag directly", async () => {
    const a = await createUser(db);
    await expect(as(db, a.id, "update public.profiles set nickname_visible = false where id = $1", [a.id])).rejects.toThrow(
      "permission denied",
    );
  });
});
