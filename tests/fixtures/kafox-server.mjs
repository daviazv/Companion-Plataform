// Local SSE fixture for integration tests; starts only on loopback.
import { createServer } from 'node:http';

if (process.env.SMOKE_TEST_INSTANCE !== 'true') throw new Error('Isolated smoke tests only');

const server = createServer(async (request, response) => {
  if (request.method !== 'POST' || request.url !== '/v1/chat/completions' ||
      request.headers.authorization !== 'Bearer smoke-kafox-fixture') {
    response.writeHead(404).end();
    return;
  }
  try {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks));
    const vision = body.model === 'fixture/vision';
    if (!vision && body.model !== 'kafox-free') {
      response.writeHead(422).end();
      return;
    }
    if (vision) {
      const image = body.messages?.at(-1)?.content?.find?.(item => item.type === 'image_url')?.image_url?.url;
      if (!/^data:image\/jpeg;base64,\/9j\//.test(image ?? '') || body.cache_control !== 'bypass') {
        response.writeHead(422).end();
        return;
      }
      if (body.stream === false) {
        response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
          id: 'vision-fixture', object: 'chat.completion', created: 1700000000, model: body.model,
          choices: [{ index: 0, message: { role: 'assistant', content: 'Participante A: Olá!\nParticipante B: Oi!' }, finish_reason: 'stop' }],
          usage: { prompt_tokens: 20, completion_tokens: 5, total_tokens: 25 },
        }));
        return;
      }
    }
    if (!vision && body.stream === false && body.cache_control === 'bypass' &&
        String(body.messages?.[0]?.content).includes('Resuma o histórico')) {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
        id: 'summary-fixture', object: 'chat.completion', created: 1700000000, model: body.model,
        choices: [{ index: 0, message: { role: 'assistant', content: 'Os participantes conversaram sobre livros.' }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 14, completion_tokens: 5, total_tokens: 19 },
      }));
      return;
    }
    if (!vision && body.stream !== true && String(body.messages?.[0]?.content).includes('Crie uma personagem fictícia adulta')) {
      const invalid = String(body.messages?.at(-1)?.content).includes('perfil inválido');
      const content = invalid ? '{}' : JSON.stringify({
        name: 'Aurora', age: 26, description: 'Historiadora fictícia que pesquisa bibliotecas.',
        traits: 'Curiosa', style: 'Natural', interests: 'Bibliotecas',
      });
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
        id: 'personality-fixture', object: 'chat.completion', created: 1700000000, model: body.model,
        choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 16, completion_tokens: 6, total_tokens: 22 },
      }));
      return;
    }
    if (!vision && body.stream === false && String(body.messages?.[0]?.content).includes('Você vai puxar assunto por conta própria')) {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({
        id: 'check-in-fixture', object: 'chat.completion', created: 1700000000, model: body.model,
        choices: [{ index: 0, message: { role: 'assistant', content: 'ei, lembrei daquela nossa conversa sobre café kkk' }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 18, completion_tokens: 10, total_tokens: 28 },
      }));
      return;
    }
    if (!body.stream || body.stream_options?.include_usage !== true) {
      response.writeHead(422).end();
      return;
    }
    const context = String(body.messages?.[0]?.content);
    if (String(body.messages?.at(-1)?.content).includes('validar-cena') && !context.includes('Café de teste')) {
      response.writeHead(422).end();
      return;
    }
    if (String(body.messages?.at(-1)?.content).includes('Atividades aquáticas para condicionamento físico') &&
        (!context.includes('Costumo nadar três vezes por semana.') || context.includes('Minha cor favorita é azul.'))) {
      response.writeHead(422).end();
      return;
    }
    if (String(body.messages?.at(-1)?.content).includes('verificar-resumo') &&
        !context.includes('Os participantes conversaram sobre livros.')) {
      response.writeHead(422).end();
      return;
    }
    const styled = String(body.messages?.at(-1)?.content).includes('validar-estilo');
    if (styled && (!context.includes('Uma carta encontrada') || !context.includes('até três trechos breves'))) {
      response.writeHead(422).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': 'text/event-stream' });
    const frame = (choices, usage) => {
      response.write(`data: ${JSON.stringify({
        id: 'test-completion',
        object: 'chat.completion.chunk',
        created: 1700000000,
        model: body.model,
        choices,
        ...(usage ? { usage } : {}),
      })}\n\n`);
    };
    const parts = styled ? ['Encontrei uma carta.\n', '\nVamos ler a primeira pista?'] : ['Resposta ', 'de teste.'];
    for (const part of parts) frame([{ index: 0, delta: { content: part }, finish_reason: null }]);
    frame([], { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 });
    response.end('data: [DONE]\n\n');
  } catch {
    response.writeHead(400).end();
  }
});

server.listen(3059, '127.0.0.1');
