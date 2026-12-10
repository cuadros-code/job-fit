import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { DEFAULT_PROFILE, score } from './score.js';
import { SOURCES, plain } from './sources.js';
import { jsonFile } from './store.js';

export const STATUSES = ['nueva', 'guardada', 'postulada', 'entrevista', 'oferta', 'descartada'];
const CACHE_MS = 6 * 60 * 60 * 1000; // Remotive pide no consultar más de 4 veces al día.
const MAX_AGE_MS = 45 * 24 * 60 * 60 * 1000;
const PAGE = new URL('../public/index.html', import.meta.url);

const httpError = (status, message) => Object.assign(new Error(message), { status });
const isWebUrl = (url) => /^https?:\/\//i.test(url ?? '');
const list = (value) =>
  (Array.isArray(value) ? value : []).map((v) => String(v).trim()).filter(Boolean).slice(0, 40);

export function createApp({ dataDir, fetchImpl = fetch }) {
  const db = jsonFile(dataDir, 'data.json', { profile: DEFAULT_PROFILE, jobs: {}, lastSearch: null });
  const cache = jsonFile(dataDir, 'cache.json', {});
  let searching = null;

  async function search() {
    const { profile } = db.read();
    if (!profile.roles.length) throw httpError(400, 'Añade al menos un cargo en tu perfil.');
    const cached = cache.read();
    const found = [];
    const report = [];

    await Promise.all(
      Object.values(SOURCES).map(async (source) => {
        let count = 0;
        try {
          for (const url of source.urls(profile)) {
            let entry = cached[url];
            if (!entry || Date.now() - entry.at > CACHE_MS) {
              const response = await fetchImpl(url, {
                headers: { 'User-Agent': 'buscador-empleo-local/0.1', Accept: 'application/json' },
                signal: AbortSignal.timeout(30000),
              });
              if (!response.ok) throw new Error(`HTTP ${response.status}`);
              entry = { at: Date.now(), jobs: source.parse(await response.json()) };
              cached[url] = entry;
            }
            count += entry.jobs.length;
            found.push(...entry.jobs.map((job) => ({ ...job, source: source.name })));
          }
          report.push({ source: source.name, count });
        } catch (error) {
          report.push({ source: source.name, count, error: error.message });
        }
      }),
    );

    for (const [url, entry] of Object.entries(cached)) {
      if (Date.now() - entry.at > CACHE_MS) delete cached[url];
    }
    cache.write(cached);

    // Se vuelve a leer: el usuario pudo cambiar estados mientras se consultaban las fuentes.
    const data = db.read();
    let added = 0;
    for (const job of found) {
      if (!job.title || !isWebUrl(job.url)) continue;
      if (job.date && Date.now() - new Date(job.date) > MAX_AGE_MS) continue;
      const old = data.jobs[job.id];
      if (!old && !score(job, data.profile).relevant) continue;
      if (!old) added++;
      data.jobs[job.id] = {
        status: 'nueva',
        notes: '',
        ...old,
        ...job,
        description: job.description.slice(0, 6000),
      };
    }
    data.lastSearch = { at: new Date().toISOString(), added, report };
    db.write(data);
    return data.lastSearch;
  }

  function state() {
    const data = db.read();
    const jobs = Object.values(data.jobs)
      .map((job) => ({ ...job, match: score(job, data.profile) }))
      // Lo que el usuario ya marcó se muestra siempre, aunque el perfil cambie.
      .filter((job) => job.status !== 'nueva' || job.match.relevant)
      .sort((a, b) => b.match.score - a.match.score || String(b.date).localeCompare(String(a.date)));
    return { profile: data.profile, lastSearch: data.lastSearch, statuses: STATUSES, jobs };
  }

  function saveProfile(body) {
    const data = db.read();
    data.profile = {
      roles: list(body.roles),
      skills: list(body.skills),
      avoid: list(body.avoid),
      locations: list(body.locations),
    };
    db.write(data);
  }

  function updateJob(body) {
    const data = db.read();
    const job = Object.hasOwn(data.jobs, body.id) ? data.jobs[body.id] : null;
    if (!job) throw httpError(404, 'Oferta no encontrada.');
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) throw httpError(400, 'Estado no válido.');
      job.status = body.status;
      if (body.status === 'postulada') job.appliedAt ??= new Date().toISOString();
    }
    if (body.notes !== undefined) job.notes = String(body.notes).slice(0, 5000);
    db.write(data);
  }

  function addJob(body) {
    const title = String(body.title ?? '').trim();
    const url = String(body.url ?? '').trim();
    if (!title || !isWebUrl(url)) throw httpError(400, 'Faltan el título o un enlace http(s).');
    const data = db.read();
    const id = `manual:${createHash('sha1').update(url).digest('hex').slice(0, 16)}`;
    if (data.jobs[id]) throw httpError(409, 'Esa oferta ya está guardada.');
    data.jobs[id] = {
      id,
      title,
      url,
      company: String(body.company ?? '').trim(),
      location: String(body.location ?? '').trim(),
      salary: '',
      tags: [],
      description: plain(body.description).slice(0, 6000),
      date: new Date().toISOString(),
      source: 'Manual',
      status: 'guardada',
      notes: '',
    };
    db.write(data);
  }

  async function readBody(req) {
    // Exigir JSON impide que otra web envíe formularios a este servidor local.
    if (!req.headers['content-type']?.startsWith('application/json')) {
      throw httpError(415, 'Se esperaba JSON.');
    }
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 200000) throw httpError(413, 'Demasiado grande.');
    }
    try {
      return JSON.parse(raw || '{}') ?? {};
    } catch {
      throw httpError(400, 'JSON no válido.');
    }
  }

  return createServer(async (req, res) => {
    const send = (status, body, type = 'application/json') => {
      res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
      res.end(type === 'application/json' ? JSON.stringify(body) : body);
    };
    try {
      // Rechaza otros nombres de host (DNS rebinding).
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '')) {
        throw httpError(403, 'Host no permitido.');
      }
      const route = `${req.method} ${req.url.split('?')[0]}`;
      if (route === 'GET /') return send(200, readFileSync(PAGE, 'utf8'), 'text/html');
      if (route === 'GET /api/state') return send(200, state());
      if (route === 'POST /api/search') {
        await readBody(req);
        searching ??= search().finally(() => (searching = null));
        return send(200, await searching);
      }
      const actions = { 'PUT /api/profile': saveProfile, 'PATCH /api/job': updateJob, 'POST /api/job': addJob };
      if (actions[route]) {
        actions[route](await readBody(req));
        return send(200, { ok: true });
      }
      throw httpError(404, 'No existe.');
    } catch (error) {
      send(error.status ?? 500, { error: error.message });
    }
  });
}
