import { VERSION, SCHEMA, SIZE, RES, valid, crew, enemyAt, battleTarget, cities, cityPolicy, captured, ensureExit, revealHumanSeen, ensureDarkState, ensureKingdomState } from "./world.mjs";
import { baseHp, maxHealth, syncHealth, SKILLS, ATTRIBUTES } from "./hero.mjs";
import * as Gear from "./gear.mjs";
import { restorePortraits } from "./portraits.mjs";
const stem = "wayfarers.expedition.";
export const keys = {
  now: stem + "current",
  previous: stem + "previous",
  lang: stem + "language",
};
export function readLanguage() {
  try {
    return localStorage.getItem(keys.lang) === "en" ? "en" : "ru";
  } catch {
    return "ru";
  }
}
export function writeLanguage(v) {
  try {
    localStorage.setItem(keys.lang, v);
  } catch {}
}
function schema(g) {
  if (g.schemaVersion != null) return g.schemaVersion;
  if (["0.06d", "0.06e"].includes(g.version)) return 2;
  return ["0.01","0.02","0.03","0.04","0.05","0.06","0.06a","0.06b","0.06c"].includes(g.version) ? 1 : 0;
}
export function validSave(g) {
  return (
    !!g &&
    (g.size === undefined || (Number.isInteger(g.size) && g.size >= 50 && g.size <= 150)) &&
    [1, 2, 3, 4, 5, SCHEMA].includes(schema(g)) &&
    typeof g.version === "string" && /^0\.\d+[a-z]{0,2}$/.test(g.version) &&
    Number.isInteger(g.day) &&
    Array.isArray(g.parties) &&
    g.parties.length > 0 &&
    g.parties.every(
      (p) =>
        valid(p.x, p.y, g) &&
        p.res &&
        Number.isFinite(p.move) &&
        Number.isFinite(p.fatigue),
    ) &&
    g.parties.some((p) => p.id === g.selected) &&
    Array.isArray(g.heroes) &&
    g.heroes.length > 0 &&
    g.heroes.every(
      (h) =>
        h.health &&
        h.weapon &&
        h.armour &&
        Array.isArray(h.talentList) &&
        g.parties.some((p) => p.id === h.partyId),
    ) &&
    ["terrain", "rich", "seen", "veil"].every(
      (k) => Array.isArray(g[k]) && g[k].length === (g.size ?? SIZE) ** 2,
    ) &&
    ["sites", "enemies", "log"].every((k) => Array.isArray(g[k])) &&
    (!g.battle ||
      (Array.isArray(g.battle.units) && Array.isArray(g.battle.order)))
  );
}
// Older saves stored all incoming damage in one counter, including overkill.
function migrateHealth(g) {
  for (const p of g.parties) {
    const team = crew(g, p.id);
    const held = enemyAt(g, p)?.hold;
    for (const h of team) {
      const base = baseHp(h),
        bonus = Math.max(0, (h.maxHp || maxHealth(h, team)) - base);
      const fallen = h.health.damage >= base && (h.currentHp === 0 || held);
      h.health.bonusDamage = fallen ? bonus : Math.min(bonus, h.health.damage);
      h.health.damage = fallen
        ? base
        : Math.min(base, h.health.damage - h.health.bonusDamage);
    }
    syncHealth(team);
  }
  for (const u of g.battle?.units || []) {
    u.battleBase = baseHp(u);
    const bonus = Math.max(0, u.maxHp - u.battleBase);
    const lost = u.currentHp ? Math.min(u.maxHp, u.health.damage) : u.maxHp;
    u.health.bonusDamage = Math.min(lost, bonus);
    u.health.damage = Math.min(u.battleBase, lost - u.health.bonusDamage);
    u.bonusLeft = bonus - u.health.bonusDamage;
    u.temporaryHp = Math.max(0, u.currentHp - (u.maxHp - lost));
  }
}
export function decode(text, external = false) {
  try {
    const g = JSON.parse(text);
    if (!validSave(g) || (external && !validImport(g)) || !validEncounters(g, external)) return null;
    if (schema(g) === 1) migrateHealth(g);
    if (schema(g) < 3) {
      for (const c of cities(g)) {
        c.policy = cityPolicy(c);
        if (c.capital) c.hub = false;
      }
      for (const p of g.parties) {
        p.number ??= p.id;
        p.name ??= "";
      }
      g.nextCompany ??= 1 + Math.max(...g.parties.map(p => p.number));
      g.worlds = Array(g.jumps).fill(null);
      g.militia = [];
      g.nextMilitia = 1;
      g.biome = g.jumps < 3 ? 0 : null;
    }
    if (schema(g)<4) {
      g.reserveReview = g.heroes.filter(h => h.groupId === 0 && (h.level || h.currentExp))
        .map(({id,level,currentExp}) => ({id,level,currentExp}));
    }
    if (schema(g) < 5) {
      Gear.migrate(g);
      for (const p of g.parties) syncHealth(crew(g, p.id));
    } else if (schema(g) < 6) {
      Gear.migrateV6(g);
      if (!g.battle) for (const p of g.parties) syncHealth(crew(g, p.id));
    }
    if (!g.portraitHistory) for (const e of g.enemies) e.legacyMarker = true;
    if (!Gear.validInventory(g) || !restorePortraits(g)) return null;
    g.forge.notifyTier ??= 3;
    g.forge.work ??= 0;
    if (!Array.isArray(g.roads)) g.roads = [];
    if (!Array.isArray(g.worldSnapshots)) g.worldSnapshots = [];
    if (!g.worldSnapshots.some(Boolean)) {
      g.worldSnapshots = [];
      g.worldIndex = 0;
    } else {
      g.worldIndex ??= 0;
    }
    delete g.veilSealed;
    ensureExit(g);
    ensureKingdomState(g);
    ensureDarkState(g);
    revealHumanSeen(g);
    g.forge.autoTier ??= 0;
    if (g.version !== VERSION && !g.battle) for (const p of g.parties) syncHealth(crew(g,p.id));
    g.size ??= SIZE;
    g.schemaVersion = SCHEMA;
    g.version = VERSION;
    return g;
  } catch { return null; }
}

