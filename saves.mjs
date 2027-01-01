import { VERSION, SCHEMA, SIZE, RES, valid, crew, battleTarget, cityPolicy, captured, ensureExit, revealHumanSeen, ensureDarkState, ensureEpochState, ensureKingdomState, rebalanceKingdomColors, elapsedWorldDay, packRle, unpackRle, pruneArmies } from "./world.mjs";
import { syncHealth, SKILLS, ATTRIBUTES } from "./hero.mjs";
import * as Gear from "./gear.mjs";
import { restorePortraits } from "./portraits.mjs";
import { bestiary } from "./combat.mjs";
const stem = "wayfarers.expedition.";
const ACTIVE_SLOTS = ["now", "previous", "tutorial"];
const LEGACY_HISTORY_SLOTS = ["hist0", "hist1", "hist2", "hist3", "hist4"];
export const keys = {
  now: stem + "current",
  previous: stem + "previous",
  tutorial: stem + "tutorial",
  onboarded: stem + "onboarded",
  lang: stem + "language",
  rev: stem + "rev",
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
let storageErrorHandler = null;
let tabConflictHandler = null;
let knownRev = 0;
let staleTab = false;
const TAB_ID = Math.random().toString(36).slice(2) + "-" + Date.now().toString(36);
let syncChannel = null;
const cache = Object.fromEntries(ACTIVE_SLOTS.map((s) => [s, null]));
const storedBytes = Object.fromEntries(ACTIVE_SLOTS.map((s) => [s, 0]));
const rawBytes = Object.fromEntries(ACTIVE_SLOTS.map((s) => [s, 0]));

export function onStorageError(fn) {
  storageErrorHandler = typeof fn === "function" ? fn : null;
}

export function onTabConflict(fn) {
  tabConflictHandler = typeof fn === "function" ? fn : null;
}

function readStoredRev() {
  try {
    const n = Number(localStorage.getItem(keys.rev));
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function markStaleTab() {
  const was = staleTab;
  staleTab = true;
  if (!was && tabConflictHandler) {
    try {
      tabConflictHandler();
    } catch {}
  }
}

export function isStaleTab() {
  if (staleTab) return true;
  const externalRev = readStoredRev();
  if (externalRev > knownRev) {
    markStaleTab();
    return true;
  }
  return false;
}

function commitRev(next) {
  knownRev = Math.max(knownRev, next);
  try {
    localStorage.setItem(keys.rev, String(knownRev));
  } catch {}
  try {
    syncChannel?.postMessage({ type: "rev", tab: TAB_ID, rev: knownRev });
  } catch {}
  return knownRev;
}

function bumpRev() {
  return commitRev(Math.max(knownRev, readStoredRev()) + 1);
}

if (typeof BroadcastChannel !== "undefined") {
  try {
    syncChannel = new BroadcastChannel("wayfarers.saves.sync");
    syncChannel.unref?.();
    syncChannel.onmessage = (ev) => {
      const d = ev?.data;
      if (d?.type === "rev" && d.tab !== TAB_ID && d.rev > knownRev) {
        markStaleTab();
      }
    };
  } catch {}
}
if (typeof window !== "undefined") {
  window.addEventListener("storage", (ev) => {
    if (ev.key === keys.rev) {
      const next = Number(ev.newValue);
      if (Number.isSafeInteger(next) && next > knownRev) {
        markStaleTab();
      }
    }
  });
}

function reportStorageError(slot, err) {
  lastStorageError = String(err?.message || err);
  if (storageErrorHandler) {
    try {
      storageErrorHandler(slot, lastStorageError);
    } catch {}
  }
}

function purgeLegacyHistoryLocal() {
  for (const s of LEGACY_HISTORY_SLOTS) {
    try {
      localStorage.removeItem(stem + s);
    } catch {}
  }
}

async function purgeLegacyHistoryIdb(db) {
  if (!db) return;
  try {
    await idbPutMany(
      db,
      LEGACY_HISTORY_SLOTS.map((s) => [s, null]),
    );
  } catch {}
}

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
  if (s.metropolis) o.metropolis = true;
  if (s.blockerLevel) o.blockerLevel = s.blockerLevel;
  if (s.blockerProgress) o.blockerProgress = s.blockerProgress;
  if (s.blockerActive) o.blockerActive = true;
  if (s.route?.resource && Array.isArray(s.route.targets) && s.route.targets.length) {
    o.route = { resource: s.route.resource, targets: [...s.route.targets] };
  }
  if (Array.isArray(s.governors) && s.governors.length) {
    o.governors = s.governors;
  }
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
    metropolis: !!s.metropolis,
  };
  if (s.blockerLevel) out.blockerLevel = s.blockerLevel;
  if (s.blockerProgress) out.blockerProgress = s.blockerProgress;
  if (s.blockerActive) out.blockerActive = true;
  if (s.route?.resource && Array.isArray(s.route.targets) && s.route.targets.length) {
    out.route = { resource: s.route.resource, targets: [...s.route.targets] };
  }
  if (Array.isArray(s.governors) && s.governors.length) {
    out.governors = s.governors;
  }
  if (s.factionId > 0) out.factionId = s.factionId;
  out.policy = cityPolicy(out);
  return out;
}

// Only the two static layers can be reused. Check contents as well as identity
// so editing an existing map in place never returns stale RLE.
const layerCache = new WeakMap();
function packLayer(layer) {
  if (!Array.isArray(layer)) return packRle(layer);
  const prev = layerCache.get(layer);
  if (prev && layer.length === prev.values.length &&
      layer.every((v, i) => v === prev.values[i])) return prev.rle;
  const rle = packRle(layer);
  layerCache.set(layer, { values: layer.slice(), rle });
  return rle;
}

function packSnapshot(sn) {
  return sn ? { ...sn, sites: Array.isArray(sn.sites) ? sn.sites.map(packSite) : [] } : sn;
}

function packActive(g) {
  if (!g || typeof g !== "object") return g;
  const o = { ...g, packed: 1 };
  o.terrain = packLayer(g.terrain);
  o.rich = packLayer(g.rich);
  o.seen = packRle(g.seen);
  o.veil = packRle(g.veil);
  o.sites = Array.isArray(g.sites) ? g.sites.map(packSite) : [];
  return o;
}

export function packGame(g) {
  const o = packActive(g);
  if (Array.isArray(g?.worldSnapshots)) o.worldSnapshots = g.worldSnapshots.map(packSnapshot);
  return o;
}

// Paused worlds are replaced on departure and cloned on arrival. Cache only
// their JSON, never a live world or a mutable object returned to a caller.
const snapshotJson = new WeakMap();
function serializeSlot(g) {
  if (!g?.worldSnapshots?.length) return JSON.stringify(packGame(g));
  const o = packActive(g);
  const snapshots = Array.from(g.worldSnapshots, sn => {
    if (!sn) return "null";
    if (!snapshotJson.has(sn)) snapshotJson.set(sn, JSON.stringify(packSnapshot(sn)));
    return snapshotJson.get(sn);
  });
  // Keep the original field order, array holes and JSON string escaping.
  const fields = [];
  for (const key of Object.keys(o)) {
    const value = key === "worldSnapshots" ? "[" + snapshots.join(",") + "]" : JSON.stringify(o[key]);
    if (value !== undefined) fields.push(JSON.stringify(key) + ":" + value);
  }
  return "{" + fields.join(",") + "}";
}

function unpackGame(raw) {
  if (!raw || typeof raw !== "object" || !raw.packed) return raw;
  const sz = raw.size ?? SIZE;
  const validTutSize = !!raw.tutorialWorld && sz === 20;
  if (!Number.isInteger(sz) || (!validTutSize && (sz < 50 || sz > 150))) return null;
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
  try {
    const cs = new CompressionStream("gzip");
    const writer = cs.writable.getWriter();
    const readPromise = new Response(cs.readable).arrayBuffer();
    const writePromise = writer.write(utf8).then(() => writer.close());
    readPromise.catch(() => {});
    writePromise.catch(() => {});
    const [buf] = await Promise.all([readPromise, writePromise]);
    const data = new Uint8Array(buf);
    return { codec: "gzip", data, bytes: data.byteLength, raw: utf8.byteLength };
  } catch {
    return { codec: "json", data: text, bytes: utf8.byteLength, raw: utf8.byteLength };
  }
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
    const readPromise = new Response(ds.readable).text();
    const writePromise = writer.write(bytes).then(() => writer.close());
    readPromise.catch(() => {});
    writePromise.catch(() => {});
    const [text] = await Promise.all([readPromise, writePromise]);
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

// Atomically verify "now".rev <= expectedKnownRev and apply entries inside a
// single readwrite IndexedDB transaction (compression must happen beforehand).
function idbPutCheckedNow(db, expectedKnownRev, entries) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, "readwrite");
    const store = tx.objectStore(IDB_STORE);
    let committedRev = expectedKnownRev;
    let conflict = false;
    const req = store.get("now");
    req.onsuccess = () => {
      const existing = req.result;
      const existingRev = Number.isSafeInteger(existing?.rev) ? existing.rev : 0;
      if (existingRev > expectedKnownRev) {
        conflict = true;
        try {
          tx.abort();
        } catch {}
        return;
      }
      const hasNowEntry = entries.some(([k]) => k === "now");
      committedRev = hasNowEntry
        ? Math.max(expectedKnownRev, existingRev) + 1
        : Math.max(expectedKnownRev, existingRev);
      for (const [k, v] of entries) {
        if (v === null) store.delete(k);
        else if (k === "now") store.put({ ...v, rev: committedRev }, k);
        else store.put(v, k);
      }
    };
    req.onerror = () => reject(req.error || new Error("IDB read failed"));
    tx.oncomplete = () => resolve({ ok: true, rev: committedRev });
    tx.onerror = () =>
      reject(conflict ? { tabConflict: true } : tx.error || new Error("IDB write failed"));
    tx.onabort = () =>
      reject(conflict ? { tabConflict: true } : tx.error || new Error("IDB write aborted"));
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
  staleTab = false;
  knownRev = readStoredRev();
  if (typeof indexedDB === "undefined") {
    storageMode = "local";
    purgeLegacyHistoryLocal();
    const cur = readRawSlot("now"),
      prev = readRawSlot("previous");
    if (cur && prev && !isValidPrevious(cur, prev)) {
      try {
        localStorage.removeItem(keys.previous);
      } catch {}
    }
    return storageMode;
  }
  try {
    idb = await openIdb();
  } catch (err) {
    lastStorageError = String(err?.message || err);
    idb = null;
    storageMode = "local";
    purgeLegacyHistoryLocal();
    const cur = readRawSlot("now"),
      prev = readRawSlot("previous");
    if (cur && prev && !isValidPrevious(cur, prev)) {
      try {
        localStorage.removeItem(keys.previous);
      } catch {}
    }
    return storageMode;
  }
  // Read and decompress each slot independently so a corrupt auxiliary slot
  // (previous or tutorial) never blocks loading a healthy current expedition.
  await Promise.all(
    ACTIVE_SLOTS.map(async (s) => {
      try {
        const rec = await idbGet(idb, s);
        if (s === "now" && Number.isSafeInteger(rec?.rev) && rec.rev > knownRev) {
          knownRev = rec.rev;
        }
        const unpacked = await decompressRecord(rec);
        cache[s] = unpacked.text;
        storedBytes[s] = unpacked.bytes;
        rawBytes[s] = unpacked.raw;
      } catch (err) {
        cache[s] = null;
        storedBytes[s] = 0;
        rawBytes[s] = 0;
        lastStorageError = String(err?.message || err);
      }
    }),
  );
  storageMode = "idb";
  purgeLegacyHistoryLocal();
  const cur = readRawSlot("now"),
    prev = readRawSlot("previous");
  let dropStalePrevious = false;
  if (cur && prev && !isValidPrevious(cur, prev)) {
    cache.previous = null;
    storedBytes.previous = 0;
    rawBytes.previous = 0;
    dropStalePrevious = true;
    try {
      localStorage.removeItem(keys.previous);
    } catch {}
  }
  idbQueue = idbQueue
    .then(async () => {
      if (dropStalePrevious) {
        try {
          await idbPutMany(idb, [["previous", null]]);
        } catch {}
      }
      await purgeLegacyHistoryIdb(idb);
    })
    .catch(() => {});
  return storageMode;
}

