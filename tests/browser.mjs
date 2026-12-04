import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

if (process.env.SMOKE_TEST_INSTANCE !== 'true') throw new Error('Use um ambiente de testes isolado.');
const baseURL = new URL(process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000');
if (!['localhost', '127.0.0.1'].includes(baseURL.hostname)) throw new Error('O teste requer um host local.');
const out = process.env.SMOKE_SCREENSHOTS_DIR;
if (out) await mkdir(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.SMOKE_CHROMIUM_PATH });
const errors = [];

async function verifyViewport(page, url) {
  await page.goto(url);
  await page.locator('main').waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'overflow em ' + url);
}

try {
  const desktop = await browser.newPage({ baseURL: baseURL.origin, viewport: { width: 1440, height: 950 }, reducedMotion: 'reduce' });
  desktop.setDefaultTimeout(10000);
  desktop.on('pageerror', error => errors.push(error.message));
  await verifyViewport(desktop, '/');
  if (out) await desktop.screenshot({ path: resolve(out, 'inicio-desktop.png'), fullPage: true });

  await desktop.goto('/login');
  await desktop.getByRole('button', { name: 'Criar conta' }).click();
  const suffix = randomUUID().replaceAll('-', '').slice(0, 12);
  await desktop.getByLabel('Nome', { exact: true }).fill('Conta de teste');
  await desktop.getByLabel('Nome de usuário').fill('visual' + suffix);
  await desktop.getByLabel('E-mail').fill('visual-' + suffix + '@example.com');
  await desktop.getByLabel('Senha', { exact: true }).fill('Visual-ci-' + suffix);
  await desktop.getByRole('checkbox').check();
  await desktop.getByRole('button', { name: 'Cadastrar' }).click();
  await desktop.waitForURL('**/workspace', { timeout: 12000 }).catch(async error => {
    console.log('At', desktop.url(), 'alert:', await desktop.getByRole('alert').allTextContents());
    throw error;
  });
  await desktop.getByRole('button', { name: 'Criar personagem', exact: true }).last().click();
  await desktop.getByLabel('Nome', { exact: true }).fill('Maya');
  await desktop.getByLabel('Descrição', { exact: true }).fill('Fotógrafa fictícia que adora descobrir livrarias.');
  await desktop.getByRole('button', { name: 'Continuar' }).click();
  await desktop.getByLabel('Traços').fill('Curiosa e observadora');
  await desktop.getByRole('button', { name: 'Criar', exact: true }).click();
  await desktop.getByRole('button', { name: 'Preferências da conversa', exact: true }).click();
  await desktop.getByRole('dialog').waitFor();
  await desktop.getByRole('button', { name: 'Cena e rotina' }).click();
  await desktop.getByLabel('Cenário').fill('Café de teste');
  await desktop.getByLabel('Situação atual').fill('Estamos escolhendo um livro.');
  await desktop.getByRole('button', { name: 'Salvar contexto' }).click();
  await desktop.getByRole('status').filter({ hasText: 'Contexto salvo.' }).waitFor();
  await desktop.getByRole('button', { name: 'Iniciativa', exact: true }).click();
  await desktop.getByRole('checkbox', { name: 'Deixar a personagem puxar assunto' }).check();
  await desktop.getByLabel('Tempo sem conversar').selectOption('24');
  await desktop.getByRole('button', { name: 'Salvar iniciativa' }).click();
  await desktop.getByRole('status').filter({ hasText: 'Mensagens programadas atualizadas.' }).waitFor();
  await desktop.getByRole('button', { name: 'Histórico', exact: true }).click();
  await desktop.getByText('Lembretes', { exact: true }).click();
  const local = await desktop.evaluate(() => {
    const due = new Date(Date.now() + 86_400_000);
    return new Date(+due - due.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  await desktop.getByLabel('Texto do lembrete').fill('Separar os livros para devolução');
  await desktop.getByLabel('Data e hora do lembrete').fill(local);
  await desktop.getByRole('checkbox', { name: 'Repetir a cada ano' }).check();
  await desktop.getByRole('button', { name: 'Agendar lembrete' }).click();
  await desktop.getByRole('status').filter({ hasText: 'Lembrete agendado.' }).waitFor();
  if (out) await desktop.screenshot({ path: resolve(out, 'lembretes-desktop.png') });
  await desktop.getByRole('button', { name: 'Cancelar lembrete' }).click();
  await desktop.getByRole('status').filter({ hasText: 'Lembrete removido.' }).waitFor();

  await desktop.keyboard.press('Escape');
  await desktop.getByRole('dialog').waitFor({ state: 'hidden' });
  await desktop.keyboard.press('Tab');
  assert.ok(await desktop.evaluate(() => document.activeElement !== document.body));
  await desktop.getByLabel('Mensagem', { exact: true }).fill('validar-cena');
  const send = desktop.getByRole('button', { name: 'Enviar', exact: true });
  await send.locator('svg').waitFor();
  assert.ok((await send.locator('svg').boundingBox()).width >= 20);
  await send.click();
  await desktop.locator('.bubble:not(.user)').filter({ hasText: 'Resposta de teste.' }).waitFor();
  if (out) await desktop.screenshot({ path: resolve(out, 'conversa-desktop.png') });
  if (process.env.SMOKE_VISION_FIXTURE === 'true') {
    await desktop.getByRole('button', { name: 'Anexar imagem' }).waitFor();
    await desktop.locator('.composer input[type="file"]').setInputFiles(resolve('tests/fixtures/ocr.png'));
    await desktop.getByAltText('Prévia do anexo').waitFor();
    assert.equal(await send.isEnabled(), false);
    await desktop.getByRole('checkbox', { name: /Autorizo o envio da imagem/ }).check();
    await send.click();
    await desktop.getByAltText('Imagem anexada à mensagem').waitFor();
    await desktop.getByAltText('Prévia do anexo').waitFor({ state: 'hidden' });
    await desktop.waitForFunction(() => {
      const image = document.querySelector('.chat-attachment-image img');
      return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
    });
    if (out) await desktop.screenshot({ path: resolve(out, 'anexo-desktop.png') });
  }

  await desktop.getByRole('button', { name: 'Gerenciar memórias' }).click();
  await desktop.getByText('Resumo da conversa', { exact: true }).click();
  await desktop.getByRole('button', { name: 'Gerar resumo' }).click();
  await desktop.getByText('Os participantes conversaram sobre livros.', { exact: true }).waitFor();
  await desktop.getByRole('button', { name: 'Apagar resumo' }).click();
  await desktop.getByText('Os participantes conversaram sobre livros.', { exact: true }).waitFor({ state: 'hidden' });
  await desktop.keyboard.press('Escape');
  await desktop.getByRole('dialog').waitFor({ state: 'hidden' });

  await desktop.getByRole('button', { name: 'Preferências da conversa', exact: true }).click();
  await desktop.getByRole('button', { name: 'Respostas', exact: true }).click();
  await desktop.getByLabel('Evento narrativo opcional').selectOption('found-letter');
  await desktop.getByRole('checkbox', { name: 'Mostrar respostas em balões consecutivos' }).check();
  await desktop.getByRole('button', { name: 'Salvar estilo da conversa' }).click();
  await desktop.getByRole('status').filter({ hasText: 'Preferências de resposta salvas.' }).waitFor();
  await desktop.keyboard.press('Escape');
  await desktop.getByLabel('Mensagem', { exact: true }).fill('validar-estilo');
  await send.click();
  await desktop.locator('.bubble-part').filter({ hasText: 'Vamos ler a primeira pista?' }).waitFor();
  assert.equal(await desktop.locator('.bubble-part').count(), 2);
  if (out) await desktop.screenshot({ path: resolve(out, 'baloes-consecutivos-desktop.png') });

  const mobile = await browser.newPage({ baseURL: baseURL.origin, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  mobile.on('pageerror', error => errors.push(error.message));
  await verifyViewport(mobile, '/');
  if (out) await mobile.screenshot({ path: resolve(out, 'inicio-mobile.png'), fullPage: true });
  await verifyViewport(mobile, '/explore');
  await verifyViewport(mobile, '/login');
  await mobile.context().addCookies(await desktop.context().cookies());
  await verifyViewport(mobile, '/workspace');
  await mobile.getByRole('button', { name: /Maya/ }).click();
  await mobile.locator('.bubble:not(.user)').filter({ hasText: 'Resposta de teste.' }).last().waitFor();
  await mobile.locator('.bubble-part').filter({ hasText: 'Vamos ler a primeira pista?' }).waitFor();
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'overflow no chat mobile');
  if (out) await mobile.screenshot({ path: resolve(out, 'conversa-mobile.png') });
  const back = mobile.getByRole('button', { name: 'Voltar', exact: true });
  await back.click();
  await mobile.getByRole('button', { name: /Maya/ }).waitFor();
  assert.deepEqual(errors, []);
  console.log('Chromium: cadastro, criação, cena, chat, teclado e navegação mobile passaram.');
} finally {
  await browser.close();
}
