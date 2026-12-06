// The landing page. Visitors who are not signed in see it at "/" (the proxy
// rewrites "/" to here); it introduces the app and links to the stores.
// Styled like the mobile app: warm paper, white rounded cards, ink buttons.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon, type IconName } from "./icons";

export const metadata: Metadata = {
  title: "İngilizce Öğren · Kelime ve gramer uygulaması",
  description:
    "Zengin kelime kartları, aralıklı tekrar, gramer konuları ve arkadaşlarınla düello. iPhone ve Android için ücretsiz.",
};

// Store links, set once the app is published. iPhone says "Yakında" until then;
// Android offers the APK until the Play Store link is set. The APK (~60 MB) is a
// GitHub release asset: too big for the repo, and free to download from there.
const APP_STORE_URL = process.env.NEXT_PUBLIC_APP_STORE_URL ?? "";
const PLAY_STORE_URL = process.env.NEXT_PUBLIC_PLAY_STORE_URL ?? "";
const APK_URL =
  process.env.NEXT_PUBLIC_ANDROID_APK_URL ??
  "https://github.com/furkanarslan1/next-learn-english-v1/releases/latest/download/ingilizce-ogren.apk";

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: "cards",
    title: "Zengin kelime kartları",
    text: "Her kelimede telaffuz, anlamlar, ne zaman kullanıldığı, örnek cümleler ve sık yapılan hatalar.",
  },
  {
    icon: "clock",
    title: "Aralıklı tekrar",
    text: "Desteler, tam unutmak üzereyken tekrar karşına çıkar. Bildiğin kelimeler bir daha sorulmaz.",
  },
  {
    icon: "flame",
    title: "Zorlandıklarım",
    text: "Bir türlü aklında kalmayan kelimeler tek yerde toplanır; onlarla ayrıca pratik yaparsın.",
  },
  {
    icon: "book",
    title: "Gramer konuları",
    text: "Konular kısa bölümler halinde: kural, formül, örnek. Sonunda testle pekiştirirsin.",
  },
  {
    icon: "sparkle",
    title: "Pratik oyunları",
    text: "Eşleştirme, boşluk doldurma ve doğru/yanlış. Yanlış cevapta telefon hafifçe titrer.",
  },
  {
    icon: "bolt",
    title: "Kelime düellosu",
    text: "Arkadaşına meydan oku; aynı soruları ikiniz de kendi zamanınızda çözün.",
  },
];

const STEPS = [
  { title: "Bir deste seç", text: "A1'den C1'e, konularına göre gruplanmış 5 kelimelik desteler." },
  { title: "Kartlara bak", text: "Kaydırarak ilerle, bildiklerine \"Biliyorum\" de." },
  { title: "Zamanı gelince tekrarla", text: "Uygulama hatırlatır; her tekrarda aralık uzar, kelimeler kalıcı olur." },
];

export default function Welcome() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-3">
          <Image src="/icons/icon-192.png" alt="" width={40} height={40} className="rounded-[12px]" priority />
          <span className="text-lg font-extrabold tracking-tight">İngilizce Öğren</span>
        </div>
        <a href="#indir" className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-ink-foreground transition hover:bg-ink/85">
          İndir
        </a>
      </header>

      <main className="flex flex-1 flex-col">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-16 pt-6 md:grid-cols-[1.1fr_0.9fr] md:pt-12">
          <div className="flex flex-col gap-6">
            <span className="w-fit rounded-full bg-accent px-3 py-1 text-sm font-semibold text-accent-foreground">
              Günlük İngilizce ve YDS kelimeleri
            </span>
            <h1 className="font-sans text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl">
              Kelimeler, tam <span className="rounded-xl bg-marker px-2 text-marker-foreground [box-decoration-break:clone] [-webkit-box-decoration-break:clone]">unutmak üzereyken</span> karşına çıkar.
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              İngilizce Öğren; zengin kelime kartları, aralıklı tekrar ve kısa gramer konularıyla her gün birkaç dakikada
              kalıcı öğrenmeni sağlar.
            </p>
            <StoreButtons />
            <p className="text-sm text-muted-foreground">Ücretsiz · Reklamsız · iPhone ve Android</p>
            {!PLAY_STORE_URL && (
              <p className="max-w-md text-sm text-muted-foreground">
                Android&apos;de APK&apos;yı açınca telefon &quot;bilinmeyen kaynak&quot; izni isteyebilir; izin verip kurulumu
                tamamla. Google Play sürümü yakında.
              </p>
            )}
          </div>
          <PhonePreview />
        </section>

        {/* Features */}
        <section className="bg-card/60 py-16">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5">
            <div className="flex max-w-2xl flex-col gap-3">
              <h2 className="font-sans text-3xl font-extrabold tracking-tight sm:text-4xl">Neler var?</h2>
              <p className="text-lg text-muted-foreground">Ezber değil, tekrar: her özellik kelimelerin aklında kalması için.</p>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <li key={f.title} className="flex flex-col gap-3 rounded-3xl bg-card p-6 shadow-[0_4px_14px_rgb(59_47_32/0.07)] dark:shadow-none dark:ring-1 dark:ring-border">
                  <span className="flex size-11 items-center justify-center rounded-[13px] bg-accent text-accent-foreground">
                    <Icon name={f.icon} className="size-6" strokeWidth={2} />
                  </span>
                  <h3 className="font-sans text-lg font-bold">{f.title}</h3>
                  <p className="leading-relaxed text-muted-foreground">{f.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-16">
          <h2 className="font-sans text-3xl font-extrabold tracking-tight sm:text-4xl">Nasıl çalışır?</h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex gap-4 rounded-3xl bg-card p-6 shadow-[0_4px_14px_rgb(59_47_32/0.07)] dark:shadow-none dark:ring-1 dark:ring-border">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink text-lg font-extrabold text-ink-foreground">
                  {i + 1}
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="font-sans text-lg font-bold">{s.title}</h3>
                  <p className="leading-relaxed text-muted-foreground">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Download */}
        <section id="indir" className="mx-auto w-full max-w-6xl scroll-mt-6 px-5 pb-20">
          <div className="flex flex-col items-center gap-6 rounded-[32px] bg-ink px-6 py-14 text-center text-ink-foreground">
            <Image src="/icons/icon-192.png" alt="" width={72} height={72} className="rounded-[20px]" />
            <h2 className="font-sans text-3xl font-extrabold tracking-tight sm:text-4xl">Bugün ilk desteni bitir</h2>
            <p className="max-w-md text-lg opacity-75">Günde birkaç dakika yeter. Uygulamayı indir, ilk 5 kelimen hazır.</p>
            <StoreButtons inverted />
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© İngilizce Öğren</span>
          <nav className="flex gap-5">
            <Link href="/privacy" className="hover:text-foreground">Gizlilik</Link>
            <Link href="/terms" className="hover:text-foreground">Kullanım koşulları</Link>
            <Link href="/login" className="hover:text-foreground">Giriş</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

