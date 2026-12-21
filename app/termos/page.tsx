import Link from "next/link";
import { PublicHeader } from "../public/header";

export const metadata = {
  title: "Termos de Uso",
  description: "Condições de uso do Expirion: serviço, conta, planos, trial, cobrança, cancelamento, responsabilidades e limites.",
};

export default function TermsPage() {
  return <>
    <PublicHeader />
    <main className="wrap section legal-page">
      <h1>Termos de Uso do Expirion</h1>
      <p><strong>Última atualização:</strong> 20 de dezembro de 2026.</p>
      <p>
        Estes Termos de Uso regulam o acesso e o uso do Expirion, serviço de acompanhamento de vencimentos
        operado pela ISL Desenvolvimento e Tecnologia (ISL Digital), CNPJ [PREENCHER: CNPJ], com sede em
        [PREENCHER: endereço completo da sede], contato{" "}
        <a href="mailto:contato@expirion.cloud?subject=Termos%20de%20Uso%20do%20Expirion">contato@expirion.cloud</a>.
        Ao criar uma conta, aceitar um convite de equipe ou usar o serviço, você concorda com estes Termos e
        com a <Link href="/privacidade">Política de Privacidade</Link>. Se você usa o Expirion em nome de uma
        empresa ou organização, declara ter poderes para representá-la e vinculá-la a estes Termos; nesse
        caso, “cliente” é essa organização.
      </p>

      <h2>1. O serviço</h2>
      <p>
        O Expirion é uma plataforma multiempresa (SaaS) para cadastrar e acompanhar vencimentos de documentos,
        contratos, produtos e lotes, organizar responsáveis e equipes e receber alertas por e-mail conforme as
        configurações de cada organização. Recursos podem variar conforme o plano contratado e evoluir ao
        longo do tempo.
      </p>
      <p>
        O Expirion é uma ferramenta de organização e lembrete. Ele <strong>não é</strong> consultoria jurídica,
        contábil, regulatória, sanitária ou de qualquer outra natureza, não substitui os sistemas e controles
        oficiais da sua organização e não decide por você o que renovar, descartar, dispensar ou utilizar.
      </p>

      <h2>2. Conta, acesso e equipe</h2>
      <ul>
        <li>
          A conta é pessoal e intransferível. Você é responsável por manter o acesso ao seu e-mail e aos seus
          meios de autenticação (link ou código por e-mail, senha, verificação em duas etapas, passkey ou
          login por provedor externo, conforme disponíveis) e por toda atividade realizada com a sua conta.
          Avise-nos imediatamente se suspeitar de acesso não autorizado.
        </li>
        <li>
          Dentro de cada organização, os membros têm papéis com permissões distintas: proprietário (owner),
          administrador, editor e visualizador. Somente o proprietário gerencia a assinatura e a cobrança,
          transfere a propriedade e exclui a organização. Convites de equipe são enviados ao e-mail indicado,
          valem por 7 dias, só podem ser aceitos por quem controla aquele e-mail e contam no limite de
          membros do plano enquanto estiverem pendentes.
        </li>
        <li>
          O cliente é responsável por gerenciar quem tem acesso ao seu ambiente, atribuir os papéis adequados
          e remover prontamente quem deixar de precisar de acesso.
        </li>
        <li>
          Você deve fornecer informações verdadeiras e mantê-las atualizadas, inclusive um e-mail válido para
          acesso, alertas e comunicações sobre a conta e a cobrança.
        </li>
      </ul>

      <h2>3. Dados do cliente</h2>
      <p>
        Os dados e arquivos que o cliente insere no Expirion continuam sendo do cliente. Você nos concede uma
        licença limitada, não exclusiva e gratuita para hospedar, processar, exibir e transmitir esses dados
        apenas na medida necessária para operar, proteger e dar suporte ao serviço — por exemplo, armazenar os
        registros, gerar alertas, enviar e-mails aos responsáveis e, quando solicitado, enviar uma imagem de
        rótulo para leitura assistida.
      </p>
      <p>
        O cliente é responsável pela exatidão e pela legalidade dos dados inseridos, por ter os direitos e as
        bases legais necessários para incluí-los (inclusive dados pessoais de terceiros) e por conferir datas
        e informações antes de agir com base nelas. Recomendamos manter cópias próprias dos registros
        importantes; relatórios podem ser exportados em CSV nas telas em que esse recurso está disponível.
      </p>

      <h2>4. Planos, limites e período de teste</h2>
      <ul>
        <li>
          <strong>Starter:</strong> R$ 49,90/mês (US$ 12/mês ou € 12/mês) — até 100 documentos e 3 membros.
        </li>
        <li>
          <strong>Pro:</strong> R$ 149,90/mês (US$ 39/mês ou € 39/mês) — até 500 documentos e 10 membros.
        </li>
        <li>
          <strong>Business:</strong> R$ 399,90/mês (US$ 99/mês ou € 99/mês) — até 2.500 documentos e 30 membros.
        </li>
      </ul>
      <p>
        A moeda da assinatura é a escolhida para a organização entre real (BRL), dólar (USD) e euro (EUR),
        conforme disponibilidade no checkout. Condições comerciais diferentes (por exemplo, plano Enterprise)
        valem apenas se acordadas por escrito.
      </p>
      <p>
        Novas organizações começam com <strong>14 dias de teste gratuito, sem necessidade de cartão</strong>,
        com os limites do plano Pro durante o teste. Criar a conta e usar o teste não gera cobrança. Ao fim do
        teste, se nenhuma assinatura for contratada, o ambiente passa a <strong>somente leitura</strong>: os
        dados continuam salvos e consultáveis, mas não é possível criar ou editar registros até a assinatura
        ser ativada. Não apagamos os seus dados pelo simples fim do teste.
      </p>
      <p>
        Se o uso atingir os limites do plano (documentos ou membros, incluindo convites pendentes), pode ser
        necessário arquivar registros, remover membros ou migrar para um plano maior para continuar incluindo
        itens.
      </p>

      <h2>5. Assinatura, cobrança e impostos</h2>
      <ul>
        <li>
          A assinatura é mensal e se renova automaticamente a cada ciclo, até ser cancelada, pelo preço do
          plano e da moeda contratados. A cobrança é processada pela Stripe, nas páginas dela (Checkout e
          portal de cobrança); os dados do meio de pagamento são inseridos diretamente na Stripe e nunca
          passam pelo Expirion.
        </li>
        <li>
          Se você assinar durante o teste gratuito, a primeira cobrança ocorre ao fim do período de teste
          restante, conforme exibido no checkout.
        </li>
        <li>
          Os preços exibidos podem não incluir tributos que, conforme a legislação aplicável ao cliente e ao
          local da contratação, devam ser acrescidos ou recolhidos pelo próprio cliente. [PREENCHER: definir,
          após revisão contábil, o tratamento de tributos e a emissão de nota fiscal para clientes no Brasil
          e no exterior.]
        </li>
        <li>
          Podemos alterar preços e limites de planos para ciclos futuros, com aviso prévio por e-mail ou no
          serviço. A alteração não afeta o ciclo já pago; se você não concordar, pode cancelar antes da
          renovação seguinte.
        </li>
      </ul>

      <h2>6. Cancelamento, reembolso e falha de pagamento</h2>
      <ul>
        <li>
          <strong>Cancelamento:</strong> o proprietário pode cancelar a qualquer momento no portal de cobrança
          acessível pelo painel (“Gerenciar assinatura e faturas”). O cancelamento vale a partir do próximo
          ciclo: o acesso completo continua até o fim do período já pago e, depois disso, o ambiente passa a
          somente leitura, sem apagar os dados. Cancelar a assinatura não exclui a conta nem a organização;
          para isso, veja <Link href="/exclusao-de-dados">Exclusão de dados</Link>.
        </li>
        <li>
          <strong>Reembolso:</strong> como regra, valores de ciclos já iniciados não são reembolsáveis e não
          há reembolso proporcional pelo cancelamento no meio do ciclo. Isso não afasta os direitos garantidos
          pela legislação aplicável — inclusive, quando cabível, o direito de arrependimento do consumidor —
          nem a correção de cobrança indevida ou duplicada, que será estornada pelo mesmo meio de pagamento.
        </li>
        <li>
          <strong>Falha de pagamento:</strong> se uma cobrança falhar, o ambiente permanece em uso normal por
          uma <strong>carência de 7 dias</strong>, com aviso no painel. Persistindo a pendência após a
          carência, o ambiente passa a somente leitura (sem apagar dados) até a regularização pelo portal de
          cobrança.
        </li>
      </ul>

      <h2>7. Alertas e leitura assistida: auxílio, não garantia</h2>
      <p>
        Os alertas de vencimento são um auxílio à organização da sua rotina, <strong>não uma garantia</strong>{" "}
        de que nenhum prazo será perdido. O envio depende de fatores como: datas e responsáveis cadastrados
        corretamente, alertas habilitados nas configurações, e-mail válido e caixa de entrada acessível (o
        alerta pode cair em spam ou ser recusado pelo provedor do destinatário), disponibilidade da nossa
        infraestrutura e dos fornecedores de e-mail e demais serviços de terceiros.
      </p>
      <p>
        Cabe exclusivamente ao cliente acompanhar os seus prazos, conferir as datas nas fontes oficiais
        (documentos, órgãos emissores, rótulos e contratos) e providenciar renovações, substituições ou
        descartes em tempo hábil. Da mesma forma, a leitura assistida de rótulos apenas sugere os campos
        identificados na imagem, com estimativa de legibilidade: confira sempre com o rótulo original antes
        de gravar ou usar qualquer dado.
      </p>

      <h2>8. Uso aceitável</h2>
      <p>Você concorda em não:</p>
      <ul>
        <li>usar o Expirion para fins ilícitos ou inserir dados que você não tem direito de tratar;</li>
        <li>tentar acessar contas, organizações ou dados de terceiros, nem contornar controles de acesso, limites de plano ou medidas de segurança;</li>
        <li>sobrecarregar, interferir ou tentar comprometer a infraestrutura do serviço, inclusive por automação abusiva;</li>
        <li>revender, sublicenciar ou disponibilizar o serviço a terceiros fora da sua organização, sem acordo escrito;</li>
        <li>copiar, descompilar ou fazer engenharia reversa do serviço, exceto nos limites permitidos por lei; nem</li>
        <li>usar o serviço para enviar spam ou comunicações não solicitadas a terceiros.</li>
      </ul>

      <h2>9. Disponibilidade e suporte</h2>
      <p>
        Trabalhamos para manter o Expirion disponível e seguro, mas o serviço é fornecido “como está” e pode
        sofrer interrupções por manutenção, falhas de fornecedores (hospedagem, banco de dados, e-mail,
        pagamentos e provedores de login) ou eventos fora do nosso controle razoável. Não garantimos
        disponibilidade ininterrupta nem um nível de serviço (SLA) específico, salvo se acordado por escrito.
        Podemos modificar, suspender ou descontinuar recursos, com aviso prévio razoável quando a mudança for
        relevante para o uso contratado.
      </p>
      <p>
        O suporte é prestado pelo e-mail{" "}
        <a href="mailto:contato@expirion.cloud?subject=Suporte%20Expirion">contato@expirion.cloud</a>.
        [PREENCHER: horário de atendimento e prazo alvo de primeira resposta, se forem assumidos.]
      </p>

      <h2>10. Propriedade intelectual</h2>
      <p>
        O Expirion, sua marca, interface, código e demais elementos do serviço pertencem à ISL Digital ou aos
        seus licenciadores. Estes Termos concedem apenas o direito de uso do serviço durante a vigência da
        conta/assinatura, sem transferência de propriedade intelectual. Sugestões e comentários que você nos
        enviar podem ser usados livremente para melhorar o serviço, sem obrigação de compensação.
      </p>

      <h2>11. Privacidade e proteção de dados</h2>
      <p>
        O tratamento de dados pessoais é descrito na <Link href="/privacidade">Política de Privacidade</Link>,
        que lista os fornecedores (subprocessadores) utilizados. Em relação aos dados inseridos pela
        organização, ela atua como controladora e a ISL Digital como operadora, tratando esses dados apenas
        para prestar o serviço e seguindo as instruções do cliente manifestadas pelo uso da plataforma. Cada
        parte é responsável por cumprir a LGPD quanto às atividades sob seu controle, incluindo atender aos
        direitos dos titulares e comunicar incidentes quando a lei exigir.
      </p>

      <h2>12. Suspensão e encerramento</h2>
      <ul>
        <li>
          Podemos suspender ou encerrar o acesso, total ou parcialmente, em caso de violação destes Termos, uso
          que coloque em risco o serviço ou terceiros, exigência legal ou inadimplência persistente após a
          carência prevista na seção 6. Quando viável e não houver risco ou exigência legal em contrário,
          avisaremos antes e daremos oportunidade de correção.
        </li>
        <li>
          Você pode deixar de usar o serviço a qualquer momento, cancelar a assinatura conforme a seção 6 e
          solicitar a exclusão da conta ou da organização conforme a página de{" "}
          <Link href="/exclusao-de-dados">Exclusão de dados</Link>. Antes de excluir, exporte ou copie os
          registros de que precisar: a exclusão é definitiva, ressalvados os registros que devemos manter por
          obrigação legal ou para defesa de direitos.
        </li>
        <li>
          O encerramento não afeta valores já devidos nem as cláusulas que, por natureza, devem sobreviver,
          como propriedade dos dados e intelectual, responsabilidades e lei aplicável.
        </li>
      </ul>

      <h2>13. Responsabilidades e limites</h2>
      <p>
        Na máxima extensão permitida pela legislação aplicável, a ISL Digital não responde por danos indiretos,
        lucros cessantes, perda de oportunidade ou prejuízos decorrentes de prazos perdidos, dados inseridos
        incorretamente pelo cliente, alertas não recebidos ou não lidos, decisões tomadas com base nos
        registros do serviço ou indisponibilidade de serviços de terceiros. Nossa responsabilidade total,
        relacionada ao serviço, fica limitada ao total pago pelo cliente nos 12 meses anteriores ao fato que
        der origem à reclamação.
      </p>
      <p>
        Nada nestes Termos exclui ou limita responsabilidades que não possam ser excluídas ou limitadas por lei,
        incluindo as decorrentes de dolo, os direitos inderrogáveis do consumidor e as obrigações de proteção
        de dados pessoais. [PREENCHER: validar limites e redação desta seção em revisão jurídica.]
      </p>

      <h2>14. Alterações destes Termos</h2>
      <p>
        Podemos atualizar estes Termos para refletir mudanças no serviço ou na legislação. Alterações
        relevantes serão comunicadas por e-mail ou aviso no serviço com antecedência razoável e passarão a
        valer na data indicada na comunicação; o uso continuado após essa data significa concordância. Se você
        não concordar, pode cancelar a assinatura e encerrar o uso antes da vigência da nova versão.
      </p>

      <h2>15. Lei aplicável e foro</h2>
      <p>
        Estes Termos são regidos pela legislação brasileira. Fica eleito o foro da comarca de
        [PREENCHER: comarca da sede] para dirimir controvérsias, ressalvado o foro que a legislação aplicável
        assegure ao consumidor ou a outra parte protegida. Comunicações formais podem ser enviadas para{" "}
        <a href="mailto:contato@expirion.cloud?subject=Termos%20de%20Uso%20do%20Expirion">contato@expirion.cloud</a>.
      </p>

      <p>
        Veja também a <Link href="/privacidade">Política de Privacidade</Link> e a página de{" "}
        <Link href="/exclusao-de-dados">Exclusão de dados</Link>.
      </p>
    </main>
  </>;
}
