const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function plain(html) {
  return String(html ?? '')
    .replace(/<(br|\/p|\/li|\/h\d|\/div)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
      if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? m;
      const code = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
      return code <= 0x10ffff ? String.fromCodePoint(code) : m;
    })
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

const iso = (value) => {
  const d = new Date(typeof value === 'number' ? value * 1000 : value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

const money = (min, max) => (min || max ? `USD ${[min, max].filter(Boolean).join(' - ')}` : '');

const GOB_MODALITY = {
  fully_remote: 'Worldwide (remoto)',
  remote_local: 'Remoto con restricción de país',
  hybrid: 'Híbrido',
  no_remote: 'Presencial',
};

export const SOURCES = {
  getonbrd: {
    name: 'Get on Board',
    urls: (profile) =>
      profile.roles.slice(0, 5).map(
        (q) =>
          `https://www.getonbrd.com/api/v0/search/jobs?query=${encodeURIComponent(q)}&per_page=50&expand=%5B%22company%22%5D`,
      ),
    parse: (data) =>
      data.data.map(({ id, attributes: a, links }) => ({
        id: `getonbrd:${id}`,
        title: a.title,
        company: a.company?.data?.attributes?.name ?? '',
        url: links?.public_url,
        location: [GOB_MODALITY[a.remote_modality], ...(a.countries ?? []).filter((c) => c !== 'Remote')]
          .filter(Boolean)
          .join(', '),
        salary: money(a.min_salary, a.max_salary),
        tags: [],
        description: plain([a.description, a.functions, a.desirable].join('\n')),
        date: iso(a.published_at),
      })),
  },
  remotive: {
    name: 'Remotive',
    urls: () => ['https://remotive.com/api/remote-jobs'],
    parse: (data) =>
      data.jobs.map((j) => ({
        id: `remotive:${j.id}`,
        title: j.title,
        company: j.company_name,
        url: j.url,
        location: j.candidate_required_location,
        salary: j.salary ?? '',
        tags: j.tags ?? [],
        description: plain(j.description),
        date: iso(j.publication_date),
      })),
  },
  remoteok: {
    name: 'Remote OK',
    urls: () => ['https://remoteok.com/api'],
    parse: (data) =>
      data
        .filter((j) => j.id && j.position)
        .map((j) => ({
          id: `remoteok:${j.id}`,
          title: plain(j.position),
          company: plain(j.company),
          url: j.url,
          location: j.location,
          salary: money(j.salary_min, j.salary_max),
          tags: j.tags ?? [],
          description: plain(j.description),
          date: iso(j.date),
        })),
  },
  jobicy: {
    name: 'Jobicy',
    urls: () => ['https://jobicy.com/api/v2/remote-jobs?count=100'],
    parse: (data) =>
      data.jobs.map((j) => ({
        id: `jobicy:${j.id}`,
        title: plain(j.jobTitle),
        company: plain(j.companyName),
        url: j.url,
        location: j.jobGeo,
        salary: money(j.salaryMin, j.salaryMax),
        tags: [j.jobIndustry].flat().filter(Boolean).map(plain),
        description: plain(j.jobDescription),
        date: iso(j.pubDate),
      })),
  },
};
