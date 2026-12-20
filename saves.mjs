import { VERSION, SCHEMA, SIZE, RES, valid, crew, enemyAt, battleTarget, cities, cityPolicy, captured, ensureExit, revealHumanSeen, ensureDarkState, ensureKingdomState, packRle, unpackRle } from "./world.mjs";
import { baseHp, maxHealth, syncHealth, SKILLS, ATTRIBUTES } from "./hero.mjs";
import * as Gear from "./gear.mjs";
import { restorePortraits } from "./portraits.mjs";
const stem = "wayfarers.expedition.";
export const keys = {
  now: stem + "current",
  previous: stem + "previous",
  lang: stem + "language",
};
const IDB_NAME = "wayfarers.saves";
const IDB_VERSION = 1;
const IDB_STORE = "slots";
const canGzip = () =>
  typeof CompressionStream !== "undefined" &&
  typeof DecompressionStream !== "undefined";

let idb = null;
let storageMode = "local";
let idbQueue = Promise.resolve();
let lastStorageError = null;
const cache = { now: null, previous: null };
const storedBytes = { now: 0, previous: 0 };
const rawBytes = { now: 0, previous: 0 };

function packSite(s) {
  if (!s || s.type !== "city") return s;
  const o = {
    id: s.id,
    type: "city",
    x: s.x,
    y: s.y,
    name: s.name,
    humans: s.humans,
  };
  if (s.factionId > 0) o.factionId = s.factionId;
  if (s.growth !== 3) o.growth = s.growth;
  if (s.altar) o.altar = s.altar;
  if (s.hub) o.hub = true;
  if (s.capital) o.capital = true;
  o.rl = RES.map((k) => s.resourseLevel?.[k] ?? 0);
  o.rc = RES.map((k) => s.resourseCurrent?.[k] ?? 0);
  o.rn = RES.map((k) => s.resourseNeed?.[k] ?? 100);
  return o;
}

function unpackSite(s) {
  if (!s || s.type !== "city" || !Array.isArray(s.rl)) return s;
  if (s.rl.length !== RES.length || !Array.isArray(s.rc) || s.rc.length !== RES.length || !Array.isArray(s.rn) || s.rn.length !== RES.length)
    return null;
  const out = {
    id: s.id,
    type: "city",
    x: s.x,
    y: s.y,
    name: s.name,
    humans: s.humans,
    growth: s.growth ?? 3,
    resourseLevel: Object.fromEntries(RES.map((k, i) => [k, s.rl[i]])),
    resourseCurrent: Object.fromEntries(RES.map((k, i) => [k, s.rc[i]])),
    resourseNeed: Object.fromEntries(RES.map((k, i) => [k, s.rn[i]])),
    altar: s.altar ?? 0,
    hub: !!s.hub,
    capital: !!s.capital,
  };
  if (s.factionId > 0) out.factionId = s.factionId;
  out.policy = cityPolicy(out);
  return out;
}

export function packGame(g) {
  if (!g || typeof g !== "object") return g;
  const o = { ...g, packed: 1 };
  o.terrain = packRle(g.terrain);
  o.rich = packRle(g.rich);
  o.seen = packRle(g.seen);
  o.veil = packRle(g.veil);
  o.sites = Array.isArray(g.sites) ? g.sites.map(packSite) : [];
  if (Array.isArray(g.worldSnapshots)) {
    o.worldSnapshots = g.worldSnapshots.map((sn) =>
      sn ? { ...sn, sites: Array.isArray(sn.sites) ? sn.sites.map(packSite) : [] } : sn,
    );
  }
  return o;
}

function unpackGame(raw) {
  if (!raw || typeof raw !== "object" || !raw.packed) return raw;
  const sz = raw.size ?? SIZE;
  if (!Number.isInteger(sz) || sz < 50 || sz > 150) return null;
  const n = sz * sz;
  const out = { ...raw };
  delete out.packed;
  out.terrain = unpackRle(raw.terrain, n);
  out.rich = unpackRle(raw.rich, n);
  out.seen = unpackRle(raw.seen, n);
  out.veil = unpackRle(raw.veil, n);
  if (!Array.isArray(raw.sites)) return null;
  out.sites = raw.sites.map(unpackSite);
  if (out.sites.some((s) => s === null)) return null;
  if (Array.isArray(raw.worldSnapshots)) {
    out.worldSnapshots = raw.worldSnapshots.map((sn) => {
      if (!sn) return sn;
      if (!Array.isArray(sn.sites)) return sn;
      const sites = sn.sites.map(unpackSite);
      return sites.some((s) => s === null) ? null : { ...sn, sites };
    });
    if (out.worldSnapshots.some((sn, i) => raw.worldSnapshots[i] && sn === null))
      return null;
  }
  return out;
}

