import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { cvKeywords, cvText } from './cv.js';
import { AI_CHOICES, createAI, detectProvider, expandTerms, rankJobs, summarizeCv } from './ai.js';
import { DEFAULT_PROFILE, score } from './score.js';
import { SOURCES, plain } from './sources.js';
import { jsonFile } from './store.js';

export const STATUSES = ['new', 'saved', 'applied', 'interview', 'offer', 'discarded'];
// Status names used by versions before 0.2; renamed on startup.
const LEGACY_STATUS = { nueva: 'new', guardada: 'saved', postulada: 'applied', entrevista: 'interview', oferta: 'offer', descartada: 'discarded' };
const CACHE_MS = 6 * 60 * 60 * 1000; // Remotive asks for no more than 4 requests a day.
const MAX_AGE_MS = 45 * 24 * 60 * 60 * 1000;
const PAGE = new URL('../public/index.html', import.meta.url);
const RANK_MAX = 60; // Jobs the AI reviews per search (the best by keywords).
const RANK_BATCH = 20;

// Identifies the profile: when it changes, AI-related terms and AI scores are rebuilt.
const profileKey = (p) =>
  createHash('sha1').update(JSON.stringify([p.roles, p.skills, p.avoid, p.locations])).digest('hex').slice(0, 12);

// AI scores depend on the profile and the resume: if either changes, jobs are scored again.
// Bump RANK_VERSION when the scoring instructions change (e.g. reasons in English) to re-score.
const RANK_VERSION = 'en1';
const rankKey = (profile, cv) => `${profileKey(profile)}:${RANK_VERSION}` + (cv?.hash ? `:${cv.hash}` : '');

// Profile plus the AI-suggested terms (only if they were generated for this same profile).
function effective(profile, terms) {
  if (!terms || terms.key !== profileKey(profile)) return profile;
  const ignore = new Set(profile.ignore ?? []);
  const merge = (a, b) => [...new Set([...a, ...b.filter((t) => !ignore.has(t))])];
  return { ...profile, roles: merge(profile.roles, terms.roles), skills: merge(profile.skills, terms.skills) };
}

function migrate(db) {
  const data = db.read();
  let changed = false;
  for (const job of Object.values(data.jobs ?? {})) {
    if (LEGACY_STATUS[job.status]) {
      job.status = LEGACY_STATUS[job.status];
      changed = true;
    }
  }
  if (changed) db.write(data);
}

const httpError = (status, message) => Object.assign(new Error(message), { status });
const isWebUrl = (url) => /^https?:\/\//i.test(url ?? '');
const list = (value) =>
  (Array.isArray(value) ? value : []).map((v) => String(v).trim()).filter(Boolean).slice(0, 40);

