import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../lib/app.js';
import { has, score } from '../lib/score.js';
import { plain } from '../lib/sources.js';

test('matches whole words', () => {
  assert.ok(!has('JavaScript developer', 'java'));
  assert.ok(has('Dev C++ y .NET', 'c++'));
  assert.ok(!has('C++ engineer', 'c'));
  assert.ok(has('Ingeniería de datos', 'ingenieria'));
});

test('scores and filters out jobs', () => {
  const profile = { roles: ['frontend'], skills: ['react'], avoid: ['senior'], locations: ['latam'] };
  const job = { title: 'Frontend Developer', description: 'React', location: 'LATAM', tags: [] };
  assert.equal(score(job, profile).score, 100);
  assert.equal(score({ ...job, title: 'Senior Frontend' }, profile).relevant, false);
  assert.equal(score({ ...job, location: 'US only' }, profile).location, 'check');
  // A skill in the description is not enough if the title isn't one of the job titles searched for.
  assert.equal(score({ ...job, title: 'US Tax Specialist' }, profile).relevant, false);
  assert.equal(score({ ...job, title: 'Senior React Full-stack Developer' }, { ...profile, roles: ['react developer'], avoid: [] }).relevant, true);
  assert.equal(score({ ...job, title: 'AI Sales Representative' }, { ...profile, roles: ['ai engineer'] }).relevant, false);
  assert.equal(score({ ...job, title: 'US Tax Specialist' }, { ...profile, roles: [] }).relevant, true);
});

test('cleans HTML', () => {
  assert.equal(plain('<p>A &amp; B</p><p>&#99999999;</p>'), 'A & B\n&#99999999;');
});

test('API: searches, keeps state and protects the server', async (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), 'jobfit-'));
  const fetchImpl = async (url) => {
    if (!url.includes('remotive')) return { ok: false, status: 503 };
    const job = { id: 1, title: 'Frontend Dev', company_name: 'Acme', url: 'https://example.com/1',
      candidate_required_location: 'Worldwide', description: 'react', publication_date: new Date().toISOString() };
    return { ok: true, json: async () => ({ jobs: [job, { ...job, id: 2, url: 'javascript:alert(1)' }] }) };
  };
  const server = createApp({ dataDir, fetchImpl, aiFor: () => null });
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

  await call('PATCH', '/api/job', { id: 'remotive:1', status: 'applied', notes: 'ok' });
  assert.equal((await call('POST', '/api/search', {})).body.added, 0);
  const [job] = (await call('GET', '/api/state')).body.jobs;
  assert.equal(job.status, 'applied');
  assert.equal(job.notes, 'ok');
  assert.equal((await call('PATCH', '/api/job', { id: '__proto__', notes: 'x' })).status, 404);

  const form = await fetch(`${base}/api/search`, { method: 'POST', body: 'a=1' });
  assert.equal(form.status, 415);
});

test('AI: adds related terms and scores jobs', async (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), 'jobfit-'));
  const date = new Date().toISOString();
  const job = (id, title) => ({ id, title, company_name: 'Acme', url: `https://example.com/${id}`,
    candidate_required_location: 'Worldwide', description: 'python', publication_date: date });
  const fetchImpl = async (url) => url.includes('remotive')
    ? { ok: true, json: async () => ({ jobs: [job(1, 'Machine Learning Engineer'), job(2, 'Sales Rep')] }) }
    : { ok: false, status: 503 };
  const asked = [];
  const ai = {
    label: 'Fake',
    ask: async ({ prompt, schema }) => {
      asked.push(prompt);
      if (schema.properties.roles) return { roles: ['Machine Learning Engineer', 'ai'], skills: [] };
      return { jobs: [{ n: 1, score: 91, reason: 'Good fit' }, { n: 7, score: 50, reason: 'x' }] };
    },
  };
  const server = createApp({ dataDir, fetchImpl, aiFor: (choice) => (choice === 'off' ? null : ai) });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); rmSync(dataDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body) => {
    const response = await fetch(base + path, body && { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return response.json();
  };

  await call('PUT', '/api/profile', { roles: ['ai'], skills: [], avoid: [], locations: ['worldwide'], ai: 'auto' });
  const result = await call('POST', '/api/search', {});
  assert.equal(result.added, 1); // "Machine Learning Engineer" is only found thanks to the related terms.
  assert.equal(result.ai.ranked, 1);
  const state = await call('GET', '/api/state');
  assert.deepEqual(state.ai.terms.roles, ['machine learning engineer']);
  assert.equal(state.jobs[0].match.score, 91);
  assert.equal(state.jobs[0].match.reason, 'Good fit');

  // Another search doesn't ask again for what is already done for this profile.
  await call('POST', '/api/search', {});
  assert.equal(asked.length, 2);

  await call('PUT', '/api/profile', { roles: ['ai'], skills: [], avoid: [], locations: ['worldwide'], ai: 'off' });
  const off = await call('GET', '/api/state');
  assert.equal(off.ai.label, null);
  assert.equal(off.profile.ai, 'off');
});

