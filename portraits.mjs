// The original 16 IDs must stay valid in old campaigns.
const range = (start, count) => Array.from({ length: count }, (_, i) => start + i);
export const portraits = {
  1: [...range(8, 8), ...range(32, 16)],
  2: [...range(0, 8), ...range(16, 16)],
};

// Hand-matched alternatives from the new sheets for each original face.
// Only used to keep a familiar appearance while repairing old duplicates.
const similar = [
  [31, 20, 29], [21, 28, 17], [19, 22, 30], [27, 23, 18],
  [24, 26, 16], [28, 21, 17], [20, 31, 29], [25, 23, 18],
  [45, 37, 35], [46, 40, 43], [42, 36, 45], [33, 39, 44],
  [38, 41, 35], [37, 45, 43], [44, 39, 34], [41, 47, 32],
];

// Keep a record of draws even when a hero leaves the expedition.
export function drawPortrait(sex, rng, campaign, partyId, preferred) {
  const pool = portraits[sex];
  const used = campaign?.portraitHistory?.[sex] ?? [];
  const last = used.at(-1);
  if (used.length === pool.length) used.length = 0;
  let choices = pool.filter(id => !used.includes(id));
  if (choices.length > 1) choices = choices.filter(id => id !== last);
  const heroes = campaign?.heroes ?? [];
  // From the second cycle on, prefer faces absent from the roster, then
  // faces absent from the receiving company. Never skip a pending draw.
  for (const group of [heroes, heroes.filter(h => h.partyId === partyId)]) {
    const free = choices.filter(id => !group.some(h => h.portrait === id));
    if (free.length) {
      choices = free;
      break;
    }
  }
  const portrait = (Array.isArray(preferred) ? preferred : [preferred])
    .find(id => choices.includes(id)) ?? choices[Math.floor(rng() * choices.length)];
  used.push(portrait);
  return portrait;
}

export function restorePortraits(g) {
  if (!g.portraitHistory) {
    g.portraitHistory = { 1: [], 2: [] };
    // Reserve every distinct face before replacing any duplicates. Use
    // stable IDs, so rearranging the roster doesn't change the original.
    const replace = [];
    for (const h of [...g.heroes].sort((a, b) => a.id - b.id)) {
      const used = g.portraitHistory[h.sex];
      if (portraits[h.sex].includes(h.portrait) && !used.includes(h.portrait))
        used.push(h.portrait);
      else replace.push(h);
    }
    for (const h of replace) {
      // Cosmetic migration must not advance the world's random stream.
      const rng = () => (Math.imul(h.id, 2654435761) >>> 0) / 4294967296;
      h.portrait = drawPortrait(h.sex, rng, g, h.partyId, similar[h.portrait]);
    }
  }
  for (const sex of [1, 2]) {
    const used = g.portraitHistory[sex];
    if (!Array.isArray(used) || used.length > portraits[sex].length ||
        new Set(used).size !== used.length || !used.every(id => portraits[sex].includes(id)))
      return false;
  }
  if (!g.heroes.every(h => portraits[h.sex]?.includes(h.portrait))) return false;
  for (const s of g.sites || []) {
    if (Array.isArray(s.governors) && !s.governors.every(h => portraits[h.sex]?.includes(h.portrait)))
      return false;
  }
  for (const unit of g.battle?.units ?? []) {
    if (unit.groupId !== 1) continue;
    const hero = g.heroes.find(h => h.id === unit.id);
    if (hero) unit.portrait = hero.portrait;
  }
  return true;
}
