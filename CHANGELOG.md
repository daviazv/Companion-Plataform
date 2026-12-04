## 0.31.0

- Eventos narrativos opcionais por conversa e configuração de balões consecutivos em respostas.
- Indicadores administrativos com períodos, receita bruta e estornos separados por ambiente, volume de IA, custo estimado e latência.
- Telemetria de IA com duração, sucesso ou falha e estimativa calculada a partir da reserva.
- Checagem de conectividade de produção em modo de leitura para MongoDB, SMTP, Kafox e Z.PAY.
- Teste de confirmação de endereço e recuperação de senha com SMTP local via STARTTLS, incluindo revogação de sessões.

## 0.30.0

- Lembretes avulsos e anuais por conversa, com agendamento local, cancelamento, isolamento por conta e entrega pela central de notificações.
- Datas anuais preservam o fuso original. A recorrência é testada para horário de verão e 29 de fevereiro.
- Registro de estornos integrais já confirmados no provedor, limitado ao proprietário e ao ambiente financeiro ativo. O registro encerra os benefícios do pedido e gera uma entrada de auditoria.
- Testes de navegador para agendamento e cancelamento. Testes HTTP com dados sintéticos para entrega concorrente de lembretes e registro de estorno.

## 0.29.0

- Anexo privado de imagem no chat, com prévia, autorização, retenção no volume local e remoção ao apagar a conversa ou a mensagem.
- Transcrição opcional de capturas de conversa pela Kafox, com revisão do texto, franquia, orçamento e limite por lote. Tesseract é o padrão.
- Sugestões espontâneas por conversa, com opt-in, frequência, fuso, silêncio e processamento idempotente pelo agendador do host.
- Busca de memórias por embeddings multilíngues opcionais, calculados localmente e combinados com a busca lexical.
- Resumo generativo opcional no painel de memórias, com cobrança de tokens e invalidação quando o histórico muda.
- Testes HTTP e de navegador com servidor de visão local, incluindo embeddings reais em CPU, exclusão física dos anexos e concorrência na entrega de sugestões.

## 0.28.0

- Dependências atualizadas e resolvidas no `package-lock.json`. CI e Docker instalam com `npm ci`.
- Validação de origem usa o endereço público configurado para aceitar as operações legítimas atrás de um proxy.
- Configuração privada de cenário e situação da conversa, incorporada ao contexto da personagem.
- Reinício do histórico com confirmação, isolamento por titular e bloqueio durante uma geração.
- Ícones Iconsax com dimensões e cor explícitas para funcionar com React 19.
- Testes integrados de cadastro, concorrência, OCR, armazenamento, comunidade, streaming e saldo de tokens, além de lint e build. Teste de navegador no desktop e no celular com capturas reais.

## 0.24.0

- Regeneração da última resposta e nova tentativa de mensagem sem resposta, sem duplicar a mensagem do usuário.
- Preserva resposta anterior até a conclusão da nova geração; valida lease antes de persistir, atualiza citações e remove reação anterior.
- Recupera a resposta anterior na interface em caso de erro de regeneração.
- 72 testes unitários aprovados; build e integração pendentes.

## 0.22.0

- Busca literal no histórico completo pelo backend.
- Respostas citadas com referência persistente.
- Rate limiting transacional para chat, busca e geração de perfil.
- Página de contato com endereço configurável.
- Tratamento de falha durante finalização do stream.

# v0.19.0

- Recapitulação extrativa de mensagens antigas do usuário, com orçamento UTF-8, deduplicação e ordenação cronológica.
- Recuperação lexical de memórias considerando até duas mensagens anteriores do usuário, priorizando a mensagem atual.
- Contexto antigo serializado como dados não confiáveis, sem chamadas adicionais à IA ou nova persistência.
- 53 testes unitários aprovados; integração e build pendentes.

# v0.18.0

- Solicitação e cancelamento de exclusão de conta, com sessão recente.
- Rotina offline de remoção de dados e pseudonimização financeira.
- Proteção de contas proprietárias e bloqueio de pendências financeiras.
- 48 testes unitários aprovados; integração Atlas ainda pendente.

# v0.14.0

- Catálogo autenticado Kafox, políticas de múltiplos modelos e prioridade por plano.
- Orçamento global diário/mensal com reservas transacionais em micro-reais e contabilização conservadora.
- 35 testes unitários aprovados; build e integração pendentes.

# v0.11.0

- Login exclusivamente por e-mail e senha, remoção de OAuth e bloqueio de endpoints não autorizados.
- Política do modelo padrão por plano, administração restrita ao Owner e auditoria.
- 25 testes unitários aprovados; integração e build ainda pendentes.

## 0.10.0
- Google e Discord opcionais para contas previamente cadastradas, com vinculação autenticada.
- Lista de sessões, revogação individual/coletiva e exportação de dados em JSON.
- 24 testes unitários aprovados; integração real e build pendentes.

## 0.8.0
- Painel movido para `/dashboard/admin`, preservando RBAC e API interna.
- Avatares e banners privados de personagens em disco local, com upload, remoção e substituição, validação e recodificação WebP.
- Volume persistente Docker, configuração UPLOAD_DIR e documentação de backups. R2 descartado por decisão do projeto.
- 19 testes unitários aprovados; build e integração Atlas ainda pendentes.

## 0.6.0
- Comunidade: publicação com visibilidade, busca, ordenação, favoritos, avaliações, denúncias e cópias independentes.
- Migration 005 e testes unitários de visibilidade.

