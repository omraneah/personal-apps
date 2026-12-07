// Theme and font catalogue. Colors live in app/globals.css under [data-theme="…"];
// this file only lists what exists so the UI and validation share one source.

export const THEMES = [
  { id: "ink", label: "Ink", scheme: "dark" },
  { id: "midnight", label: "Midnight", scheme: "dark" },
  { id: "forest", label: "Forest", scheme: "dark" },
  { id: "plum", label: "Plum", scheme: "dark" },
  { id: "paper", label: "Paper", scheme: "light" },
  { id: "linen", label: "Linen", scheme: "light" },
  { id: "blush", label: "Blush", scheme: "light" },
] as const;

export const FONTS = [
  { id: "serif", label: "Serif", sample: "Newsreader" },
  { id: "sans", label: "Sans", sample: "Inter" },
  { id: "mono", label: "Mono", sample: "JetBrains Mono" },
  { id: "hand", label: "Hand", sample: "Kalam" },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"];
export type FontId = (typeof FONTS)[number]["id"];

export const DEFAULT_THEME: ThemeId = "ink";
export const DEFAULT_FONT: FontId = "serif";

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}

export function isFontId(value: unknown): value is FontId {
  return FONTS.some((f) => f.id === value);
}

export function themeScheme(id: ThemeId): "dark" | "light" {
  return THEMES.find((t) => t.id === id)?.scheme ?? "dark";
}
