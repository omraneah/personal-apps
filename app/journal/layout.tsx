import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Kalam, Newsreader } from "next/font/google";
import { getPreferences } from "./_lib/entries";
import { getCurrentUser } from "./_lib/session";
import { DEFAULT_FONT, DEFAULT_THEME } from "./_lib/themes";
import "./journal.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], preload: false });
const kalam = Kalam({ variable: "--font-kalam", subsets: ["latin"], weight: ["400", "700"], preload: false });

export const metadata: Metadata = {
  title: { default: "Journal", template: "%s · Journal" },
  description: "A quiet place to write.",
  robots: { index: false, follow: false },
};

// The journal paints its own room inside the portfolio's <body>. Theme tokens are
// scoped to #journal-root, so nothing leaks into the other apps.
export default async function JournalLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const prefs = user ? await getPreferences(user.id) : { theme: DEFAULT_THEME, font: DEFAULT_FONT };

  return (
    <div
      id="journal-root"
      data-theme={prefs.theme}
      data-font={prefs.font}
      className={`${inter.variable} ${newsreader.variable} ${jetbrains.variable} ${kalam.variable} journal-root flex-1`}
    >
      {children}
    </div>
  );
}
