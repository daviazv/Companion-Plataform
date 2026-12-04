# Arquitetura v0.8.0
Next.js App Router + MongoDB Atlas (driver nativo) + Better Auth (adaptador MongoDB). A configuração de conexão reside em `src/database/index.ts`, com cliente reutilizado por processo. `scripts/setup.mjs` provisiona coleções, índices e planos; não requer SQL. IDs públicos de recursos seguem UUIDs, enquanto o adaptador de autenticação usa seu próprio identificador MongoDB. Não há conversão de dados de instalações anteriores.

## Concorrência e persistência
`transaction()` usa sessões com snapshot e majority write concern. `lockOwner()` faz uma escrita compartilhada por conta para serializar operações sensíveis a limites. A reserva usa atualização condicional de carteira com `$expr` e cria registro na mesma transação. A consolidação altera a reserva de forma condicional e movimenta a carteira na mesma transação; consumo desconhecido permanece retido. Pagamentos usam referência estável, consulta ao gateway, índice único por cobrança e período por pedido, e transação para confirmação. Não execute rede externa dentro do callback transacional. Essas propriedades precisam de testes de integração e concorrência reais.

Personagens são filtradas por `owner_id`; chat e memórias exigem titularidade. Revisão de perfil é otimista e snapshot histórico transacional. Não há chaves estrangeiras nativas: relações e futuras exclusões em cascata precisam ser controladas pela aplicação. Comunidade publica somente snapshots de perfil; favoritos e avaliações usam índice composto único. Moderação oculta publicações sem destruir histórico.

## Administração
Interface em `/dashboard/admin`; endpoint interno permanece `/api/admin`.
`src/modules/admin` resolve papel no servidor: Owner por variável de ambiente, Admin/Moderator em coleção separada. `/api/admin` valida sessão e papel, origem de mutações e schemas; alteração de papel e limites é exclusiva do Owner. A ação e o log de auditoria compartilham transação. O painel não expõe mensagens, memórias ou segredos. A lista inicial de usuários e denúncias limita-se a 100 registros; paginação e moderação completa são pendentes.

## Motores
Personality Engine compõe perfil validado, contexto recente e memórias relevantes. Memory Engine usa busca lexical e pedidos explícitos opt-in. Importação TXT local; OCR Tesseract em memória no servidor, com revisão manual. Behavior Engine oferece orientação inicial de extensão de respostas. Nenhum deles constitui defesa absoluta contra prompt injection. Busca vetorial Atlas, rotina narrativa e extração automática são futuras etapas.

## Imagens locais
`src/modules/storage` valida caminhos UUID e categoria fixa, lê corpos com limite de bytes e recodifica PNG/JPEG/WEBP em WebP via Sharp. A escrita temporária e rename no mesmo volume evita arquivos parcialmente escritos. O endpoint exige titularidade e checa a origem das mutações. A pasta não está sob `public/`, não é incluída no Git nem no build Docker. As imagens permanecem privadas; não são copiadas para publicações ou personagens derivados. Sem R2. Backups e persistência do volume são responsabilidade da implantação.

## Conta e notificações (0.9.0)
Coleções `user_profiles` e `notifications`, com índices únicos. A criação de notificação ocorre na mesma transação da ação comunitária; preferências são verificadas no servidor. Leitura e marcação de notificações são restritas ao titular. A página de perfil usa projeção explícita e visibilidade opt-in.

## Conta e autenticação (0.10.0)

## Autenticação e políticas de IA (v0.11.0)

Better Auth utiliza credenciais de e-mail e senha. Uma lista de rotas HTTP permitidas exclui login social, callbacks e login por username. A exportação autenticada continua isolada por titularidade, sem incluir credenciais ou arquivos binários. A coleção `ai_model_policy` controla o modelo definido por ambiente; apenas Owner pode modificar a política, com auditoria transacional. As rotas de chat e geração consultam a política antes de reservar tokens. A autorização é verificada no início da requisição, não revoga gerações em curso.

### Cupons
`coupons.code` tem índice único. A criação de cobrança serializa por proprietário e reserva uma utilização no documento do cupom dentro da mesma transação que persiste o pedido. O contador `allocated` inclui pedidos abertos e pagos. A reconciliação terminal de falha/expiração decrementa o contador na mesma transação de atualização do pedido; pagamentos confirmados mantêm a reserva. A cobrança e a verificação usam o preço descontado persistido, não o valor enviado pelo navegador.

