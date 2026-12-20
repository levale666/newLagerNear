// Item identity is global within the expedition. Items have no item-level:
// base power scales smoothly with the wearer's hero level plus the tier's own weight.
export const slots = ["weapon", "armour"];
export const limit = 150;
export const tierBonus = [0, 0, 1, 3, 6, 10, 15];
export const percents = [0, 0, 5, 10, 20, 50, 75];
export const tierRelief = [0, 0, 10, 20, 30, 40, 50];
export const salvageGold = [0, 0, 10, 30, 80, 200, 500];
export const mergeGold = [0, 0, 0, 0, 0, 0, 0];
export const alertTiers = [0, 3, 4, 5];

export const DEMON_EFFECTS = [
  null,
  { id: 1, key: "vampirism", curse: false, ru: "Вампиризм", en: "Vampirism", descRu: "Лечит на 25% от нанесённого урона", descEn: "Heals for 25% of damage dealt" },
  { id: 2, key: "paralyze", curse: false, ru: "Паралич", en: "Paralyze", descRu: "Попадание оглушает цель на 2 хода", descEn: "Hit stuns the target for 2 turns" },
  { id: 3, key: "demonFlame", curse: false, ru: "Пламя демонов", en: "Demon Flame", descRu: "Бьёт всех врагов в строю (−20% метк., −30% урона)", descEn: "Hits all front-row enemies (−20% acc, −30% dmg)" },
  { id: 4, key: "cannibal", curse: true, ru: "Каннибал", en: "Cannibal", descRu: "Не лечится отдыхом и травами; победа над армией людей полностью исцеляет", descEn: "No rest/herb healing; beating a human army fully heals" },
  { id: 5, key: "plague", curse: true, ru: "Мор", en: "Plague", descRu: "Останавливает рост города, где стоит герой; ×2 добычи Душ", descEn: "Halts growth of the hero's city; ×2 Souls harvested" },
  { id: 6, key: "veilFriend", curse: true, ru: "Друг Пелены", en: "Veil Friend", descRu: "Монстры игнорируют отряд. Атака монстров возможна только в групповом бою. Порталы можно разрушать", descEn: "Monsters ignore this company. It can fight them only in group battles and can destroy portals" },
  { id: 7, key: "leperShadow", curse: true, ru: "Прокажённая тень", en: "Leper Shadow", descRu: "+5 Сил/Лов/Маг, −10 Обаяния", descEn: "+5 STR/DEX/MAG, −10 CHR" },
  { id: 8, key: "stoneGuard", curse: true, ru: "Каменный страж", en: "Stone Guard", descRu: "+20 ко всем защитам, −10 ко всем атакам", descEn: "+20 to all defenses, −10 to all attacks" },
  { id: 9, key: "crystalDemon", curse: true, ru: "Хрустальный демон", en: "Crystal Demon", descRu: "×2 ко всем атакам, все защиты падают до 1", descEn: "×2 to all attacks, all defenses drop to 1" },
];

export const demonEffectInfo = (id) => DEMON_EFFECTS[id] || null;
export const hasDemonEffect = (hero, id) =>
  Boolean(
    hero &&
      ((hero.weapon?.demonic && hero.weapon?.demonEffect === id) ||
        (hero.armour?.demonic && hero.armour?.demonEffect === id)),
  );
export const soulSiphonValue = (hero) =>
  (hero ? value(hero.weapon, "soulSiphon") + value(hero.armour, "soulSiphon") : 0);

export const pools = {
  weapon: ["damage", "accuracy", "crit", "init", "evasion"],
  armour: ["health", "ward", "evasion", "lightness", "fervor"],
};

// Display & comparison priority order (top = highest priority, bottom = lowest).
export const statPriority = {
  weapon: ["accuracy", "crit", "damage", "init", "evasion"],
  armour: {
    1: ["ward", "health", "lightness", "fervor", "evasion"], // Plate
    2: ["ward", "fervor", "health", "lightness", "evasion"], // Leather
    3: ["ward", "health", "fervor", "evasion", "lightness"], // Robe
  },
};

