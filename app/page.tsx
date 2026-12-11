import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bell, CalendarCheck, Files, ShieldCheck } from "lucide-react";
import { PublicHeader } from "./public/header";

const features = [
  { icon: Files, title: "Documentos centralizados", text: "Reúna licenças, certificados e contratos em um inventário que sua equipe pode consultar." },
  { icon: Bell, title: "Prazos visíveis", text: "Identifique o que vence hoje, o que está próximo do vencimento e o que precisa de revisão." },
  { icon: CalendarCheck, title: "Renovações organizadas", text: "Acompanhe os próximos vencimentos e priorize o trabalho da equipe." },
];

export default function Home() {
  return <>
    <PublicHeader />
    <main>
      <section className="hero"><div className="wrap hero-grid">
        <div><p className="eyebrow"><ShieldCheck size={17} /> Gestão documental para empresas</p>
        <h1>Nunca mais perca um prazo importante.</h1>
        <p className="lead">Centralize documentos, acompanhe vencimentos e receba alertas antes que uma pendência se transforme em prejuízo.</p>
        <div className="hero-actions">
          <Link className="button" href="/precos">Conhecer planos <ArrowRight size={18} /></Link>
          <Link className="hero-demo" href="/demo">Ver demonstração</Link>
        </div></div>
        <Image className="hero-image" src="/images/hero.webp" width={720} height={480} alt="" priority />
      </div></section>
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
    <footer className="wrap footer">DocGuard · ISL Digital</footer>
  </>;
}