## v0.13.0 — créditos adicionais
`token_packages` é o catálogo editável. `billing_orders.kind` distingue `plan` e `package` (pedidos legados são planos). O pagamento confirmado cria uma carteira `extra:<order-id>` na mesma transação que marca o pedido como pago. Preços, quantidade e duração são congelados no pedido. A reserva grava `allocations` por carteira, ordenadas por vencimento, sob o lock do usuário; liquidação utiliza as alocações originais inclusive após vencimento, com compatibilidade para reservas legadas. Créditos expirados não são reserváveis. Consumo excedente é lançado na última carteira. Não há reconciliação automática de reservas desconhecidas nem estornos implementados.

## v0.14.0 — Catálogo e orçamento
`ai_model_policy` guarda modelos verificados no catálogo e prioridade por política; `ai_budget_settings` e `ai_budget_counters` armazenam limites e contadores em micro-reais. A reserva financeira ocorre na mesma transação que a franquia de tokens, serializada pelo lock global; consolidação idempotente acompanha a reserva original. A contabilidade é estimada pela maior tarifa informada pelo Owner e pelos tokens reportados; não inclui preços dinâmicos, descontos ou outros custos do provedor. Ausência de usage mantém a reserva; não há reconciliação automática. Períodos UTC são atribuídos na criação da reserva.


## Contas 0.15.0
Better Auth gerencia tokens de recuperação e confirmação; entrega SMTP via Nodemailer. Imagens de usuário ficam em namespace local separado, com identificador derivado do ID e autorização antes da leitura ou escrita.

### Contexto e comportamento (0.16.0)
O chat consulta até 60 mensagens recentes e mantém uma janela contígua de até 16.000 bytes de mensagens serializadas, além do prompt e da mensagem atual. A recuperação lexical considera até o limite de memórias do plano e inclui até oito registros, respeitando orçamento de 4.000 bytes. Esses limites são de bytes, não tokens. As opções de comportamento (extensão, perguntas, tom) são persistidas no documento da personagem, independentes das versões do perfil. Não há migração destrutiva: documentos antigos recebem os valores padrão. Não há resumos, embeddings nem inferência automática de memórias nesta versão.

### Extração automática conservadora
`automatic_hobbies` é uma preferência independente em `companions`, ausente ou falsa por padrão. O endpoint `/api/memories/[id]/preferences` verifica titularidade e origem. O motor usa uma lista restrita de hobbies, sem inferência de atributos, e revalida a preferência sob o bloqueio transacional do proprietário antes de persistir. A deduplicação e os limites existentes continuam aplicados.

## v0.18.0 — ciclo de exclusão de contas

`account_deletion_requests` tem índice único por proprietário. O endpoint autenticado permite solicitar, consultar e cancelar; a solicitação exige sessão recente e origem válida. A manutenção offline evita corridas com chat, webhooks e uploads, mas depende do operador parar todas as instâncias. A rotina bloqueia pendências financeiras e reservas não consolidadas. Arquivos são removidos antes da transação de banco; a execução pode ser retomada em caso de falha de banco. O identificador financeiro é substituído por um pseudônimo aleatório. Não é uma garantia de anonimização completa nem substitui política de retenção e atendimento de direitos dos titulares.


## Contexto de conversas — v0.19.0

O chat consulta até 180 mensagens por personagem autenticada, usando até 60 mensagens recentes (16.000 bytes) para a janela principal. Dos registros fora dessa janela, seleciona até oito falas completas do usuário, de até 600 bytes cada, priorizando correspondência lexical com a mensagem atual e recência, dentro de um orçamento JSON de 2.400 bytes. Não inclui afirmações da IA nesse resumo extrativo e não cria novas cópias persistentes. Esse contexto histórico é independente da opção de criação automática de memórias. A busca de memórias considera também até duas mensagens recentes do usuário, com peso inferior ao assunto atual. Os trechos são enviados à Kafox como dados não confiáveis e entram na estimativa de reserva já existente. Não há embeddings, resumo generativo nem cobertura de toda a conversa; mensagens anteriores ao limite de 180 não são recuperadas por esse mecanismo.

