// Dates in Turkish, Turkey time.

const TZ = "Europe/Istanbul";
const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
const time = (d: Date) =>
  new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(d);

/** "Şimdi", "Bugün 18:30", "Yarın 09:00", "Çarşamba 14:00", "12 Ocak". */
export function formatWhen(iso: string, now = Date.now()) {
  const d = new Date(iso);
  if (d.getTime() <= now) return "Şimdi";
  const today = dayKey(new Date(now));
  const tomorrow = dayKey(new Date(now + 24 * 60 * 60 * 1000));
  const key = dayKey(d);
  if (key === today) return `Bugün ${time(d)}`;
  if (key === tomorrow) return `Yarın ${time(d)}`;
  if (d.getTime() - now < 7 * 24 * 60 * 60 * 1000) {
    const weekday = new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, weekday: "long" }).format(d);
    return `${weekday} ${time(d)}`;
  }
  return new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, day: "numeric", month: "long" }).format(d);
}
