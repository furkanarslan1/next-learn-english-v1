import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist_Mono, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";

// Display: headwords, headings and numbers. Its optical size and width axes
// let big words on the cards feel set by hand rather than scaled up.
const display = Bricolage_Grotesque({
  variable: "--font-display-face",
  subsets: ["latin", "latin-ext"],
  axes: ["opsz", "wdth"],
});

// Interface and reading text.
const sans = Instrument_Sans({
  variable: "--font-sans-face",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "İngilizce Öğren",
  description: "Aralıklı tekrar ile İngilizce kelime ve gramer çalış.",
  applicationName: "İngilizce Öğren",
  appleWebApp: { capable: true, title: "İngilizce", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover", // use the full screen on phones with a notch
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f3ee" },
    { media: "(prefers-color-scheme: dark)", color: "#141311" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      className={`${display.variable} ${sans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>{children}
        <PwaRegister />
      </body>
    </html>
  );
}
