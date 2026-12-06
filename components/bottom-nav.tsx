"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiBookOpen, FiEdit3, FiHome, FiUser, FiZap } from "react-icons/fi";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Bugün", icon: FiHome, match: (p: string) => p === "/" },
  {
    href: "/words",
    label: "Kelime",
    icon: FiBookOpen,
    match: (p: string) => p.startsWith("/words") || p.startsWith("/practice"),
  },
  { href: "/grammar", label: "Gramer", icon: FiEdit3, match: (p: string) => p.startsWith("/grammar") },
  { href: "/duels", label: "Düello", icon: FiZap, match: (p: string) => p.startsWith("/duels") },
  { href: "/profile", label: "Profil", icon: FiUser, match: (p: string) => p.startsWith("/profile") },
];

/** Floating bottom dock. Same layout on phones and desktop. */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Ana gezinme"
      className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center justify-between gap-1 rounded-[1.25rem] bg-ink p-1.5 text-ink-foreground shadow-[0_16px_40px_-12px_rgb(27_22_64/0.5)]"
    >
      {ITEMS.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-12 items-center justify-center gap-2 rounded-2xl outline-none transition-[flex-grow,background-color,color] duration-300 focus-visible:ring-2 focus-visible:ring-marker motion-reduce:transition-none",
              active
                ? "flex-[2.2] bg-marker px-3 text-marker-foreground"
                : "flex-1 text-ink-foreground/60 hover:text-ink-foreground",
            )}
          >
            <Icon className="size-5 shrink-0" aria-hidden />
            <span className={cn("text-sm font-semibold", !active && "sr-only")}>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