# 0.1.0
Fundação inicial, sem validação de build.

## 0.2.0
- CRUD de memórias e seleção lexical.
- Importação local de estilos TXT com consentimento e revisão.
- Três novos testes unitários.

## 0.3.0
- Geração de perfis por IA, revisão e versionamento transacional.
- Memória explícita opt-in e regra inicial de comportamento.
- Migrações incrementais com registro e bloqueio.
- Seis testes unitários aprovados; integração e build pendentes.

## 0.4.0
- OCR de PNG/JPEG/WEBP com revisão manual e limites de processamento.
- Franquia gratuita, reserva transacional e painel de consumo.
- Migration 003 e configuração Docker para Tesseract.
- Nove testes unitários aprovados, incluindo reconhecimento de imagem sintética.

## 0.5.0
- Catálogo de planos, pedidos Pix, confirmação e períodos pagos, carteira por período, checkout e histórico.
- Testes unitários HMAC e correspondência de pagamentos.
- Sem validação de gateway real ou build completo.

## 0.7.0
- Substituição da camada de persistência por MongoDB Atlas e Better Auth MongoDB adapter. Setup idempotente com índices e verificação de transações.
- Administração inicial: RBAC, contagens, denúncias, papéis e limites de planos, totais de pedidos e auditoria.
- Não inclui migração de dados históricos. 16 testes unitários passaram; cluster, build e integração ainda não validados.

## 0.9.0
- Configurações de perfil e preferências de notificações.
- Perfis públicos opcionais com publicações públicas.
- Notificações persistentes de comunidade e alteração de senha.
- Três novos testes unitários (22 aprovados no total).
- Sem validação integrada com Atlas ou build completo.

## 0.12.0
- Cupons percentuais em assinaturas Pix, com validade, limite de usos e controle exclusivo do Owner.
- Reserva de uso junto ao pedido em transação; liberação após reconciliação de falha ou expiração confirmada.
- Checkout exibe valor original e desconto aplicado; preços calculados no servidor.

## 0.13.0
- Catálogo e checkout Pix de pacotes adicionais, configuração Owner e auditoria.
- Carteiras com validade, reserva distribuída, liquidação compatível com reservas anteriores e exportação de carteiras.
- 4 novos testes unitários de alocação.


## 0.15.0
- Imagens de perfil locais e controle de visibilidade.
- Recuperação e verificação por e-mail via SMTP.
- Exclusão de conta ainda pendente.

## 0.16.0
- Janela de contexto recente limitada por bytes UTF-8, preservando a sequência das mensagens.
- Recuperação lexical de memórias considera a franquia do plano, elimina palavras comuns e limita o tamanho do contexto.
- Configurações persistentes de extensão, frequência de perguntas e tom por personagem.
- Removido contador de memórias com limite fixo de 50 na interface.
- Quatro novos testes unitários; exclusão de conta, memória automática inferida e resumo de conversas ainda pendentes.

## 0.17.0
- Memória automática de hobbies declarados, com consentimento independente por personagem.
- Endpoint autenticado de preferências e controles no painel de memórias.
- 45 testes unitários aprovados. Build e exclusão de contas pendentes.

## 0.20.0
- Rotinas fictícias configuráveis por período e fuso horário, privadas e desativadas inicialmente.
- Fixar, arquivar e desarquivar conversas; busca no histórico carregado e lista de personagens; copiar, exportar JSON e horários de mensagens.
- Correção de respostas de carregamento fora de ordem e melhorias na recuperação do chat após streaming.
- Tema persistido localmente e aplicado nas páginas públicas.
- Importação local de JSON no formato `[ {"speaker":"A","text":"Mensagem"} ]`, validada.
- Páginas públicas de planos (dados do banco), FAQ, sobre, privacidade técnica e diretrizes.
- 59 testes unitários aprovados; build integral não validado (DNS do npm indisponível).

## 0.21.0
- Reações persistentes e privadas em mensagens.
- Reconciliação manual pelo Owner.
- Navegação administrativa, página de cookies, health check e cabeçalhos de segurança.
- Configurações existentes preservadas.

## 0.23.0
- Edição de mensagens do usuário e exclusão de mensagens, com confirmação e atualização de citações.
- Lease de geração por personagem no MongoDB e timeout de geração de 90 segundos.
- Limite de 30 alterações de mensagens por minuto.
- 69 testes unitários aprovados; integração Atlas e build pendentes.

## 0.25.0
- Community tags, usage counters, sorting and opt-in local publication images.
- Authenticated bounded reconciliation batch and scheduler command.
- Revised landing, community cards and administrative navigation CSS.
- Release readiness checklist; 73 unit tests passed, syntax checked; dependency installation and integration verification outstanding.

## 0.26.0
- Franquias de importação por plano, sessões temporárias de OCR e contadores na interface.
- Configuração de franquias pelo Owner, exibição pública nos planos e integração à exportação/exclusão de dados.
- Correção do parâmetro de senha SMTP e comando de preflight de produção.
- 78 testes unitários aprovados; 150 arquivos TypeScript (src e tests) sem erros sintáticos. Npm ping falhou por EAI_AGAIN; build e integração não verificados.

## 0.27.0
- CI com replica set MongoDB e smoke tests HTTP do build de produção, incluindo concorrência e isolamento de contas.
- Respostas privadas de personagens e memórias com Cache-Control no-store.
- Cadastro explicita aceitação da política de privacidade.
- 78 testes unitários aprovados; integração e build não executados (npm EAI_AGAIN).
