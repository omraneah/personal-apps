import type { Metadata } from "next";
import { Amiri } from "next/font/google";
import "./oud.css";

const amiri = Amiri({ variable: "--font-amiri", subsets: ["arabic"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: { default: "Oud", template: "%s · Oud" },
  description: "Learn the oud by sight and by ear: neck map, maqamat, play-along lessons, rhythms.",
  robots: { index: false, follow: false },
};

// The oud app paints its own room inside the portfolio's <body>; its tokens are scoped to .oud-root.
export default function OudLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${amiri.variable} oud-root flex-1`}>{children}</div>;
}
