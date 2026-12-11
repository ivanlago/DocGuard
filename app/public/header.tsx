import Image from "next/image";
import Link from "next/link";

export function PublicHeader() {
  return <header className="site-header"><nav className="wrap nav" aria-label="Navegação principal">
    <Link href="/" aria-label="DocGuard"><Image src="/brand/logo-dark.svg" width={150} height={42} alt="DocGuard" /></Link>
    <div className="nav-links"><Link href="/#recursos">Recursos</Link><Link href="/#como-funciona">Como funciona</Link><Link href="/#segmentos">Segmentos</Link><Link href="/#faq">FAQ</Link></div>
    <div className="public-nav-actions">
      <Link className="public-nav-link" href="/precos">Planos</Link>
      <Link className="public-nav-link" href="/login">Entrar</Link>
      <Link className="button" href="/cadastro">Criar conta</Link>
    </div>
  </nav></header>;
}
