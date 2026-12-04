import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sameOrigin } from '../src/modules/security/origin.ts';

test('public origin works with an internal request URL behind a proxy', () => {
  const request = new Request('http://localhost:3000/api/chat', {
    headers: { origin: 'https://companion.example', 'x-forwarded-host': 'other.example' },
  });
  assert.equal(sameOrigin(request, 'https://companion.example'), true);
});

test('missing and foreign origins are rejected; forwarded headers do not override configuration', () => {
  const request = new Request('https://foreign.example/api/chat', { headers: {
    origin: 'https://foreign.example',
    'x-forwarded-host': 'foreign.example',
  } });
  assert.equal(sameOrigin(request, 'https://companion.example'), false);
  assert.equal(sameOrigin(new Request('https://companion.example'), 'https://companion.example'), false);
  assert.equal(sameOrigin(request, 'invalid config'), false);
});

test('uses the request origin when no public URL is configured', () => {
  const request = new Request('http://localhost:3000/api/chat', { headers: { origin: 'http://localhost:3000' } });
  assert.equal(sameOrigin(request, ''), true);
});
