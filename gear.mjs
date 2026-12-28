// Item identity is global within the expedition. Items have no item-level:
// base power scales smoothly with the wearer's hero level plus the tier's own weight.
export const slots = ["weapon", "armour"];
export const limit = 150;
export const storeLimit = 400;
export const storeFull = g => (g?.forge?.store?.length || 0) >= storeLimit;
export const storeFree = g => Math.max(0, storeLimit - (g?.forge?.store?.length || 0));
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
  { id: 6, key: "veilFriend", curse: true, ru: "Друг Пелены", en: "Veil Friend", descRu: "Монстры игнорируют отряд и не блокируют его, но отряд может напасть сам. Порталы можно разрушать", descEn: "Monsters ignore and do not block this company, yet it can attack them at will and destroy portals" },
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

export const fresh = () => ({ pile: [], store: [], next: 1, work: 0, autoTier: 0, notifyTier: 3, autoSacred: false });
export const type = i => i.equipmentClass + (i.slot === "armour" ? 3 : 0);
export const order = (a, b) => b.tier - a.tier || type(a) - type(b) || b.id - a.id;
export function compareStats(a, b) {
  const prio = bonusPriority(a);
  for (const key of prio) {
    const diff = value(b, key) - value(a, key);
    if (diff) return diff;
  }
  const siphonDiff = value(b, "soulSiphon") - value(a, "soulSiphon");
  if (siphonDiff) return siphonDiff;
  return 0;
}
export const orderByStats = (a, b) =>
  b.tier - a.tier ||
  type(a) - type(b) ||
  Number(!!b.sacred) - Number(!!a.sacred) ||
  Number(!!b.demonic) - Number(!!a.demonic) ||
  compareStats(a, b) ||
  b.id - a.id;
function effectiveOre(g, c) {
  let lv = c?.resourseLevel?.ore || 0;
  if (!c || c.factionId > 0 || !Array.isArray(c.governors) || !c.governors.length) return lv;
  const n = g?.size || 100;
  if (g?.terrain?.[(c.y - 1) * n + (c.x - 1)] === 4) {
    for (const h of c.governors) lv += Math.max(0, h?.level || 0);
  }
  return lv;
}
export const smiths = g => g.sites.filter(c => c.type === "city" && !(c.factionId > 0) && effectiveOre(g, c) > 0);
export const maximum = g => smiths(g).reduce((n, c) => Math.max(n, effectiveOre(g, c)), 0);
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
      level: effectiveOre(g, c),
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

// True when a T5 item has all 4 rolled stats at the exact T5 ceiling for its category.
export function isTopQualityT5(i) {
  if (!i || i.tier !== 5 || i.demonic || i.sacred) return false;
  const list = Array.isArray(i.bonuses) ? i.bonuses : [];
  if (list.length < 4) return false;
  const slotRanges = ranges[i.slot];
  if (!slotRanges) return false;
  return list.every(b => {
    const maxVal = slotRanges[b.key]?.[5]?.[1];
    return maxVal != null && b.value >= maxVal;
  });
}

// Low-quality T5: any standard T5 item missing max rolls on at least one stat.
export const isLowQualityT5 = i => !!(i && i.tier === 5 && !i.demonic && !i.sacred && !isTopQualityT5(i));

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

export function recycleMany(g, ids) {
  if (g.battle || !ids) return { count: 0, gold: 0 };
  const set = ids instanceof Set ? ids : new Set(ids);
  if (!set.size) return { count: 0, gold: 0 };
  let count = 0;
  let total = 0;
  for (const list of [g.forge.pile, g.forge.store]) {
    for (let j = list.length - 1; j >= 0; j--) {
      if (!list[j].locked && set.has(list[j].id)) {
        total += salvage(list[j]);
        list.splice(j, 1);
        count++;
      }
    }
  }
  g.gold += total;
  return { count, gold: total };
}