export function createApp({ dataDir, fetchImpl = fetch, aiFor = (choice, keys) => createAI(detectProvider(choice, process.env, keys)) }) {
  const db = jsonFile(dataDir, 'data.json', { profile: DEFAULT_PROFILE, jobs: {}, lastSearch: null });
  const cache = jsonFile(dataDir, 'cache.json', {});
  // API keys entered in the app: separate file, readable only by the user, never sent back to the browser.
  const secrets = jsonFile(dataDir, 'secrets.json', {}, 0o600);
  // Resume text and summary, so AI can compare each job with your experience. Readable only by the user.
  const cvStore = jsonFile(dataDir, 'cv.json', {}, 0o600);
  // The page is read at startup, so it never runs ahead of the server that serves it.
  const page = readFileSync(PAGE, 'utf8');
  migrate(db);
  let searching = null;

  async function search() {
    const { profile, aiTerms } = db.read();
    if (!profile.roles.length) throw httpError(400, 'Add at least one job title to search for.');
    const key = profileKey(profile);
    const ai = aiFor(profile.ai ?? 'auto', secrets.read());
    const aiReport = ai && { provider: ai.label, ranked: 0 };
    let terms = aiTerms?.key === key ? aiTerms : null;
    if (ai && !terms) {
      try {
        terms = { key, ...(await expandTerms(ai, profile)) };
      } catch (error) {
        aiReport.error = `Could not add related terms: ${error.message}`;
      }
    }
    const wide = effective(profile, terms);
    const cached = cache.read();
    const found = [];
    const report = [];

    await Promise.all(
      Object.values(SOURCES).map(async (source) => {
        let count = 0;
        try {
          for (const url of source.urls(wide)) {
            let entry = cached[url];
            if (!entry || Date.now() - entry.at > CACHE_MS) {
              const response = await fetchImpl(url, {
                headers: { 'User-Agent': 'jobfit-local/0.2', Accept: 'application/json' },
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

    // Read again: the user may have changed statuses while the sources were being fetched.
    const data = db.read();
    if (terms) data.aiTerms = terms;
    let added = 0;
    for (const job of found) {
      if (!job.title || !isWebUrl(job.url)) continue;
      if (job.date && Date.now() - new Date(job.date) > MAX_AGE_MS) continue;
      const old = data.jobs[job.id];
      if (!old && !score(job, wide).relevant) continue;
      if (!old) added++;
      data.jobs[job.id] = {
        status: 'new',
        notes: '',
        ...old,
        ...job,
        description: job.description.slice(0, 6000),
      };
    }
    data.lastSearch = { at: new Date().toISOString(), added, report, ai: aiReport };
    db.write(data);
    if (ai) await rank(ai, rankKey(profile, cvStore.read()), wide, aiReport);
    return aiReport ? { ...data.lastSearch, ai: aiReport } : data.lastSearch;
  }

  // AI reads the new jobs it hasn't scored for this profile yet and gives each a score and a reason.
  async function rank(ai, key, wide, aiReport) {
    const cv = cvStore.read();
    if (cv.text && !cv.summary) {
      try {
        cv.summary = await summarizeCv(ai, cv.text);
        cvStore.write(cv);
      } catch (error) {
        aiReport.error = `Could not summarize your resume: ${error.message}`;
      }
    }
    aiReport.cv = Boolean(cv.summary);
    const pending = Object.values(db.read().jobs)
      .filter((j) => j.status === 'new' && j.ai?.key !== key)
      .map((j) => ({ j, m: score(j, wide) }))
      .filter(({ m }) => m.relevant)
      .sort((a, b) => b.m.score - a.m.score)
      .slice(0, RANK_MAX)
      .map(({ j }) => j);
    const batches = [];
    for (let i = 0; i < pending.length; i += RANK_BATCH) batches.push(pending.slice(i, i + RANK_BATCH));
    const results = await Promise.allSettled(batches.map((batch) => rankJobs(ai, wide, batch, cv.summary)));
    const data = db.read();
    for (const result of results) {
      if (result.status === 'rejected') {
        aiReport.error = `AI could not score some jobs: ${result.reason.message}`;
        continue;
      }
      for (const [id, verdict] of result.value) {
        if (!data.jobs[id]) continue;
        data.jobs[id].ai = { key, ...verdict };
        aiReport.ranked++;
      }
    }
    data.lastSearch = { ...data.lastSearch, ai: aiReport };
    db.write(data);
  }

  function state() {
    const data = db.read();
    const key = profileKey(data.profile);
    const cv = cvStore.read();
    const scoredWith = rankKey(data.profile, cv);
    const wide = effective(data.profile, data.aiTerms);
    const jobs = Object.values(data.jobs)
      .map((job) => {
        const match = score(job, wide);
        if (job.ai?.key === scoredWith) Object.assign(match, { keywords: match.score, score: job.ai.score, reason: job.ai.reason });
        return { ...job, match };
      })
      // Jobs the user already moved are always shown, even if the profile changes.
      .filter((job) => job.status !== 'new' || job.match.relevant)
      .sort((a, b) => b.match.score - a.match.score || String(b.date).localeCompare(String(a.date)));
    const keys = secrets.read();
    const ai = aiFor(data.profile.ai ?? 'auto', keys);
    const masked = (k) => (k ? `…${k.slice(-4)}` : null);
    const terms = data.aiTerms?.key === key ? { roles: data.aiTerms.roles, skills: data.aiTerms.skills } : null;
    return {
      profile: { ai: 'auto', ignore: [], ...data.profile },
      lastSearch: data.lastSearch,
      cv: cv.name ? { name: cv.name, at: cv.at, summary: Boolean(cv.summary) } : null,
      statuses: STATUSES,
      ai: { label: ai?.label ?? null, choices: AI_CHOICES, terms, keys: { anthropic: masked(keys.anthropic), openai: masked(keys.openai) } },
      jobs,
    };
  }

  function saveProfile(body) {
    const data = db.read();
    data.profile = {
      roles: list(body.roles),
      skills: list(body.skills),
      avoid: list(body.avoid),
      locations: list(body.locations),
      ai: AI_CHOICES.includes(body.ai) ? body.ai : 'auto',
      ignore: list(body.ignore).map((t) => t.toLowerCase()), // AI terms the user turned off.
    };
    db.write(data);
  }

  // Saves the Anthropic or OpenAI key, or removes it when empty.
  function saveKey(body) {
    const formats = { anthropic: /^sk-ant-[\w-]{10,250}$/, openai: /^sk-[\w-]{10,250}$/ };
    if (!Object.hasOwn(formats, body.provider)) throw httpError(400, 'Unknown provider.');
    const key = String(body.key ?? '').trim();
    const keys = secrets.read();
    if (!key) delete keys[body.provider];
    else if (!formats[body.provider].test(key)) {
      throw httpError(400, body.provider === 'anthropic' ? 'Claude keys start with "sk-ant-".' : 'OpenAI keys start with "sk-".');
    } else keys[body.provider] = key;
    secrets.write(keys);
  }

  function updateJob(body) {
    const data = db.read();
    const job = Object.hasOwn(data.jobs, body.id) ? data.jobs[body.id] : null;
    if (!job) throw httpError(404, 'Job not found.');
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) throw httpError(400, 'Unknown status.');
      job.status = body.status;
      if (body.status === 'applied') job.appliedAt ??= new Date().toISOString();
    }
    if (body.notes !== undefined) job.notes = String(body.notes).slice(0, 5000);
    db.write(data);
  }

  function addJob(body) {
    const title = String(body.title ?? '').trim();
    const url = String(body.url ?? '').trim();
    if (!title || !isWebUrl(url)) throw httpError(400, 'Add a title and an http(s) link.');
    const data = db.read();
    const id = `manual:${createHash('sha1').update(url).digest('hex').slice(0, 16)}`;
    if (data.jobs[id]) throw httpError(409, 'You already saved this job.');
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
      status: 'saved',
      notes: '',
    };
    db.write(data);
  }

  // Reads the resume and returns suggested terms; the user picks which to add.
  // Its text and summary are kept in cv.json so AI can compare each job with your experience.
  async function readCv(body) {
    const name = String(body.name ?? '').slice(0, 200);
    const buffer = Buffer.from(String(body.data ?? ''), 'base64');
    if (!buffer.length) throw httpError(400, 'The file is empty.');
    const text = await cvText(buffer, name);
    const { summary, ...result } = await cvKeywords(text, aiFor(db.read().profile.ai ?? 'auto', secrets.read()));
    const hash = createHash('sha1').update(text).digest('hex').slice(0, 12);
    cvStore.write({ name, at: new Date().toISOString(), hash, text, summary });
    return result;
  }

  // Clears cached source responses and AI-added terms so the next search starts fresh.
  // Your jobs and their statuses are kept.
  function clearCache() {
    cache.write({});
    const data = db.read();
    delete data.aiTerms;
    data.lastSearch = null;
    db.write(data);
  }

  function forgetCv() {
    cvStore.write({});
  }

  async function readBody(req, max = 200000) {
    // Requiring JSON stops other websites from posting forms to this local server.
    if (!req.headers['content-type']?.startsWith('application/json')) {
      throw httpError(415, 'Expected JSON.');
    }
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > max) throw httpError(413, max > 200000 ? 'The file is too large (6 MB max).' : 'Request too large.');
    }
    try {
      return JSON.parse(raw || '{}') ?? {};
    } catch {
      throw httpError(400, 'Invalid JSON.');
    }
  }

  return createServer(async (req, res) => {
    const send = (status, body, type = 'application/json') => {
      res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
      res.end(type === 'application/json' ? JSON.stringify(body) : body);
    };
    try {
      // Reject other host names (DNS rebinding).
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '')) {
        throw httpError(403, 'Host not allowed.');
      }
      const route = `${req.method} ${req.url.split('?')[0]}`;
      if (route === 'GET /') return send(200, page, 'text/html');
      if (route === 'GET /api/state') return send(200, state());
      if (route === 'POST /api/search') {
        await readBody(req);
        searching ??= search().finally(() => (searching = null));
        return send(200, await searching);
      }
      if (route === 'POST /api/cv') return send(200, await readCv(await readBody(req, 8_500_000)));
      const actions = { 'DELETE /api/cache': clearCache, 'DELETE /api/cv': forgetCv, 'PUT /api/profile': saveProfile, 'PUT /api/key': saveKey, 'PATCH /api/job': updateJob, 'POST /api/job': addJob };
      if (actions[route]) {
        actions[route](await readBody(req));
        return send(200, { ok: true });
      }
      throw httpError(404, 'Not found.');
    } catch (error) {
      send(error.status ?? 500, { error: error.message });
    }
  });
}
