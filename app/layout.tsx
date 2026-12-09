import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "DocGuard | Gestão documental e vencimentos", template: "%s | DocGuard" },
  description: "Centralize documentos, acompanhe vencimentos e organize as renovações da sua empresa.",
  icons: { icon: "/brand/icon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
