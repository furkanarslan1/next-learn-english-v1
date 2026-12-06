import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { FiChevronRight, FiEdit3, FiRepeat, FiZap } from "react-icons/fi";
import { getDecks } from "@/lib/content";
import { formatWait, MAX_ACTIVE_DECKS, msUntil } from "@/lib/srs";
import { recentDays, streakStatus, todayInTurkey } from "@/lib/streak";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-8">
      <Suspense fallback={<HeaderSkeleton />}>
        <Header />
      </Suspense>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}>
        <Today />
      </Suspense>

      <nav aria-label="Diğer çalışmalar" className="flex flex-col">
        <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Başka ne çalışabilirsin</h2>
        <ul className="divide-y divide-border rounded-2xl bg-card ring-1 ring-border">
          {[
            { href: "/grammar", icon: FiEdit3, title: "Gramer", text: "Kurallar, örnekler ve kısa testler" },
            { href: "/duels", icon: FiZap, title: "Düello", text: "Aynı 10 soruyu bir arkadaşınla yarış" },
            { href: "/practice", icon: FiRepeat, title: "Genel pratik", text: "Bildiğin kelimelerden karışık test" },
          ].map(({ href, icon: Icon, title, text }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex items-center gap-4 px-4 py-3.5 outline-none transition-colors first:rounded-t-2xl hover:bg-muted focus-visible:bg-muted"
              >
                <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                <span className="flex-1">
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-muted-foreground">{text}</span>
                </span>
                <FiChevronRight className="size-4 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}

function HeaderSkeleton() {
  return (
    <header className="flex flex-col gap-5">
      <div className="h-9 w-48 animate-pulse rounded-lg bg-muted" />
      <div className="h-14 animate-pulse rounded-xl bg-muted" />
    </header>
  );
}

/** Greeting plus the last seven days of the streak. */
async function Header() {
  await connection(); // reads the session and today's date, so render at request time only
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("profiles")
    .select("username, streak_count, streak_last_date")
    .maybeSingle();

  // Signed in but no nickname yet.
  if (!p?.username) redirect("/onboarding");

  const today = todayInTurkey();
  const { count, doneToday } = streakStatus(p.streak_count, p.streak_last_date, today);
  const days = recentDays(p.streak_count, p.streak_last_date, today);

  return (
    <header className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold tracking-tight [font-stretch:90%]">
        Merhaba, {p.username}
      </h1>

      <section aria-label="Seri" className="flex items-end justify-between gap-4">
        <div>
          <p className="font-display text-2xl font-bold tabular-nums leading-none">
            {count} <span className="text-base font-semibold">gün</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {doneToday
              ? "Bugünkü çalışman tamam."
              : count > 0
                ? "Seriyi sürdürmek için bugün bir oturum bitir."
                : "Bir oturum bitir, serin başlasın."}
          </p>
        </div>
        <ol className="flex gap-1.5" aria-label="Son 7 gün">
          {days.map((d) => (
            <li key={d.date} className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  "size-5 rounded-[5px]",
                  d.active ? "bg-marker" : "bg-muted",
                  d.isToday && !d.active && "ring-2 ring-marker ring-inset",
                )}
                aria-label={`${d.label}: ${d.active ? "çalışıldı" : "çalışılmadı"}`}
              />
              <span
                className={cn(
                  "text-[11px] text-muted-foreground",
                  d.isToday && "font-semibold text-foreground",
                )}
                aria-hidden
              >
                {d.label}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </header>
  );
}

/** The most urgent deck as a card stack; the other active decks below it. */
async function Today() {
  await connection();
  const supabase = await createClient();
  // Deck titles and word counts come from the shared cache; only the user's rows
  // are read here.
  const [{ data }, catalog] = await Promise.all([
    supabase.from("user_decks").select("deck_id, next_review_at, known_word_ids"),
    getDecks(),
  ]);
  const byId = new Map(catalog.map((d) => [d.id, d]));

  const decks = (data ?? [])
    .flatMap((row) => {
      const deck = byId.get(row.deck_id);
      if (!deck) return [];
      return [
        {
          id: row.deck_id,
          title: deck.title,
          label: deck.category === "yds" ? "YDS" : (deck.level ?? ""),
          total: deck.wordCount,
          known: row.known_word_ids.length,
          wait: msUntil(row.next_review_at),
        },
      ];
    })
    // Decks that are due come first.
    .sort((a, b) => a.wait - b.wait);

  if (decks.length === 0) {
    return (
      <section aria-label="Bugün" className="index-card flex flex-col gap-4 rounded-2xl py-6 pr-6 pl-12">
        <h2 className="text-2xl font-bold tracking-tight">İlk desteni seç</h2>
        <p className="text-muted-foreground">
          Kelimeler destelerle gelir. Bir deste başlat; tekrar zamanı gelince burada
          seni bekliyor olacak.
        </p>
        <Link
          href="/words"
          className="inline-flex h-11 w-fit items-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground outline-none transition-colors hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          Desteleri gör
        </Link>
      </section>
    );
  }

  const [top, ...rest] = decks;
  const due = top.wait <= 0;

  return (
    <section aria-label="Bugün" className="flex flex-col gap-4">
      <Link
        href={`/words/${top.id}`}
        className="group relative isolate block rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {/* The cards waiting underneath: one per other active deck. */}
        {rest.slice(0, 2).map((d, i) => (
          <span
            key={d.id}
            aria-hidden
            className="absolute inset-0 rounded-2xl bg-card ring-1 ring-border transition-transform duration-300 group-hover:translate-y-1 motion-reduce:transition-none"
            style={{ transform: `translateY(${(i + 1) * 8}px) scale(${1 - (i + 1) * 0.04})`, zIndex: -1 - i }}
          />
        ))}
        <article className="index-card relative flex min-h-60 flex-col gap-5 rounded-2xl py-5 pr-5 pl-12 transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:transition-none">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="font-semibold text-muted-foreground">{top.label}</span>
            <span className="highlight font-semibold" data-on={due}>
              {due ? "Tekrar zamanı" : formatWait(top.wait)}
            </span>
          </div>
          <h2 className="font-display text-4xl leading-[1.05] font-bold tracking-tight [font-stretch:85%]">
            {top.title}
          </h2>
          <div className="mt-auto flex items-end justify-between gap-4">
            <p className="text-sm text-muted-foreground tabular-nums">
              {top.known}/{top.total} kelime biliniyor
            </p>
            <span className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors group-hover:bg-primary/85">
              {due ? "Tekrar et" : "Çalış"}
            </span>
          </div>
        </article>
      </Link>

      {rest.length > 0 && (
        <ul className="mt-3 flex flex-col">
          {rest.map((d) => (
            <li key={d.id}>
              <Link
                href={`/words/${d.id}`}
                className="flex items-baseline justify-between gap-3 rounded-lg px-1 py-2 outline-none hover:bg-muted focus-visible:bg-muted"
              >
                <span className="font-semibold">
                  {d.title} <span className="text-sm font-normal text-muted-foreground">{d.label}</span>
                </span>
                <span className="highlight shrink-0 text-sm" data-on={d.wait <= 0}>
                  {d.wait <= 0 ? "Tekrar zamanı" : formatWait(d.wait)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link href="/words" className="w-fit text-sm font-semibold text-primary underline-offset-4 hover:underline">
        Tüm desteler ({decks.length}/{MAX_ACTIVE_DECKS} aktif)
      </Link>
    </section>
  );
}