const pendingIdb = new Map();
let idbFlushTimer = 0;

function flushIdbNow() {
  if (idbFlushTimer) {
    clearTimeout(idbFlushTimer);
    idbFlushTimer = 0;
  }
  if (storageMode !== "idb" || !idb || !pendingIdb.size) return idbQueue;
  const batchMap = new Map(pendingIdb.entries());
  pendingIdb.clear();
  // Write now + previous together in one rev-checked transaction so two tabs can
  // never mix checkpoints; fall back to saving now alone if previous storage fails.
  idbQueue = idbQueue.then(async () => {
    const unwrap = (entry) =>
      typeof entry === "object" && entry !== null ? entry.text : entry;
    const hasNow = batchMap.has("now");
    const hasPrev = batchMap.has("previous");
    const hasTut = batchMap.has("tutorial");

    if ((hasNow || hasPrev) && !isStaleTab()) {
      const nowStr = hasNow ? unwrap(batchMap.get("now")) : undefined;
      const prevStr = hasPrev ? unwrap(batchMap.get("previous")) : undefined;
      let nowRec = null;
      let prevRec = null;
      try {
        if (hasNow && nowStr !== null) nowRec = await compressRecord(nowStr);
        if (hasPrev && prevStr !== null) prevRec = await compressRecord(prevStr);
        const entries = [];
        if (hasNow) {
          entries.push(["now", nowRec ? { codec: nowRec.codec, data: nowRec.data } : null]);
        }
        if (hasPrev) {
          entries.push(["previous", prevRec ? { codec: prevRec.codec, data: prevRec.data } : null]);
        }
        const res = await idbPutCheckedNow(idb, knownRev, entries);
        if (hasNow) {
          commitRev(res.rev);
          storedBytes.now = nowRec ? nowRec.bytes : 0;
          rawBytes.now = nowRec ? nowRec.raw : 0;
          lastStorageError = null;
        }
        if (hasPrev) {
          storedBytes.previous = prevRec ? prevRec.bytes : 0;
          rawBytes.previous = prevRec ? prevRec.raw : 0;
        }
      } catch (err) {
        if (err?.tabConflict) {
          markStaleTab();
        } else if (hasNow && hasPrev) {
          const nowPayload =
            nowStr === null
              ? null
              : nowRec
                ? { codec: nowRec.codec, data: nowRec.data }
                : undefined;
          if (nowPayload === undefined) {
            // Preparing "now" failed before write: never send null (which deletes "now")!
            reportStorageError("now", err);
          } else {
            cache.previous = null;
            storedBytes.previous = 0;
            rawBytes.previous = 0;
            reportStorageError("previous", err);
            try {
              const res = await idbPutCheckedNow(idb, knownRev, [["now", nowPayload]]);
              commitRev(res.rev);
              storedBytes.now = nowRec ? nowRec.bytes : 0;
              rawBytes.now = nowRec ? nowRec.raw : 0;
              lastStorageError = null;
            } catch (err2) {
              if (err2?.tabConflict) markStaleTab();
              else reportStorageError("now", err2);
            }
          }
        } else if (hasPrev) {
          cache.previous = null;
          storedBytes.previous = 0;
          rawBytes.previous = 0;
          reportStorageError("previous", err);
        } else {
          reportStorageError("now", err);
        }
      }
    }

    if (hasTut) {
      const tutStr = unwrap(batchMap.get("tutorial"));
      try {
        if (tutStr === null) {
          await idbPutMany(idb, [["tutorial", null]]);
          storedBytes.tutorial = 0;
          rawBytes.tutorial = 0;
        } else {
          const rec = await compressRecord(tutStr);
          await idbPutMany(idb, [["tutorial", { codec: rec.codec, data: rec.data }]]);
          storedBytes.tutorial = rec.bytes;
          rawBytes.tutorial = rec.raw;
        }
      } catch (err) {
        reportStorageError("tutorial", err);
      }
    }
  });
  return idbQueue;
}