const number = (v, max = 1e12) => Number.isSafeInteger(v) && v >= 0 && v <= max;

const entities = list => Array.isArray(list) && list.every(v => number(v.id) && v.id > 0) &&
  new Set(list.map(v => v.id)).size === list.length;
const bag = b => RES.every(k => number(b[k]));
const named = v => typeof v.ru === "string" && typeof v.en === "string";
const unit = h => typeof h.name === "string" && typeof h.surname === "string" &&
  number(h.portrait,h.groupId === 666 ? 23 : 47) && number(h.level,1e6) && number(h.currentExp,1e9) &&
  ATTRIBUTES.every(k => number(h[k])) && SKILLS.every(k =>
    ["mainStat","currentExp","expingPlus","expingMinus","damage"].every(f => number(h[k][f]))) &&
  h.health.mainStat > 0 && number(h.health.bonusDamage ?? 0) &&
  [h.weapon,h.armour].every(v => number(v.level) && number(v.equipmentClass,3)) &&
  h.weapon.equipmentClass > 0 && number(h.partyPosition,5) &&
  Array.isArray(h.talentList) && h.talentList.length <= 21 &&
  h.talentList.every(t => !t || (number(t.bonusLevel,6) && number(t.bonusType,4) && number(t.talentType,6))) &&
  number(h.demonBlood ?? 0, 100);

