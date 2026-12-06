import Link from "next/link";
import { connection } from "next/server";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/server";
import { MessageActions } from "./message-actions";

const TOPIC: Record<string, string> = { soru: "Soru", hata: "Hata", öneri: "Öneri", ödeme: "Ödeme", diğer: "Diğer" };

export default async function AdminMessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  await connection();
  const all = (await searchParams).all === "1";
  const supabase = await createClient();
  const { data: messages, error } = await supabase.rpc("admin_list_messages", { p_open_only: !all });

  return (
    <main className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-3">
        <h1 className="font-heading text-2xl font-bold">Mesajlar</h1>
        <Link href={all ? "/admin/messages" : "/admin/messages?all=1"} className="text-sm underline">
          {all ? "Sadece açık olanlar" : "Çözülenleri de göster"}
        </Link>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">Mesajlar okunamadı: {error.message}</p>
      ) : messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">{all ? "Hiç mesaj yok." : "Açık mesaj yok."}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {messages.map((m) => (
            <li key={m.id} className="flex flex-col gap-2 rounded-2xl border-2 border-border bg-card p-4">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge variant={m.topic === "hata" ? "destructive" : "secondary"}>{TOPIC[m.topic] ?? m.topic}</Badge>
                <span className="font-semibold">{m.nickname ?? "(silinmiş hesap)"}</span>
                {m.email && <span className="text-muted-foreground">· {m.email}</span>}
                <span className="ml-auto text-xs text-muted-foreground">
                  {new Date(m.created_at).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" })}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm">{m.message}</p>
              {m.app_info && <p className="text-xs text-muted-foreground">{m.app_info}</p>}
              <MessageActions id={m.id} resolved={m.resolved_at !== null} email={m.email} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
