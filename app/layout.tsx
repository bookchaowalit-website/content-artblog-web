import type { Metadata } from "next";
import { DM_Serif_Display, Noto_Sans_Thai, Noto_Serif_Thai } from "next/font/google";
import { SITE } from "@/components/art-views";
import { SOCIAL_CARD } from "@/lib/share";
import "./globals.css";

// Artist's studio type (DESIGN.md): DM Serif Display sets Latin headings and Noto Serif Thai sets Thai headings;
// Noto Sans Thai sets body text in both scripts. --font-thai comes first in the body stack, so Thai never falls back to a system font.
const display = DM_Serif_Display({ variable: "--font-display", weight: "400", subsets: ["latin"], display: "swap" });
const serifThai = Noto_Serif_Thai({ variable: "--font-serif-thai", weight: ["600"], subsets: ["thai", "latin"], display: "swap" });
const thai = Noto_Sans_Thai({ variable: "--font-thai", subsets: ["thai", "latin"], display: "swap" });

const title = "Creative Arts Knowledge — สมุดโน้ตศิลปะ";
const description = "คำจำกัดความ เทคนิค และโน้ตสั้น ๆ เรื่องศิลปะ การออกแบบ และการถ่ายภาพ";

export const metadata: Metadata = {
  title: { default: title, template: "%s — Creative Arts Knowledge" },
  description,
  metadataBase: new URL(SITE),
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "th_TH", url: SITE, title, description, siteName: "Creative Arts Knowledge", ...SOCIAL_CARD.openGraph },
  twitter: SOCIAL_CARD.twitter,
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // Font variables sit on <html>: the Reader shell tokens live on :root and read them from there.
  return <html lang="th" className={`${display.variable} ${serifThai.variable} ${thai.variable}`}><body>{children}</body></html>;
}
