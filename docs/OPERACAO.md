# Operação do Companion

## Serviços e hospedagem

Configure `KAFOX_API_KEY` para gerar perfis e conversar. A integração usa o SDK da OpenAI com `KAFOX_BASE_URL` e um modelo autorizado definido no banco. Há uma dimensão de consumo por conta e outra para o orçamento global. Consulte [a arquitetura](../ARCHITECTURE.md) para o funcionamento das reservas.

As imagens ficam em `UPLOAD_DIR` (padrão `./data/uploads`). PNG, JPEG e WebP são validados e recodificados em WebP. A publicação pode compartilhar as imagens quando o autor ativa essa opção. Mantenha o diretório em volume persistente e inclua-o no backup junto com o Atlas. O Docker Compose monta o volume `companion_uploads` e inicia a aplicação com health check. Configure `.env.local`, faça o setup e execute `docker compose up --build`. Use disco compartilhado se houver mais de uma instância da aplicação.

Para recuperação de senha e confirmação de e-mail, preencha as variáveis `SMTP_*`. Para hospedagem pública, exponha o serviço Node atrás do proxy HTTPS e configure `BETTER_AUTH_URL` com o domínio público. Execute `npm run check:production` para verificar o ambiente. `GET /api/health` confirma a conectividade com o banco. Consulte a seção de homologação para verificar os serviços com as variáveis configuradas.

A Z.PAY fica desativada por padrão. Para homologar, use um banco separado, `ZPAY_ENABLED=true`, `ZPAY_SANDBOX=true`, `BILLING_TEST_INSTANCE=true`, credenciais de sandbox e um webhook HTTPS em `/api/billing/webhook`. A aprovação da categoria comercial e os testes reais de pagamento, notificações e reembolso ainda fazem parte da liberação.

### Anexos e transcrição por imagem

Para disponibilizar os recursos multimodais, use um **ID fixo de modelo com a capacidade de visão indicada pela Kafox** em `KAFOX_VISION_MODEL`. Cadastre o mesmo ID em **Administração → Modelos de inteligência artificial**, confira sua tarifa, habilite o modelo e selecione os planos autorizados. A configuração depende de `KAFOX_API_KEY` e não aceita aliases de roteamento. O chat de texto e o OCR permanecem disponíveis quando o modelo de visão não é configurado.

O chat aceita um PNG, JPEG ou WebP de até 4 MB por mensagem, com legenda opcional. A autorização de envio à Kafox é pedida a cada novo anexo. A imagem é normalizada e armazenada no volume privado em `UPLOAD_DIR/<personagem>/chat`. A exclusão da mensagem ou do histórico remove o arquivo. A regeneração da resposta reenvia o anexo da mensagem original. Em turnos seguintes, o histórico inclui uma indicação de que havia uma imagem.

O OCR com Tesseract continua sendo a opção padrão de importação. A transcrição pela Kafox só é usada quando o usuário autoriza cada lote. Imagens de importação permanecem temporárias no aplicativo. Revise a transcrição antes de confirmar os participantes. Os pedidos de visão usam a franquia e o orçamento de IA e solicitam bypass de cache à Kafox.

### Memória semântica e resumos

Defina `MEMORY_EMBEDDINGS_DIR=./data/models` e execute `npm run memory:setup` para instalar a revisão fixada do modelo multilíngue E5 Small. O download inicial inclui cerca de 113 MiB. Depois da instalação, o modelo é executado localmente em CPU. O cálculo dos embeddings não envia texto a um serviço externo. Os vetores são guardados com as memórias no MongoDB e removidos ao editar ou excluir a memória. A busca lexical continua disponível quando esse diretório não é configurado ou o modelo fica indisponível.

No Docker Compose, configure `MEMORY_EMBEDDINGS_DIR=/app/data/models` e execute `docker compose run --rm app npm run memory:setup` para preencher o volume de modelos. Atualize o app com `docker compose up --build` antes de testar a nova integração.

Em **Memórias → Resumo da conversa**, o titular pode solicitar, atualizar ou apagar um resumo. Gerá-lo envia um trecho do histórico textual à Kafox e consome a franquia do plano. O resumo complementa o contexto das próximas respostas e é descartado se as mensagens forem editadas, excluídas ou regeneradas. Apagar todo o histórico também apaga o resumo.