// Army and monster IDs are independent. Both loaders must resolve the same target.
function validEncounters(g, external) {
  const b = g.battle, gb = g.groupBattle;
  if (b) {
    if (b.partyId !== g.selected || (b.enemyArmy != null && typeof b.enemyArmy !== "boolean")) return false;
    const p = g.parties.find(q => q.id === b.partyId);
    const foe = battleTarget(g, p, b.enemyPartyId, b.enemyArmy);
    // Old local battle snapshots sometimes had no world target.
    if (!foe && (external || b.enemyPartyId !== -1 || b.groupSlice || b.enemyArmy)) return false;
    if (b.enemyFactionId && b.enemyFactionId !== foe?.factionId) return false;
    if (b.units.some(u => u.groupId === 666 &&
        (u.partyId !== b.enemyPartyId || !!u.kingdomUnit !== !!b.enemyArmy))) return false;
  }
  if (gb == null) return !b?.groupSlice;
  if (!Array.isArray(gb.members) || !gb.members.length || typeof gb.isArmy !== "boolean" ||
      !valid(gb.x, gb.y, g) || !number(gb.enemyId) || !number(gb.checkpointEnemy) ||
      !number(gb.remaining) || !gb.remaining || !number(gb.wonGold) || !number(gb.wonSouls ?? 0) ||
      typeof gb.finishedDefeat !== "boolean") return false;

  const ids = new Set();
  let pending = 0, won = 0;
  for (const m of gb.members) {
    const p = g.parties.find(q => q.id === m.partyId);
    if (!p || ids.has(p.id) || p.x !== gb.x || p.y !== gb.y ||
        !battleTarget(g, p, gb.enemyId, gb.isArmy) ||
        !["pending","won","lost"].includes(m.status) || !number(m.slice) ||
        !number(m.defeatedSlice) || !number(m.lineLevel)) return false;
    ids.add(p.id);
    if (m.status === "pending") pending += m.slice;
    else if (m.slice !== 0) return false;
    if (m.status === "won") won += m.defeatedSlice;
    else if (m.defeatedSlice !== 0) return false;
    const s = m.snapshot;
    if (!s || !Number.isSafeInteger(s.move) || !number(s.fatigue) || !number(s.blood) ||
        !entities(s.heroes) || !s.heroes.length ||
        !s.heroes.every(h => unit(h) && h.partyId === p.id &&
          g.heroes.some(live => live.id === h.id && live.partyId === p.id))) return false;
  }
  if (gb.checkpointEnemy !== gb.remaining + won ||
      (gb.finishedDefeat ? gb.members.some(m => m.status !== "lost") : pending !== gb.remaining)) return false;
  const assigned = (id, slice) => slice > 0 && gb.members.some(m =>
    m.status === "pending" && m.partyId === id && m.slice === slice);
  if (gb.activePartyId == null ? gb.activeSlice !== 0 : !assigned(gb.activePartyId, gb.activeSlice)) return false;
  // Earlier versions cleared activePartyId on closing the preparation dialog.
  if (b?.groupSlice) {
    return gb.enemyId === b.enemyPartyId && gb.isArmy === !!b.enemyArmy &&
      b.monsterLevel === b.groupSlice && assigned(b.partyId, b.groupSlice) &&
      (gb.activePartyId == null || gb.activePartyId === b.partyId);
  }
  return !b || gb.enemyId !== b.enemyPartyId || gb.isArmy !== !!b.enemyArmy;
}