export function bonusPriority(itemOrSlot, equipmentClass) {
  const slot = typeof itemOrSlot === "string" ? itemOrSlot : itemOrSlot?.slot;
  const cls = equipmentClass ?? itemOrSlot?.equipmentClass;
  if (slot === "armour") return statPriority.armour[cls] || statPriority.armour[1];
  return statPriority.weapon;
}

export function sortedBonuses(i, slot = i?.slot) {
  const list = Array.isArray(i?.bonuses) ? i.bonuses : [];
  const order = bonusPriority(slot, i?.equipmentClass);
  const rank = (k) => {
    if (k === "soulSiphon") return 98;
    const idx = order.indexOf(k);
    return idx === -1 ? 99 : idx;
  };
  return list
    .map((b, idx) => ({ b, idx }))
    .sort((a, b) => rank(a.b.key) - rank(b.b.key) || a.idx - b.idx);
}

export const ranges = {
  weapon: {
    damage: [null, null, [4, 8], [8, 14], [13, 20], [18, 28], [24, 36]],
    accuracy: [null, null, [3, 6], [6, 10], [9, 15], [14, 22], [18, 28]],
    crit: [null, null, [5, 9], [9, 15], [14, 22], [20, 32], [26, 40]],
    init: [null, null, [8, 15], [14, 24], [22, 36], [32, 50], [42, 65]],
    evasion: [null, null, [3, 6], [5, 9], [8, 13], [12, 18], [16, 24]],
    soulSiphon: [null, null, null, null, null, null, [80, 150]],
  },
  armour: {
    health: [null, null, [5, 10], [10, 18], [16, 26], [24, 38], [32, 50]],
    ward: [null, null, [4, 7], [7, 12], [11, 18], [16, 25], [21, 32]],
    evasion: [null, null, [3, 6], [5, 9], [8, 13], [12, 18], [16, 24]],
    lightness: [null, null, [12, 22], [20, 34], [30, 48], [42, 65], [55, 80]],
    fervor: [null, null, [4, 8], [8, 14], [13, 20], [18, 28], [24, 36]],
    soulSiphon: [null, null, null, null, null, null, [80, 150]],
  },
};

export const anchors = [
  { power: 1, chances: [85, 15, 0, 0, 0], floor: 0.0 },
  { power: 15, chances: [50, 38, 12, 0, 0], floor: 0.0 },
  { power: 50, chances: [20, 40, 32, 8, 0], floor: 0.0 },
  { power: 150, chances: [0, 22, 46, 27, 5], floor: 0.15 },
  { power: 350, chances: [0, 0, 32, 52, 16], floor: 0.35 },
  { power: 700, chances: [0, 0, 14, 54, 32], floor: 0.55 },
  { power: 1500, chances: [0, 0, 5, 45, 50], floor: 0.75 },
  { power: 3000, chances: [0, 0, 0, 35, 65], floor: 0.85 },
];

const ATTACK_KEYS = ["", "MeleeAtack", "RangeAtack", "MagicAtack"];
const ATTR_KEYS = ["", "str", "dex", "mag"];
const LEGACY_FACTORS = { damage: 10, hunter: 20, hp: 100, absorb: 10 };

export const fresh = () => ({ pile: [], store: [], next: 1, work: 0, autoTier: 0, notifyTier: 3 });
export const type = i => i.equipmentClass + (i.slot === "armour" ? 3 : 0);
export const order = (a, b) => b.tier - a.tier || type(a) - type(b) || b.id - a.id;
export const smiths = g => g.sites.filter(c => c.type === "city" && !(c.factionId > 0) && c.resourseLevel.ore > 0);
export const maximum = g => smiths(g).reduce((n, c) => Math.max(n, c.resourseLevel.ore), 0);
export const inTown = g => {
  const p = g.parties.find(q => q.id === g.selected);
  return !g.battle && !!p && !p.plane && g.sites.some(c => c.type === "city" && !(c.factionId > 0) && c.x === p.x && c.y === p.y);
};