async function compressRecord(text) {
  const utf8 = new TextEncoder().encode(text);
  if (!canGzip()) return { codec: "json", data: text, bytes: utf8.byteLength, raw: utf8.byteLength };
  const cs = new CompressionStream("gzip");
  const writer = cs.writable.getWriter();
  const done = writer.write(utf8).then(() => writer.close());
  const buf = await new Response(cs.readable).arrayBuffer();
  await done;
  const data = new Uint8Array(buf);
  return { codec: "gzip", data, bytes: data.byteLength, raw: utf8.byteLength };
}

async function decompressRecord(rec) {
  if (!rec) return { text: null, bytes: 0, raw: 0 };
  if (typeof rec === "string") return { text: rec, bytes: rec.length, raw: rec.length };
  if (rec.codec === "json" && typeof rec.data === "string") {
    return { text: rec.data, bytes: rec.data.length, raw: rec.data.length };
  }
  if (rec.codec === "gzip" && rec.data) {
    const bytes = rec.data instanceof Uint8Array ? rec.data : new Uint8Array(rec.data);
    if (!canGzip()) return { text: null, bytes: bytes.byteLength, raw: 0 };
    const ds = new DecompressionStream("gzip");
    const writer = ds.writable.getWriter();
    const done = writer.write(bytes).then(() => writer.close());
    const text = await new Response(ds.readable).text();
    await done;
    return { text, bytes: bytes.byteLength, raw: text.length };
  }
  return { text: null, bytes: 0, raw: 0 };
}

function openIdb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IDB open failed"));
  });
}

function idbGet(db, key) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror = () => reject(req.error);
  });
}

function idbPutMany(db, entries) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    const store = tx.objectStore(IDB_STORE);
    for (const [k, v] of entries) {
      if (v === null) store.delete(k);
      else store.put(v, k);
    }
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error || new Error("IDB write failed"));
    tx.onabort = () => reject(tx.error || new Error("IDB write aborted"));
  });
}

function idbClear(db) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).clear();
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function initStorage() {
  lastStorageError = null;
  if (typeof indexedDB === "undefined") {
    storageMode = "local";
    return storageMode;
  }
  try {
    idb = await openIdb();
    const [recNow, recPrev] = await Promise.all([
      idbGet(idb, "now"),
      idbGet(idb, "previous"),
    ]);
    const [uNow, uPrev] = await Promise.all([
      decompressRecord(recNow),
      decompressRecord(recPrev),
    ]);
    cache.now = uNow.text;
    cache.previous = uPrev.text;
    storedBytes.now = uNow.bytes;
    storedBytes.previous = uPrev.bytes;
    rawBytes.now = uNow.raw;
    rawBytes.previous = uPrev.raw;
    storageMode = "idb";

    // One-time verified migration from legacy localStorage into IndexedDB.
    let lsNowRaw = null,
      lsPrevRaw = null;
    try {
      lsNowRaw = localStorage.getItem(keys.now);
      lsPrevRaw = localStorage.getItem(keys.previous);
    } catch {}
    if (!cache.now && (lsNowRaw || lsPrevRaw)) {
      const decNow = lsNowRaw ? decode(lsNowRaw) : null;
      const decPrev = lsPrevRaw ? decode(lsPrevRaw) : null;
      const entries = [];
      let nextNowText = null,
        nextPrevText = null;
      let nextNowRec = null,
        nextPrevRec = null;
      if (decNow) {
        nextNowText = JSON.stringify(packGame(decNow));
        nextNowRec = await compressRecord(nextNowText);
        entries.push(["now", { codec: nextNowRec.codec, data: nextNowRec.data }]);
      }
      if (decPrev && !captured(decPrev)) {
        nextPrevText = JSON.stringify(packGame(decPrev));
        nextPrevRec = await compressRecord(nextPrevText);
        entries.push(["previous", { codec: nextPrevRec.codec, data: nextPrevRec.data }]);
      }
      if (entries.length) {
        await idbPutMany(idb, entries);
        // Verify read-back before removing legacy localStorage entries.
        const verifyNow = nextNowText
          ? decode((await decompressRecord(await idbGet(idb, "now"))).text)
          : true;
        const verifyPrev = nextPrevText
          ? decode((await decompressRecord(await idbGet(idb, "previous"))).text)
          : true;
        if (verifyNow && verifyPrev) {
          cache.now = nextNowText;
          cache.previous = nextPrevText;
          storedBytes.now = nextNowRec?.bytes || 0;
          storedBytes.previous = nextPrevRec?.bytes || 0;
          rawBytes.now = nextNowRec?.raw || 0;
          rawBytes.previous = nextPrevRec?.raw || 0;
          try {
            localStorage.removeItem(keys.now);
            localStorage.removeItem(keys.previous);
          } catch {}
        }
      }
    }
    return storageMode;
  } catch (err) {
    lastStorageError = String(err?.message || err);
    idb = null;
    storageMode = "local";
    return storageMode;
  }
}

