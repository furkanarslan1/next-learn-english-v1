// Admin: only a confirmed admin e-mail may change words and decks.
import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, createUser, one, type Db } from "./db";

const card = (english: string, extra: Record<string, unknown> = {}) => ({
  english,
  turkish: "deneme",
  part_of_speech: "noun",
  level: "B1",
  synonyms: ["test"],
  details: { level_label: "B1", ipa: "/x/", meanings: ["Deneme."], when: "Denerken.", examples: [{ en: "A test.", tr: "Bir deneme." }, { en: "B.", tr: "B." }], notes: [] },
  ...extra,
});

describe("admin", () => {
  let db: Db;
  let admin: string;
  let user: string;
  let deck: number;
  let deck2: number;

  beforeAll(async () => {
    db = await createDb();
    admin = (await createUser(db)).id;
    user = (await createUser(db)).id;
    await db.query("update auth.users set email = 'Admin@Example.test' where id = $1", [admin]);
    await db.query("insert into public.admin_emails (email) values ('admin@example.test')");
    [deck, deck2] = (await db.query<{ id: number }>("select id from public.decks order by id limit 2")).rows.map((r) => r.id);
  });

  it("knows who is an admin, and needs a confirmed e-mail", async () => {
    expect(await as(db, admin, "select public.is_admin() a")).toEqual({ a: true });
    expect(await as(db, user, "select public.is_admin() a")).toEqual({ a: false });
    await db.query("update auth.users set email_confirmed_at = null where id = $1", [admin]);
    expect(await as(db, admin, "select public.is_admin() a")).toEqual({ a: false });
    await db.query("update auth.users set email_confirmed_at = now() where id = $1", [admin]);
  });

  it("users can't change content", async () => {
    await expect(as(db, user, "select public.admin_save_word(null, $1, $2)", [card("zzz"), deck])).rejects.toThrow("not_admin");
    await expect(as(db, user, "select public.admin_delete_word(1)")).rejects.toThrow("not_admin");
    await expect(as(db, user, "select public.admin_save_deck(null, 'X', 'A1')")).rejects.toThrow("not_admin");
    await as(db, user, "update public.words set turkish = 'x'"); // RLS: no row is visible for writing
    expect(await one(db, "select count(*)::int n from public.words where turkish = 'x'")).toEqual({ n: 0 });
    await expect(as(db, user, "select * from public.admin_emails")).rejects.toThrow();
  });

  it("adds a word into one deck, with the first example and usage note", async () => {
    const { id } = (await as<{ id: number }>(db, admin, "select public.admin_save_word(null, $1, $2) id", [card("  Serendipity "), deck]))!;
    expect(
      await one(db, "select english, example_en, example_tr, usage_note, synonyms from public.words where id = $1", [id]),
    ).toEqual({ english: "Serendipity", example_en: "A test.", example_tr: "Bir deneme.", usage_note: "Denerken.", synonyms: ["test"] });
    expect(await one(db, "select array_agg(deck_id) d from public.deck_words where word_id = $1", [id])).toEqual({ d: [deck] });
  });

  it("refuses a word that already exists and names it", async () => {
    const { id } = (await one<{ id: number }>(db, "select id from public.words where english = 'Serendipity'"))!;
    await expect(as(db, admin, "select public.admin_save_word(null, $1, $2)", [card("serendipity"), deck])).rejects.toThrow(`word_exists:${id}`);
    const other = (await one<{ id: number }>(db, "select id from public.words where english = 'aware'"))!.id;
    await expect(as(db, admin, "select public.admin_save_word($1, $2, $3)", [other, card("SERENDIPITY"), deck])).rejects.toThrow(
      `word_exists:${id}`,
    );
  });

  it("edits a word and moves it to another deck", async () => {
    const { id } = (await one<{ id: number }>(db, "select id from public.words where english = 'Serendipity'"))!;
    await as(db, admin, "select public.admin_save_word($1, $2, $3)", [id, card("Serendipity", { turkish: "mutlu tesadüf" }), deck2]);
    expect(await one(db, "select turkish from public.words where id = $1", [id])).toEqual({ turkish: "mutlu tesadüf" });
    expect(await one(db, "select array_agg(deck_id) d from public.deck_words where word_id = $1", [id])).toEqual({ d: [deck2] });
  });

  it("won't delete a word in a running duel; otherwise deletes it everywhere", async () => {
    const { id } = (await one<{ id: number }>(db, "select id from public.words where english = 'Serendipity'"))!;
    const { d } = (await one<{ d: string }>(
      db,
      "insert into public.duels (creator_id, opponent_id, question_word_ids, option_ids, kind) values ($1, $2, $3, '{}', 'friend') returning id d",
      [admin, user, [id]],
    ))!;
    await db.query("update public.profiles set learned_word_ids = $1 where id = $2", [[id], user]);
    await expect(as(db, admin, "select public.admin_delete_word($1)", [id])).rejects.toThrow("word_in_use");
    await db.query("delete from public.duels where id = $1", [d]);
    await as(db, admin, "select public.admin_delete_word($1)", [id]);
    expect(await one(db, "select count(*)::int n from public.words where id = $1", [id])).toEqual({ n: 0 });
    expect(await one(db, "select learned_word_ids from public.profiles where id = $1", [user])).toEqual({ learned_word_ids: [] });
  });

  it("decks: unique titles, delete only when empty", async () => {
    const { id } = (await as<{ id: number }>(db, admin, "select public.admin_save_deck(null, 'Yeni Deste', 'C1') id"))!;
    await expect(as(db, admin, "select public.admin_save_deck(null, 'yeni deste', 'B1')")).rejects.toThrow("deck_exists");
    await expect(as(db, admin, "select public.admin_delete_deck($1)", [deck])).rejects.toThrow("deck_not_empty");
    await as(db, admin, "select public.admin_save_deck($1, 'Yeni Deste 2', 'B2')", [id]);
    expect(await one(db, "select title, level from public.decks where id = $1", [id])).toEqual({ title: "Yeni Deste 2", level: "B2" });
    await as(db, admin, "select public.admin_delete_deck($1)", [id]);
    expect(await one(db, "select count(*)::int n from public.decks where id = $1", [id])).toEqual({ n: 0 });
  });

  it("lists users and changes their plan", async () => {
    await expect(as(db, user, "select * from public.admin_list_users()")).rejects.toThrow("not_admin");
    await expect(as(db, user, "select public.admin_set_plan($1, 'gold')", [user])).rejects.toThrow("not_admin");

    const listed = (await as<{ n: number }>(db, admin, "select count(*)::int n from public.admin_list_users('user_')"))!;
    expect(listed.n).toBeGreaterThanOrEqual(2);

    await as(db, admin, "select public.admin_set_plan($1, 'gold')", [user]);
    expect(await one(db, "select plan, plan_expires_at, plan_source, public.plan_of(id) eff from public.profiles where id = $1", [user])).toEqual({
      plan: "gold", plan_expires_at: null, plan_source: "admin", eff: "gold",
    });
    await as(db, admin, "select public.admin_set_plan($1, 'pro', now() + interval '30 days')", [user]);
    expect(await one(db, "select public.plan_of($1) eff", [user])).toEqual({ eff: "pro" });
    await expect(as(db, admin, "select public.admin_set_plan($1, 'pro', now() - interval '1 day')", [user])).rejects.toThrow("bad_until");
    await expect(as(db, admin, "select public.admin_set_plan($1, 'platinum')", [user])).rejects.toThrow("bad_plan");
    await as(db, admin, "select public.admin_set_plan($1, 'free')", [user]);
    expect(await one(db, "select plan, plan_source from public.profiles where id = $1", [user])).toEqual({ plan: "free", plan_source: "store" });
  });

  it("users can't set their own plan source", async () => {
    await expect(as(db, user, "update public.profiles set plan_source = 'admin', plan = 'gold' where id = $1", [user])).rejects.toThrow();
  });
});