- [Modelo E5 Small multilíngue, licença MIT](https://huggingface.co/intfloat/multilingual-e5-small)
- [Conversão ONNX usada na instalação](https://huggingface.co/Xenova/multilingual-e5-small)

### Mensagens espontâneas

Em **Preferências da conversa → Iniciativa**, ative a opção da personagem, escolha o intervalo e defina a faixa de silêncio. O Companion gera a mensagem pela Kafox, debita o consumo da franquia e registra a entrega no chat e na central de notificações. Depois de iniciar uma conversa, a personagem aguarda uma resposta antes de iniciar outra.

No pacote para Square Cloud, a rotina roda junto do servidor. Para outros hosts, configure `MAINTENANCE_SECRET` e `MAINTENANCE_URL` no ambiente privado e execute `npm run chat:maintenance` pelo agendador do host.

### Lembretes e datas comemorativas

Em **Preferências da conversa → Histórico → Lembretes**, digite a nota e selecione o horário local. Use **Repetir a cada ano** para datas comemorativas. Um lembrete anual conserva o fuso escolhido no agendamento. Em anos sem 29 de fevereiro, o lembrete dessa data chega em 28 de fevereiro.

A mesma rotina `npm run chat:maintenance` das mensagens espontâneas também entrega lembretes. Execute `npm run db:setup` após atualizar e mantenha a chamada agendada no host do aplicativo. Os lembretes aparecem na central de notificações, inclusive se a conversa estiver arquivada. O texto é privado e não faz parte das solicitações à Kafox.

### Estornos confirmados

Em **Administração → Estornos**, o proprietário pode selecionar um pagamento, conferir o reembolso integral no provedor e registrar a referência e o valor. O registro altera o status para **Estornado**, encerra somente a assinatura ou o pacote daquele pedido e preserva o histórico de consumo. Um reenvio idêntico reaproveita o mesmo registro. Referências duplicadas em pedidos diferentes são recusadas.

A movimentação financeira acontece fora do Companion. A integração de reembolso via API permanece pendente enquanto a Z.PAY indica manutenção. O fluxo local suporta o registro de reembolsos integrais já confirmados. [Documentação oficial da Z.PAY](https://zpaysolution.com/llms.txt)

### Estilo da conversa

Em **Preferências da conversa → Respostas**, escolha um evento fictício opcional ou ative os balões consecutivos. O evento orienta o contexto enquanto estiver selecionado. A divisão é aplicada a novas respostas e preserva uma única entrada no histórico para copiar, pesquisar ou regenerar.

### Indicadores administrativos

Em **Administração → Indicadores**, o proprietário pode filtrar métricas em 7, 30 ou 90 dias. Os pagamentos e estornos aparecem por produto e ambiente. O saldo desconta os estornos registrados no período e fica antes de taxas. Para IA, o painel mostra uso, falhas registradas, latência média e custo estimado pela maior tarifa gravada na reserva. Registros antigos ou sem medição têm cobertura parcial, indicada na tabela.

### Homologação do ambiente

1. Configure as variáveis no host, rode `npm run db:setup` e execute `npm run check:production`.
2. Execute `npm run check:services`. A rotina verifica a topologia do MongoDB e o plano-base, autentica no SMTP, consulta o catálogo de modelos da Kafox e consulta o endpoint de leitura da Z.PAY se ela estiver ativa. O resultado contém somente o nome do serviço e o status.
3. Teste cadastro e recuperação de senha com uma conta de homologação, streaming com o modelo real autorizado e o ciclo Pix e webhook em sandbox. A consulta de SMTP verifica autenticação. O CI exercita a entrega, a confirmação de endereço e a recuperação de senha com um servidor SMTP descartável via STARTTLS. A entrega pelo provedor de produção é verificada durante a homologação.
4. Valide backups e restauração do banco e do volume de imagens, configure os agendamentos e confira o health check no domínio definido para o deploy.

## Validação

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

O CI instala e verifica o modelo local de embeddings, prepara um replica set descartável e executa `npm run test:smoke` e `npm run test:browser` contra o build. O fixture SSE usado para testar o chat fica restrito à instalação local de testes. A suíte usa contas sintéticas e requer Tesseract; execute-a somente em banco descartável. O teste financeiro usa pedidos sintéticos para verificar permissões, segregação de ambiente e encerramento de benefícios.
