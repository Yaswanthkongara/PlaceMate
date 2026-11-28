function uniqueSkills(skills) {
  const names = new Map();

  for (const skill of skills) {
    const name = skill.trim();
    const key = name.toLowerCase();
    if (key && !names.has(key)) {
      names.set(key, name);
    }
  }

  return names;
}

export function matchSkills(candidateSkills, requiredSkills) {
  const candidate = uniqueSkills(candidateSkills);
  const required = uniqueSkills(requiredSkills);
  const matched = [];
  const missing = [];

  for (const [key, name] of required) {
    const group = candidate.has(key) ? matched : missing;
    group.push(name);
  }

  const score = required.size ? Math.round(matched.length * 100 / required.size) : null;
  return { matched, missing, score };
}

export function normalizeSkills(skills) {
  return [...uniqueSkills(skills).values()];
}

export function parseSkills(text) {
  return normalizeSkills(text.split(/[,\r\n]/));
}
