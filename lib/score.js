export const DEFAULT_PROFILE = {
  roles: [],
  skills: [],
  avoid: [],
  locations: ['worldwide', 'anywhere', 'latam', 'latin america', 'latinoamerica'],
};

export const normalize = (text) =>
  String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Whole-word match: "java" doesn't match "javascript"; supports "c++", "c#", ".net".
export function has(text, term) {
  const t = normalize(term).trim();
  if (!t) return false;
  const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9+#])`).test(normalize(text));
}

// A job title matches if all its words are in the listing title, in any order:
// "react developer" matches "Senior React Full-stack Developer".
export const hasAllWords = (text, phrase) => {
  const words = normalize(phrase).split(/\s+/).filter(Boolean);
  return words.length > 0 && words.every((w) => has(text, w));
};

export function score(job, profile) {
  const title = job.title ?? '';
  const body = `${title} ${(job.tags ?? []).join(' ')} ${job.description ?? ''}`;
  const blocked = profile.avoid.filter((w) => has(title, w));
  const roles = profile.roles.filter((w) => hasAllWords(title, w));
  const skills = profile.skills.filter((w) => has(body, w));

  let location = 'unknown';
  if (job.location) {
    location = profile.locations.some((w) => has(job.location, w)) ? 'match' : 'check';
  }

  // Job title 45, skills 35 (4 matches, or all of yours if fewer, give the maximum), location 20.
  const needed = Math.min(4, profile.skills.length);
  const points =
    (roles.length ? 45 : 0) +
    (needed ? Math.round(35 * Math.min(1, skills.length / needed)) : 0) +
    (location === 'match' ? 20 : location === 'unknown' ? 8 : 0);

  return {
    score: points,
    roles,
    skills,
    location,
    blocked,
    // The job title decides: a single skill ("git", "scrum") shows up in almost any listing and added a lot of noise.
    // Skills alone count only when the profile has no job titles (jobs added before setting them).
    relevant: !blocked.length && (profile.roles.length ? roles.length > 0 : skills.length > 0),
  };
}
