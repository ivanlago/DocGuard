import Link from "next/link";
import { PublicHeader } from "../public/header";

export const metadata = {
  title: "Política de Privacidade",
  description: "Como o Expirion trata dados pessoais, quais fornecedores utiliza e quais são os direitos do titular.",
};

export default function PrivacyPage() {
  return <>
    <PublicHeader />
    <main className="wrap section legal-page">
      <h1>Política de Privacidade</h1>
      <p><strong>Última atualização:</strong> 20 de dezembro de 2026.</p>
      <p>
        O Expirion é operado pela ISL Desenvolvimento e Tecnologia (ISL Digital), CNPJ [PREENCHER: CNPJ],
        com sede em [PREENCHER: endereço completo da sede]. Esta política explica, conforme a Lei Geral de
        Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD), quais dados pessoais tratamos no site e no
        serviço, para quê, com quem eles são compartilhados e quais são os seus direitos. Ela deve ser lida
        junto com os <Link href="/termos">Termos de Uso</Link>.
      </p>

      <h2>1. Quem é responsável pelo tratamento</h2>
      <p>
        A ISL Digital é a <strong>controladora</strong> dos dados de conta, acesso, cobrança, suporte e
        segurança do Expirion. Já os registros que uma organização cliente insere no seu ambiente — por
        exemplo, documentos, responsáveis, contrapartes, produtos e lotes — são tratados pela ISL Digital
        como <strong>operadora</strong>, seguindo as instruções dessa organização, que é a controladora
        desses dados e decide o que incluir, quem pode acessá-los e por quanto tempo mantê-los.
      </p>
      <p>
        Encarregado pelo tratamento de dados pessoais (DPO): [PREENCHER: nome do encarregado] — canal de
        contato: [PREENCHER: e-mail do encarregado]. Enquanto esse canal não é publicado, pedidos sobre
        privacidade podem ser enviados para{" "}
        <a href="mailto:contato@expirion.cloud?subject=Privacidade%20no%20Expirion">contato@expirion.cloud</a>.
      </p>

      <h2>2. Dados que tratamos e para quê</h2>
      <ul>
        <li>
          <strong>Conta e acesso.</strong> Nome (quando informado), e-mail, identificador da conta, data de
          verificação do e-mail e registros de acesso. Usamos esses dados para criar e manter sua conta,
          autenticar você, enviar links e códigos de acesso e proteger o serviço. Se você definir uma
          senha, guardamos apenas uma representação protegida dela, nunca a senha em texto legível. Se você
          ativar a verificação em duas etapas (MFA), o segredo do autenticador é guardado de forma cifrada
          e os códigos de recuperação apenas como resumos (hashes). Se você cadastrar uma passkey, guardamos
          a chave pública correspondente — a chave privada e a sua biometria nunca saem do seu dispositivo.
        </li>
        <li>
          <strong>Login por provedor externo.</strong> Quando você escolhe entrar ou vincular um provedor
          disponível (Google, Microsoft ou Facebook, conforme habilitados no serviço), recebemos os dados
          autorizados nesse fluxo, como o identificador da sua conta no provedor, nome e, quando o provedor
          o compartilha de forma verificada, o e-mail. Usamos esses dados somente para identificar ou
          vincular a sua conta no Expirion. Não recebemos a sua senha do provedor.
        </li>
        <li>
          <strong>Organização e equipe.</strong> Nome da organização, país, fuso horário, moeda e idioma,
          membros e seus papéis (proprietário, administrador, editor e visualizador), convites enviados
          (e-mail convidado, papel e validade de 7 dias; guardamos apenas o resumo do token do convite) e
          registros de auditoria das ações realizadas no ambiente.
        </li>
        <li>
          <strong>Registros inseridos pela organização.</strong> Documentos e seus dados (título, emissor,
          número, datas de emissão e vencimento, responsável), entidades e contrapartes, contratos,
          solicitações de documentos, produtos e lotes monitorados, arquivos e imagens enviados (por
          exemplo, fotos de rótulos) e leituras assistidas desses arquivos. Esses registros podem conter
          dados pessoais de terceiros indicados pela organização; cabe a ela ter base legal para incluí-los
          e informar essas pessoas, quando aplicável.
        </li>
        <li>
          <strong>Alertas e mensagens transacionais.</strong> E-mails de acesso (link ou código), convites
          de equipe e alertas de vencimento de documentos e lotes, conforme as configurações da organização
          e os responsáveis definidos nela. São mensagens necessárias ao funcionamento do serviço, não
          publicidade. Registramos o envio (ou a falha) dos alertas para evitar duplicidades e investigar
          problemas.
        </li>
        <li>
          <strong>Cobrança.</strong> Plano contratado, moeda, status e período da assinatura, identificadores
          de cliente e de assinatura no provedor de pagamentos e eventos de fatura (pagamento confirmado ou
          falho). <strong>Os dados do seu cartão nunca passam pelo Expirion e não são armazenados por nós</strong>:
          eles são inseridos diretamente nas páginas da Stripe (Checkout e portal de cobrança), que trata
          esses dados conforme a política dela.
        </li>
        <li>
          <strong>Sessão, segurança e registros técnicos.</strong> Cookies estritamente necessários (veja a
          seção 6), registros técnicos de funcionamento e de falhas e controles de limite de envio de
          e-mails de acesso, usados para manter sua sessão, prevenir abuso e fraude e investigar incidentes.
        </li>
      </ul>
      <p>
        Não vendemos dados pessoais e não os usamos para publicidade direcionada. Não solicitamos dados
        pessoais sensíveis para o uso do Expirion; se a organização inserir esse tipo de dado nos registros
        dela, ela é responsável por ter uma base legal adequada para isso.
      </p>

      <h2>3. Bases legais (LGPD)</h2>
      <ul>
        <li>
          <strong>Execução de contrato e procedimentos preliminares</strong> (art. 7º, V): criar a conta,
          prestar o serviço, enviar alertas e convites, processar a assinatura e dar suporte.
        </li>
        <li>
          <strong>Cumprimento de obrigação legal ou regulatória</strong> (art. 7º, II): manter registros
          fiscais, contábeis e demais registros exigidos por lei.
        </li>
        <li>
          <strong>Legítimo interesse</strong> (art. 7º, IX): segurança da conta e da plataforma, prevenção de
          fraude e abuso, registros de auditoria e melhoria da confiabilidade do serviço, sempre com
          avaliação de impacto sobre os seus direitos.
        </li>
        <li>
          <strong>Consentimento</strong> (art. 7º, I), quando aplicável — por exemplo, ao autorizar o login
          por um provedor externo ou ao solicitar a leitura assistida de um rótulo. Você pode revogar o
          vínculo com o provedor a qualquer momento; a revogação não afeta os tratamentos já realizados.
        </li>
      </ul>
      <p>
        Para os dados inseridos pela organização cliente, as bases legais são definidas por ela, na condição
        de controladora; a ISL Digital trata esses dados apenas para prestar o serviço contratado.
      </p>

      <h2>4. Fornecedores (subprocessadores) e compartilhamento</h2>
      <p>
        Compartilhamos dados apenas com os fornecedores necessários à operação do Expirion, cada um tratando
        os dados para a finalidade indicada e conforme os termos e a política de privacidade dele:
      </p>
      <ul>
        <li><strong>Vercel</strong> — hospedagem da aplicação e registros técnicos de funcionamento.</li>
        <li><strong>Neon</strong> — banco de dados, onde ficam contas, organizações, registros e arquivos enviados.</li>
        <li>
          <strong>Resend</strong> — envio dos e-mails transacionais: links e códigos de acesso, convites de
          equipe e alertas de vencimento.
        </li>
        <li>
          <strong>Stripe</strong> — checkout, portal de cobrança, processamento de pagamentos, faturas e
          gestão da assinatura. É a Stripe quem recebe e guarda os dados do meio de pagamento.
        </li>
        <li>
          <strong>Google, Microsoft e Facebook</strong> — somente quando você usa o login pelo provedor
          correspondente, nos termos da seção 2.
        </li>
        <li>
          <strong>OpenAI</strong> — somente quando um membro da organização solicita a leitura assistida de
          uma imagem de rótulo e esse recurso está habilitado: a imagem é enviada à OpenAI para extrair os
          campos visíveis (produto, fabricante, lote, datas e código de barras), com instrução de não
          armazenamento da solicitação. O resultado é uma sugestão que precisa ser conferida antes de ser
          gravada no cadastro.
        </li>
      </ul>
      <p>
        Se a organização configurar um destino próprio para receber avisos de vencimento (webhook), os dados
        do alerta são enviados ao endereço indicado por ela, sob responsabilidade dela. Também podemos
        compartilhar dados quando exigido por lei, ordem judicial ou autoridade competente, e em uma eventual
        reorganização societária, sempre com aviso quando a lei o exigir.
      </p>

      <h2>5. Transferência internacional</h2>
      <p>
        Alguns dos fornecedores acima operam infraestrutura fora do Brasil, de modo que o tratamento pode
        envolver transferência internacional de dados pessoais. Nesses casos, buscamos fornecedores que
        assumam compromissos de proteção compatíveis com a LGPD e adotamos as garantias previstas no art. 33
        da LGPD, como as necessárias à execução do contrato com você. [PREENCHER: confirmar, após revisão
        jurídica, o mecanismo de transferência aplicável a cada fornecedor.]
      </p>

      <h2>6. Cookies</h2>
      <p>
        Usamos somente cookies estritamente necessários: o cookie de sessão que mantém você autenticado
        (sessões de até 7 dias), cookies temporários de segurança dos fluxos de login por provedor, código
        por e-mail, passkey e vínculo de conta. <strong>Não usamos cookies de analytics, publicidade ou
        rastreamento entre sites</strong> na versão atual do Expirion. Como esses cookies são indispensáveis
        ao acesso, bloqueá-los no navegador pode impedir o login.
      </p>

      <h2>7. Retenção</h2>
      <ul>
        <li>
          <strong>Conta e organização:</strong> enquanto a conta ou a organização estiver ativa. Encerrar ou
          cancelar a assinatura não apaga os dados: sem assinatura vigente, o ambiente pode ficar em modo
          somente leitura, com os dados preservados, até que a exclusão seja solicitada (veja{" "}
          <Link href="/exclusao-de-dados">Exclusão de dados</Link>).
        </li>
        <li>
          <strong>Itens temporários:</strong> links de acesso expiram em 15 minutos e são de uso único;
          códigos de acesso, desafios de passkey e convites de equipe expiram nos prazos indicados em cada
          fluxo (convites, em 7 dias) e são descartados ou invalidados após o uso ou o vencimento.
        </li>
        <li>
          <strong>Registros mantidos por obrigação ou defesa de direitos:</strong> dados de cobrança e
          registros fiscais e contábeis são mantidos pelos prazos exigidos pela legislação aplicável;
          registros de segurança e auditoria, pelo tempo necessário à investigação de incidentes e ao
          exercício regular de direitos.
        </li>
        <li>
          <strong>Cópias de segurança (backups):</strong> dados excluídos podem permanecer em backups até
          serem sobrescritos no ciclo normal de retenção dos backups. [PREENCHER: prazo do ciclo de backups.]
        </li>
      </ul>

      <h2>8. Seus direitos como titular</h2>
      <p>Nos termos do art. 18 da LGPD, você pode solicitar, a qualquer momento:</p>
      <ul>
        <li>confirmação da existência de tratamento e acesso aos seus dados;</li>
        <li>correção de dados incompletos, inexatos ou desatualizados;</li>
        <li>anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade com a LGPD;</li>
        <li>portabilidade dos dados, observados os segredos comercial e industrial e a regulamentação da ANPD;</li>
        <li>eliminação dos dados tratados com o seu consentimento, ressalvadas as hipóteses de conservação previstas em lei;</li>
        <li>informação sobre as entidades com as quais compartilhamos seus dados;</li>
        <li>informação sobre a possibilidade de não fornecer consentimento e as consequências disso;</li>
        <li>revogação do consentimento, quando essa for a base do tratamento;</li>
        <li>oposição a tratamento realizado com base em outra hipótese legal, em caso de descumprimento da LGPD; e</li>
        <li>revisão de decisões tomadas unicamente com base em tratamento automatizado que afetem seus interesses. O Expirion não toma decisões desse tipo sobre você: a leitura assistida de rótulos apenas sugere campos para conferência humana.</li>
      </ul>
      <p>
        Para exercer esses direitos, escreva para{" "}
        <a href="mailto:contato@expirion.cloud?subject=Privacidade%20no%20Expirion">contato@expirion.cloud</a>.
        Podemos confirmar a sua identidade antes de atender ao pedido, para proteger a sua conta. Para dados
        inseridos pela sua organização, o pedido pode precisar ser tratado pelo responsável por essa
        organização, na condição de controladora; nesse caso, orientaremos você e apoiaremos a organização no
        atendimento. Você também pode peticionar à Autoridade Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>9. Segurança</h2>
      <p>
        Adotamos medidas técnicas e administrativas para proteger os dados, como controle de acesso por
        papéis dentro de cada organização, isolamento entre organizações, senhas guardadas apenas como
        representação protegida, segredo de MFA cifrado, tokens de convite guardados como resumo e limitação
        de tentativas de acesso. Nenhum sistema é totalmente imune a incidentes; se ocorrer um incidente de
        segurança com risco ou dano relevante, comunicaremos os afetados e a ANPD conforme a LGPD.
      </p>

      <h2>10. Público do serviço</h2>
      <p>
        O Expirion é um serviço voltado a empresas e profissionais e não é dirigido a crianças e adolescentes.
        Se identificarmos dados de menores tratados sem a base adequada, adotaremos as providências cabíveis.
      </p>

      <h2>11. Alterações desta política</h2>
      <p>
        Podemos atualizar esta política para refletir mudanças no serviço, nos fornecedores ou na legislação.
        Alterações relevantes serão comunicadas por e-mail ou aviso no serviço, com a nova data de atualização
        indicada no topo desta página. O uso continuado do Expirion após a vigência da nova versão significa
        ciência das alterações, sem prejuízo dos direitos que a lei garante a você.
      </p>

      <h2>12. Contato</h2>
      <p>
        Dúvidas ou pedidos sobre privacidade:{" "}
        <a href="mailto:contato@expirion.cloud?subject=Privacidade%20no%20Expirion">contato@expirion.cloud</a>.
        Veja também <Link href="/exclusao-de-dados">como solicitar a exclusão de dados</Link> e os{" "}
        <Link href="/termos">Termos de Uso</Link>.
      </p>
    </main>
  </>;
}