function StoreButtons({ inverted = false }: { inverted?: boolean }) {
  return (
    <div className="flex flex-wrap gap-3">
      <StoreButton href={APP_STORE_URL} small="iPhone için" big="App Store" inverted={inverted} />
      {PLAY_STORE_URL ? (
        <StoreButton href={PLAY_STORE_URL} small="Android için" big="Google Play" inverted={inverted} />
      ) : (
        <StoreButton href={APK_URL} small="Android için" big="APK indir" inverted={inverted} download />
      )}
    </div>
  );
}

function StoreButton({
  href,
  small,
  big,
  inverted,
  download = false,
}: {
  href: string;
  small: string;
  big: string;
  inverted: boolean;
  download?: boolean;
}) {
  const base = inverted ? "bg-ink-foreground text-ink" : "bg-ink text-ink-foreground";
  const body = (
    <>
      <Icon name="phone" className="size-7 shrink-0" />
      <span className="flex flex-col items-start leading-tight">
        <span className="text-xs opacity-75">{href ? small : `${small} · Yakında`}</span>
        <span className="text-lg font-bold">{big}</span>
      </span>
    </>
  );
  const cls = `flex min-w-48 items-center gap-3 rounded-full px-6 py-3 ${base}`;
  if (download) {
    return (
      <a href={href} download className={`${cls} transition hover:opacity-90`}>
        {body}
      </a>
    );
  }
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${cls} transition hover:opacity-90`}>
      {body}
    </a>
  ) : (
    <span aria-disabled className={`${cls} cursor-default opacity-60`}>
      {body}
    </span>
  );
}

/** A phone showing a word card, drawn like the app (no screenshot needed). */
function PhonePreview() {
  return (
    <div className="relative mx-auto w-full max-w-[340px]" aria-hidden>
      <div className="absolute -inset-6 -z-10 rounded-[60px] bg-accent/70 blur-2xl" />
      <div className="rounded-[48px] border-[10px] border-[#1d1c1a] bg-background dark:ring-1 dark:ring-white/15 p-4 pb-5 shadow-[0_30px_60px_-20px_rgb(59_47_32/0.45)]">
        <div className="mx-auto mb-4 h-6 w-24 rounded-full bg-[#1d1c1a]" />
        <div className="flex flex-col gap-5 rounded-3xl bg-card p-5 shadow-[0_4px_14px_rgb(59_47_32/0.07)] dark:shadow-none">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-accent-foreground">B1–B2</span>
            <span className="text-xs italic text-muted-foreground">deyimsel fiil</span>
          </div>
          <div>
            <p className="text-4xl font-extrabold tracking-tight">blow up</p>
            <p className="text-sm text-muted-foreground">/bloʊ ʌp/</p>
            <p className="mt-2 text-lg font-bold text-accent-foreground">patlamak; çok sinirlenmek</p>
          </div>
          <div className="flex flex-col gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Örnekler</p>
            <div className="border-l-[3px] border-primary pl-3">
              <p className="text-sm font-medium">My boss blew up when I made that mistake.</p>
              <p className="text-xs text-muted-foreground">Patronum o hatayı yaptığımda çok sinirlendi.</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 rounded-2xl bg-muted p-3">
            <p className="text-sm font-bold">Blow up at someone</p>
            <p className="flex items-center gap-2 text-xs">
              <Icon name="check" className="size-4 text-success" strokeWidth={2.6} />
              He blew up at me yesterday.
            </p>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 rounded-full bg-card p-2 shadow-[0_4px_14px_rgb(59_47_32/0.1)] dark:shadow-none">
          <span className="flex size-10 items-center justify-center rounded-full bg-muted">
            <Icon name="chevronLeft" className="size-5" strokeWidth={2.2} />
          </span>
          <span className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-marker text-sm font-bold text-marker-foreground">
            <Icon name="check" className="size-4" strokeWidth={2.6} /> Biliyorum
          </span>
          <span className="flex size-10 items-center justify-center rounded-full bg-ink text-ink-foreground">
            <Icon name="chevronRight" className="size-5" strokeWidth={2.2} />
          </span>
        </div>
      </div>
    </div>
  );
}