export function kingdomPower(g) {
  const hostileArmies = (g.armies || []).filter(
    a => a.level > 0 && (g.kingdoms || []).some(k => k.id === a.factionId && (k.wars || []).includes(0)),
  );
  const list = smiths(g)
    .map(c => ({
      c,
      level: c.resourseLevel.ore,
      blocked:
        g.enemies.some(e => !e.plane && Math.abs(e.x - c.x) + Math.abs(e.y - c.y) <= 1) ||
        hostileArmies.some(a => Math.abs(a.x - c.x) + Math.abs(a.y - c.y) <= 1),
    }))
    .sort((a, b) => b.level - a.level || a.c.id - b.c.id);
  const active = list.filter(x => !x.blocked);
  const top = active.slice(0, 3);
  const power = top.reduce((s, x) => s + x.level, 0);
  const potential = list.slice(0, 3).reduce((s, x) => s + x.level, 0);
  return { power, potential, top, list, active };
}

export function tierProfile(power) {
  if (power <= 0) {
    return {
      power: 0,
      daily: 0,
      chances: [85, 15, 0, 0, 0],
      display: [85, 15, 0, 0, 0],
      floor: 0,
      next: anchors[0],
    };
  }
  let lo = anchors[0], hi = anchors[anchors.length - 1];
  for (let i = 0; i < anchors.length - 1; i++) {
    if (power >= anchors[i].power && power <= anchors[i + 1].power) {
      lo = anchors[i];
      hi = anchors[i + 1];
      break;
    }
  }
  let chances, floor;
  if (power <= anchors[0].power) {
    chances = anchors[0].chances.slice();
    floor = anchors[0].floor;
  } else if (power >= hi.power) {
    chances = hi.chances.slice();
    floor = hi.floor;
  } else {
    const f = (power - lo.power) / (hi.power - lo.power);
    chances = lo.chances.map((v, j) => v + (hi.chances[j] - v) * f);
    floor = lo.floor + (hi.floor - lo.floor) * f;
  }
  const rounded = chances.map(v => Math.round(v));
  const diff = 100 - rounded.reduce((a, b) => a + b, 0);
  if (diff !== 0) {
    let idx = 0;
    for (let j = 1; j < rounded.length; j++) if (rounded[j] > rounded[idx]) idx = j;
    rounded[idx] += diff;
  }
  const daily = Math.min(100, 25 + 1.5 * power);
  const next = anchors.find(a => a.power > power) || null;
  return { power, daily, chances, display: rounded, floor, next };
}

export function forgeStatus(g) {
  const kp = kingdomPower(g);
  const profile = tierProfile(kp.power);
  const work = g.forge.work || 0;
  const days = profile.daily > 0 ? Math.max(1, Math.ceil((100 - work - 1e-9) / profile.daily)) : 0;
  return { ...kp, ...profile, work, days };
}

export function item(g, kind, tier = 1, bonuses = []) {
  return {
    id: g.forge.next++,
    slot: kind > 3 ? "armour" : "weapon",
    equipmentClass: (kind - 1) % 3 + 1,
    level: 1,
    tier,
    bonuses,
    locked: false,
  };
}

export function chooseTier(rng, chances) {
  let n = rng() * chances.reduce((a, b) => a + b, 0);
  for (let i = 0; i < chances.length; i++) if ((n -= chances[i]) < 0) return i + 1;
  return 1;
}

function rollBonusValue(slot, key, tier, floor, rng) {
  const [min, max] = ranges[slot][key][tier];
  const low = Math.min(max, Math.round(min + (max - min) * floor));
  return low + Math.floor(rng() * (max - low + 1));
}

function makeRolled(g, kind, tier, floor, rng) {
  const draw = n => Math.floor(rng() * n);
  const result = item(g, kind, tier);
  const pool = pools[result.slot].slice();
  while (result.bonuses.length < tier - 1) {
    const key = pool.splice(draw(pool.length), 1)[0];
    result.bonuses.push({ key, value: rollBonusValue(result.slot, key, tier, floor, rng) });
  }
  result.bonuses = sortedBonuses(result).map(({ b }) => b);
  return result;
}

