import type { Metadata } from "next";
import "./globals.css";
import { landingCopy } from "./public/landing-copy";

export const metadata: Metadata = {
  metadataBase: new URL("https://expirion.cloud"),
  title: { default: landingCopy.meta.title, template: "%s | Expirion" },
  description: landingCopy.meta.description,
  icons: { icon: "/brand/expirion-icon.png", apple: "/brand/expirion-icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
