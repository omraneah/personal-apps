import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Kalam, Newsreader } from "next/font/google";
import { getPreferences } from "@/lib/entries";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_FONT, DEFAULT_THEME } from "@/lib/themes";
import "./globals.css";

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

export const viewport: Viewport = {
  themeColor: "#131211",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const prefs = user ? await getPreferences(user.id) : { theme: DEFAULT_THEME, font: DEFAULT_FONT };

  return (
    <html
      lang="en"
      data-theme={prefs.theme}
      data-font={prefs.font}
      className={`${inter.variable} ${newsreader.variable} ${jetbrains.variable} ${kalam.variable} h-full`}
    >
      <body className="h-full">{children}</body>
    </html>
  );
}
