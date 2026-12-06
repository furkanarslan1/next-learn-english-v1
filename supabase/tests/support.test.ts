// "Bize yaz": players send, only the admin reads.
import { beforeAll, describe, expect, it } from "vitest";
import { as, createDb, createUser, one, type Db } from "./db";

describe("support messages", () => {
  let db: Db;
  let admin: string;
  let user: string;

  beforeAll(async () => {
    db = await createDb();
    admin = (await createUser(db)).id;
    user = (await createUser(db)).id;
    await db.query("update auth.users set email = 'admin@example.test' where id = $1", [admin]);
    await db.query("insert into public.admin_emails (email) values ('admin@example.test')");
  });

  it("a player sends a message but can't read any", async () => {
    await as(db, user, "select public.send_support_message('hata', '  Kartlar açılmıyor.  ', 'android 1.0.0')");
    expect(await one(db, "select topic, message, app_info from public.support_messages")).toEqual({
      topic: "hata", message: "Kartlar açılmıyor.", app_info: "android 1.0.0",
    });
    await expect(as(db, user, "select * from public.support_messages")).rejects.toThrow();
    await expect(as(db, user, "select * from public.admin_list_messages()")).rejects.toThrow("not_admin");
  });

  it("checks topic, length and the daily limit", async () => {
    await expect(as(db, user, "select public.send_support_message('spam', 'Merhaba dünya')")).rejects.toThrow("bad_topic");
    await expect(as(db, user, "select public.send_support_message('soru', 'kısa')")).rejects.toThrow("message_too_short");
    for (let i = 0; i < 4; i++) await as(db, user, "select public.send_support_message('soru', 'Bir sorum var.')");
    await expect(as(db, user, "select public.send_support_message('soru', 'Bir sorum daha var.')")).rejects.toThrow("too_many_messages");
  });

  it("the admin lists, resolves and deletes", async () => {
    const list = await as<{ n: number }>(db, admin, "select count(*)::int n from public.admin_list_messages()");
    expect(list).toEqual({ n: 5 });
    const { id } = (await one<{ id: number }>(db, "select min(id)::int id from public.support_messages"))!;
    await as(db, admin, "select public.admin_resolve_message($1)", [id]);
    expect(await as(db, admin, "select count(*)::int n from public.admin_list_messages()")).toEqual({ n: 4 });
    expect(await as(db, admin, "select count(*)::int n from public.admin_list_messages(false)")).toEqual({ n: 5 });
    await as(db, admin, "select public.admin_delete_message($1)", [id]);
    expect(await one(db, "select count(*)::int n from public.support_messages")).toEqual({ n: 4 });
  });
});
