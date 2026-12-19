import Link from "next/link";
import { PublicHeader } from "../public/header";

export const metadata = { title: "Exclusão de dados" };

export default function DataDeletionPage() {
  return <>
    <PublicHeader />
    <main className="wrap section legal-page">
      <h1>Exclusão de dados do Expirion</h1>
      <p>Você pode solicitar a exclusão da sua conta e dos dados pessoais associados, inclusive os dados recebidos pelo Expirion se você usou o Login do Facebook.</p>
      <ol>
        <li>Escreva para <a href="mailto:contato@isl.digital?subject=Exclus%C3%A3o%20de%20dados%20do%20Expirion">contato@isl.digital</a> com o assunto <strong>Exclusão de dados do Expirion</strong>.</li>
        <li>Informe o e-mail usado no Expirion e diga se quer excluir a conta ou somente os dados associados ao Login do Facebook. Nunca envie sua senha ou códigos de acesso.</li>
        <li>A ISL Digital responderá pelo mesmo canal e poderá confirmar sua identidade antes de processar o pedido. A resposta informará as providências tomadas e se algum registro precisa ser mantido por obrigação aplicável.</li>
      </ol>
      <p>Se o pedido envolver registros inseridos pela sua organização, fale também com o administrador dela. Excluir a conta pessoal pode encerrar seu acesso à empresa, que continua responsável pelos registros do próprio ambiente.</p>
      <p>Se você revogar a autorização nas configurações do Facebook, o vínculo futuro com o Facebook é interrompido. Para excluir dados já recebidos pelo Expirion, use o procedimento acima.</p>
      <p><Link href="/privacidade">Consultar a Política de Privacidade</Link></p>
    </main>
  </>;
}
