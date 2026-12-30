import type { Metadata } from "next";
import { Manrope, Sora } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const sora = Sora({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-display", display: "swap" });
import { landingCopy } from "./public/landing-copy";

export const metadata: Metadata = {
  metadataBase: new URL("https://expirion.cloud"),
  title: { default: landingCopy.meta.title, template: "%s | Expirion" },
  description: landingCopy.meta.description,
  icons: { icon: "/brand/expirion-icon.png", apple: "/brand/expirion-icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR" className={`${manrope.variable} ${sora.variable}`}><body>{children}</body></html>;
}
