// The mobile app's icon set (mobile/src/components/icons.tsx), drawn for the web
// so the landing page looks like the app.

const ICONS = {
  cards: [
    "M9 7.5V6.6a2.1 2.1 0 0 1 2.1-2.1h6.3a2.1 2.1 0 0 1 2.1 2.1v8.8a2.1 2.1 0 0 1-2.1 2.1H16",
    "M6.9 7.5h6.7a2.4 2.4 0 0 1 2.4 2.4v7.7a2.4 2.4 0 0 1-2.4 2.4H6.9a2.4 2.4 0 0 1-2.4-2.4V9.9a2.4 2.4 0 0 1 2.4-2.4z",
  ],
  book: [
    "M12 6.6C10.4 5.3 8.1 4.8 4 5v13.2c4.1-.2 6.4.3 8 1.6 1.6-1.3 3.9-1.8 8-1.6V5c-4.1-.2-6.4.3-8 1.6z",
    "M12 6.6v13.2",
  ],
  bolt: ["M13.2 3 5.5 13.4h6L10.8 21l7.7-10.4h-6z"],
  flame: [
    "M12 21c-3.7 0-6.2-2.6-6.2-6 0-2.4 1.2-4 2.5-5.3.4 1 1 1.8 1.9 2.3.1-3.4 1.3-6.3 3.7-8.5.3 3 1.9 4.8 3.2 6.6.9 1.3 1.1 2.6 1.1 4.9 0 3.4-2.5 6-6.2 6z",
  ],
  check: ["M5.5 12.6 9.8 17 18.5 7.5"],
  sparkle: ["M12 3.5 13.9 9l5.6 2-5.6 2-1.9 5.5-1.9-5.5-5.6-2 5.6-2z"],
  bell: ["M6.2 16.5v-5.2a5.8 5.8 0 0 1 11.6 0v5.2l1.6 2H4.6z", "M10 20.8a2.1 2.1 0 0 0 4 0"],
  clock: ["M12 7.5V12l3 2", "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0z"],
  chevronLeft: ["M14.5 5.5 8 12l6.5 6.5"],
  chevronRight: ["M9.5 5.5 16 12l-6.5 6.5"],
  phone: ["M8.5 3.5h7a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2z", "M11 17.5h2"],
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, className, strokeWidth = 1.8 }: { name: IconName; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
