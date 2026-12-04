import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGeneratedProfile } from '../src/engines/personality/generated-profile.ts';

const base = { name: 'Aurora', age: 28, description: 'Uma bibliotecária curiosa.' };

test('normaliza um perfil em português com idade em texto e interesses em lista', () => {
  const data = { personagem: { nome: 'Aurora', idade: '28 anos', descrição: base.description,
    traços: ['Reservada', 'Curiosa'], interesses: ['Livros', 'História'] } };
  const result = parseGeneratedProfile('Aqui está o perfil.\n```json\n' + JSON.stringify(data) + '\n```');
  assert.deepEqual(result, { ok: true, profile: { ...base, traits: 'Reservada, Curiosa',
    style: '', interests: 'Livros, História' } });
});

test('preserva o formato aceito pelo formulário e aceita texto ao redor do objeto', () => {
  const profile = { ...base, traits: 'Curiosa', style: 'Direto', interests: 'Livros' };
  const result = parseGeneratedProfile('Perfil gerado:\n' + JSON.stringify(profile) + '\nFim.');
  assert.deepEqual(result, { ok: true, profile });
});

test('identifica JSON inválido, lista de perfis e campos obrigatórios inválidos', () => {
  assert.deepEqual(parseGeneratedProfile('{"name":'), { ok: false, reason: 'invalid_json' });
  assert.deepEqual(parseGeneratedProfile(JSON.stringify([base])), { ok: false, reason: 'expected_object' });
  const result = parseGeneratedProfile(JSON.stringify({ ...base, name: '', age: '17 anos' }));
  assert.deepEqual(result, { ok: false, reason: 'invalid_fields', fields: [
    { field: 'name', code: 'too_small' }, { field: 'age', code: 'too_small' },
  ] });
});
