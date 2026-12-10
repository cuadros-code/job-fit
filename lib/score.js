export const DEFAULT_PROFILE = {
  roles: [],
  skills: [],
  avoid: [],
  locations: ['worldwide', 'anywhere', 'latam', 'latin america', 'latinoamerica'],
};

export const normalize = (text) =>
  String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Coincidencia por palabra completa: "java" no coincide con "javascript"; admite "c++", "c#", ".net".
export function has(text, term) {
  const t = normalize(term).trim();
  if (!t) return false;
  const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9+#])`).test(normalize(text));
}

export function score(job, profile) {
  const title = job.title ?? '';
  const body = `${title} ${(job.tags ?? []).join(' ')} ${job.description ?? ''}`;
  const blocked = profile.avoid.filter((w) => has(title, w));
  const roles = profile.roles.filter((w) => has(title, w));
  const skills = profile.skills.filter((w) => has(body, w));

  let location = 'desconocida';
  if (job.location) {
    location = profile.locations.some((w) => has(job.location, w)) ? 'compatible' : 'revisar';
  }

  // Cargo 45, habilidades 35 (4 o todas las que tengas dan el máximo), ubicación 20.
  const needed = Math.min(4, profile.skills.length);
  const points =
    (roles.length ? 45 : 0) +
    (needed ? Math.round(35 * Math.min(1, skills.length / needed)) : 0) +
    (location === 'compatible' ? 20 : location === 'desconocida' ? 8 : 0);

  return {
    score: points,
    roles,
    skills,
    location,
    blocked,
    relevant: !blocked.length && (roles.length > 0 || skills.length > 0),
  };
}
