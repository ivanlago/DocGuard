import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Expirion | Gestão de validades e prazos", template: "%s | Expirion" },
  description: "Acompanhe a validade de documentos, contratos, certificações, produtos e lotes.",
  icons: { icon: "/brand/expirion-icon.png", apple: "/brand/expirion-icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