function scheduleIdbFlush() {
  if (idbFlushTimer) return;
  idbFlushTimer = setTimeout(() => {
    idbFlushTimer = 0;
    flushIdbNow();
  }, 180);
}

if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => flushIdbNow());
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) flushIdbNow();
    });
  }
}

export function flushStorage() {
  return flushIdbNow();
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
    bytes =
      (localStorage.getItem(keys.now)?.length || 0) +
      (localStorage.getItem(keys.previous)?.length || 0);
  } catch {}
  return { mode: "local", compressed: false, bytes, rawBytes: bytes, error: lastStorageError };
}
export function readLanguage() {
  try {
    const v = localStorage.getItem(keys.lang);
    return v === "ru" || v === "en" ? v : "en";
  } catch {
    return "en";
  }
}
export function writeLanguage(v) {
  try {
    localStorage.setItem(keys.lang, v);
  } catch {}
}
export function isFirstLaunch() {
  if (readSlot("now") || readSlot("previous")) return false;
  try {
    return localStorage.getItem(keys.onboarded) !== "1";
  } catch {
    return true;
  }
}
export function markOnboarded() {
  try {
    localStorage.setItem(keys.onboarded, "1");
  } catch {}
}
function validGhosts(world, size) {
  if (world?.ghosts === undefined) return true;
  const ids = new Set(), tiles = new Set();
  return Array.isArray(world.ghosts) && world.ghosts.every(u => {
    if (!u || u.ghost !== true || u.plane || u.gone ||
        !Number.isSafeInteger(u.id) || u.id < 1 || u.id >= world.nextEnemy ||
        !Number.isSafeInteger(u.level) || u.level < 1 ||
        ![u.x, u.y].every(v => Number.isInteger(v) && v >= 1 && v <= size) ||
        (u.lastOrderDay !== undefined && !Number.isSafeInteger(u.lastOrderDay))) return false;
    const key = u.y * size + u.x;
    if (ids.has(u.id) || tiles.has(key)) return false;
    ids.add(u.id);
    tiles.add(key);
    return true;
  });
}
export function validSave(g) {
  return (
    !!g &&
    (g.size === undefined ||
      (Number.isInteger(g.size) &&
        ((g.tutorialWorld === true && g.size === 20) ||
          (g.size >= 50 && g.size <= 150)))) &&
    g.schemaVersion === SCHEMA &&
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
    validGhosts(g, g.size ?? SIZE) &&
    (!Array.isArray(g.worldSnapshots) || g.worldSnapshots.every(s => validGhosts(s, s?.size ?? g.size ?? SIZE))) &&
    (!g.battle ||
      (Array.isArray(g.battle.units) && Array.isArray(g.battle.order)))
  );
}
export function decode(text, external = false) {
  try {
    const parsed = JSON.parse(text);
    if (external && !safeTree(parsed)) return null;
    const g = unpackGame(parsed);
    if (!validSave(g)) return null;
    if (
      !external &&
      g.battle &&
      !g.battle.tournament &&
      g.battle.partyId !== g.selected &&
      g.parties.some((q) => q.id === g.battle.partyId) &&
      g.battle.units.some((u) => u.groupId === 1 && u.partyId === g.battle.partyId) &&
      g.battle.units.every((u) => u.groupId !== 1 || u.partyId === g.battle.partyId)
    ) {
      g.selected = g.battle.partyId;
    }
    if ((external && !validImport(g)) || !validEncounters(g, external)) return null;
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
    ensureExit(g);
    ensureKingdomState(g);
    rebalanceKingdomColors(g);
    ensureDarkState(g);
    g.ghosts ??= [];
    ensureEpochState(g);
    pruneArmies(g);
    revealHumanSeen(g);
    g.forge.autoTier ??= 0;
    if (g.version !== VERSION && !g.battle) for (const p of g.parties) syncHealth(crew(g,p.id));
    if (g.battle?.units && !g.battle.tournament && !g.battle.enemyArmy) {
      for (const u of g.battle.units) {
        if (
          u.groupId === 666 &&
          !u.kingdomUnit &&
          u.bossPortrait == null &&
          Number.isInteger(u.portrait) &&
          bestiary[u.portrait]
        ) {
          const [, nameRu, nameEn] = bestiary[u.portrait];
          u.nameRu = nameRu;
          u.nameEn = nameEn;
          u.name = nameRu;
        }
      }
    }
    g.size ??= SIZE;
    if (!external) {
      const scrubTree = (node) => {
        if (typeof node === "string") {
          return /[<>\x00-\x1f\x7f]/.test(node)
            ? node.replace(/[<>\x00-\x1f\x7f]/g, "")
            : node;
        }
        if (Array.isArray(node)) {
          for (let i = 0; i < node.length; i++) {
            const v = node[i];
            if (typeof v === "string") {
              if (/[<>\x00-\x1f\x7f]/.test(v)) node[i] = v.replace(/[<>\x00-\x1f\x7f]/g, "");
            } else if (v && typeof v === "object") scrubTree(v);
          }
        } else if (node && typeof node === "object") {
          for (const k of Object.keys(node)) {
            const v = node[k];
            if (typeof v === "string") {
              if (/[<>\x00-\x1f\x7f]/.test(v)) node[k] = v.replace(/[<>\x00-\x1f\x7f]/g, "");
            } else if (v && typeof v === "object") scrubTree(v);
          }
        }
      };
      scrubTree(g);
      for (const h of g.heroes || []) {
        if (typeof h.name === "string") h.name = h.name.replace(/\s+/g, " ").trim().slice(0, 32) || "Hero";
        if (typeof h.surname === "string") h.surname = h.surname.replace(/\s+/g, " ").trim().slice(0, 32) || "Wayfarer";
      }
    }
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
const unit = (h, allowHeroPortrait = false) => typeof h.name === "string" && typeof h.surname === "string" &&
  number(h.portrait, h.groupId === 666 && !allowHeroPortrait && !h.tournamentHero ? 23 : 47) && number(h.level,1e6) && number(h.currentExp,1e9) &&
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
    if (b.tournament) {
      if (!g.parties.some(q => q.id === b.leftPartyId) || !g.parties.some(q => q.id === b.rightPartyId)) return false;
      return gb == null;
    }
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
      !g.sites.every(s=>pos(s) && ["city","tower","exit","seal","rift","tear","ruins"].includes(s.type) &&
      (s.type !== "tower" || s.level === 1 || s.level === 2)) ||
    (g.roads !== undefined && (!Array.isArray(g.roads) || !g.roads.every(k => Number.isInteger(k) && k >= 0 && k < g.seen.length)))) return false;
  for (const c of g.sites.filter((s) => s.type === "city")) {
    if (!named(c.name) || !number(c.humans) || !number(c.growth) || !number(c.altar) ||
        !bag(c.resourseLevel) || !bag(c.resourseCurrent) || !bag(c.resourseNeed) ||
        RES.some(k=>c.resourseNeed[k] <= 0)) return false;
    if (c.governors !== undefined && (!Array.isArray(c.governors) || !entities(c.governors) ||
        !c.governors.every(h => unit(h) && h.groupId === 0))) return false;
    if (c.blockerLevel !== undefined && !number(c.blockerLevel, 10000)) return false;
    if (c.blockerProgress !== undefined && !number(c.blockerProgress, 100000)) return false;
    if (c.blockerActive !== undefined && typeof c.blockerActive !== "boolean") return false;
    c.policy = cityPolicy(c);
    if (c.capital) c.hub = false;
  }
  if (g.kingdoms !== undefined && (!Array.isArray(g.kingdoms) || !entities(g.kingdoms) ||
      !g.kingdoms.every(k => Number.isSafeInteger(k.favor ?? 0) && number(k.civilianLoss ?? 0, 99) &&
        number(k.mobReserve ?? 0, 1e9) && number(k.mobTimer ?? 0, 100)))) return false;
  if (g.usedKingdomNames !== undefined && (!Array.isArray(g.usedKingdomNames) ||
      !g.usedKingdomNames.every(n => typeof n === "string" && n.length <= 64))) return false;
  if (g.paletteVersion !== undefined && !number(g.paletteVersion, 100)) return false;
  if (g.armies !== undefined && (!Array.isArray(g.armies) || !entities(g.armies) || !g.armies.every(a => pos(a) && number(a.level, 1e9) && number(a.factionId) && number(a.victories ?? 0, 100000) && (a.defense === undefined || typeof a.defense === "boolean") && (a.cityId === undefined || number(a.cityId)) && (a.drafted === undefined || number(a.drafted)) && (a.initialLevel === undefined || number(a.initialLevel, 1e9))))) return false;
  if (g.playerArmies !== undefined && (!Array.isArray(g.playerArmies) || !entities(g.playerArmies) || !g.playerArmies.every(a => Array.isArray(a.members) && a.members.every(id => number(id)) && (a.name === undefined || typeof a.name === "string") && (a.number === undefined || number(a.number))))) return false;
  if (g.nextArmy !== undefined && !number(g.nextArmy)) return false;
  if (g.nextPlayerArmy !== undefined && !number(g.nextPlayerArmy)) return false;
  if (g.selectedArmy !== undefined && g.selectedArmy !== null && !number(g.selectedArmy)) return false;
  if (g.darkEssence !== undefined && !number(g.darkEssence, 1e9)) return false;
  if (g.souls !== undefined && !number(g.souls, 1e9)) return false;
  if (g.reputation !== undefined && (!Number.isSafeInteger(g.reputation) || g.reputation < -1e6 || g.reputation > 1e9)) return false;
  if (g.epoch !== undefined && !number(g.epoch, 3)) return false;
  if (g.chaosTotalDay !== undefined && g.chaosTotalDay !== null && !number(g.chaosTotalDay)) return false;
  if (g.elapsedDays !== undefined && !number(g.elapsedDays)) return false;
  if (g.hegemonId !== undefined && g.hegemonId !== null && !number(g.hegemonId)) return false;
  if (g.coalitionTargetId !== undefined && g.coalitionTargetId !== null && !number(g.coalitionTargetId)) return false;
  if (g.playerDominionDays !== undefined && !number(g.playerDominionDays)) return false;
  if (g.playerDominionShown !== undefined && typeof g.playerDominionShown !== "boolean") return false;
  if (g.blockerPrev !== undefined && g.blockerPrev !== null && (typeof g.blockerPrev !== "object" || (g.blockerPrev.capitalId != null && !number(g.blockerPrev.capitalId)) || (g.blockerPrev.hubId != null && !number(g.blockerPrev.hubId)))) return false;
  if (g.worldSeed !== undefined && !number(g.worldSeed)) return false;
  if (g.destroyedWorlds !== undefined && (!Array.isArray(g.destroyedWorlds) || !g.destroyedWorlds.every(i => number(i, 100)))) return false;
  if (!Array.isArray(g.worlds) ||
      !g.worlds.every(w => !w || number(w.day)) || !number(g.nextMilitia) ||
      !entities(g.militia) || !g.militia.every(m=>pos(m) && m.type === "militia" &&
        number(m.level) && g.sites.some(c=>c.type === "city" && c.id === m.cityId))) return false;
  if (g.championPartyId !== undefined && g.championPartyId !== null && !number(g.championPartyId)) return false;
  if (g.nextTournament !== undefined && !number(g.nextTournament)) return false;
  if (g.tournamentHistory !== undefined && !Array.isArray(g.tournamentHistory)) return false;
  const b = g.battle;
  return !b || (b.units.length <= 10 && b.units.every(h=>unit(h, !!b.tournament) && number(h.currentHp) && number(h.maxHp)) &&
    Array.isArray(b.log) && Array.isArray(b.formation) &&
    b.order.every(id=>b.units.some(h=>h.id === id)) &&
    ["active","victory","defeat","draw"].includes(b.status) && (b.status !== "active" || !!b.order[b.cursor]));
}

