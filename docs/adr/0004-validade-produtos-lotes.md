# Validade de produtos e lotes

O módulo tem ativação por organização e usa o mesmo papel de gestão que as demais telas do workspace. A validade é uma data civil e usa o fuso e a janela da organização. O encerramento é um evento operacional registrado em uma transação com a auditoria.

Produto e lote têm vínculos compostos por organização. O responsável é um membro da mesma organização. A quantidade de referência guarda a declaração mais recente e sua data de atualização.

As faixas são calculadas durante a consulta e exibidas na plataforma. A prioridade é lote, produto, categoria e regra padrão. As categorias existentes são copiadas para o catálogo da empresa na migração. Um job diário protegido por `CRON_SECRET` registra no histórico a faixa alcançada e o vencimento sem providência. A chave única inclui lote, data de validade e faixa. Entrega por e-mail, WhatsApp e escalonamento entre destinatários dependem de um mecanismo de entrega próprio.

Vínculos com documentos do inventário usam chaves compostas por organização, tanto no lote quanto na providência. Vincular um documento arquivado a uma nova providência é bloqueado. Vínculos anteriores podem ser consultados e mantidos. A exportação usa os mesmos filtros da listagem de lotes.

Arquivos pequenos são armazenados no PostgreSQL com vínculos de organização e entregues por download autenticado. A aplicação valida o tipo por assinatura do arquivo e restringe volume por registro. A leitura assistida deve preservar origem e confiança por campo e pedir confirmação antes da gravação. OCR, GS1 DataMatrix, importação, API e webhooks podem usar serviços separados e respeitar a mesma validação e autorização das operações do módulo.
