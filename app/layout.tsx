import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Expirion | Gestão documental e vencimentos", template: "%s | Expirion" },
  description: "Centralize documentos, acompanhe vencimentos e organize as renovações da sua empresa.",
  icons: { icon: "/brand/expirion-icon.png", apple: "/brand/expirion-icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