function totalElapsedDays(g) {
  const curIdx = g.worldIndex ?? 0;
  let total = elapsedWorldDay(g);
  if (Array.isArray(g.worldSnapshots)) {
    for (let i = 0; i < g.worldSnapshots.length; i++) {
      if (i === curIdx || !g.worldSnapshots[i]) continue;
      total += elapsedWorldDay(g.worldSnapshots[i]);
    }
  }
  return total;
}

export function isValidPrevious(now, prev) {
  if (!now || !prev || now.tutorialWorld || prev.tutorialWorld || captured(prev)) return false;
  if (now.worldSeed !== prev.worldSeed) return false;
  if ((now.jumps ?? 0) < (prev.jumps ?? 0)) return false;
  return totalElapsedDays(now) - totalElapsedDays(prev) === 1;
}

function readRawSlot(slot = "now") {
  try {
    if (storageMode === "idb") {
      return cache[slot] ? decode(cache[slot]) : null;
    }
    return decode(localStorage.getItem(keys[slot]) || "null");
  } catch {
    return null;
  }
}

export function readSlot(slot = "now") {
  const loaded = readRawSlot(slot);
  if (slot !== "previous" || !loaded) return loaded;
  const cur = readRawSlot("now");
  if (cur && !isValidPrevious(cur, loaded)) return null;
  return loaded;
}
export function writeSlot(g, slot = "now") {
  try {
    if (!ACTIVE_SLOTS.includes(slot)) return false;
    if (slot === "previous" && captured(g)) return false;
    if (slot !== "tutorial" && isStaleTab()) return false;
    const packedStr = serializeSlot(g);
    if (storageMode === "idb" && idb) {
      cache[slot] = packedStr;
      rawBytes[slot] = packedStr.length;
      pendingIdb.set(slot, packedStr);
      scheduleIdbFlush();
      return true;
    }
    localStorage.setItem(keys[slot], packedStr);
    if (slot === "now") bumpRev();
    return true;
  } catch (err) {
    if (slot === "previous") {
      cache.previous = null;
      storedBytes.previous = 0;
      rawBytes.previous = 0;
    }
    reportStorageError(slot, err);
    return false;
  }
}