export function rollItem(g, rng, power = kingdomPower(g).power) {
  const profile = tierProfile(power);
  const kind = Math.floor(rng() * 6) + 1;
  return makeRolled(g, kind, chooseTier(rng, profile.chances), profile.floor, rng);
}

export function forgeDemonic(g, kind, rng = Math.random) {
  const draw = n => Math.floor(rng() * n);
  const result = item(g, kind, 6);
  result.demonic = true;
  const pool = pools[result.slot].slice();
  // 4 normal affixes + 1 mandatory soulSiphon = 5 total (tier - 1).
  while (result.bonuses.length < 4) {
    const key = pool.splice(draw(pool.length), 1)[0];
    result.bonuses.push({ key, value: rollBonusValue(result.slot, key, 6, 0.25, rng) });
  }
  result.bonuses.push({ key: "soulSiphon", value: rollBonusValue(result.slot, "soulSiphon", 6, 0.25, rng) });
  if (result.slot === "weapon") result.demonEffect = draw(9) + 1;
  result.bonuses = sortedBonuses(result).map(({ b }) => b);
  g.forge.store.push(result);
  return result;
}

export function forgeSacred(g, kind, rng = Math.random) {
  const result = item(g, kind, 6);
  result.sacred = true;
  for (const key of pools[result.slot]) {
    result.bonuses.push({ key, value: rollBonusValue(result.slot, key, 6, 0.35, rng) });
  }
  result.bonuses = sortedBonuses(result).map(({ b }) => b);
  g.forge.store.push(result);
  return result;
}

export function effective(i, h) {
  if (!i || !i.level) return 0;
  if (!i.tier) return i.level;
  return Math.max(1, h?.level || 1) + (tierBonus[i.tier] || 0);
}

export const value = (i, key) => i?.bonuses?.find(b => b.key === key)?.value || 0;

export function stats(i, slot, h) {
  const level = effective(i, h);
  const weapon = slot === "weapon";
  const k = i.equipmentClass;
  const raw = weapon ? 100 + 10 * level : [0, 1000, 500, 300][k] * level;
  const rawWeight = weapon ? level : Math.trunc([0, 5, 2.5, 1][k] * level);
  const relief = i.tier ? (tierRelief[i.tier] || 0) : 0;
  const afterTier = Math.round((rawWeight * (100 - relief)) / 100);
  const lightness = weapon ? 0 : value(i, "lightness");
  const weight = Math.round((afterTier * (100 - lightness)) / 100);
  const percent = percents[i.tier] || 0;
  const base = Math.floor((raw * (100 + percent)) / 100);
  let initGain = 0;
  if (weapon && h && k && h[ATTR_KEYS[k]] != null && h[ATTACK_KEYS[k]]) {
    let atk = h[ATTACK_KEYS[k]].mainStat;
    if (hasDemonEffect(h, 8)) atk = Math.max(1, atk - 10);
    if (hasDemonEffect(h, 9)) atk *= 2;
    let attr = h[ATTR_KEYS[k]];
    if (hasDemonEffect(h, 7)) attr += 5;
    const heroSpeed = Math.max(10, (h.level || 0) + atk + attr * 2);
    initGain = Math.round((heroSpeed * value(i, "init")) / 100);
  }
  return {
    level,
    raw,
    rawWeight,
    relief,
    lightness,
    weight,
    percent,
    base,
    initGain,
    initiative: initGain - weight,
  };
}

export const salvage = i => (i?.tier ? salvageGold[i.tier] || 0 : 0);
export const matches = (f, i) => !i.locked && (f.autoTier || 0) > 0 && i.tier <= f.autoTier;

export function recycle(g, list, selected) {
  if (g.battle || ![g.forge.store, g.forge.pile].includes(list)) return 0;
  const set = new Set(selected);
  let total = 0;
  for (let j = list.length - 1; j >= 0; j--) {
    if (!list[j].locked && set.has(list[j])) {
      total += salvage(list[j]);
      list.splice(j, 1);
    }
  }
  g.gold += total;
  return total;
}

