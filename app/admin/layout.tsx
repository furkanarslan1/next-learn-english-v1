import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Admin", robots: { index: false } };

// Only a confirmed admin e-mail gets past this; everyone else sees "not found".
// The database checks the admin again on every write.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 p-4 pt-6">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b-2 border-border pb-3">
        <span className="font-heading text-xl font-bold">Admin</span>
        <nav className="flex gap-4 text-sm font-semibold">
          <Link href="/admin" className="hover:underline">Kelimeler</Link>
          <Link href="/admin/words/new" className="hover:underline">Yeni kelime</Link>
          <Link href="/admin/decks" className="hover:underline">Desteler</Link>
          <Link href="/admin/users" className="hover:underline">Kullanıcılar</Link>
          <Link href="/admin/messages" className="hover:underline">Mesajlar</Link>
        </nav>
        <Link href="/profile" className="ml-auto text-sm text-muted-foreground hover:underline">Uygulamaya dön</Link>
      </header>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-3xl bg-muted" />}>
        <AdminOnly>{children}</AdminOnly>
      </Suspense>
    </div>
  );
}

async function AdminOnly({ children }: { children: React.ReactNode }) {
  await connection();
  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) notFound();
  return children;
}