export function flushStorage() {
  return idbQueue;
}

export function storageInfo() {
  if (storageMode === "idb") {
    return {
      mode: "idb",
      compressed: canGzip(),
      bytes: storedBytes.now + storedBytes.previous,
      rawBytes: rawBytes.now + rawBytes.previous,
      error: lastStorageError,
    };
  }
  let bytes = 0;
  try {
    bytes = (localStorage.getItem(keys.now)?.length || 0) + (localStorage.getItem(keys.previous)?.length || 0);
  } catch {}
  return { mode: "local", compressed: false, bytes, rawBytes: bytes, error: lastStorageError };
}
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
    const parsed = JSON.parse(text);
    if (external && !safeTree(parsed)) return null;
    const g = unpackGame(parsed);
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
    if (storageMode === "idb") {
      return cache[slot] ? decode(cache[slot]) : null;
    }
    return decode(localStorage.getItem(keys[slot]) || "null");
  } catch {
    return null;
  }
}
export function writeSlot(g, slot = "now") {
  try {
    if (slot === "previous" && captured(g)) return false;
    const packedStr = JSON.stringify(packGame(g));
    if (storageMode === "idb" && idb) {
      cache[slot] = packedStr;
      rawBytes[slot] = packedStr.length;
      idbQueue = idbQueue
        .then(async () => {
          const rec = await compressRecord(packedStr);
          await idbPutMany(idb, [[slot, { codec: rec.codec, data: rec.data }]]);
          storedBytes[slot] = rec.bytes;
          rawBytes[slot] = rec.raw;
          lastStorageError = null;
        })
        .catch((err) => {
          lastStorageError = String(err?.message || err);
        });
      return true;
    }
    localStorage.setItem(keys[slot], packedStr);
    return true;
  } catch {
    return false;
  }
}
export function exportSave(g) {
  const prev = readSlot("previous");
  return JSON.stringify({
    format: "wayfarers",
    current: packGame(g),
    previous: prev ? packGame(prev) : null,
  });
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
    const curStr = JSON.stringify(packGame(current));
    const prevStr = previous ? JSON.stringify(packGame(previous)) : null;
    if (storageMode === "idb" && idb) {
      cache.now = curStr;
      cache.previous = prevStr;
      rawBytes.now = curStr.length;
      rawBytes.previous = prevStr ? prevStr.length : 0;
      idbQueue = idbQueue
        .then(async () => {
          const curRec = await compressRecord(curStr);
          const prevRec = prevStr ? await compressRecord(prevStr) : null;
          await idbPutMany(idb, [
            ["now", { codec: curRec.codec, data: curRec.data }],
            ["previous", prevRec ? { codec: prevRec.codec, data: prevRec.data } : null],
          ]);
          storedBytes.now = curRec.bytes;
          storedBytes.previous = prevRec?.bytes || 0;
          rawBytes.now = curRec.raw;
          rawBytes.previous = prevRec?.raw || 0;
          lastStorageError = null;
          try {
            localStorage.removeItem(keys.now);
            localStorage.removeItem(keys.previous);
          } catch {}
        })
        .catch((err) => {
          lastStorageError = String(err?.message || err);
        });
      return true;
    }
    const old = localStorage.getItem(keys.now);
    localStorage.setItem(keys.now, curStr);
    try {
      if (prevStr) localStorage.setItem(keys.previous, prevStr);
      else localStorage.removeItem(keys.previous);
    } catch {
      if (old === null) localStorage.removeItem(keys.now);
      else localStorage.setItem(keys.now, old);
      return false;
    }
    return true;
  } catch { return false; }
}
export function clearSlots() {
  try {
    cache.now = null;
    cache.previous = null;
    storedBytes.now = 0;
    storedBytes.previous = 0;
    rawBytes.now = 0;
    rawBytes.previous = 0;
    if (storageMode === "idb" && idb) {
      idbQueue = idbQueue
        .then(() => idbClear(idb))
        .catch((err) => {
          lastStorageError = String(err?.message || err);
        });
    }
    try {
      localStorage.removeItem(keys.previous);
      localStorage.removeItem(keys.now);
    } catch {}
    return true;
  } catch {
    return false;
  }
}