function overflow(f, i) {
  if (matches(f, i)) return i;
  if (f.pile.length <= limit) return null;
  return f.pile.reduce((worst, v) => (!v.locked && (!worst || order(v, worst) > 0) ? v : worst), null);
}

export function deposit(g, i) {
  const f = g.forge;
  f.pile.push(i);
  const removed = overflow(f, i);
  if (removed) recycle(g, f.pile, [removed]);
  return removed;
}

export function produceKingdom(g, rng) {
  const kp = kingdomPower(g);
  if (kp.power <= 0) return { made: false, item: null, recycled: false, gold: 0, power: 0 };
  const profile = tierProfile(kp.power);
  const total = (g.forge.work || 0) + profile.daily;
  if (total + 1e-9 < 100) {
    g.forge.work = total;
    return { made: false, item: null, recycled: false, gold: 0, power: kp.power };
  }
  g.forge.work = Math.max(0, total - 100);
  const created = rollItem(g, rng, kp.power);
  const removed = deposit(g, created);
  const recycled = removed === created;
  return {
    made: true,
    item: created,
    recycled,
    gold: removed ? salvage(removed) : 0,
    power: kp.power,
  };
}

export function owned(g) {
  return [...g.forge.pile, ...g.forge.store, ...g.heroes.flatMap(h => slots.map(s => h[s]).filter(i => i.id))];
}
export const owner = (g, i) => g.heroes.find(h => h[i.slot] === i);
export const listOf = (g, i) => [g.forge.pile, g.forge.store].find(list => list.includes(i));
function remove(list, i) { list.splice(list.indexOf(i), 1); }

export function storeItem(g, i) {
  if (g.battle || !g.forge.pile.includes(i)) return false;
  remove(g.forge.pile, i);
  g.forge.store.push(i);
  return true;
}

export function equipmentLocked(g, partyId) {
  const gb = g.groupBattle;
  return !!g.battle || !!(gb && !gb.finishedDefeat && gb.members.some(m => m.partyId === partyId));
}

export function equip(g, h, i) {
  const list = listOf(g, i);
  if (!list || !g.heroes.includes(h) || h.partyId !== g.selected || !inTown(g) || equipmentLocked(g, h.partyId)) return false;
  remove(list, i);
  if (h[i.slot].id) g.forge.store.push(h[i.slot]);
  h[i.slot] = i;
  return true;
}

export function unequip(g, h, slot) {
  if (!g.heroes.includes(h) || h.partyId !== g.selected || !inTown(g) || !h[slot]?.id || equipmentLocked(g, h.partyId)) return false;
  const i = h[slot];
  g.forge.store.push(i);
  h[slot] = { level: 0, equipmentClass: slot === "weapon" ? i.equipmentClass : 0 };
  return true;
}

export const mergePrice = i => (i?.tier ? mergeGold[i.tier] || 0 : 0);
export const craftable = i => i?.tier >= 2;
export function canWork(g, i) {
  if (!craftable(i)) return false;
  const h = owner(g, i);
  return !g.battle && (h ? h.partyId === g.selected && inTown(g) : !!listOf(g, i));
}

export const compatible = (i, d) =>
  i !== d &&
  craftable(i) &&
  !d.locked &&
  i.tier === d.tier &&
  type(i) === type(d) &&
  !!i.demonic === !!d.demonic &&
  !!i.sacred === !!d.sacred;

export function merge(g, i, d, indices, rng = Math.random) {
  if (
    !d || !maximum(g) || !canWork(g, i) || !listOf(g, d) || !compatible(i, d) ||
    g.gold < mergePrice(i) || indices.length !== i.tier - 1
  ) return false;
  const pool = [...i.bonuses, ...d.bonuses];
  const chosen = indices.map(n => pool[n]);
  if (chosen.some(b => !b) || new Set(chosen.map(b => b.key)).size !== chosen.length) return false;
  if (i.demonic && !chosen.some(b => b.key === "soulSiphon")) return false;
  g.gold -= mergePrice(i);
  i.bonuses = sortedBonuses({ ...i, bonuses: chosen.map(b => ({ key: b.key, value: b.value })) }).map(({ b }) => b);
  if (i.demonic && i.slot === "weapon") {
    i.demonEffect = rng() < 0.5 ? i.demonEffect : d.demonEffect;
  }
  remove(listOf(g, d), d);
  return true;
}

