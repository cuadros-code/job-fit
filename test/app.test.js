import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../lib/app.js';
import { has, score } from '../lib/score.js';
import { plain } from '../lib/sources.js';

test('coincide por palabra completa', () => {
  assert.ok(!has('JavaScript developer', 'java'));
  assert.ok(has('Dev C++ y .NET', 'c++'));
  assert.ok(!has('C++ engineer', 'c'));
  assert.ok(has('Ingeniería de datos', 'ingenieria'));
});

test('puntúa y descarta', () => {
  const profile = { roles: ['frontend'], skills: ['react'], avoid: ['senior'], locations: ['latam'] };
  const job = { title: 'Frontend Developer', description: 'React', location: 'LATAM', tags: [] };
  assert.equal(score(job, profile).score, 100);
  assert.equal(score({ ...job, title: 'Senior Frontend' }, profile).relevant, false);
  assert.equal(score({ ...job, location: 'US only' }, profile).location, 'revisar');
});

test('limpia HTML', () => {
  assert.equal(plain('<p>A &amp; B</p><p>&#99999999;</p>'), 'A & B\n&#99999999;');
});

test('API: buscar, conservar estado y proteger el servidor', async (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), 'buscador-'));
  const fetchImpl = async (url) => {
    if (!url.includes('remotive')) return { ok: false, status: 503 };
    const job = { id: 1, title: 'Frontend Dev', company_name: 'Acme', url: 'https://example.com/1',
      candidate_required_location: 'Worldwide', description: 'react', publication_date: new Date().toISOString() };
    return { ok: true, json: async () => ({ jobs: [job, { ...job, id: 2, url: 'javascript:alert(1)' }] }) };
  };
  const server = createApp({ dataDir, fetchImpl });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); rmSync(dataDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body) => {
    const response = await fetch(base + path, body && { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  };

  assert.equal((await call('POST', '/api/search', {})).status, 400);
  await call('PUT', '/api/profile', { roles: ['frontend'], skills: ['react'], avoid: [], locations: ['worldwide'] });
  const first = await call('POST', '/api/search', {});
  assert.equal(first.body.added, 1);
  assert.equal(first.body.report.filter((r) => r.error).length, 3);

  await call('PATCH', '/api/job', { id: 'remotive:1', status: 'postulada', notes: 'ok' });
  assert.equal((await call('POST', '/api/search', {})).body.added, 0);
  const [job] = (await call('GET', '/api/state')).body.jobs;
  assert.equal(job.status, 'postulada');
  assert.equal(job.notes, 'ok');
  assert.equal((await call('PATCH', '/api/job', { id: '__proto__', notes: 'x' })).status, 404);

  const form = await fetch(`${base}/api/search`, { method: 'POST', body: 'a=1' });
  assert.equal(form.status, 415);
});
