import Link from "next/link";
import { PublicHeader } from "../public/header";

export const metadata = { title: "Política de Privacidade" };

export default function PrivacyPage() {
  return <>
    <PublicHeader />
    <main className="wrap section legal-page">
      <h1>Política de Privacidade</h1>
      <p>O Expirion é operado pela ISL Desenvolvimento e Tecnologia (ISL Digital). Esta política explica como usamos dados pessoais no site e no serviço.</p>

      <h2>Dados que usamos</h2>
      <ul>
        <li><strong>Conta e acesso.</strong> Usamos seu e-mail, nome quando informado, identificadores da conta e registros de acesso para criar sua conta, autenticar você e proteger o serviço. Se você definir uma senha, armazenamos sua representação protegida, sem guardar a senha em texto legível.</li>
        <li><strong>Login por provedor.</strong> Quando você escolhe um provedor de login disponível, recebemos os dados autorizados no fluxo, como identificador da conta, nome e e-mail. No caso do Facebook, esses dados são usados para identificar ou vincular sua conta no Expirion.</li>
        <li><strong>Área da empresa.</strong> Processamos os dados inseridos pela sua organização para gerir permissões, acompanhar vencimentos e registrar atividades. A organização decide quais registros inclui e quem pode consultá-los.</li>
        <li><strong>Sessão e segurança.</strong> Usamos cookies necessários à autenticação e à proteção da sessão, além de registros técnicos para investigar falhas e limitar abuso.</li>
      </ul>

      <h2>Fornecedores e armazenamento</h2>
      <p>Usamos a Vercel para hospedagem, o Neon para o banco de dados e o Resend para enviar mensagens de acesso. O provedor de login que você escolher também trata dados conforme sua própria política. A infraestrutura desses fornecedores pode envolver tratamento fora do Brasil.</p>

      <h2>Retenção e direitos</h2>
      <p>Mantemos dados pelo tempo necessário à prestação do serviço, à segurança e ao cumprimento de obrigações aplicáveis. Você pode pedir confirmação do tratamento, acesso, correção ou exclusão, conforme o caso. Para dados inseridos pela sua organização, o pedido pode precisar ser tratado pelo responsável por essa organização.</p>
      <p>Para exercer seus direitos ou tirar dúvidas, escreva para <a href="mailto:contato@isl.digital?subject=Privacidade%20no%20Expirion">contato@isl.digital</a>. Veja também <Link href="/exclusao-de-dados">como solicitar a exclusão de dados</Link>.</p>
    </main>
  </>;
}
