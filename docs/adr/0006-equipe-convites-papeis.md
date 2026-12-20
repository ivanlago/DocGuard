# Equipe, convites e papéis

Papéis ativos no lançamento: owner, admin, editor e viewer. `manager` e `external` continuam no enum `member_role`, sem uso e sem acesso, até haver demanda — menos matriz para testar agora. A matriz vive em `domain/permissions.ts` (`can(role, action)`); servidor e tela perguntam a ela, sem checks `owner/admin` espalhados.

| Ação | owner | admin | editor | viewer |
|---|---|---|---|---|
| Ver documentos, lotes, calendário, relatórios e exportar | ✅ | ✅ | ✅ | ✅ |
| Criar/editar/arquivar documentos, lotes e registros | ✅ | ✅ | ✅ | ❌ |
| Configurações (alertas, categorias, empresa, auditoria) | ✅ | ✅ | ❌ | ❌ |
| Convidar, remover, trocar papel | ✅ | ✅* | ❌ | ❌ |
| Assinatura/cobrança (Checkout e Billing Portal) | ✅ | ❌ | ❌ | ❌ |
| Transferir propriedade / excluir organização | ✅ | ❌ | ❌ | ❌ |

\* Admin não altera nem remove o owner e não promove alguém a owner. A empresa nunca fica sem owner: owner só sai transferindo a propriedade (quem transfere vira admin e a cobrança passa ao novo owner). Cobrança restrita ao owner é decisão do Ivan (19/12/2026); antes o Checkout/Portal aceitava owner e admin. Editor pode ser responsável por alertas de documento/lote se tiver e-mail verificado; sem responsável válido, o alerta continua indo ao owner ou a um admin.

Convites ficam na tabela `invitations` (migração `0016_invitations`), com somente o hash SHA-256 do token — o token puro só existe no e-mail. Convite expira em 7 dias, é de uso único, amarrado ao e-mail convidado normalizado (aceite exige sessão com esse e-mail verificado, em `/convite/[token]`) e tem no máximo um pendente por organização + e-mail (índice único parcial). Reenviar gira o token e invalida o link anterior; revogar mata o link na hora. Convite pendente não expirado conta no limite de membros do plano; ao aceitar, vira membro sem contagem dupla e sem reconferir limite ou somente-leitura — o lugar já estava reservado. Remover membro revoga o acesso na hora, desvincula a responsabilidade por alertas e preserva auditoria e registros criados pela pessoa.

Escritas da equipe travam a linha da organização dentro da transação, serializando convites, aceites, remoções e transferências da mesma empresa (limite de membros e último owner valem sob concorrência). Convite, reenvio, revogação, aceite, troca de papel, remoção e transferência geram eventos em `audit_events` (`team.*`). O e-mail do convite sai pelo Resend com o remetente atual (`EMAIL_FROM`); se o envio falhar, o convite continua válido e pode ser reenviado pela tela Equipe em Configurações.

Fora desta fase: papel `external`/portal externo, SSO, convite em massa (CSV), papéis personalizados e `manager` ativo.