test('API keys: stored separately and never returned', async (t) => {
  const { statSync, readFileSync } = await import('node:fs');
  const dataDir = mkdtempSync(join(tmpdir(), 'jobfit-'));
  let lastKeys;
  const server = createApp({ dataDir, fetchImpl: async () => ({ ok: false, status: 503 }), aiFor: (choice, keys) => { lastKeys = keys; return null; } });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); rmSync(dataDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body) => {
    const response = await fetch(base + path, body && { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  };

  const key = 'sk-ant-api03-abcdefghijklmnop1234';
  assert.equal((await call('PUT', '/api/key', { provider: 'anthropic', key: 'hello' })).status, 400);
  assert.equal((await call('PUT', '/api/key', { provider: '__proto__', key })).status, 400);
  assert.equal((await call('PUT', '/api/key', { provider: 'anthropic', key })).status, 200);
  const state = (await call('GET', '/api/state')).body;
  assert.equal(state.ai.keys.anthropic, '…1234');
  assert.ok(!JSON.stringify(state).includes(key));
  assert.equal(lastKeys.anthropic, key);
  assert.equal(statSync(join(dataDir, 'secrets.json')).mode & 0o777, 0o600);
  await call('PUT', '/api/profile', { roles: ['x'], skills: [], avoid: [], locations: [] });
  assert.ok(!readFileSync(join(dataDir, 'data.json'), 'utf8').includes(key));

  await call('PUT', '/api/key', { provider: 'anthropic', key: '' });
  assert.equal((await call('GET', '/api/state')).body.ai.keys.anthropic, null);
});

test('resume: suggests terms with AI, or from known words without it', async (t) => {
  const dataDir = mkdtempSync(join(tmpdir(), 'jobfit-'));
  let useAI = true;
  const ai = { label: 'Fake', ask: async ({ prompt }) => ({ roles: ['Data Analyst'], skills: ['SQL', 'sql', 'Power BI'], locations: ['Colombia'], seen: prompt.includes('Bogotá') }) };
  const server = createApp({ dataDir, fetchImpl: async () => ({ ok: false, status: 503 }), aiFor: () => (useAI ? ai : null) });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); rmSync(dataDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const upload = async (name, text) => {
    const response = await fetch(`${base}/api/cv`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, data: Buffer.from(text).toString('base64') }) });
    return { status: response.status, body: await response.json() };
  };
  const cv = 'Ana Pérez, Bogotá, Colombia. Data Analyst con 3 años de experiencia en SQL, Python, Power BI y Excel. Inglés avanzado.';

  const withAI = await upload('cv.txt', cv);
  assert.deepEqual([withAI.body.roles, withAI.body.skills, withAI.body.locations], [['data analyst'], ['sql', 'power bi'], ['colombia']]);
  assert.equal(withAI.body.source, 'Fake');

  useAI = false;
  const plainCv = await upload('cv.txt', cv);
  assert.ok(plainCv.body.roles.includes('data analyst'));
  assert.ok(['sql', 'python', 'power bi', 'excel'].every((s) => plainCv.body.skills.includes(s)));
  assert.deepEqual(plainCv.body.locations, ['colombia']);

  assert.equal((await upload('photo.png', cv)).status, 400);
  assert.equal((await upload('cv.txt', 'hello')).status, 400);
  const state = await (await fetch(`${base}/api/state`)).json();
  assert.equal(state.cv.name, 'cv.txt');
});

