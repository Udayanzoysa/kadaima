import { Geist, Geist_Mono, Inter, Outfit, Plus_Jakarta_Sans } from "next/font/google";

/** Preload the default body font so the catalog's first text can render sooner. */
export const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
  preload: true,
});

/** Marketplace body font (Inter) with clean multilingual readability. */
export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  preload: false,
});

/** Marketplace headings font (Plus Jakarta Sans variable font). */
export const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  preload: false,
});

/** Public quiz headings — preserved for quiz portal routes. */
export const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
  preload: false,
});

export const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
  preload: false,
});

export const coreFontVars = [
  geist.variable,
  inter.variable,
  plusJakarta.variable,
  geistMono.variable,
  outfit.variable,
].join(" ");
