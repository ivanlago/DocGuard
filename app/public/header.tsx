import Link from "next/link";
import { Brand } from "./brand";

export function PublicHeader() {
  return <header className="site-header"><nav className="wrap nav" aria-label="Navegação principal">
    <Brand href="/" />
    <div className="nav-links"><Link href="/#recursos">Recursos</Link><Link href="/#como-funciona">Como funciona</Link><Link href="/#segmentos">Segmentos</Link><Link href="/#faq">FAQ</Link></div>
    <div className="public-nav-actions">
      <Link className="public-nav-link" href="/precos">Planos</Link>
      <Link className="public-nav-link" href="/login">Entrar</Link>
      <Link className="button" href="/cadastro">Criar conta</Link>
    </div>
  </nav></header>;
}
