import Link from "next/link";
import { PublicHeader } from "../public/header";

export const metadata = {
  title: "Exclusão de dados",
  description: "Como solicitar a exclusão da sua conta ou da sua organização no Expirion, o que é apagado, o que é mantido e em quais prazos respondemos.",
};

export default function DataDeletionPage() {
  return <>
    <PublicHeader />
    <main className="wrap section legal-page">
      <h1>Exclusão de dados do Expirion</h1>
      <p><strong>Última atualização:</strong> 20 de dezembro de 2026.</p>
      <p>
        Você pode solicitar a exclusão da sua <strong>conta pessoal</strong>, da sua{" "}
        <strong>organização</strong> ou apenas dos dados associados a um <strong>login por provedor externo</strong>{" "}
        (Google, Microsoft ou Facebook). Cancelar a assinatura, por si só, não exclui dados: sem assinatura
        vigente, o ambiente fica em somente leitura e os registros continuam salvos até que a exclusão seja
        solicitada. Esta página explica a diferença entre os pedidos, como fazê-los e o que acontece depois.
      </p>

      <h2>Conta pessoal × organização</h2>
      <ul>
        <li>
          <strong>Excluir a conta pessoal</strong> apaga o seu acesso ao Expirion e os dados ligados à sua
          conta (veja abaixo). Se você participa de organizações de outras pessoas ou empresas, excluir a sua
          conta encerra o seu acesso a elas, mas <strong>não apaga os registros dessas organizações</strong>,
          que continuam responsáveis pelo próprio ambiente.
        </li>
        <li>
          <strong>Excluir a organização</strong> apaga o ambiente inteiro: documentos, contratos, produtos,
          lotes, arquivos, convites e demais registros daquela organização, encerrando o acesso de todos os
          membros. Esse pedido só pode ser feito pelo <strong>proprietário</strong> da organização ou por
          representante com poderes para tanto. Se você é membro e quer apagar registros da sua empresa, fale
          com o proprietário ou administrador dela.
        </li>
        <li>
          Se você é o <strong>único proprietário</strong> de uma organização e quer excluir só a sua conta,
          antes transfira a propriedade para outro membro ou solicite também a exclusão da organização —
          caso contrário, ela ficaria sem responsável pela assinatura e pelos dados.
        </li>
        <li>
          <strong>Desvincular um login externo</strong> (Google, Microsoft ou Facebook) remove apenas esse meio
          de acesso e os dados recebidos do provedor para o vínculo, mantendo a conta e os demais acessos.
          Revogar a autorização nas configurações do provedor interrompe o vínculo futuro, mas não apaga os
          dados já recebidos pelo Expirion; para apagá-los, use o procedimento abaixo.
        </li>
      </ul>

      <h2>Como solicitar</h2>
      <ol>
        <li>
          Escreva para{" "}
          <a href="mailto:contato@expirion.cloud?subject=Exclus%C3%A3o%20de%20dados%20do%20Expirion">contato@expirion.cloud</a>{" "}
          com o assunto <strong>Exclusão de dados do Expirion</strong>, de preferência a partir do e-mail da
          sua conta.
        </li>
        <li>
          Informe o e-mail usado no Expirion e o que você quer excluir: a conta pessoal, uma organização
          (informe o nome dela) ou somente o vínculo com um provedor de login. Nunca envie sua senha, códigos
          de acesso, códigos de recuperação ou o segredo da verificação em duas etapas.
        </li>
        <li>
          Antes de excluir uma organização, exporte ou copie os registros de que precisar (relatórios em CSV
          estão disponíveis nas telas correspondentes) e, se houver assinatura ativa, cancele-a no portal de
          cobrança pelo painel — a exclusão dos dados não substitui o cancelamento da cobrança, e podemos
          pedir que ele seja feito antes de concluir a exclusão da organização.
        </li>
        <li>
          Responderemos pelo mesmo canal e poderemos confirmar a sua identidade e, no caso de organização, os
          seus poderes de representação, antes de processar o pedido. Isso protege a sua conta contra pedidos
          feitos por terceiros.
        </li>
      </ol>

      <h2>Prazos de resposta</h2>
      <ul>
        <li>Confirmamos o recebimento do pedido em até <strong>5 dias úteis</strong>.</li>
        <li>
          Concluímos a exclusão, ou respondemos de forma fundamentada se algo precisar ser mantido ou se o
          pedido não puder ser atendido, em até <strong>15 dias corridos</strong> a partir da confirmação da
          identidade e das informações necessárias. Pedidos complexos ou que dependam de terceiros podem
          exigir prazo maior; nesse caso, avisaremos o motivo e a nova previsão dentro do prazo inicial.
        </li>
      </ul>

      <h2>O que é apagado</h2>
      <ul>
        <li>
          <strong>Conta pessoal:</strong> nome e e-mail do perfil, senha (representação protegida), segredo e
          códigos de recuperação da verificação em duas etapas, passkeys cadastradas, sessões ativas, vínculos
          com provedores de login e suas participações (memberships) nas organizações. Registros de auditoria
          que apontam para a sua conta são apagados ou anonimizados, conforme o caso.
        </li>
        <li>
          <strong>Organização:</strong> os dados do ambiente — documentos, categorias, entidades, contratos,
          solicitações, produtos, lotes, ações e arquivos enviados, leituras assistidas de rótulos, convites
          de equipe, configurações de alertas, histórico de avisos enviados e registros de auditoria da
          organização — além do encerramento do acesso de todos os membros àquele ambiente. As contas pessoais
          dos membros não são apagadas por esse pedido.
        </li>
        <li>
          <strong>Vínculo com provedor de login:</strong> o identificador e os dados recebidos daquele provedor
          para identificar ou vincular a sua conta.
        </li>
      </ul>
      <p>A exclusão é definitiva e não pode ser desfeita depois de concluída.</p>

      <h2>O que pode ser mantido, e por quê</h2>
      <ul>
        <li>
          <strong>Registros de cobrança, fiscais e contábeis</strong> (por exemplo, faturas e histórico da
          assinatura), pelos prazos exigidos pela legislação aplicável. A Stripe, como processadora de
          pagamentos, mantém os registros dela conforme a política e as obrigações legais dela; dados do meio
          de pagamento nunca passaram pelo Expirion.
        </li>
        <li>
          <strong>Registros de segurança</strong> necessários para investigar incidentes, prevenir fraude e
          abuso e exercer direitos em processos administrativos ou judiciais, pelo tempo necessário a essas
          finalidades.
        </li>
        <li>
          <strong>Cópias de segurança (backups)</strong>, até serem sobrescritas no ciclo normal de retenção.
          [PREENCHER: prazo do ciclo de backups.] Durante esse período, os dados em backup não são usados
          para nenhuma outra finalidade.
        </li>
        <li>
          <strong>Dados de outras organizações e de outros membros</strong>, que não são afetados pelo seu
          pedido, e dados anonimizados que não permitam identificar você.
        </li>
      </ul>
      <p>
        Se algum registro precisar ser mantido, a nossa resposta ao pedido informará o que foi mantido e o
        motivo, conforme a LGPD. Para outros direitos do titular (acesso, correção, portabilidade etc.), veja a{" "}
        <Link href="/privacidade">Política de Privacidade</Link>.
      </p>

      <p>
        <Link href="/privacidade">Consultar a Política de Privacidade</Link> ·{" "}
        <Link href="/termos">Consultar os Termos de Uso</Link>
      </p>
    </main>
  </>;
}