// File data is untrusted. Reject markup and malformed nested structures before preview.
function safeTree(v, depth = 0) {
  if (depth > 24) return false;
  if (typeof v === "string") return !v.includes("<");
  if (typeof v === "number") return Number.isFinite(v);
  if (!v || typeof v !== "object") return true;
  return Object.keys(v).every(k => !["__proto__","constructor","prototype"].includes(k) &&
    /^[a-zA-Z0-9_.-]+$/.test(k) && safeTree(v[k],depth+1));
}
function validImport(g) {
  const pos = v => valid(v.x, v.y, g);
  if (!safeTree(g) || !number(g.stage,2) || !number(g.closed,5) || !number(g.jumps,100000) ||
      !["day","gold","nextSite","nextParty","nextHero","nextEnemy","seed"].every(k=>number(g[k])) ||
      !g.terrain.every(v=>number(v,5)) || !g.rich.every(v=>number(v,10) && v) ||
      !g.seen.every(v=>number(v,1)) || !g.veil.every(v=>number(v)) ||
      ![g.parties,g.heroes,g.enemies,g.sites].every(entities) || !g.log.every(named) ||
      !g.parties.every(p => pos(p) && bag(p.res) && number(p.blood) && number(p.fatigue) &&
        Number.isSafeInteger(p.move) && crew(g,p.id).length) ||
      !g.heroes.every(h => unit(h) && [0,1].includes(h.groupId)) ||
      !g.enemies.every(e=>pos(e) && number(e.level,1e9)) ||
      !g.sites.every(s=>pos(s) && ["city","tower","exit","seal","rift","tear"].includes(s.type) &&
      (s.type !== "tower" || s.level === 1 || s.level === 2)) ||
    (g.roads !== undefined && (!Array.isArray(g.roads) || !g.roads.every(k => Number.isInteger(k) && k >= 0 && k < g.seen.length)))) return false;
  for (const c of g.sites.filter((s) => s.type === "city")) {
    if (!named(c.name) || !number(c.humans) || !number(c.growth) || !number(c.altar) ||
        !bag(c.resourseLevel) || !bag(c.resourseCurrent) || !bag(c.resourseNeed) ||
        RES.some(k=>c.resourseNeed[k] <= 0)) return false;
    c.policy = cityPolicy(c);
    if (c.capital) c.hub = false;
  }
  if (g.kingdoms !== undefined && (!Array.isArray(g.kingdoms) || !entities(g.kingdoms) ||
      !g.kingdoms.every(k => Number.isSafeInteger(k.favor ?? 0) && number(k.civilianLoss ?? 0, 99)))) return false;
  if (g.armies !== undefined && (!Array.isArray(g.armies) || !entities(g.armies) || !g.armies.every(a => pos(a) && number(a.level, 1e9) && number(a.factionId) && number(a.victories ?? 0, 100000)))) return false;
  if (g.darkEssence !== undefined && !number(g.darkEssence, 1e9)) return false;
  if (g.souls !== undefined && !number(g.souls, 1e9)) return false;
  if (g.reputation !== undefined && (!Number.isSafeInteger(g.reputation) || g.reputation > 200)) return false;
  if (schema(g) >= 3 && (!Array.isArray(g.worlds) ||
      !g.worlds.every(w => !w || number(w.day)) || !number(g.nextMilitia) ||
      !entities(g.militia) || !g.militia.every(m=>pos(m) && m.type === "militia" &&
        number(m.level) && g.sites.some(c=>c.type === "city" && c.id === m.cityId)))) return false;
  const b = g.battle;
  return !b || (b.units.length <= 10 && b.units.every(h=>unit(h) && number(h.currentHp) && number(h.maxHp)) &&
    Array.isArray(b.log) && Array.isArray(b.formation) &&
    b.order.every(id=>b.units.some(h=>h.id === id)) &&
    ["active","victory","defeat"].includes(b.status) && (b.status !== "active" || !!b.order[b.cursor]));
}

export function readSlot(slot = "now") {
  try {
    return decode(localStorage.getItem(keys[slot]) || "null");
  } catch {
    return null;
  }
}
export function writeSlot(g, slot = "now") {
  try {
    if (slot === "previous" && captured(g)) return false;
    localStorage.setItem(keys[slot], JSON.stringify(g));
    return true;
  } catch {
    return false;
  }
}
export function exportSave(g) {
  return JSON.stringify({format:"wayfarers", current:g, previous:readSlot("previous")});
}
export function importSave(text) {
  try {
    if (text.length > 16 * 1024 * 1024) return null;
    const data = JSON.parse(text);
    const wrapped = data.format === "wayfarers";
    const current = decode(wrapped ? JSON.stringify(data.current) : text,true);
    const previous = wrapped && data.previous ? decode(JSON.stringify(data.previous),true) : null;
    if (!current || (wrapped && data.previous && (!previous || captured(previous)))) return null;
    return {current,previous};
  } catch { return null; }
}
export function installSave({current,previous}) {
  try {
    const old = localStorage.getItem(keys.now);
    localStorage.setItem(keys.now,JSON.stringify(current));
    try {
      if (previous) localStorage.setItem(keys.previous,JSON.stringify(previous));
      else localStorage.removeItem(keys.previous);
    } catch {
      if (old === null) localStorage.removeItem(keys.now);
      else localStorage.setItem(keys.now,old);
      return false;
    }
    return true;
  } catch { return false; }
}
export function clearSlots() {
  try {
    localStorage.removeItem(keys.previous);
    localStorage.removeItem(keys.now);
    return true;
  } catch {
    return false;
  }
}