### Organização de conversas e rotina (0.20.0)
`PATCH /api/chat/[id]/preferences` valida as preferências, origem e proprietário. Os campos opcionais `pinned`, `archived` e `routine` ficam na coleção `companions`; a ausência equivale ao padrão desativado. O arquivamento preserva histórico e impede novos envios até desarquivar, mas não altera a franquia de personagens. A rotina usa hora local IANA e fornece apenas contexto narrativo fictício ao motor. Busca e exportação atuais usam o histórico carregado; não há paginação nem pesquisa semântica nesta versão. O JSON de importação é processado no navegador e passa pelo mesmo analisador de padrões de TXT.

## 0.21.0
As reações são um campo opcional em messages, sujeito a enumeração e autorização pela personagem. Não fazem parte do prompt. A reconciliação administrativa reutiliza o serviço transacional de cobrança, com filtro de ambiente financeiro e auditoria, limitada a cobranças pendentes com ID do provedor. O health check verifica conectividade MongoDB sem expor configuração.

## 0.22.0 — histórico e proteção de requisições
A busca de mensagens valida a titularidade, escapa metacaracteres de expressão regular, usa limite de resultados e tempo de execução do MongoDB. Respostas citadas consultam o ID na mesma conversa e guardam o trecho com tamanho limitado; a citação é contexto não confiável para o modelo. A coleção `request_windows` usa chave única por conta, escopo e janela, TTL e transações com lockOwner. A rotina de exclusão de conta remove esses registros. O controle é por janela fixa e não limita a simultaneidade. A finalização do streaming captura falhas de persistência de consumo para não deixar o stream aberto indefinidamente.

## 0.23.0 — mutações e concorrência do chat
A aquisição do lease e as mutações de mensagens usam transações com `lockOwner`. A coleção `chat_leases` possui índice único por personagem e TTL. O token de lease identifica a geração na liberação, evitando remover um lease de outra geração. O timeout de streaming é 90 segundos; o lease expira em cinco minutos para recuperar falhas de processo. O TTL não é uma garantia absoluta contra processos suspensos por tempo superior ao lease. Edição e exclusão atualizam citações na mesma transação. A edição não recalcula respostas ou memórias. A exclusão de conta remove os leases durante manutenção.

### Regeneração de chat

POST /api/chat/[id] aceita alternativamente `{regenerate: UUID}`. A seleção ocorre após aquisição da lease. Apenas a última resposta com uma mensagem de usuário anterior, ou a última mensagem de usuário sem resposta, é elegível. O contexto exclui o turno reprocessado; não há duplicação de mensagem ou extração de memória. A persistência final verifica a lease dentro da transação e atualiza citações. O custo segue a reserva normal.

### 0.25.0
Publicações recebem tags normalizadas e contador de utilizações incrementado na mesma transação de criação de instância. O endpoint de imagens exige consentimento de compartilhamento, visibilidade válida e vínculo com o proprietário da personagem de origem; não concede acesso ao diretório privado. A imagem é uma referência à versão atual do arquivo local, não um snapshot. A tarefa de reconciliação utiliza segredo independente e reivindicação atômica temporária de pedidos pendentes, separando ambientes financeiros. A confirmação continua delegada ao serviço financeiro existente.

### Importações por período (0.26.0)

`POST /api/import/session` reserva uma utilização com transação e lock por conta. O contador é indexado por usuário e período; a sessão possui TTL de 30 minutos. O OCR valida titularidade, validade e tentativas, além do limite horário existente. Nenhum conteúdo privado é armazenado nessas coleções. Exportação inclui contadores e exclusão de conta remove ambas. A análise local não constitui um controle de DRM e pode ser realizada fora do serviço.

### CI integrado (0.27.0)
O CI utiliza MongoDB 7 descartável em replica set para testar transações reais e o servidor Next.js compilado. O smoke test é restrito a localhost e exige ativação explícita em ambiente isolado. Testes externos continuam separados e dependem de credenciais.

### Cena e reinício do histórico (0.28.0)

A conversa guarda cenário e situação no documento da personagem de cada conta. Os campos entram no contexto do modelo como dados narrativos delimitados por JSON. O reinício de conversa usa a mesma serialização por titular da geração e rejeita operações com lease ativo. Somente as mensagens da personagem selecionada são apagadas. Memórias, versões e consumo contabilizado seguem seu ciclo próprio.

As mutações autenticadas do navegador verificam o cabeçalho Origin contra `BETTER_AUTH_URL`. Isso permite que a aplicação receba a requisição em outro endereço interno do proxy. A configuração de produção exige a origem pública HTTPS. Webhooks e manutenção têm autenticação própria.