export function clearPreviousSlot() {
  try {
    if (isStaleTab()) return false;
    cache.previous = null;
    storedBytes.previous = 0;
    rawBytes.previous = 0;
    pendingIdb.delete("previous");
    if (storageMode === "idb" && idb) {
      idbQueue = idbQueue
        .then(() => idbPutMany(idb, [["previous", null]]))
        .catch((err) => reportStorageError("previous", err));
    }
    try {
      localStorage.removeItem(keys.previous);
    } catch {}
    return true;
  } catch {
    return false;
  }
}

export async function rewindToPrevious(currentGame = null) {
  if (isStaleTab()) return null;
  if (storageMode === "idb" && idb) {
    await flushStorage();
  }
  if (isStaleTab()) return null;
  const prev = readSlot("previous");
  if (!prev) return null;
  if (currentGame && !isValidPrevious(currentGame, prev)) return null;
  const prevStr = serializeSlot(prev);
  if (storageMode === "idb" && idb) {
    const op = idbQueue.then(async () => {
      if (isStaleTab()) throw { tabConflict: true };
      const rec = await compressRecord(prevStr);
      const res = await idbPutCheckedNow(idb, knownRev, [
        ["now", { codec: rec.codec, data: rec.data }],
        ["previous", null],
      ]);
      commitRev(res.rev);
      cache.now = prevStr;
      cache.previous = null;
      storedBytes.now = rec.bytes;
      rawBytes.now = rec.raw;
      storedBytes.previous = 0;
      rawBytes.previous = 0;
      lastStorageError = null;
      try {
        localStorage.removeItem(keys.previous);
      } catch {}
      return prev;
    });
    idbQueue = op.then(
      () => {},
      () => {},
    );
    try {
      return await op;
    } catch (err) {
      if (err?.tabConflict) markStaleTab();
      else if (!staleTab) reportStorageError("now", err);
      return null;
    }
  }
  const oldNow = localStorage.getItem(keys.now);
  const oldPrev = localStorage.getItem(keys.previous);
  try {
    localStorage.setItem(keys.now, prevStr);
    localStorage.removeItem(keys.previous);
    bumpRev();
    return prev;
  } catch (err) {
    try {
      if (oldNow === null) localStorage.removeItem(keys.now);
      else localStorage.setItem(keys.now, oldNow);
      if (oldPrev === null) localStorage.removeItem(keys.previous);
      else localStorage.setItem(keys.previous, oldPrev);
    } catch {}
    reportStorageError("now", err);
    return null;
  }
}