test('resume: AI uses it when scoring and re-scores when it changes', async (t) => {
  const { statSync } = await import('node:fs');
  const dataDir = mkdtempSync(join(tmpdir(), 'jobfit-'));
  const date = new Date().toISOString();
  const fetchImpl = async (url) => url.includes('remotive')
    ? { ok: true, json: async () => ({ jobs: [{ id: 1, title: 'Data Analyst', company_name: 'Acme', url: 'https://example.com/1',
      candidate_required_location: 'Worldwide', description: 'SQL, 5 años', publication_date: date }] }) }
    : { ok: false, status: 503 };
  const rankPrompts = [];
  const ai = {
    label: 'Fake',
    ask: async ({ prompt, schema }) => {
      if (schema.properties.jobs) { rankPrompts.push(prompt); return { jobs: [{ n: 1, score: prompt.includes('Resume summary') ? 40 : 90, reason: 'x' }] }; }
      if (schema.properties.locations) return { roles: [], skills: [], locations: [], summary: '2 años como analista junior.' };
      return { roles: [], skills: [] };
    },
  };
  const server = createApp({ dataDir, fetchImpl, aiFor: () => ai });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); rmSync(dataDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body) => {
    const response = await fetch(base + path, body && { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return response.json();
  };
  const score = async () => (await call('GET', '/api/state')).jobs[0].match.score;

  await call('PUT', '/api/profile', { roles: ['data analyst'], skills: [], avoid: [], locations: ['worldwide'] });
  await call('POST', '/api/search', {});
  assert.equal(await score(), 90);

  const cv = 'Analista de datos junior con 2 años de experiencia en SQL y Excel. Vive en Lima, Perú. Inglés intermedio.';
  await call('POST', '/api/cv', { name: 'cv.txt', data: Buffer.from(cv).toString('base64') });
  assert.equal(statSync(join(dataDir, 'cv.json')).mode & 0o777, 0o600);
  assert.equal((await call('GET', '/api/state')).jobs[0].match.reason, undefined); // The previous score no longer applies.
  const result = await call('POST', '/api/search', {});
  assert.equal(result.ai.cv, true);
  assert.ok(rankPrompts.at(-1).includes('2 años como analista junior.'));
  assert.equal(await score(), 40);

  await call('DELETE', '/api/cv', {});
  assert.equal((await call('GET', '/api/state')).cv, null);
});

test('clear cache: the next search downloads again and jobs are kept', async (t) => {
  const { existsSync, readFileSync } = await import('node:fs');
  const dataDir = mkdtempSync(join(tmpdir(), 'jobfit-'));
  let calls = 0;
  const fetchImpl = async (url) => {
    if (!url.includes('remotive')) return { ok: false, status: 503 };
    calls++;
    return { ok: true, json: async () => ({ jobs: [{ id: 1, title: 'Frontend Dev', company_name: 'Acme', url: 'https://example.com/1',
      candidate_required_location: 'Worldwide', description: 'react', publication_date: new Date().toISOString() }] }) };
  };
  const server = createApp({ dataDir, fetchImpl, aiFor: () => null });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); rmSync(dataDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (method, path, body) => (await fetch(base + path, body && { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();

  await call('PUT', '/api/profile', { roles: ['frontend'], skills: [], avoid: [], locations: [] });
  await call('POST', '/api/search', {});
  await call('PATCH', '/api/job', { id: 'remotive:1', status: 'saved' });
  await call('POST', '/api/search', {});
  assert.equal(calls, 1); // The second one uses the cache.

  await call('DELETE', '/api/cache', {});
  assert.deepEqual(JSON.parse(readFileSync(join(dataDir, 'cache.json'), 'utf8')), {});
  const state = await call('GET', '/api/state');
  assert.equal(state.lastSearch, null);
  assert.equal(state.jobs[0].status, 'saved');
  await call('POST', '/api/search', {});
  assert.equal(calls, 2);
  assert.ok(existsSync(join(dataDir, 'cache.json')));
});

test('renames statuses saved by older versions', async (t) => {
  const { writeFileSync } = await import('node:fs');
  const dataDir = mkdtempSync(join(tmpdir(), 'jobfit-'));
  const job = { id: 'remotive:1', title: 'Frontend Dev', url: 'https://example.com/1', location: 'Worldwide', description: '', tags: [], notes: '' };
  writeFileSync(join(dataDir, 'data.json'), JSON.stringify({
    profile: { roles: ['frontend'], skills: [], avoid: [], locations: ['worldwide'] },
    jobs: { 'remotive:1': { ...job, status: 'postulada' }, 'remotive:2': { ...job, id: 'remotive:2', status: 'descartada' } },
    lastSearch: null,
  }));
  const server = createApp({ dataDir, fetchImpl: async () => ({ ok: false, status: 503 }), aiFor: () => null });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.close(); rmSync(dataDir, { recursive: true, force: true }); });
  const state = await (await fetch(`http://127.0.0.1:${server.address().port}/api/state`)).json();
  assert.deepEqual(state.jobs.map((j) => j.status).sort(), ['applied', 'discarded']);
});