### Imagens do chat e importação multimodal (0.29.0)

O anexo passa por leitura limitada, validação e conversão a JPEG com Sharp. O banco associa o anexo à mensagem pelo campo booleano `image`. A rota de leitura confere a titularidade da personagem e a existência da mensagem antes de ler o arquivo. Tanto o chat com imagens quanto a transcrição selecionam um modelo fixo de visão autorizado no plano. O comprimento do base64 não entra na estimativa textual de tokens. A reserva acrescenta uma parcela de imagem e a liquidação usa o consumo confirmado pelo provedor.

O fluxo de importação inclui autorização do lote e autorização separada de tratamento pela Kafox. Ambos os modos de leitura de imagem usam a mesma janela por conta e contagem do lote. Os arquivos de importação são processados em memória. O histórico do chat inclui somente uma indicação de imagens antigas no contexto textual, o que evita reenvios automáticos.

A remoção de anexos locais segue a exclusão transacional da mensagem. Se o arquivo não puder ser removido, a rota privada deixa de servi-lo e o servidor registra a falha para manutenção do volume.

### Sugestões espontâneas (0.29.0)

A preferência e a próxima execução ficam na personagem. O trabalhador consulta as conversas vencidas, adquire o lock do titular e torna atômicas a atualização da próxima execução e a inserção da mensagem. O relógio de silêncio é calculado no fuso indicado. A aplicação espera se houver uma geração ativa ou uma mensagem do usuário ainda sem resposta. As sugestões são identificadas no histórico e não podem ser regeneradas. O chat aberto atualiza a lista de sugestões em intervalos de 30 segundos quando habilitada.

### Memória semântica e resumos generativos (0.29.0)

O servidor opcionalmente carrega uma versão quantizada do multilingual E5 Small. O instalador baixa os arquivos de uma revisão fixa e valida cada SHA-256. Em execução, o acesso remoto a modelos fica desligado. Cada instância usa até um lote simultâneo, calcula embeddings faltantes de até oito memórias por turno e compara até 240 candidatas da personagem por similaridade de cosseno. A busca lexical continua cobrindo as memórias dentro do limite do plano e a prioridade das memórias fixadas. A escrita de um vetor confere o conteúdo atual da memória, o que impede que uma edição concorrente guarde um vetor antigo.

O resumo é salvo no documento da personagem somente após uma solicitação do titular. A geração compartilha o lease de chat, valida a franquia e guarda uso confirmado. O histórico recente continua sendo a fonte primária do contexto. Edição, exclusão, regeneração e reinício invalidam o resumo. Arquivos de imagem não fazem parte do pedido de resumo.

### Lembretes e datas comemorativas (0.30.0)

A fila `chat_reminders` é privada por conta e personagem. A criação aceita uma chave idempotente por conta. A rotina de manutenção consulta as próximas ocorrências vencidas. Cada transação usa o lock da conta, insere a notificação e marca a entrega ou atualiza a próxima ocorrência de uma recorrência anual. Cancelar ou remover um lembrete também remove as notificações vinculadas. Os lembretes integram o fluxo de exportação e a exclusão de conta.

### Registro financeiro de estornos (0.30.0)

O registro administrativo exige a função Owner, o ambiente financeiro correspondente, o valor integral e a declaração de que a referência foi conferida externamente. A transação altera o pedido e o período ou carteira correspondente, registra a auditoria e preserva débitos e reservas existentes. A referência é única por ambiente, de modo que uma mesma evidência não afete dois pedidos. O teste usa pedidos sintéticos em MongoDB local.

### Eventos, respostas e indicadores (0.31.0)

As escolhas de estilo são privadas e vivem na personagem. O catálogo de eventos é fechado e os eventos ativos entram no contexto como situações fictícias. O formato em balões pertence à resposta persistida. A apresentação pode dividir a resposta em até três trechos, preservando o conteúdo bruto e o identificador do turno. Um delimitador em bloco de código não inicia outro balão.

Os indicadores financeiros agrupam pagamentos pelo horário da confirmação e estornos pelo momento do registro. Os ambientes permanecem separados. Os indicadores de IA agregam logs sem texto de conversa. O custo estimado utiliza a maior tarifa preservada na reserva de tokens. O diagnóstico de conectividade faz consultas de leitura e suprime detalhes de exceções dos provedores.