function overflow(f, i) {
  if (matches(f, i)) return i;
  if (f.pile.length <= limit) return null;
  return f.pile.reduce((worst, v) => (!v.locked && (!worst || order(v, worst) > 0) ? v : worst), null) || i;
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
  if (kp.power <= 0) return { made: false, item: null, recycled: false, overflowSold: false, gold: 0, power: 0 };
  const profile = tierProfile(kp.power);
  const total = (g.forge.work || 0) + profile.daily;
  if (total + 1e-9 < 100) {
    g.forge.work = total;
    return { made: false, item: null, recycled: false, overflowSold: false, gold: 0, power: kp.power };
  }
  g.forge.work = Math.max(0, total - 100);
  const created = rollItem(g, rng, kp.power);
  const removed = deposit(g, created);
  const recycled = removed === created;
  const overflowSold = !!(removed && removed !== created);
  return {
    made: true,
    item: created,
    recycled,
    overflowSold,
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
  if (g.battle || storeFull(g) || !g.forge.pile.includes(i)) return false;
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

export function merge(g, i, d, indices, rng = Math.random, chosenEffect = null) {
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
    const validChoice =
      chosenEffect != null &&
      (chosenEffect === i.demonEffect || chosenEffect === d.demonEffect);
    i.demonEffect = validChoice
      ? chosenEffect
      : (rng() < 0.5 ? i.demonEffect : d.demonEffect);
  }
  remove(listOf(g, d), d);
  return true;
}

// Compute the optimal stat-priority merge plan for a non-demonic craftable item
// using the minimum number of unlocked compatible donors from Smithy & Storage.
export function bestMergePlan(g, baseItem) {
  if (!baseItem || !craftable(baseItem) || !maximum(g) || !canWork(g, baseItem)) {
    return { ok: false, reason: "unavailable", donors: [], bonuses: [], changes: [] };
  }
  if (baseItem.demonic) {
    return { ok: false, reason: "demonic", donors: [], bonuses: [], changes: [] };
  }
  const donors = [...g.forge.pile, ...g.forge.store].filter(d => compatible(baseItem, d));
  if (!donors.length) {
    return { ok: false, reason: "noDonors", donors: [], bonuses: [], changes: [] };
  }
  const need = baseItem.tier - 1;
  const prio = bonusPriority(baseItem);
  const all = [baseItem, ...donors];
  const maxVal = {};
  for (const key of prio) {
    let best = 0;
    for (const q of all) {
      const v = value(q, key);
      if (v > best) best = v;
    }
    maxVal[key] = best;
  }
  const target = prio
    .filter(k => maxVal[k] > 0)
    .slice(0, need)
    .map(k => ({ key: k, value: maxVal[k] }));
  const missing = target.filter(t => value(baseItem, t.key) < t.value);
  if (!missing.length) {
    return { ok: false, reason: "alreadyBest", donors: [], bonuses: target, changes: [] };
  }
  const inPile = new Set(g.forge.pile);
  const weakestFirst = (a, b) =>
    compareStats(b, a) ||
    Number(inPile.has(b)) - Number(inPile.has(a)) ||
    a.id - b.id;

  const byMask = new Map();
  for (const d of donors) {
    let mask = 0;
    for (let j = 0; j < missing.length; j++) {
      if (value(d, missing[j].key) === missing[j].value) mask |= 1 << j;
    }
    if (!mask) continue;
    const prev = byMask.get(mask);
    if (!prev || weakestFirst(d, prev) < 0) byMask.set(mask, d);
  }

  const fullMask = (1 << missing.length) - 1;
  const dp = new Array(fullMask + 1).fill(null);
  dp[0] = [];
  for (const [m, d] of byMask.entries()) {
    for (let s = 0; s <= fullMask; s++) {
      if (!dp[s]) continue;
      const ns = s | m;
      if (ns === s) continue;
      const cand = [...dp[s], d];
      const cur = dp[ns];
      if (!cur || cand.length < cur.length) {
        dp[ns] = cand;
      } else if (cand.length === cur.length) {
        const aSorted = cand.slice().sort(weakestFirst);
        const bSorted = cur.slice().sort(weakestFirst);
        for (let k = 0; k < aSorted.length; k++) {
          const cmp = weakestFirst(aSorted[k], bSorted[k]);
          if (cmp !== 0) {
            if (cmp < 0) dp[ns] = cand;
            break;
          }
        }
      }
    }
  }
  const chosenDonors = dp[fullMask];
  if (!chosenDonors || !chosenDonors.length) {
    return { ok: false, reason: "alreadyBest", donors: [], bonuses: target, changes: [] };
  }
  const totalCost = mergePrice(baseItem) * chosenDonors.length;
  const donorTakes = new Map(chosenDonors.map(d => [d.id, []]));
  const changes = target.map(t => {
    const oldValue = value(baseItem, t.key);
    let sourceId = baseItem.id;
    if (oldValue < t.value) {
      const provider = chosenDonors.find(d => value(d, t.key) === t.value);
      if (provider) {
        sourceId = provider.id;
        donorTakes.get(provider.id).push(t.key);
      }
    }
    return {
      key: t.key,
      oldValue,
      value: t.value,
      upgraded: oldValue > 0 && t.value > oldValue,
      added: oldValue === 0,
      sourceId,
    };
  });
  const dropped = (baseItem.bonuses || [])
    .filter(b => !target.some(t => t.key === b.key))
    .map(b => ({ key: b.key, value: b.value }));
  return {
    ok: true,
    donors: chosenDonors,
    donorTakes,
    bonuses: target,
    changes,
    dropped,
    cost: totalCost,
  };
}

export function applyBestMerge(g, baseItem) {
  const plan = bestMergePlan(g, baseItem);
  if (!plan.ok || g.gold < plan.cost) return null;
  g.gold -= plan.cost;
  baseItem.bonuses = sortedBonuses({
    ...baseItem,
    bonuses: plan.bonuses.map(b => ({ key: b.key, value: b.value })),
  }).map(({ b }) => b);
  for (const d of plan.donors) {
    remove(listOf(g, d), d);
  }
  return {
    consumed: plan.donors.length,
    bonuses: baseItem.bonuses,
    changes: plan.changes,
  };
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
  const fromStore = chosen.filter(q => g.forge.store.includes(q)).length;
  if (1 - fromStore > 0 && g.forge.store.length + (1 - fromStore) > storeLimit) return null;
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

export function validInventory(g) {
  const f = g.forge;
  const positive = n => Number.isSafeInteger(n) && n > 0;
  if (
    !f || !positive(f.next) || !Array.isArray(f.pile) || !Array.isArray(f.store) ||
    f.pile.length > limit ||
    !Number.isFinite(f.work ?? 0) || (f.work ?? 0) < 0 || (f.work ?? 0) > 100 ||
    !alertTiers.includes(f.notifyTier ?? 3) ||
    !Number.isInteger(f.autoTier ?? 0) || (f.autoTier ?? 0) < 0 || (f.autoTier ?? 0) > 4 ||
    (f.autoSacred !== undefined && typeof f.autoSacred !== "boolean") ||
    (f.sacredDay !== undefined && f.sacredDay !== null && !Number.isSafeInteger(f.sacredDay)) ||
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