export function exportSave(g) {
  const prev = readSlot("previous");
  const validPrev = prev && isValidPrevious(g, prev) ? prev : null;
  return JSON.stringify({
    format: "wayfarers",
    current: packGame(g),
    previous: validPrev ? packGame(validPrev) : null,
  });
}
export function importSave(text) {
  try {
    if (text.length > 16 * 1024 * 1024) return null;
    const data = JSON.parse(text);
    const wrapped = data.format === "wayfarers";
    const current = decode(wrapped ? JSON.stringify(data.current) : text, true);
    const rawPrev = wrapped && data.previous ? decode(JSON.stringify(data.previous), true) : null;
    if (!current || (wrapped && data.previous && (!rawPrev || captured(rawPrev)))) return null;
    const previous = rawPrev && isValidPrevious(current, rawPrev) ? rawPrev : null;
    return { current, previous };
  } catch {
    return null;
  }
}
export async function installSave({ current, previous }) {
  try {
    if (isStaleTab()) return false;
    const validPrev = previous && isValidPrevious(current, previous) ? previous : null;
    const curStr = serializeSlot(current);
    const prevStr = validPrev ? serializeSlot(validPrev) : null;
    if (storageMode === "idb" && idb) {
      await flushStorage();
      if (isStaleTab()) return false;
      const op = idbQueue.then(async () => {
        if (isStaleTab()) throw { tabConflict: true };
        const curRec = await compressRecord(curStr);
        const prevRec = prevStr ? await compressRecord(prevStr) : null;
        const res = await idbPutCheckedNow(idb, knownRev, [
          ["now", { codec: curRec.codec, data: curRec.data }],
          ["previous", prevRec ? { codec: prevRec.codec, data: prevRec.data } : null],
        ]);
        commitRev(res.rev);
        cache.now = curStr;
        cache.previous = prevStr;
        storedBytes.now = curRec.bytes;
        rawBytes.now = curRec.raw;
        storedBytes.previous = prevRec?.bytes || 0;
        rawBytes.previous = prevRec?.raw || 0;
        lastStorageError = null;
        await purgeLegacyHistoryIdb(idb);
        try {
          localStorage.removeItem(keys.now);
          localStorage.removeItem(keys.previous);
        } catch {}
        purgeLegacyHistoryLocal();
        return true;
      });
      idbQueue = op.then(
        () => {},
        () => {},
      );
      try {
        return await op;
      } catch (err) {
        if (err?.tabConflict) markStaleTab();
        else if (!staleTab) reportStorageError("now", err);
        return false;
      }
    }
    const oldNow = localStorage.getItem(keys.now);
    const oldPrev = localStorage.getItem(keys.previous);
    try {
      localStorage.setItem(keys.now, curStr);
      if (prevStr) localStorage.setItem(keys.previous, prevStr);
      else localStorage.removeItem(keys.previous);
      bumpRev();
      purgeLegacyHistoryLocal();
      return true;
    } catch (err) {
      try {
        if (oldNow === null) localStorage.removeItem(keys.now);
        else localStorage.setItem(keys.now, oldNow);
        if (oldPrev === null) localStorage.removeItem(keys.previous);
        else localStorage.setItem(keys.previous, oldPrev);
      } catch {}
      reportStorageError("now", err);
      return false;
    }
  } catch (err) {
    reportStorageError("now", err);
    return false;
  }
}
export function clearTutorialSlot() {
  try {
    cache.tutorial = null;
    storedBytes.tutorial = 0;
    rawBytes.tutorial = 0;
    pendingIdb.delete("tutorial");
    if (storageMode === "idb" && idb) {
      idbQueue = idbQueue
        .then(() => idbPutMany(idb, [["tutorial", null]]))
        .catch((err) => {
          lastStorageError = String(err?.message || err);
        });
    }
    try {
      localStorage.removeItem(keys.tutorial);
    } catch {}
    return true;
  } catch {
    return false;
  }
}
export function clearSlots() {
  try {
    if (isStaleTab()) return false;
    cache.now = null;
    cache.previous = null;
    storedBytes.now = 0;
    storedBytes.previous = 0;
    rawBytes.now = 0;
    rawBytes.previous = 0;
    if (storageMode === "idb" && idb) {
      if (idbFlushTimer) {
        clearTimeout(idbFlushTimer);
        idbFlushTimer = 0;
      }
      pendingIdb.delete("now");
      pendingIdb.delete("previous");
      if (pendingIdb.size) scheduleIdbFlush();
      idbQueue = idbQueue
        .then(async () => {
          const res = await idbPutCheckedNow(idb, knownRev, [
            ["now", null],
            ["previous", null],
          ]);
          commitRev(res.rev);
          await purgeLegacyHistoryIdb(idb);
        })
        .catch((err) => {
          if (err?.tabConflict) markStaleTab();
          else reportStorageError("now", err);
        });
    } else {
      try {
        localStorage.removeItem(keys.previous);
        localStorage.removeItem(keys.now);
      } catch {}
      bumpRev();
    }
    purgeLegacyHistoryLocal();
    return true;
  } catch {
    return false;
  }
}