// Free 3-to-1 tier promotion: 3 unlocked items of the same slot (weapon or armour) and same tier (T1–T4).
// If all 3 share one equipmentClass, output keeps it; if mixed, output picks randomly among the 3 classes.
export function reforge(g, ids, rng) {
  if (g.battle || !maximum(g) || !Array.isArray(ids) || new Set(ids).size !== 3) return null;
  const pool = [...g.forge.pile, ...g.forge.store];
  const chosen = ids.map(id => pool.find(q => q.id === id));
  if (chosen.some(q => !q || q.locked)) return null;
  const first = chosen[0];
  if (first.tier < 1 || first.tier >= 5) return null;
  if (chosen.some(q => q.slot !== first.slot || q.tier !== first.tier)) return null;
  for (const q of chosen) remove(listOf(g, q), q);
  const picked = chosen[Math.floor(rng() * 3)];
  const kind = type(picked);
  const floor = tierProfile(kingdomPower(g).power).floor;
  const created = makeRolled(g, kind, first.tier + 1, floor, rng);
  g.forge.store.push(created);
  return created;
}

export function hasUpgrade(g, h) {
  if (!h) return false;
  const wc = h.weapon.equipmentClass;
  const wTier = h.weapon.tier || 0;
  const aTier = h.armour.equipmentClass === wc ? (h.armour.tier || 0) : 0;
  for (const list of [g.forge.pile, g.forge.store]) {
    for (const q of list) {
      if (q.slot === "weapon" && q.equipmentClass === wc && q.tier > wTier) return true;
      if (q.slot === "armour" && q.equipmentClass === wc && q.tier > aTier) return true;
    }
  }
  return false;
}

// Pre-0.08 (schema < 5) migration directly into rankless v6 gear.
export function migrate(g) {
  g.forge = fresh();
  for (const h of g.heroes) {
    for (const slot of slots) {
      const old = h[slot];
      h[slot] = old.level > 0
        ? item(g, old.equipmentClass + (slot === "armour" ? 3 : 0), 1)
        : { level: 0, equipmentClass: slot === "weapon" ? old.equipmentClass : 0 };
    }
  }
}

function migrateItemV6(q) {
  if (!q || !q.id) return;
  const oldLevel = Math.max(1, q.level || 1);
  const oldLow = Math.max(1, Math.floor(oldLevel / 2));
  const tier = Math.max(1, Math.min(5, q.tier || 1));
  const used = new Set();
  const slotPool = pools[q.slot];
  const mapKey = (oldKey) => {
    if (q.slot === "weapon") {
      if (oldKey === "accuracy") return "accuracy";
      if (oldKey === "damage") return "damage";
      if (oldKey === "speed" || oldKey === "init") return "init";
      if (oldKey === "guard" || oldKey === "evasion") return "evasion";
      if (oldKey === "hunter" || oldKey === "crit") return "crit";
    } else {
      if (oldKey === "health" || oldKey === "hp") return "health";
      if (oldKey === "absorb" || oldKey === "ward") return "ward";
      if (oldKey === "guard" || oldKey === "evasion") return "evasion";
      if (oldKey === "speed" || oldKey === "lightness") return "lightness";
      if (oldKey === "fervor") return "fervor";
    }
    return slotPool[0];
  };
  const nextBonuses = [];
  for (const b of (q.bonuses || []).slice(0, tier - 1)) {
    let key = mapKey(b.key);
    if (used.has(key)) key = slotPool.find(k => !used.has(k));
    if (!key) break;
    used.add(key);
    const factor = LEGACY_FACTORS[b.key] || 1;
    const rawUnit = b.value / factor;
    const ratio = oldLevel > oldLow
      ? Math.max(0, Math.min(1, (rawUnit - oldLow) / (oldLevel - oldLow)))
      : 0.5;
    const [min, max] = ranges[q.slot][key][tier];
    nextBonuses.push({ key, value: Math.round(min + ratio * (max - min)) });
  }
  while (nextBonuses.length < tier - 1) {
    const key = slotPool.find(k => !used.has(k));
    if (!key) break;
    used.add(key);
    const [min, max] = ranges[q.slot][key][tier];
    nextBonuses.push({ key, value: Math.round((min + max) / 2) });
  }
  q.level = 1;
  q.tier = tier;
  q.bonuses = nextBonuses;
}

