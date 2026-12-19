import type { Metadata } from "next";
import { Amiri, IBM_Plex_Sans_Arabic } from "next/font/google";
import "./oud.css";

const amiri = Amiri({ variable: "--font-amiri", subsets: ["arabic"], weight: ["400", "700"] });
// The Arabic interface face. Arabic subset only, no metric-matched fallback: Latin text keeps Geist.
// Not preloaded: it downloads only when Arabic text is on screen.
const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  adjustFontFallback: false,
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "Oud", template: "%s · Oud" },
  description: "Learn the oud by sight and by ear: neck map, maqamat, play-along lessons, rhythms.",
  robots: { index: false, follow: false },
};

// The oud app paints its own room inside the portfolio's <body>; its tokens are scoped to .oud-root.
export default function OudLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${amiri.variable} ${plexArabic.variable} oud-root flex-1`}>{children}</div>;
}
