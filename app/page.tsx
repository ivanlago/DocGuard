import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bell, CalendarCheck, CircleDot, CirclePlay, Files, Layers3, ShieldCheck, Users } from "lucide-react";
import { PublicHeader } from "./public/header";

const features = [
  { icon: Files, title: "Documentos centralizados", text: "Reúna licenças, certificados e contratos em um inventário que sua equipe pode consultar." },
  { icon: Bell, title: "Prazos visíveis", text: "Identifique o que vence hoje, o que está próximo do vencimento e o que precisa de revisão." },
  { icon: CalendarCheck, title: "Renovações organizadas", text: "Acompanhe os próximos vencimentos e priorize o trabalho da equipe." },
];

const highlights = [
  { icon: Bell, title: "Alertas de vencimento" },
  { icon: Layers3, title: "Gestão centralizada" },
  { icon: Users, title: "Multiempresa e equipes" },
  { icon: ShieldCheck, title: "Segurança empresarial" },
];

export default function Home() {
  return <>
    <PublicHeader />
    <main>
      <section className="hero">
        <div className="hero-art">
          <Image src="/images/expirion-hero.webp" fill sizes="(max-width: 767px) 100vw, 58vw" alt="" preload />
        </div>
        <div className="wrap hero-grid">
          <p className="eyebrow"><CircleDot size={19} aria-hidden="true" /> Gestão inteligente de validades e prazos</p>
          <h1>Tudo que vence. <span>Sempre sob controle.</span></h1>
          <p className="lead">Acompanhe vencimentos de documentos, contratos, certificações, produtos e lotes. Organize prazos e registre as providências da sua equipe.</p>
          <div className="hero-actions">
            <Link className="button" href="/precos">Conhecer planos <ArrowRight size={20} aria-hidden="true" /></Link>
            <Link className="hero-demo" href="/demo"><CirclePlay size={26} aria-hidden="true" /> Ver demonstração</Link>
          </div>
          <ul className="hero-highlights">
            {highlights.map(({ icon: Icon, title }) => <li key={title}>
              <Icon size={36} aria-hidden="true" />
              <span>{title}</span>
            </li>)}
          </ul>
        </div>
      </section>
      <section className="wrap section" id="recursos"><h2>Documentos e prazos em um só lugar</h2>
        <p className="muted">Organize a rotina que hoje fica espalhada entre planilhas, pastas e e-mails.</p>
        <div className="cards">{features.map(({ icon: Icon, title, text }) => <article className="card feature" key={title}><Icon size={24} /><h3>{title}</h3><p className="muted">{text}</p></article>)}</div>
      </section>
      <section className="section strip" id="como-funciona"><div className="wrap"><h2>Como funciona</h2><ol className="steps"><li>Cadastre os documentos.</li><li>Confirme as informações e datas.</li><li>Acompanhe os prazos no painel.</li></ol></div></section>
      <section className="wrap section" id="segmentos"><h2>Para equipes que lidam com vencimentos</h2><ul className="segments">{["Clínicas","Construção","Contabilidade","Segurança","Logística","Condomínios"].map((segment) => <li key={segment}>{segment}</li>)}</ul></section>
      <section className="wrap section faq" id="faq"><h2>Perguntas frequentes</h2>
      <details><summary>Posso usar meus próprios documentos na demonstração?</summary><p>A demonstração usa exemplos fictícios e não aceita arquivos reais.</p></details>
      <details><summary>Como o painel define um vencimento próximo?</summary><p>Na demonstração, o painel considera os próximos 30 dias, incluindo os documentos que vencem hoje.</p></details></section>
      <section className="strip section"><div className="wrap"><h2>Comece a organizar os documentos da sua empresa</h2><Link className="button" href="/cadastro">Criar conta <ArrowRight size={18} /></Link></div></section>
    </main>
    <footer className="wrap footer">
      <span>Expirion · ISL Digital</span>
      <nav aria-label="Privacidade e dados">
        <Link href="/privacidade">Política de Privacidade</Link>
        <Link href="/exclusao-de-dados">Exclusão de dados</Link>
      </nav>
    </footer>
  </>;
}
