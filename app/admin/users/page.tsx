import { connection } from "next/server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { effectivePlan } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";
import { PlanForm } from "./plan-form";

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  await connection();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const supabase = await createClient();
  const { data: users, error } = await supabase.rpc("admin_list_users", { p_query: q || null });

  return (
    <main className="flex flex-col gap-4">
      <h1 className="font-heading text-2xl font-bold">Kullanıcılar</h1>
      <form className="flex flex-wrap gap-2" action="/admin/users">
        <Input name="q" defaultValue={q} placeholder="Nickname ya da e-posta ara…" className="max-w-xs" />
        <Button type="submit" variant="outline">Ara</Button>
      </form>
      <p className="text-sm text-muted-foreground">
        Admin&apos;in verdiği paket, mağaza senkronunda düşürülmez; mağazadan daha yüksek bir paket alınırsa o geçerli olur.
        &quot;Free&quot; seçmek paketi tekrar mağazaya bırakır. Bitiş tarihi boşsa süresizdir.
      </p>
      {error ? (
        <p role="alert" className="text-sm text-destructive">Kullanıcılar okunamadı: {error.message}</p>
      ) : (
        <ul className="divide-y-2 divide-border overflow-hidden rounded-2xl border-2 border-border bg-card">
          {users.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">Kullanıcı yok.</li>}
          {users.map((u) => (
            <li key={u.id} className="flex flex-col gap-2 px-4 py-3">
              <div className="text-sm">
                <span className="font-semibold">{u.nickname ?? "(nickname yok)"}</span>
                <span className="text-muted-foreground"> · {u.email}</span>
                <span className="text-muted-foreground">
                  {" "}· kayıt {new Date(u.created_at).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" })}
                </span>
              </div>
              <PlanForm
                user={u.id}
                plan={u.plan}
                until={u.plan_expires_at}
                source={u.plan_source}
                expired={u.plan !== "free" && effectivePlan(u) === "free"}
              />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
