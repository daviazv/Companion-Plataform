# Companion v0.31.0 — estado da entrega

| Bloco | Validado nesta versão | Pendente |
|---|---|---|
| Instalação e build | Lockfile, 96 testes unitários, typecheck, lint sem erros e build de produção | Lint registra avisos em imagens de componentes anteriores. |
| Chat e importação | Streaming, anexo privado, reenvio na regeneração, exclusão do arquivo, OCR com Tesseract e transcrição multimodal, isolamento, franquias e liquidação com provedor local de teste | Homologar visão, streaming e geração de resumos com modelos reais da Kafox. |
| Comportamento e memória | Cenas privadas, rotinas, sugestões espontâneas opcionais com fuso, silêncio e deduplicação entre trabalhadores. Memórias com busca lexical e embeddings E5 locais. Resumos, lembretes avulsos e anuais, eventos narrativos opcionais e respostas em balões consecutivos | Validar o estilo de resposta com os modelos reais selecionados. |
| Financeiro | Cobranças desativadas por padrão, validações unitárias de assinatura e valor, reconciliação preparada e registro de estorno integral com expiração de benefícios e auditoria, testado em pedidos sintéticos | Homologar checkout Pix, webhooks, cobrança, expiração e downgrade. O reembolso via API depende da disponibilidade da Z.PAY. Validar aprovação comercial. |
| Interface e acesso | Chromium em desktop e celular, cadastro, criação, conversa, teclado, navegação, autorização de anexos e agendamento e cancelamento de lembretes, estilo de conversa, estornos e indicadores. Confirmação de e-mail e recuperação de senha por SMTP local com STARTTLS. Capturas do build | Auditoria completa de acessibilidade e validação de indicadores com dados reais. |
| Operação e distribuição | ZIP com código MIT, volume persistente, health check, checagem de configuração, diagnóstico de conectividade de leitura e rotinas agendáveis. Integração e concorrência validadas em MongoDB local | Homologar Atlas e SMTP, definir retenção, backups e monitoramento, preparar o GitHub, rodar o CI remoto e publicar o deploy. |

A entrega usa MongoDB Atlas em produção, armazenamento local persistente, autenticação por e-mail e senha, Iconsax, Kafox, Z.PAY e administração em `/dashboard/admin`. O fixture local verifica os contratos cobertos pela suíte. Os ambientes dos provedores exigem credenciais e validação próprias.