// Schema 5 (0.08–0.08gc) migration into rankless v6 gear.
export function migrateV6(g) {
  if (!g.forge) g.forge = fresh();
  for (const q of g.forge.pile || []) migrateItemV6(q);
  for (const q of g.forge.store || []) migrateItemV6(q);
  for (const h of g.heroes || []) {
    for (const s of slots) if (h[s]?.id) migrateItemV6(h[s]);
  }
  for (const u of g.battle?.units || []) {
    if (u.groupId === 1) for (const s of slots) if (u[s]?.id) migrateItemV6(u[s]);
  }
  for (const c of g.sites || []) if (c.type === "city") delete c.work;
  g.forge.work = 0;
  // Reset autoTier safely on migration so players never accidentally shred T3 items they want to reforge.
  g.forge.autoTier = 0;
  delete g.forge.target;
  delete g.forge.autoLevel;
  delete g.forge.autoRules;
}

export function validInventory(g) {
  const f = g.forge;
  const positive = n => Number.isSafeInteger(n) && n > 0;
  if (
    !f || !positive(f.next) || !Array.isArray(f.pile) || !Array.isArray(f.store) ||
    f.pile.length > limit ||
    !Number.isFinite(f.work ?? 0) || (f.work ?? 0) < 0 || (f.work ?? 0) > 100 ||
    !alertTiers.includes(f.notifyTier ?? 3) ||
    !Number.isInteger(f.autoTier ?? 0) || (f.autoTier ?? 0) < 0 || (f.autoTier ?? 0) > 4 ||
    g.sites.some(c => c.type === "city" && c.resourseLevel.ore > 100000)
  ) return false;
  const ids = new Set();
  const check = (i, slot) => {
    if (
      !i || !positive(i.id) || i.id >= f.next || ids.has(i.id) || !slots.includes(i.slot) ||
      (slot && slot !== i.slot) || i.level !== 1 || !positive(i.tier) || i.tier > 6 ||
      !positive(i.equipmentClass) || i.equipmentClass > 3 || typeof i.locked !== "boolean" ||
      !Array.isArray(i.bonuses) || i.bonuses.length !== i.tier - 1 ||
      new Set(i.bonuses.map(b => b.key)).size !== i.bonuses.length
    ) return false;
    if (i.demonic && i.sacred) return false;
    if (i.tier === 6 && !i.demonic && !i.sacred) return false;
    if (i.tier < 6 && (i.demonic || i.sacred || i.demonEffect != null)) return false;
    if (i.demonic) {
      if (!i.bonuses.some(b => b.key === "soulSiphon")) return false;
      if (i.slot === "weapon") {
        if (!positive(i.demonEffect) || i.demonEffect > 9) return false;
      } else if (i.demonEffect != null) return false;
    } else {
      if (i.bonuses.some(b => b.key === "soulSiphon") || i.demonEffect != null) return false;
    }
    ids.add(i.id);
    return i.bonuses.every(({ key, value: v }) => {
      const r = ranges[i.slot]?.[key]?.[i.tier];
      return !!r && positive(v) && v >= r[0] && v <= r[1];
    });
  };
  return (
    [...f.pile, ...f.store].every(i => check(i)) &&
    g.heroes.every(h => slots.every(s =>
      h[s].level ? check(h[s], s) : !h[s].id && !h[s].tier && !h[s].bonuses
    ))
  );
}
