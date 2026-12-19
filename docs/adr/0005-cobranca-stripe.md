# Cobrança com Stripe

A Stripe é o provedor principal porque o Expirion também será comercializado no exterior: cartão nacional e internacional, boleto em BRL e preços em BRL, USD e EUR num provedor só. A tabela `subscriptions` guarda `provider` desde já para um segundo provedor (ex.: Asaas, para Pix recorrente de cliente brasileiro) entrar sem reescrever a cobrança. Pix recorrente não está disponível para conta Stripe brasileira no lançamento.

A assinatura local é a fonte da verdade do aplicativo. Checkout hospedado e Billing Portal evitam tela própria de cartão e PCI; webhooks verificados por assinatura alimentam `subscriptions`, com idempotência por `billing_events` (provider + event_id único). O caminho de leitura nunca consulta a Stripe.

Empresa nova começa com trial local de 14 dias sem cartão, com limites do plano Pro; o plano escolhido no cadastro é persistido. Limites contam documentos ativos e membros, aplicados no servidor dentro da transação. Fatura vencida tem carência de 7 dias e depois acesso somente leitura, sem apagar dados. Troca de plano e cancelamento valem no próximo ciclo, sem pró-rata. Empresa anterior à cobrança, sem linha de assinatura, segue sem limites até assinar, para a cobrança não bloquear quem já usava o produto.
