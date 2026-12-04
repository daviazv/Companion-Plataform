<div align="center">

# Companion

**Crie uma personagem. Escolha como ela fala. Continue a conversa de onde parou.**

Um app open source de conversas com personagens fictícias de IA e grupos privados entre pessoas. Feito em português brasileiro para a **Competição dos Devs da CodeNexus**.

[Comunidade CodeNexus](https://discord.gg/codenexus) · [Kafox](https://kafox.dev/) · [Z.PAY](https://zpaysolution.com/)

</div>

<p align="center">
  <img src="docs/screenshots/home-v033.png" alt="Página inicial do Companion com um exemplo de conversa com a personagem Lia" width="860">
</p>

## O que dá para fazer

| Recurso | Como funciona |
| --- | --- |
| **Crie uma personagem** | Defina nome, personalidade e jeito de falar. Monte o perfil à mão ou peça ajuda à IA. |
| **Converse e escolha o que fica** | A resposta aparece enquanto é gerada. Você pode buscar e citar mensagens e revisar, editar ou apagar as memórias da personagem. |
| **Deixe a personagem puxar assunto** | Ative a iniciativa por conversa, escolha o intervalo e ajuste as horas de silêncio. Depois de chamar, ela espera sua resposta. |
| **Abra um grupo privado** | Convide outras pessoas pelo `@usuário`. Grupos e personagens aparecem na mesma lista de conversas. |
| **Explore personagens da comunidade** | Publique um perfil, favorite criações, avalie ou use uma personagem publicada no seu espaço. |

<details>
<summary>Ver a tela de conversas</summary>

![Lista de conversas com um grupo e uma personagem de IA](docs/screenshots/chat-v033.png)

</details>

## Rode na sua máquina

Você precisa de **Node.js 22.16+**, npm e um **MongoDB com replica set**. O MongoDB Atlas também funciona. Para gerar personagens e conversar com elas, use uma chave da [Kafox](https://kafox.dev/docs).

```bash
git clone https://github.com/daviazv/Companion-Plataform.git
cd Companion-Plataform
npm ci
cp .env.example .env.local
```

Em `.env.local`, preencha:

| Variável | Valor |
| --- | --- |
| `MONGODB_URI` | URI do MongoDB com permissão de leitura e escrita |
| `MONGODB_DB` | Nome do banco, por exemplo `companion` |
| `BETTER_AUTH_SECRET` | Segredo aleatório. Gere com `openssl rand -hex 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` para desenvolvimento |
| `KAFOX_API_KEY` | Chave para gerar perfis e respostas |
| `KAFOX_DEFAULT_MODEL` | Modelo inicial. O padrão é `kafox-free` |

```bash
npm run db:setup
npm run dev
```

Abra [localhost:3000](http://localhost:3000) e crie uma conta. Para abrir o painel de administração, copie o `user.id` de `/api/auth/get-session` com sua conta logada, configure `OWNER_USER_ID` no ambiente e reinicie.

A **Z.PAY** é uma integração opcional de Pix para os planos. Ela vem desativada por padrão e pode ser configurada em sandbox. O OCR local com Tesseract, o envio de e-mail por SMTP e a visão da Kafox também são opcionais. Consulte o [guia de operação](docs/OPERACAO.md) antes de habilitar esses serviços ou hospedar o app.

## Por dentro do projeto

- **Interface e API** em Next.js, React e TypeScript.
- **Contas e persistência** com Better Auth e MongoDB.
- **IA** pela Kafox, com respostas em streaming, controle de franquia e limites de orçamento.
- **Pix** por meio da integração opcional com a Z.PAY.

| Caminho | O que você encontra |
| --- | --- |
| [`src/app`](src/app) | Páginas e endpoints HTTP |
| [`src/engines`](src/engines) | Personalidade, memória e comportamento |
| [`src/modules`](src/modules) | Grupos, chat, moderação, faturamento e segurança |
| [`scripts`](scripts) e [`tests`](tests) | Configuração do banco, manutenção e testes |

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

[Arquitetura](ARCHITECTURE.md) · [Operação](docs/OPERACAO.md) · [Como contribuir](CONTRIBUTING.md) · [Segurança](SECURITY.md)

## Licença

[MIT](LICENSE).
