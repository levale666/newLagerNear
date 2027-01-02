import {
  weaponName, armourName,
  createHero,
  gainExperience,
  xpForLevel,
  recruitmentCost,
  maxHealth,
  availableHp,
  baseHp,
  syncHealth,
  healWounds,
  missingHp,
  rebirthGain,
  reincarnate,
} from "./hero.mjs";

import * as Gear from "./gear.mjs";
import {
  createTournamentBattle,
  takeAction as combatTakeAction,
  applyTournamentBattleResult,
} from "./combat.mjs";
import { townName, townNameRegistry } from "./town-names.mjs";
import {
  KINGDOM_NAMES,
  PALETTE,
  pickKingdomName,
  pickKingdomColor,
  rebalanceKingdomColors,
  ensureKingdomState,
  kingdomById,
  factionCities,
  factionPop,
  factionSmiths,
  factionArmies,
  factionArmyPower,
  cityDefenseDraft,
  cityGarrisonPower,
  releaseCityDefense,
  syncCityDefense,
  kingdomTier,
  kingdomCityStage,
  kingdomCitySprite,
  kingdomTitle,
  isAtWar,
  isHegemon,
  BORDER_RANGE,
  unfinishedBattle,
  setWar,
  armyAt,
  hostileArmyAt,
  potentialDraft,
  drawFlag,
  flagSvg,
  defaultPoliticalCam,
  drawPoliticalMap,
  cleanupFallen,
  kingdomsTurn,
} from "./kingdoms.mjs";
export {
  KINGDOM_NAMES,
  PALETTE,
  pickKingdomName,
  pickKingdomColor,
  rebalanceKingdomColors,
  ensureKingdomState,
  kingdomById,
  factionCities,
  factionPop,
  factionSmiths,
  factionArmies,
  factionArmyPower,
  cityDefenseDraft,
  cityGarrisonPower,
  releaseCityDefense,
  syncCityDefense,
  kingdomTier,
  kingdomCityStage,
  kingdomCitySprite,
  kingdomTitle,
  isAtWar,
  isHegemon,
  BORDER_RANGE,
  unfinishedBattle,
  setWar,
  armyAt,
  hostileArmyAt,
  potentialDraft,
  drawFlag,
  flagSvg,
  defaultPoliticalCam,
  drawPoliticalMap,
};
export const VERSION = "0.18o";
export const SCHEMA = 6;
export const SIZE = 100;
export const MAX_WAVES = 3;
export const MAX_WORLDS = 8;
export const SACRED_FORGE_COST = 10000;
const sacredDayKey = (g) => worldNumber(g) * 1e7 + elapsedWorldDay(g);
export const METROPOLIS_MIN_LEVEL = 200;
export const METROPOLIS_MAX_RADIUS = 2;
export const RES = ["food", "stones", "wood", "herbs", "ore", "gems"];
export const NAMES = {
  terrain: [
    ["Равнина", "Plains"],
    ["Холмы", "Hills"],
    ["Лес", "Forest"],
    ["Болото", "Marsh"],
    ["Горы", "Mountains"],
    ["Река", "River"],
  ],
  res: [
    ["Еда", "Food"],
    ["Камень", "Stone"],
    ["Древесина", "Wood"],
    ["Травы", "Herbs"],
    ["Руда", "Ore"],
    ["Самоцветы", "Gems"],
  ],
  facilities: [
    ["Продовольствие", "Provisions"],
    ["Логистика", "Logistics"],
    ["Рост поселения", "Housing"],
    ["Лечение", "Healing"],
    ["Кузница", "Smithy"],
    ["Оборона", "Defences"],
  ],
};
const FIELDS = [1, 2, 3, 4, 5, 5];
const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
export const valid = (x, y, g) =>
  Number.isInteger(x) &&
  Number.isInteger(y) &&
  x >= 1 &&
  x <= (g?.size ?? SIZE) &&
  y >= 1 &&
  y <= (g?.size ?? SIZE);
export const idx = (x, y, g) => (y - 1) * (g?.size ?? SIZE) + x - 1;
export const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const party = (g) => g.parties.find((p) => p.id === g.selected);
export const crew = (g, id = g.selected) =>
  g.heroes.filter((h) => h.partyId === id);
export const isShadow = (p) => !!(p && p.plane === 1);
export const isSouls = (g, p = party(g)) =>
  isShadow(p) &&
  !crew(g, p.id).some((h) => h.health.damage < h.health.mainStat * 100);
export const heroAlive = (h) => h.health.damage < h.health.mainStat * 100;
export const livingPower = (g, p = party(g)) =>
  !p
    ? 0
    : crew(g, p.id)
        .filter(heroAlive)
        .reduce((a, h) => a + h.level, 0);
export function debtDawns(p, hours, fatigueDelta = hours) {
  if (!p || !hours || hours <= 0) return 0;
  let move = p.move - hours;
  let fat = p.fatigue + fatigueDelta;
  if (move >= 0) return 0;
  let dawns = 0;
  while ((move <= 0 || fat > 23) && dawns < 30) {
    dawns++;
    move += 24;
    const h = Math.max(0, Math.min(move, fat));
    move -= h;
    fat -= h;
    move = Math.min(move, 32);
  }
  return dawns;
}
export const EPOCHS = Object.freeze(["veil", "kingdoms", "empire", "chaos"]);
export function ensureEpochState(g) {
  if (!g) return 0;
  if (!Number.isInteger(g.epoch) || g.epoch < 0 || g.epoch > 3) {
    g.epoch = g.finished ? 1 : 0;
  }
  if (!Array.isArray(g.epochDays) || g.epochDays.length < 4) {
    g.epochDays = [0, g.finished ? (g.victoryDay ?? g.day ?? 0) : null, null, null];
  }
  if (!Array.isArray(g.destroyedWorlds)) g.destroyedWorlds = [];
  if (g.hegemonId === undefined) g.hegemonId = null;
  if (g.hegemonName === undefined) g.hegemonName = null;
  if (g.coalitionTargetId === undefined) g.coalitionTargetId = null;
  if (g.playerDominionDays === undefined) g.playerDominionDays = 0;
  if (g.playerDominionShown === undefined) g.playerDominionShown = false;
  if (g.worldSeed === undefined && Number.isInteger(g.seed)) g.worldSeed = g.seed >>> 0;
  if (g.chaosTotalDay === undefined) g.chaosTotalDay = null;
  if (g.epoch === 3 && !Number.isInteger(g.chaosTotalDay)) {
    g.chaosTotalDay = Math.max(1, g.day || 1);
  }
  if (!Number.isInteger(g.elapsedDays)) {
    g.elapsedDays = Math.max(g.chaosTotalDay || 0, g.day || 0);
  }
  return g.epoch;
}
export const worldDayTotal = (g) =>
  g?.epoch === 3 && Number.isInteger(g.chaosTotalDay)
    ? g.chaosTotalDay
    : (g?.day ?? 0);
export const elapsedWorldDay = (g) =>
  Math.max(Number.isInteger(g?.elapsedDays) ? g.elapsedDays : 0, worldDayTotal(g));
export const crisisDay = (g) =>
  Math.max(1, g?.epoch === 3 ? worldDayTotal(g) : (g?.day ?? 1));
export const isWorldDestroyed = (g, index) =>
  !!(
    g?.destroyedWorlds?.includes(index) ||
    g?.worlds?.[index]?.destroyed ||
    g?.worldSnapshots?.[index]?.destroyed
  );
export const activeTears = (g) =>
  (g?.sites || []).filter((s) => s.type === "tear");
export const activeTear = (g) => activeTears(g)[0] || null;
export const tearUnstable = (s) =>
  !!(s && s.type === "tear" && (s.ttl ?? 99) <= 3);
export const shadowMonsters = (g) =>
  (g?.enemies || []).filter((e) => e.plane === 1);
export const shadowBosses = (g) =>
  (g?.enemies || []).filter((e) => e.plane === 1 && e.shadowBoss);
export const siteAt = (g, p = party(g)) =>
  p?.plane === 1
    ? g.sites.find((s) => s.type === "tear" && s.x === p.x && s.y === p.y)
    : g.sites.find((s) => s.x === p.x && s.y === p.y);
export const enemyAt = (g, p = party(g)) => {
  const plane = p?.plane === 1 ? 1 : 0;
  return g.enemies.find(
    (e) => e.x === p.x && e.y === p.y && (e.plane ? 1 : 0) === plane,
  );
};
export const hasVeilFriend = (g, p) =>
  !!p && crew(g, p.id).some((h) => Gear.hasDemonEffect(h, 6));
export const isAllMonsterHumans = (g, p) => {
  if (!p) return false;
  const team = crew(g, p.id);
  return team.length > 0 && team.every((h) => (h.demonBlood || 0) >= 100);
};
export const foeAt = (g, p = party(g)) => {
  // An assigned company fights its group's exact target, including Veil Friends.
  const gb = g.groupBattle;
  if (gb && !gb.finishedDefeat && gb.x === p.x && gb.y === p.y &&
      gb.members.some(m => m.partyId === p.id)) {
    const foe = battleTarget(g, p, gb.enemyId, gb.isArmy);
    if (foe) return foe;
  }
  const army = !isShadow(p) ? hostileArmyAt(g, p) : null;
  if (hasVeilFriend(g, p)) return army;
  return enemyAt(g, p) || army;
};
export function battleTarget(g, p, id, isArmy) {
  if (!p) return null;
  const list = isArmy ? g.armies : g.enemies;
  return list?.find(e => e.id === id && e.x === p.x && e.y === p.y &&
    (isArmy ? !p.plane && isAtWar(g, e.factionId, 0) : !!e.plane === !!p.plane)) || null;
}
export const blockingEnemy = (g, p = party(g)) =>
  isSouls(g, p) ? null : foeAt(g, p);
export const engageableEnemy = (g, p = party(g)) =>
  !p || isSouls(g, p) ? null : foeAt(g, p) || enemyAt(g, p);
export const allCities = (g) => g.sites.filter((s) => s.type === "city");
export const cities = (g) =>
  g.sites.filter((s) => s.type === "city" && !(s.factionId > 0));
export const ASSAULT_HOURS = 6;
export const hostileCityAt = (g, pos) => {
  if (!pos || pos.plane === 1) return null;
  const s = siteAt(g, { x: pos.x, y: pos.y, plane: 0 });
  return s?.type === "city" && (s.factionId || 0) > 0 && isAtWar(g, s.factionId, 0)
    ? s
    : null;
};
export const hostileCityNear = (g, p = party(g)) => {
  if (!p || isShadow(p)) return null;
  const list = allCities(g).filter(
    (c) => (c.factionId || 0) > 0 && isAtWar(g, c.factionId, 0),
  );
  return (
    list.find((c) => distance(c, p) === 1) ||
    list.find((c) => distance(c, p) === 0) ||
    null
  );
};
export function hostileCityDefense(g, hc) {
  if (!hc) return { walls: 0, garrison: 0, total: 0, pct: 0 };
  const walls = hc.resourseLevel?.gems || 0;
  const garrison = (g.armies || [])
    .filter(
      (a) =>
        a.level > 0 &&
        a.factionId === hc.factionId &&
        a.x === hc.x &&
        a.y === hc.y,
    )
    .reduce((acc, a) => acc + a.level, 0);
  const total = walls + garrison;
  const pct =
    total > 0 ? Math.min(0.45, 0.03 + 0.42 * (total / (total + 120))) : 0;
  return { walls, garrison, total, pct };
}
export const tile = (g, p) => g.terrain[idx(p.x, p.y, g)];
export const sum = (bag) => Object.values(bag).reduce((a, b) => a + b, 0);
export const bag = () => Object.fromEntries(RES.map((k) => [k, 0]));
export const number = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
export function random(g) {
  g.seed = (g.seed + 0x6d2b79f5) >>> 0;
  let n = Math.imul(g.seed ^ (g.seed >>> 15), 1 | g.seed);
  n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
  return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
}
const roll = (g, lo, hi) => number(() => random(g), lo, hi);
export const pair = (ru, en) => ({ ru, en });
export function note(g, ru, en, kind = "") {
  const entry = { day: g.day, world: worldNumber(g), ru, en, kind };
  g.log.push(entry);
  if (g.log.length > 120) g.log.shift();
  return entry;
}
export function partyName(p, lang) {
  return p.name || (lang === "ru" ? "Отряд " : "Company ") + p.number;
}
export const playerArmies = (g) =>
  Array.isArray(g?.playerArmies) ? g.playerArmies : [];
export const armyById = (g, id) =>
  playerArmies(g).find((a) => a.id === Number(id)) || null;
export const armyOf = (g, partyId) =>
  playerArmies(g).find((a) => a.members.includes(partyId)) || null;
export function armyParties(g, army) {
  if (!army) return [];
  const byId = new Map(g.parties.map((p) => [p.id, p]));
  return army.members.map((id) => byId.get(id)).filter(Boolean);
}
export function armyName(army, lang, g = null) {
  if (army?.name) return army.name;
  if (g && playerArmies(g).length <= 1) return lang === "ru" ? "Армия" : "Army";
  const list = g ? playerArmies(g) : null;
  const num =
    (Number.isInteger(army?.number) && army.number > 0 ? army.number : 0) ||
    (list ? list.indexOf(army) + 1 : 0) ||
    army?.id ||
    1;
  return (lang === "ru" ? "Армия " : "Army ") + num;
}
export function pruneArmies(g) {
  if (!g) return [];
  if (!Array.isArray(g.playerArmies)) {
    g.selectedArmy = null;
    return [];
  }
  const byId = new Map((g.parties || []).map((p) => [p.id, p]));
  const claimed = new Set();
  const kept = [];
  for (const a of g.playerArmies) {
    if (!a || !Array.isArray(a.members)) continue;
    let lead = null;
    const members = [];
    for (const rawId of a.members) {
      const id = Number(rawId);
      const p = byId.get(id);
      if (!p || claimed.has(id)) continue;
      if (!lead) lead = p;
      else if (
        p.x !== lead.x ||
        p.y !== lead.y ||
        (p.plane ? 1 : 0) !== (lead.plane ? 1 : 0)
      )
        continue;
      claimed.add(id);
      members.push(id);
    }
    if (members.length >= 2) {
      a.members = members;
      kept.push(a);
    }
  }
  const usedNums = new Set();
  for (const a of kept) {
    if (Number.isInteger(a.number) && a.number > 0 && !usedNums.has(a.number)) {
      usedNums.add(a.number);
    } else {
      a.number = 0;
    }
  }
  for (const a of kept) {
    if (!a.number) {
      let n = 1;
      while (usedNums.has(n)) n++;
      a.number = n;
      usedNums.add(n);
    }
  }
  g.playerArmies = kept;
  const fightingId = g.battle && !g.battle.tournament ? g.battle.partyId : null;
  if (g.selectedArmy != null) {
    const cur = kept.find((a) => a.id === g.selectedArmy);
    if (!cur) g.selectedArmy = null;
    else if (fightingId == null && g.selected !== cur.members[0]) {
      g.selected = cur.members[0];
    }
  }
  return kept;
}
export function chooseParty(g, partyId) {
  const id = Number(partyId);
  const p = g?.parties?.find((q) => q.id === id);
  if (!p) return null;
  g.selectedArmy = null;
  g.selected = p.id;
  return p;
}
export function chooseArmy(g, armyId) {
  const a = armyById(g, armyId);
  const lead = a && armyParties(g, a)[0];
  if (!a || !lead) return null;
  g.selectedArmy = a.id;
  g.selected = lead.id;
  return a;
}
export function chooseBattleFighter(g, partyId) {
  const id = Number(partyId);
  const p = g?.parties?.find((q) => q.id === id);
  if (!p) return null;
  g.selected = p.id;
  return p;
}
export function activeArmy(g) {
  if (!g?.selectedArmy) return null;
  let a = armyById(g, g.selectedArmy);
  if (!a) return null;
  const list = armyParties(g, a);
  if (
    list.length < 2 ||
    list.some(
      (q) =>
        q.x !== list[0].x ||
        q.y !== list[0].y ||
        (q.plane ? 1 : 0) !== (list[0].plane ? 1 : 0),
    )
  ) {
    pruneArmies(g);
    a = g.selectedArmy ? armyById(g, g.selectedArmy) : null;
  }
  return a;
}
export function armyMoveCost(g, army, target) {
  const list = armyParties(g, army);
  if (!list.length) return moveCost(g, party(g), target);
  return Math.max(...list.map((q) => moveCost(g, q, target)));
}
export function armyUsableHours(g, army) {
  const list = armyParties(g, army);
  return list.length ? Math.min(...list.map(usableHours)) : 0;
}
export function armyMoveHours(g, army) {
  const list = armyParties(g, army);
  return list.length ? Math.min(...list.map((q) => q.move)) : 0;
}
export function armyMaxFatigue(g, army) {
  const list = armyParties(g, army);
  return list.length ? Math.max(...list.map((q) => q.fatigue)) : 0;
}
export function armyAvailable(g, army) {
  const list = armyParties(g, army);
  return list.length >= 2 && list.every((q) => available(g, q));
}
export function armyIdle(g, army) {
  const list = armyParties(g, army);
  return list.length >= 2 && list.every((q) => idle(g, q));
}
export function formArmy(g, partyIds) {
  if (g.battle) return refusal("active");
  pruneArmies(g);
  const byId = new Map(g.parties.map((p) => [p.id, p]));
  const ids = [];
  let lead = null;
  for (const rawId of partyIds || []) {
    const id = Number(rawId);
    const p = byId.get(id);
    if (!p || ids.includes(id)) continue;
    if (!lead) lead = p;
    else if (
      p.x !== lead.x ||
      p.y !== lead.y ||
      (p.plane ? 1 : 0) !== (lead.plane ? 1 : 0)
    )
      continue;
    ids.push(id);
  }
  if (ids.length < 2) return refusal("company");
  g.playerArmies ??= [];
  const moving = new Set(ids);
  for (const a of g.playerArmies)
    a.members = a.members.filter((id) => !moving.has(id));
  pruneArmies(g);
  const maxId = g.playerArmies.reduce((m, a) => Math.max(m, a.id), 0);
  g.nextPlayerArmy = Math.max(g.nextPlayerArmy || 1, maxId + 1);
  const usedNums = new Set(g.playerArmies.map((a) => a.number).filter((n) => n > 0));
  let num = 1;
  while (usedNums.has(num)) num++;
  const orderList = Array.isArray(g.companyOrder) ? g.companyOrder : [];
  const orderMap = new Map(orderList.map((id, i) => [id, i]));
  const partyIdx = new Map(g.parties.map((p, i) => [p.id, i]));
  const rank = (id) =>
    orderMap.has(id) ? orderMap.get(id) : orderList.length + (partyIdx.get(id) ?? 1e9);
  const orderedIds = ids.slice().sort((a, b) => rank(a) - rank(b));
  const army = { id: g.nextPlayerArmy++, number: num, members: orderedIds };
  g.playerArmies.push(army);
  g.selectedArmy = army.id;
  g.selected = orderedIds[0];
  return done(
    g,
    "Сформирована " + armyName(army, "ru", g) + " (" + ids.length + " отр.).",
    "Formed " + armyName(army, "en", g) + " (" + ids.length + " companies).",
    { armyId: army.id },
  );
}
export function joinArmy(g, armyId, partyIds) {
  if (g.battle) return refusal("active");
  pruneArmies(g);
  const army = armyById(g, armyId);
  if (!army) return refusal("company");
  const lead = g.parties.find((p) => p.id === army.members[0]);
  if (!lead) return refusal("company");
  const incoming = (Array.isArray(partyIds) ? partyIds : [partyIds])
    .map(Number)
    .filter((id, i, arr) => arr.indexOf(id) === i && !army.members.includes(id))
    .map((id) => g.parties.find((p) => p.id === id))
    .filter(
      (p) =>
        p &&
        p.x === lead.x &&
        p.y === lead.y &&
        (p.plane ? 1 : 0) === (lead.plane ? 1 : 0),
    );
  if (!incoming.length) return refusal("company");
  const addSet = new Set(incoming.map((p) => p.id));
  for (const a of g.playerArmies)
    if (a !== army) a.members = a.members.filter((id) => !addSet.has(id));
  army.members.push(...incoming.map((p) => p.id));
  pruneArmies(g);
  g.selectedArmy = army.id;
  g.selected = army.members[0];
  return done(
    g,
    armyName(army, "ru", g) + " пополнена (" + army.members.length + " отр.).",
    armyName(army, "en", g) + " reinforced (" + army.members.length + " companies).",
    { armyId: army.id },
  );
}
export function leaveArmy(g, partyId, silent = false) {
  const id = Number(partyId);
  const army = armyOf(g, id);
  if (!army) return { ok: false };
  const labelRu = armyName(army, "ru", g),
    labelEn = armyName(army, "en", g);
  const p = g.parties.find((q) => q.id === id);
  army.members = army.members.filter((m) => m !== id);
  const dissolved = army.members.length < 2;
  if (dissolved) {
    g.playerArmies = g.playerArmies.filter((a) => a !== army);
    if (g.selectedArmy === army.id) g.selectedArmy = null;
  } else if (g.selectedArmy === army.id) {
    g.selected = army.members[0];
  }
  if (silent) return { ok: true, dissolved };
  return done(
    g,
    (p ? partyName(p, "ru") : "Отряд") +
      " выведен из " +
      labelRu +
      (dissolved ? " · армия распущена." : "."),
    (p ? partyName(p, "en") : "Company") +
      " detached from " +
      labelEn +
      (dissolved ? " · army disbanded." : "."),
    { dissolved },
  );
}
export function disbandArmy(g, armyId) {
  const army = armyById(g, armyId);
  if (!army) return { ok: false };
  const labelRu = armyName(army, "ru", g),
    labelEn = armyName(army, "en", g);
  g.playerArmies = g.playerArmies.filter((a) => a !== army);
  if (g.selectedArmy === army.id) g.selectedArmy = null;
  return done(g, labelRu + " распущена.", labelEn + " disbanded.");
}
export function renameArmy(g, armyId, name) {
  const army = armyById(g, armyId);
  const clean = String(name || "")
    .replace(/[<>\x00-\x1f\x7f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 36);
  if (!army || !clean) return false;
  army.name = clean;
  return true;
}
export function siteName(s, lang) {
  if (!s) return "";
  if (s.type === "city") return s.name[lang];
  if (s.type === "ruins")
    return s.kind === 5
      ? lang === "ru"
        ? "Великие руины"
        : "Grand ruins"
      : lang === "ru"
        ? "Древние руины"
        : "Ancient ruins";
  if (s.type === "tower")
    return (lang === "ru" ? "Дозорная башня" : "Watchtower") + (s.level >= 2 ? " II" : " I");
  if (s.type === "exit") return lang === "ru" ? "Врата исхода" : "Waygate";
  if (s.type === "seal")
    return lang === "ru" ? "Древняя печать" : "Ancient seal";
  if (s.type === "tear")
    return lang === "ru" ? "Разрыв Пелены" : "Veil Tear";
  return lang === "ru" ? "Портал вторжения" : "Invasion rift";
}
export const vision = 8;
export const TOWER_VISION = [6, 7, 4, 5, 8, 8];
export const TOWER_VISION_2 = [10, 11, 6, 8, 12, 12];
export const TOWER_COST = [
  { wood: 60, stones: 60, food: 60 },
  { stones: 150, wood: 150, gems: 100 },
];
export const TOWER_HOURS = [8, 10];
export const PAVE_HOURS = 6;
export function towerRemaining(s) {
  const cost = TOWER_COST[1];
  const paid = s?.paid || {};
  const rem = {};
  for (const [k, v] of Object.entries(cost)) {
    rem[k] = Math.max(0, v - (paid[k] || 0));
  }
  return rem;
}
export function towerDepositPlan(p, s) {
  const cost = TOWER_COST[1];
  const paid = s?.paid || {};
  const rem = towerRemaining(s);
  const give = {};
  let totalGive = 0,
    totalRemAfter = 0,
    alreadyPaid = 0;
  for (const [k, v] of Object.entries(cost)) {
    const pv = Math.max(0, paid[k] || 0);
    alreadyPaid += pv;
    const gAmt = Math.min(rem[k], Math.max(0, p?.res?.[k] || 0));
    give[k] = gAmt;
    totalGive += gAmt;
    totalRemAfter += rem[k] - gAmt;
  }
  const willFinish = totalGive > 0 && totalRemAfter === 0;
  const hours = alreadyPaid === 0 && (willFinish || totalGive === 0) ? TOWER_HOURS[1] : 3;
  return { give, rem, totalGive, totalRemAfter, alreadyPaid, willFinish, hours };
}
export const cityVision = (c) =>
  Math.min(14, 5 + Math.floor((townLevel(c) * 9) / 100));
export const towerVision = (g, s) =>
  !s || s.type !== "tower" || enemyAt(g, s)
    ? 0
    : (s.level >= 2 ? TOWER_VISION_2 : TOWER_VISION)[tile(g, s)] || 4;
export function visionSources(g, plane = 0) {
  const out = [];
  const tears = activeTears(g);
  if (plane === 1) {
    for (const p of g.parties) {
      if (p.plane === 1) {
        out.push({ x: p.x, y: p.y, r: vision });
      } else {
        for (const tear of tears) {
          const d = Math.hypot(p.x - tear.x, p.y - tear.y);
          const cr = Math.floor(vision - d - 1);
          if (cr >= 0) out.push({ x: tear.x, y: tear.y, r: cr });
        }
      }
    }
    return out;
  }
  for (const u of g.ghosts || []) out.push({ x: u.x, y: u.y, r: 1 });
  for (const p of g.parties) {
    if (!p.plane) {
      out.push({ x: p.x, y: p.y, r: vision });
    } else {
      for (const tear of tears) {
        const d = Math.hypot(p.x - tear.x, p.y - tear.y);
        const cr = Math.floor(vision - d - 1);
        if (cr >= 0) out.push({ x: tear.x, y: tear.y, r: cr });
      }
    }
  }
  for (const s of g.sites) {
    if (s.type === "city" && !(s.factionId > 0))
      out.push({ x: s.x, y: s.y, r: cityVision(s) });
    else if (s.type === "tower") {
      const r = towerVision(g, s);
      if (r > 0) out.push({ x: s.x, y: s.y, r });
    }
  }
  return out;
}
export function isVisible(g, pos, plane = pos?.plane === 1 ? 1 : 0) {
  for (const src of visionSources(g, plane)) {
    const dx = pos.x - src.x, dy = pos.y - src.y;
    if (dx * dx + dy * dy <= src.r * src.r) return true;
  }
  return false;
}
export function computeVisible(g, plane = 0) {
  const n = g.size;
  const vis = new Uint8Array(n * n);
  for (const { x: cx, y: cy, r } of visionSources(g, plane)) {
    const r2 = r * r;
    const y0 = Math.max(1, cy - r), y1 = Math.min(n, cy + r);
    const x0 = Math.max(1, cx - r), x1 = Math.min(n, cx + r);
    for (let y = y0; y <= y1; y++) {
      const dy2 = (y - cy) * (y - cy);
      const row = (y - 1) * n - 1;
      for (let x = x0; x <= x1; x++) {
        if ((x - cx) * (x - cx) + dy2 <= r2) vis[row + x] = 1;
      }
    }
  }
  return vis;
}
export function humanVisionSources(g) {
  if ((g?.reputation || 0) >= 100) return [];
  const out = [];
  for (const s of g.sites || []) {
    if (s.type === "city" && s.factionId > 0)
      out.push({ x: s.x, y: s.y, r: cityVision(s) });
  }
  return out;
}
export function isHumanVisible(g, pos) {
  if (!pos || pos.plane === 1) return false;
  for (const src of humanVisionSources(g)) {
    const dx = pos.x - src.x, dy = pos.y - src.y;
    if (dx * dx + dy * dy <= src.r * src.r) return true;
  }
  return false;
}
export function isVeilVisible(g, pos, plane = pos?.plane === 1 ? 1 : 0) {
  if (plane === 1) return isVisible(g, pos, 1);
  return isVisible(g, pos, 0) || isHumanVisible(g, pos);
}
export function computeHumanVisible(g) {
  const n = g.size;
  const vis = new Uint8Array(n * n);
  for (const { x: cx, y: cy, r } of humanVisionSources(g)) {
    const r2 = r * r;
    const y0 = Math.max(1, cy - r), y1 = Math.min(n, cy + r);
    const x0 = Math.max(1, cx - r), x1 = Math.min(n, cx + r);
    for (let y = y0; y <= y1; y++) {
      const dy2 = (y - cy) * (y - cy);
      const row = (y - 1) * n - 1;
      for (let x = x0; x <= x1; x++) {
        if ((x - cx) * (x - cx) + dy2 <= r2) vis[row + x] = 1;
      }
    }
  }
  return vis;
}
export function revealHumanSeen(g) {
  const seen = g.seen,
    n = g.size;
  const hiddenRifts = (g.sites || []).filter(
    (s) => (s.type === "rift" || s.type === "tear") && !s.discovered,
  );
  for (const src of humanVisionSources(g)) {
    const r = src.r,
      r2 = r * r,
      cx = src.x,
      cy = src.y;
    const y0 = Math.max(1, cy - r),
      y1 = Math.min(n, cy + r),
      x0 = Math.max(1, cx - r),
      x1 = Math.min(n, cx + r);
    for (let y = y0; y <= y1; y++) {
      const dy2 = (y - cy) * (y - cy);
      const row = (y - 1) * n - 1;
      for (let x = x0; x <= x1; x++) {
        if ((x - cx) * (x - cx) + dy2 <= r2) seen[row + x] = 1;
      }
    }
    for (const s of hiddenRifts) {
      if (!s.discovered) {
        const dx = s.x - cx,
          dy = s.y - cy;
        if (dx * dx + dy * dy <= r2) s.discovered = true;
      }
    }
  }
}
export function reveal(g, p, r = vision) {
  if (p?.plane === 1) return;
  const r2 = r * r,
    n = g.size,
    seen = g.seen,
    cx = p.x,
    cy = p.y;
  const y0 = Math.max(1, cy - r),
    y1 = Math.min(n, cy + r),
    x0 = Math.max(1, cx - r),
    x1 = Math.min(n, cx + r);
  for (let y = y0; y <= y1; y++) {
    const dy2 = (y - cy) * (y - cy);
    const row = (y - 1) * n - 1;
    for (let x = x0; x <= x1; x++) {
      if ((x - cx) * (x - cx) + dy2 <= r2) seen[row + x] = 1;
    }
  }
  for (const s of g.sites || []) {
    if ((s.type === "rift" || s.type === "tear") && !s.discovered) {
      const dx = s.x - cx,
        dy = s.y - cy;
      if (dx * dx + dy * dy <= r2) s.discovered = true;
    }
  }
}
export function siteVisible(g, s) {
  if (!s) return false;
  if (s.type === "rift" || s.type === "tear")
    return !!(s.discovered || isVeilVisible(g, s, 0));
  return !!g.seen[idx(s.x, s.y, g)];
}
export function revealAll(g) {
  const seen = g.seen,
    n = g.size;
  const hiddenRifts = (g.sites || []).filter(
    (s) => (s.type === "rift" || s.type === "tear") && !s.discovered,
  );
  const sources = [...visionSources(g, 0), ...humanVisionSources(g)];
  for (const src of sources) {
    const r = src.r,
      r2 = r * r,
      cx = src.x,
      cy = src.y;
    const y0 = Math.max(1, cy - r),
      y1 = Math.min(n, cy + r),
      x0 = Math.max(1, cx - r),
      x1 = Math.min(n, cx + r);
    for (let y = y0; y <= y1; y++) {
      const dy2 = (y - cy) * (y - cy);
      const row = (y - 1) * n - 1;
      for (let x = x0; x <= x1; x++) {
        if ((x - cx) * (x - cx) + dy2 <= r2) seen[row + x] = 1;
      }
    }
    for (const s of hiddenRifts) {
      if (!s.discovered) {
        const dx = s.x - cx,
          dy = s.y - cy;
        if (dx * dx + dy * dy <= r2) s.discovered = true;
      }
    }
  }
}
export const hasRoad = (g, p) =>
  Array.isArray(g.roads) && g.roads.includes(idx(p.x, p.y, g));
export const roadCost = (g, p) => {
  const t = tile(g, p);
  return t === 5 ? 0 : FIELDS[t] * 50;
};
export const canAfford = (p, cost) =>
  Object.entries(cost).every(([k, v]) => (p.res[k] || 0) >= v);
// Warp the sampling coordinates rather than drawing nine separate maps.
// The common terrain walks below cross the same edges in both directions.
function paintRegion(g) {
  const col = g.biomeRegion % 3, row = Math.floor(g.biomeRegion / 3);
  const side = g.size / 3;
  const local = {seed: g.seed ^ 0x471af139};
  const edge = () => {
    const anchors = Array.from({length: 21}, () => random(local) * 2 - 1);
    return pos => {
      const n = pos * 18 / g.size, i = Math.floor(n), f = n - i;
      return side * .13 * ((1 - f) * anchors[i] + f * anchors[i+1]);
    };
  };
  const left = edge(), right = edge(), top = edge(), bottom = edge();
  for (let y = 1; y <= g.size; y++) {
    const x1 = col ? col * side + left(y) : 0;
    const x2 = col === 2 ? g.size : (col + 1) * side + right(y);
    for (let x = 1; x <= g.size; x++) {
      if (x - .5 < x1 || x - .5 >= x2) continue;
      if (row && y - .5 < row * side + top(x)) continue;
      if (row < 2 && y - .5 >= (row + 1) * side + bottom(x)) continue;
      g.terrain[idx(x, y, g)] = g.biome;
    }
  }
}
function landscape(g, base) {
  g.biome = base;
  g.biomeRegion = base ? roll(g, 0, 8) : null;
  g.terrain = Array(g.size * g.size).fill(0);
  if (base) paintRegion(g);
  g.rich = Array.from({ length: g.size * g.size }, () => roll(g, 1, 10));
  g.seen = Array(g.size * g.size).fill(0);
  g.veil = Array(g.size * g.size).fill(0);
  [
    [300, 15],
    [200, 15],
    [300, 15],
    [30, 15],
    [50, 30],
    [50, 40],
  ].forEach(([count, len], t) => {
    const patches = Math.round(count * (g.size / SIZE) ** 2);
    for (let i = 0; i < patches; i++) {
      let x = roll(g, 1, g.size),
        y = roll(g, 1, g.size);
      g.terrain[idx(x, y, g)] = t;
      for (let j = 0; j < len; j++) {
        let nx, ny;
        do {
          const [dx, dy] = STEPS[roll(g, 0, 3)];
          nx = x + dx;
          ny = y + dy;
        } while (!valid(nx, ny, g));
        x = nx;
        y = ny;
        g.terrain[idx(x, y, g)] = t;
      }
    }
  });
}
function freeLand(g, first = false) {
  const hasFoeAt = (pt) =>
    !!enemyAt(g, { x: pt.x, y: pt.y, plane: 0 }) ||
    (g.armies || []).some((a) => a.level > 0 && a.x === pt.x && a.y === pt.y);
  for (let i = 0; i < 15000; i++) {
    const p = {
      x: roll(g, first ? 7 : 1, first ? g.size - 6 : g.size),
      y: roll(g, first ? 7 : 1, first ? g.size - 6 : g.size),
    };
    if (
      tile(g, p) === 5 ||
      siteAt(g, p) ||
      g.parties.some((q) => !q.plane && distance(p, q) === 0) ||
      hasFoeAt(p)
    )
      continue;
    if (
      first &&
      i < 500 &&
      (tile(g, p) !== 0 ||
        !STEPS.some(([a, b]) => tile(g, { x: p.x + a, y: p.y + b }) === 0))
    )
      continue;
    return p;
  }
  for (let y = 1; y <= g.size; y++)
    for (let x = 1; x <= g.size; x++)
      if (
        tile(g, { x, y }) !== 5 &&
        !siteAt(g, { x, y }) &&
        !g.parties.some((q) => !q.plane && q.x === x && q.y === y) &&
        !hasFoeAt({ x, y })
      )
        return { x, y };
  for (let y = 1; y <= g.size; y++)
    for (let x = 1; x <= g.size; x++)
      if (
        tile(g, { x, y }) !== 5 &&
        !siteAt(g, { x, y }) &&
        !g.parties.some((q) => q.x === x && q.y === y)
      )
        return { x, y };
  throw new Error("Land exhausted");
}
function newParty(g, pos) {
  const p = {
    id: g.nextParty++,
    number: g.nextCompany++,
    name: "",
    ...pos,
    move: 24,
    fatigue: 0,
    blood: 0,
    veilLoot: 0,
    veilLootRem: 0,
    res: bag(),
  };
  g.parties.push(p);
  return p;
}
export function addHero(g, p, extra = {}) {
  const h = createHero(
    { id: g.nextHero++, partyId: p.id, level: 1, ...extra, campaign: g },
    () => random(g),
  );
  g.heroes.push(h);
  return h;
}
export function packRle(arr) {
  if (!Array.isArray(arr) || !arr.length) return "";
  const out = [];
  let val = arr[0],
    run = 1;
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] === val) run++;
    else {
      out.push(run > 1 ? val + "x" + run : String(val));
      val = arr[i];
      run = 1;
    }
  }
  out.push(run > 1 ? val + "x" + run : String(val));
  return out.join(",");
}
export function unpackRle(str, fallbackLen = 0) {
  if (Array.isArray(str)) return str.slice();
  if (typeof str !== "string" || !str) return Array(fallbackLen).fill(0);
  const cap = fallbackLen > 0 ? fallbackLen : 30000;
  const out = [];
  for (const tok of str.split(",")) {
    const x = tok.indexOf("x");
    if (x === -1) {
      if (out.length >= cap) return [];
      out.push(Number(tok) || 0);
    } else {
      const v = Number(tok.slice(0, x)) || 0,
        n = Number(tok.slice(x + 1)) || 0;
      if (!Number.isSafeInteger(n) || n < 0 || out.length + n > cap) return [];
      for (let i = 0; i < n; i++) out.push(v);
    }
  }
  return out;
}
export function savedWorldIndices(g) {
  const cur = g?.worldIndex ?? 0;
  const set = new Set([cur]);
  if (Array.isArray(g?.worldSnapshots)) {
    g.worldSnapshots.forEach((snap, i) => {
      if (snap) set.add(i);
    });
  }
  if (Array.isArray(g?.destroyedWorlds)) {
    for (const i of g.destroyedWorlds) {
      if (Number.isInteger(i) && i >= 0) set.add(i);
    }
  }
  return [...set].sort((a, b) => a - b);
}
export function worldChoices(g) {
  ensureEpochState(g);
  const cur = g?.worldIndex ?? 0;
  const indices = savedWorldIndices(g);
  const worlds = indices.map((i) => {
    const destroyed = isWorldDestroyed(g, i);
    if (i === cur) {
      return {
        index: i,
        number: i + 1,
        current: true,
        destroyed,
        epoch: g.epoch,
        day: g.day,
        chaosTotalDay: g.chaosTotalDay ?? null,
        hegemonName: g.hegemonName ?? null,
        size: g.size,
        cities: cities(g).length,
        closed: g.closed || 0,
        finished: !!g.finished,
        veil: veilTotal(g),
        monsters: monsterTotal(g),
      };
    }
    const snap = g.worldSnapshots?.[i];
    const snapVeil = snap ? unpackRle(snap.veil, snap.size * snap.size).reduce((a, b) => a + b, 0) : 0;
    const snapMonsters = (snap?.enemies || [])
      .filter((e) => !e.plane)
      .reduce((a, e) => a + Math.max(0, e.level || 0), 0);
    const snapEpoch = Number.isInteger(snap?.epoch) ? snap.epoch : snap?.finished ? 1 : 0;
    return {
      index: i,
      number: i + 1,
      current: false,
      destroyed,
      epoch: snapEpoch,
      day: snap?.day ?? 0,
      chaosTotalDay: snap?.chaosTotalDay ?? null,
      hegemonName: snap?.hegemonName ?? null,
      size: snap?.size ?? SIZE,
      cities: (snap?.sites || []).filter((s) => s.type === "city" && !(s.factionId > 0)).length,
      closed: snap?.closed ?? 0,
      finished: !!snap?.finished,
      veil: snapVeil,
      monsters: snapMonsters,
    };
  });
  return {
    worlds,
    canOpenNew: indices.length < MAX_WORLDS,
    nextNumber: indices.length + 1,
    total: indices.length,
    max: MAX_WORLDS,
  };
}
export function waygateDestination(g) {
  const info = worldChoices(g);
  const others = info.worlds.filter((w) => !w.current && !w.destroyed);
  if (info.canOpenNew) {
    return {
      mode: others.length ? "choice" : "new",
      nextNumber: info.nextNumber,
      others: others.length,
    };
  }
  if (!others.length) return { mode: "none", nextNumber: null, others: 0 };
  return { mode: "choice", nextNumber: null, others: others.length };
}
export const worldNumber = (g) => ((g?.worldIndex ?? 0) + 1);
export const veilTotal = (g) =>
  (g?.veil || []).reduce((a, b) => a + b, 0);
export const monsterTotal = (g) =>
  (g?.enemies || []).reduce(
    (a, e) => a + (!e.plane ? Math.max(0, e.level || 0) : 0),
    0,
  );
export const shadowMonsterTotal = (g) =>
  (g?.enemies || []).reduce(
    (a, e) => a + (e.plane === 1 ? Math.max(0, e.level || 0) : 0),
    0,
  );
export const activeBoss = (g) =>
  (g?.enemies || []).find((e) => !e.plane && e.boss) || null;
export const activeSpawners = (g) =>
  (g?.sites || []).filter((s) => s.type === "rift");
export const crisisCity = (g) =>
  g?.crisis?.cityId
    ? cities(g).find((c) => c.id === g.crisis.cityId) || null
    : null;
export function compassHint(from, to) {
  const dx = to.x - from.x,
    dy = to.y - from.y;
  if (!dx && !dy) return pair("На вашей клетке", "On your tile");
  const ranges = [
    ["совсем близко", "very close"],
    ["неподалёку", "nearby"],
    ["далеко", "far"],
    ["очень далеко", "very far"],
    ["на краю мира", "across the world"],
  ];
  const one = (n, ru, en) => {
    const v = Math.abs(n),
      r = ranges[v < 10 ? 0 : v < 20 ? 1 : v < 40 ? 2 : v < 60 ? 3 : 4];
    return [ru + " — " + r[0], en + " — " + r[1]];
  };
  const hints = [];
  if (dy)
    hints.push(one(dy, dy < 0 ? "север" : "юг", dy < 0 ? "north" : "south"));
  if (dx)
    hints.push(one(dx, dx < 0 ? "запад" : "восток", dx < 0 ? "west" : "east"));
  return pair(
    hints.map((v) => v[0]).join(", ") + " (" + distance(from, to) + " кл.)",
    hints.map((v) => v[1]).join(", ") + " (" + distance(from, to) + " tiles)",
  );
}
export function generateRuins(g) {
  if (!g || !Array.isArray(g.sites) || !Array.isArray(g.terrain) || !Array.isArray(g.rich))
    return [];
  const sz = g.size || SIZE;
  const occupied = new Set();
  for (const s of g.sites) occupied.add(idx(s.x, s.y, g));
  for (const p of g.parties || []) if (!p.plane) occupied.add(idx(p.x, p.y, g));

  const reserved = new Set(occupied);
  const placed = [];

  const richBonusTriad = (r) => (r >= 10 ? 10 : r === 9 ? 8.5 : r === 8 ? 2.0 : -100);
  const richBonusOuter = (r) => (r >= 10 ? 10 : r === 9 ? 8.5 : r === 8 ? 6.5 : -100);

  // Count walkable non-mountain land neighbors (terrain 0..3) around a tile.
  const openLandNeighbors = (x, y) => {
    let n = 0;
    for (const [dx, dy] of STEPS) {
      const nx = x + dx, ny = y + dy;
      if (!valid(nx, ny, g)) continue;
      const t = g.terrain[idx(nx, ny, g)];
      if (t !== 4 && t !== 5) n++;
    }
    return n;
  };

  // Multi-source Dijkstra over walkable non-mountain land (terrain 0..3).
  // Tiles with terrain 4 (edge mountain) or 5 (shore water) are reachable ONLY
  // as a single final step from walkable land — never traversed through.
  const walkCosts = (sources, maxRadius, maxHours) => {
    const cx = sources[0].x, cy = sources[0].y;
    const minX = Math.max(1, cx - maxRadius), maxX = Math.min(sz, cx + maxRadius);
    const minY = Math.max(1, cy - maxRadius), maxY = Math.min(sz, cy + maxRadius);
    const dist = new Map();
    const heap = [];
    const push = (node) => {
      heap.push(node);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p].h <= heap[i].h) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          let s = i, l = i * 2 + 1, r = l + 1;
          if (l < heap.length && heap[l].h < heap[s].h) s = l;
          if (r < heap.length && heap[r].h < heap[s].h) s = r;
          if (s === i) break;
          [heap[i], heap[s]] = [heap[s], heap[i]];
          i = s;
        }
      }
      return top;
    };
    for (const s of sources) {
      const k = idx(s.x, s.y, g);
      dist.set(k, 0);
      push({ x: s.x, y: s.y, k, h: 0 });
    }
    while (heap.length) {
      const cur = pop();
      if (cur.h > dist.get(cur.k)) continue;
      const tCur = g.terrain[cur.k];
      // Do not expand through mountains or water: ruins must never sit behind a ridge or mid-lake.
      if (tCur === 4 || tCur === 5) continue;
      for (const [dx, dy] of STEPS) {
        const nx = cur.x + dx, ny = cur.y + dy;
        if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
        const nk = idx(nx, ny, g);
        const tNext = g.terrain[nk];
        const nh = cur.h + FIELDS[tCur] + FIELDS[tNext];
        if (nh > maxHours) continue;
        const prev = dist.get(nk);
        if (prev === undefined || nh < prev) {
          dist.set(nk, nh);
          push({ x: nx, y: ny, k: nk, h: nh });
        }
      }
    }
    return dist;
  };

  // Build the core triad (Plains anchor + Hills + Forest) using real walkable hours.
  const buildTriad = (a, minRich, maxR, maxH) => {
    const ak = idx(a.x, a.y, g);
    if (reserved.has(ak)) return null;
    const wMap = walkCosts([a], maxR, maxH);
    const pickCore = (terrainType, excludeKey) => {
      let best = null, bestScore = -1e9;
      for (const [k, h] of wMap) {
        if (k === ak || k === excludeKey || reserved.has(k)) continue;
        if (g.terrain[k] !== terrainType) continue;
        const r = g.rich[k];
        if (r < minRich) continue;
        const x = (k % sz) + 1, y = ((k / sz) | 0) + 1;
        const d = Math.abs(x - a.x) + Math.abs(y - a.y);
        if (d < 1 || d > maxR) continue;
        // Prefer shortest walkable step; 1.8 closer easily beats 2.0 farther; 1.6 is a fallback compromise.
        const score = richBonusTriad(r) - h * 1.15 - d * 1.4 - (d === 1 ? 0.4 : 0);
        if (score > bestScore) {
          bestScore = score;
          best = { x, y, k, terrain: terrainType, r, h, d, score };
        }
      }
      return best;
    };
    const hills = pickCore(1, -1);
    if (!hills) return null;
    const forest = pickCore(2, hills.k);
    if (!forest) return null;
    // Ensure hills & forest are also close to each other (single compact core).
    const pairD = Math.abs(hills.x - forest.x) + Math.abs(hills.y - forest.y);
    if (pairD > 7) return null;
    const score = richBonusTriad(a.r) + hills.score + forest.score - pairD * 0.6;
    return { plains: a, hills, forest, score };
  };

  // Collect candidate plains anchors (prefer 1.8-2.0, allow 1.6 only as fallback).
  const collectAnchors = (minRich) => {
    const list = [];
    for (let y = 2; y <= sz - 1; y++) {
      for (let x = 2; x <= sz - 1; x++) {
        const k = idx(x, y, g);
        if (g.terrain[k] === 0 && g.rich[k] >= minRich && !reserved.has(k)) {
          list.push({ x, y, k, r: g.rich[k] });
        }
      }
    }
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random(g) * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };

  const primaryAnchors = collectAnchors(9);
  const fallbackAnchors = primaryAnchors.length < 40 ? collectAnchors(8) : [];
  const anchors = primaryAnchors.length ? primaryAnchors : fallbackAnchors;

  // 1) Place 1 Grand Ruins (x5): core triad (Plains + Hills + Forest), then grow
  // edge Mountains + walkable shore Lake around the entire triad.
  const evaluateGrand = (triad, maxOuterR, maxOuterH) => {
    const core = [triad.plains, triad.hills, triad.forest];
    const coreKeys = new Set(core.map((c) => c.k));
    const wMap = walkCosts(core, maxOuterR, maxOuterH);
    const pickOuter = (terrainType, excludeKey) => {
      let best = null, bestScore = -1e9;
      for (const [k, h] of wMap) {
        if (coreKeys.has(k) || k === excludeKey || reserved.has(k)) continue;
        if (g.terrain[k] !== terrainType) continue;
        const r = g.rich[k];
        if (r < 8) continue; // Allow 1.6+ for mountains & lake for cluster convenience
        const x = (k % sz) + 1, y = ((k / sz) | 0) + 1;
        const openN = openLandNeighbors(x, y);
        // Never pick deep mountains or unreachable water: must touch walkable non-mountain land.
        if (openN < 1) continue;
        const minCoreD = Math.min(
          Math.abs(x - triad.plains.x) + Math.abs(y - triad.plains.y),
          Math.abs(x - triad.hills.x) + Math.abs(y - triad.hills.y),
          Math.abs(x - triad.forest.x) + Math.abs(y - triad.forest.y),
        );
        const anchorD = Math.abs(x - triad.plains.x) + Math.abs(y - triad.plains.y);
        if (anchorD > maxOuterR) continue;
        // Prefer edge mountains with >=2 open sides and easily reachable coastal lakes.
        const edgeBonus = terrainType === 4 ? (openN >= 2 ? 2.5 : -2.0) : (openN >= 2 ? 1.5 : 0);
        const score = richBonusOuter(r) + edgeBonus - h * 1.35 - minCoreD * 1.2 - anchorD * 0.45;
        if (score > bestScore) {
          bestScore = score;
          best = { x, y, k, terrain: terrainType, r, h, score };
        }
      }
      return best;
    };
    const mountains = pickOuter(4, -1);
    if (!mountains) return null;
    const water = pickOuter(5, mountains.k);
    if (!water) return null;
    const pts = [triad.plains, triad.hills, triad.forest, mountains, water];
    let maxSpan = 0;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.abs(pts[i].x - pts[j].x) + Math.abs(pts[i].y - pts[j].y);
        if (d > maxSpan) maxSpan = d;
      }
    }
    const totalScore = triad.score + mountains.score + water.score - maxSpan * 2.0;
    return { triad, mountains, water, maxSpan, totalScore };
  };

  const grandCandidates = [];
  const scanCap = Math.min(anchors.length, 320);
  for (let i = 0; i < scanCap; i++) {
    const triad = buildTriad(anchors[i], 8, 5, 16);
    if (!triad) continue;
    const cand = evaluateGrand(triad, 7, 16) || evaluateGrand(triad, 9, 20);
    if (cand) {
      grandCandidates.push(cand);
      if (grandCandidates.length >= 28) break;
    }
  }
  if (!grandCandidates.length) {
    // Broad fallback on sparse maps (still keeping walkable shore + edge mountain)
    for (let i = 0; i < anchors.length; i++) {
      const triad = buildTriad(anchors[i], 8, 6, 20);
      if (!triad) continue;
      const cand = evaluateGrand(triad, 11, 26);
      if (cand) {
        grandCandidates.push(cand);
        if (grandCandidates.length >= 10) break;
      }
    }
  }
  if (grandCandidates.length) {
    grandCandidates.sort((a, b) => b.totalScore - a.totalScore);
    const pool = grandCandidates.slice(0, Math.min(5, grandCandidates.length));
    const pick = pool[Math.floor(random(g) * pool.length)];
    const { plains, hills, forest } = pick.triad;
    const { mountains, water } = pick;
    const ruin = {
      id: g.nextSite++,
      type: "ruins",
      kind: 5,
      x: plains.x,
      y: plains.y,
      sites: [
        { x: plains.x, y: plains.y, terrain: 0, level: 20 },
        { x: hills.x, y: hills.y, terrain: 1, level: 16 },
        { x: forest.x, y: forest.y, terrain: 2, level: 16 },
        { x: mountains.x, y: mountains.y, terrain: 4, level: 12 },
        { x: water.x, y: water.y, terrain: 5, level: 12 },
      ],
    };
    g.sites.push(ruin);
    placed.push(ruin);
    for (const s of ruin.sites) reserved.add(idx(s.x, s.y, g));
  }

  // 2) Place up to 3 Small Ruins (x3): compact walkable triads (Plains + Hills + Forest)
  const smallCandidates = [];
  for (let i = 0; i < anchors.length && smallCandidates.length < 48; i++) {
    const a = anchors[i];
    if (reserved.has(a.k)) continue;
    if (placed.some((r) => distance(r, a) < 12)) continue;
    const triad = buildTriad(a, 8, 5, 16);
    if (triad) smallCandidates.push(triad);
  }
  smallCandidates.sort((a, b) => b.score - a.score);
  let smallCount = 0;
  for (const triad of smallCandidates) {
    if (smallCount >= 3) break;
    const pts = [triad.plains, triad.hills, triad.forest];
    if (pts.some((pt) => reserved.has(pt.k))) continue;
    if (placed.some((r) => distance(r, triad.plains) < 12)) continue;
    const ruin = {
      id: g.nextSite++,
      type: "ruins",
      kind: 3,
      x: triad.plains.x,
      y: triad.plains.y,
      sites: [
        { x: triad.plains.x, y: triad.plains.y, terrain: 0, level: 8 },
        { x: triad.hills.x, y: triad.hills.y, terrain: 1, level: 6 },
        { x: triad.forest.x, y: triad.forest.y, terrain: 2, level: 6 },
      ],
    };
    g.sites.push(ruin);
    placed.push(ruin);
    for (const s of ruin.sites) reserved.add(idx(s.x, s.y, g));
    smallCount++;
  }
  return placed;
}
export function ensureExit(g) {
  if (!g || !Array.isArray(g.sites)) return null;
  let s = g.sites.find((o) => o.type === "exit");
  if (!s) {
    s = { id: g.nextSite++, type: "exit", ...freeLand(g) };
    g.sites.push(s);
  }
  return s;
}
export function nearbyVisibleExit(g) {
  if (!g || g.exitSeen) return null;
  const s = g.sites.find((o) => o.type === "exit");
  if (!s || !isVisible(g, s, 0)) return null;
  return g.parties.some((p) => !p.plane && distance(p, s) <= 6) ? s : null;
}
export function newGame(
  seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0,
) {
  const g = {
    version: VERSION,
    size: SIZE,
    schemaVersion: SCHEMA,
    worlds: [],
    worldSnapshots: [],
    destroyedWorlds: [],
    worldIndex: 0,
    epoch: 0,
    epochDays: [0, null, null, null],
    hegemonId: null,
    hegemonName: null,
    coalitionTargetId: null,
    playerDominionDays: 0,
    playerDominionShown: false,
    chaosTotalDay: null,
    elapsedDays: 0,
    allWorldsDestroyed: false,
    veilSealed: false,
    crisis: null,
    shadow: null,
    kingdoms: [],
    usedKingdomNames: [],
    paletteVersion: 2,
    nextKingdom: 1,
    armies: [],
    nextArmy: 1,
    militia: [],
    nextMilitia: 1,
    seed,
    worldSeed: seed >>> 0,
    day: 1,
    jumps: 0,
    stage: 0,
    closed: 0,
    gold: 0,
    darkEssence: 0,
    souls: 0,
    reputation: 0,
    magicUnlocked: false,
    pathChoiceSeen: false,
    magicHintShown: false,
    forge: Gear.fresh(),
    nextParty: 1,
    nextCompany: 1,
    nextHero: 1,
    nextSite: 1,
    nextEnemy: 1,
    parties: [],
    sites: [],
    roads: [],
    enemies: [],
    ghosts: [],
    heroes: [],
    portraitHistory: { 1: [], 2: [] },
    log: [],
    selected: 1,
    tutorial: 0,
    battle: null,
    finished: false,
  };
  landscape(g, 0);
  const p = newParty(g, freeLand(g, true));
  for (let i = 0; i < 10; i++)
    addHero(g, p, { groupId: i < 5 ? 1 : 0, partyPosition: i < 5 ? i + 1 : 0 });
  ensureExit(g);
  generateRuins(g);
  reveal(g, p);
  note(
    g,
    "Десять героев вышли в экспедицию.",
    "Ten heroes set out on the expedition.",
  );
  return g;
}
export function buildCost(g, p = party(g)) {
  return Math.max(
    1,
    Math.floor(
      (120 + 10 * cities(g).length) / Math.max(1, crew(g, p.id).length),
    ),
  );
}
export function moveCost(g, a, b) {
  if (a?.plane === 1) return 2;
  const cost = (p) => {
    const v = FIELDS[tile(g, p)];
    if (siteAt(g, p)?.type === "city") return Math.max(1, Math.floor(v / 2));
    if (hasRoad(g, p)) return v / 2;
    return v;
  };
  const normal = Math.max(1, Math.round(cost(a) + cost(b)));
  if (a?.id && isAllMonsterHumans(g, a)) {
    if (hasRoad(g, b) || siteAt(g, b)?.type === "city") return 1;
    return Math.min(2, normal);
  }
  return normal;
}
function restore(g, p, hours) {
  if (p?.plane === 1) return;
  if (foeAt(g, p)) return;
  const s = siteAt(g, p);
  const mult = 1 + (s?.type === "city" ? effectiveFacilityLevel(g, s, "herbs") : 0);
  const team = crew(g, p.id);
  for (const h of team) {
    if (Gear.hasDemonEffect(h, 4)) continue; // Cannibal curse blocks rest & herb healing
    healWounds(h, h.health.mainStat * hours * mult);
  }
  syncHealth(team);
  // An incapacitated commander temporarily removes the leadership bonus.
  // Keep its spent HP until the commander can act again.
  if (
    !team.some((h) => h.groupId === 1 && h.partyPosition === 5 && !h.currentHp)
  ) {
    for (const h of team)
      if (h.currentHp)
        h.health.bonusDamage = Math.min(
          h.health.bonusDamage,
          Math.max(0, h.maxHp - baseHp(h)),
        );
  }
}
const FAIL = {
  time: pair(
    "У этого отряда не хватает часов.",
    "This company does not have enough hours.",
  ),
  fatigue: pair("Отряду нужен отдых.", "Your company needs to rest."),
  occupied: pair(
    "Сначала разберитесь с противником на этой клетке.",
    "Resolve the encounter on this tile first.",
  ),
  adjacent: pair(
    "Выберите соседнюю клетку по горизонтали или вертикали.",
    "Choose a tile one step north, south, east or west.",
  ),
  water: pair(
    "Для переправы между речными клетками постройте поселение на этой реке.",
    "Build a settlement on your river tile to cross into deeper water.",
  ),
  capacity: pair(
    "Рюкзаки заполнены. Передайте груз поселению.",
    "Packs are full. Deliver supplies to a settlement.",
  ),
  site: pair(
    "На этой клетке уже есть сооружение.",
    "This tile already has a structure.",
  ),
  near: pair(
    "Слишком близко к противнику.",
    "An enemy is too close to this site.",
  ),
  city: pair(
    "Отряд должен находиться в поселении.",
    "Bring the company to a settlement.",
  ),
  empty: pair("У отряда нет груза.", "The company is carrying no supplies."),
  people: pair(
    "В поселении пока мало жителей (должен остаться хотя бы 1).",
    "The settlement needs more inhabitants (at least 1 must remain).",
  ),
  recruitMinPop: pair(
    "Нужно минимум 10 жителей.",
    "Requires at least 10 inhabitants.",
  ),
  anointMinPop: pair(
    "Нужно минимум 100 жителей.",
    "Requires at least 100 inhabitants.",
  ),
  noLivingLevel: pair(
    "Для Освящения нужен живой герой 1-го уровня или выше.",
    "Consecration requires a living hero of level 1 or higher.",
  ),
  lastSurfaceParty: pair(
    "Нельзя прыгнуть в Пелену — это последний свободный отряд на поверхности.",
    "Cannot enter the Shadow World — this is the last free company on the surface.",
  ),
  blood: pair(
    "Для подношения нужна кровь побеждённых монстров.",
    "Collect blood from defeated monsters first.",
  ),
  stage: pair(
    "Этот этап сейчас недоступен.",
    "This stage is currently unavailable.",
  ),
  rested: pair(
    "Усталости нет. Для лечения можно разбить лагерь на пять часов.",
    "The company is rested. Camp for five hours to heal wounds.",
  ),
  defeated: pair("Пелена победила. Все отряды захвачены.", "The Veil won. All companies are captured."),
  incompatible: pair("Сначала снимите прежний статус.", "Remove the current status first."),
  lockDay: pair(
    "Сначала разрешите все столкновения отрядов.",
    "Resolve the encounters involving your companies first.",
  ),
  forge: pair(
    "Нужна кузница. Доставьте руду в поселение и дождитесь утра.",
    "A smithy is needed. Deliver ore and let the settlement upgrade smithing.",
  ),
  members: pair("Выберите героев для перевода.", "Select heroes to transfer."),
  company: pair(
    "Для обмена отряды должны быть на одной клетке.",
    "Companies must share a tile to transfer heroes.",
  ),
  active: pair("Завершите текущую битву.", "Finish the current battle."),
  scrySite: pair("Для прогноза нужна свободная клетка под поселение.", "Choose an empty site for a settlement forecast."),
  donor: pair(
    "Выберите подходящего донора в этом поселении (от половины уровня героя).",
    "Choose a qualifying donor in this settlement (at least half the hero’s level).",
  ),
  resources: pair(
    "Недостаточно ресурсов в грузе отряда.",
    "Not enough supplies in the company’s cargo.",
  ),
  maxTower: pair(
    "Дозорная башня уже максимального 2-го уровня.",
    "This watchtower is already at maximum level 2.",
  ),
  waterRoad: pair(
    "На воде нельзя проложить дорогу.",
    "Roads cannot be paved on water.",
  ),
  hasRoad: pair(
    "На этой клетке дорога уже проложена.",
    "A road is already paved on this tile.",
  ),
  cityRoad: pair(
    "В поселении передвижение уже ускорено.",
    "Settlements already speed up travel.",
  ),
  bossAlive: pair(
    "Сначала уничтожьте Стража врат этой волны.",
    "Defeat this wave’s Rift Guardian first.",
  ),
  notAtRift: pair(
    "Встаньте на клетку портала-спаунера, чтобы уничтожить его.",
    "Move onto a portal spawner tile to destroy it.",
  ),
  noOtherWorlds: pair(
    "Других открытых миров нет — Врата исхода сейчас никуда не ведут.",
    "No other discovered worlds exist — the Waygate leads nowhere.",
  ),
  shadow: pair(
    "В мире за Пеленой это действие недоступно.",
    "This action is unavailable inside the Shadow World.",
  ),
  souls: pair(
    "Поверженные души не могут проводить освящение — найдите Разрыв и вернитесь в мир.",
    "Fallen souls cannot consecrate — find a Tear and return to the surface.",
  ),
  noTear: pair(
    "Встаньте на открытый Разрыв Пелены.",
    "Move onto an open Veil Tear.",
  ),
  hostileCity: pair(
    "Этот город принадлежит враждебному королевству.",
    "This settlement belongs to a hostile kingdom.",
  ),
  foreignCity: pair(
    "Это чужое поселение — здесь доступна только торговля и отдых.",
    "This is a foreign settlement — only trade and resting are available here.",
  ),
  essence: pair(
    "Недостаточно Тёмной Эссенции.",
    "Not enough Dark Essence.",
  ),
  soulsLow: pair(
    "Недостаточно Душ.",
    "Not enough Souls.",
  ),
  gold: pair(
    "Недостаточно золота.",
    "Not enough gold.",
  ),
  noDistrust: pair(
    "Недоверие королевств уже на нуле — золотом можно снять только недоверие.",
    "Kingdom distrust is already at zero — gold can only reduce distrust.",
  ),
  hegemon: pair(
    "Империя-гегемон не принимает даров.",
    "The Hegemon Empire refuses all gifts.",
  ),
  giftedToday: pair(
    "Сегодня это королевство уже получило дар. Попробуйте завтра.",
    "This kingdom already received a gift today. Try again tomorrow.",
  ),
  pilgrimageSite: pair(
    "Приведите отряд в столицу одного из 3 крупнейших королевств (в мире с вами).",
    "Bring a company to the capital of one of the 3 largest kingdoms (at peace with you).",
  ),
  storeFull: pair(
    "Хранилище переполнено (400/400). Освободите место во вкладке «Распродажа» в Кузне.",
    "Storage is full (400/400). Free space in the Mass Sell tab of the Smithy.",
  ),
  tournamentLock: pair(
    "Отряд участвует в Королевском турнире: состав активной пятёрки зафиксирован до вылета или завершения турнира (порядок позиций, классы и снаряжение менять можно).",
    "This company is in the Royal Tournament: its active lineup is locked until eliminated or the tournament ends (slot order, classes, and gear can still be changed).",
  ),
  tournamentMinParties: pair(
    "Для проведения Королевского турнира нужно минимум 2 отряда.",
    "At least 2 companies are required to start a Royal Tournament.",
  ),
  tournamentNoCapital: pair(
    "Назначьте Столицу (город ур. 200+), чтобы открыть Королевский турнир.",
    "Proclaim a Capital (town Lv. 200+) to host the Royal Tournament.",
  ),
  tournamentNotReady: pair(
    "Оба отряда должны быть в Столице, полностью восстановлены и иметь не менее 24 часов.",
    "Both companies must be in the Capital, fully healed, and have at least 24 hours.",
  ),
  noSpot: pair(
    "Нет подходящей свободной клетки.",
    "No suitable free tile found.",
  ),
  ghostCost: pair("Нужно от 100 душ и столько же жителей. Оставьте в городе хотя бы одного жителя.",
    "Spend at least 100 souls and as many residents. Leave at least one resident in town."),
  ghostOrder: pair("Нужна соседняя клетка и свободный приказ.", "Choose an adjacent tile with an unused order."),
  blockade: pair(
    "При недоверии от 200% королевства не принимают дары — снизьте недоверие, уничтожая монстров.",
    "At 200%+ distrust kingdoms refuse all gifts — lower distrust by slaying monsters.",
  ),
  sacredOnly: pair(
    "Святая кузня доступна только при Святой репутации (выше 0%).",
    "The Holy Forge is only available with Sanctity standing (above 0%).",
  ),
  sacredToday: pair(
    "Святая кузня уже использовалась сегодня (лимит 1 предмет в день).",
    "The Holy Forge was already used today (limit 1 item per day).",
  ),
  noSacredWeapon: pair(
    "Чтобы разрушить Разрыв сразу, в отряде нужен живой боец со Священным оружием.",
    "Destroying a Tear instantly requires a living hero equipped with a Sacred weapon.",
  ),
  noDemonBlood: pair(
    "Чтобы закрыть портал Разрыва, в отряде нужен живой герой с демонической кровью (Дитя Пелены).",
    "Sealing a Tear requires a living hero with Demon Blood (Child of the Veil).",
  ),
  tearClosing: pair(
    "Разрыв уже закрывается (осталось не более 3 ходов).",
    "This Tear is already collapsing (3 turns or fewer remaining).",
  ),
  blockerEpoch: pair(
    "Блокиратор доступен начиная с Эпохи Королевств (Эпохи II–IV).",
    "The Blocker is available starting in the Age of Kingdoms (Ages II–IV).",
  ),
  blockerNetwork: pair(
    "Город должен быть связан сетью дорог со всеми вашими поселениями на карте.",
    "The settlement must be connected by the road network to all of your settlements on the map.",
  ),
  blockerBesieged: pair(
    "Нельзя запустить Блокиратор, пока поселение находится под осадой.",
    "Cannot start the Blocker while the settlement is under siege.",
  ),
  lastHero: pair(
    "Нельзя принести в жертву последнего героя экспедиции.",
    "Cannot sacrifice the last hero of the expedition.",
  ),
  worldDestroyed: pair(
    "Этот мир разрушен — туда больше нельзя перейти.",
    "This world has been destroyed and can no longer be reached.",
  ),
  armyAssault: pair(
    "Штурм города доступен только отдельным отрядом — выберите отряд внутри армии.",
    "City assault is single-company only — select a company inside the army.",
  ),
  governorFull: pair(
    "Все слоты управленцев этого поселения заняты.",
    "All governor slots in this settlement are occupied.",
  ),
  governorLocked: pair(
    "Управленец ещё не завершил срок службы в этом поселении.",
    "This governor has not yet finished their term in this settlement.",
  ),
  governorHere: pair(
    "Приведите выбранный отряд в это поселение, чтобы назначить или забрать управленца.",
    "Bring the selected company into this settlement to assign or recall a governor.",
  ),
  governorLastParty: pair(
    "Нельзя перевести последнего героя из последнего свободного отряда на поверхности.",
    "Cannot assign the last hero of your last free company on the surface.",
  ),
  metropolisLevel: pair(
    "Для статуса Столицы нужен уровень поселения не ниже 200.",
    "Capital status requires a settlement level of at least 200.",
  ),
  besieged: pair(
    "Поселение осаждено врагом.",
    "This settlement is besieged by enemies.",
  ),
  noRuins: pair(
    "На этой клетке нет руин для восстановления.",
    "There are no ruins to restore on this tile.",
  ),
};
export const refusal = (key) => ({ ok: false, key, ...FAIL[key] });
const done = (g, ru, en, extra = {}) => ({
  ok: true,
  ...note(g, ru, en, extra.kind),
  ...extra,
});
export const usableHours = (p) =>
  p.move <= 0 || p.fatigue > 23 ? p.move - p.fatigue : p.move;
export function tomorrowHours(p) {
  const afterAdd = (p?.move || 0) + 24;
  const rest = Math.max(0, Math.min(afterAdd, p?.fatigue || 0));
  return Math.min(32, afterAdd - rest);
}
export const idle = (g,p) => !p.acted && usableHours(p) > 0 && !blockingEnemy(g,p);
export const available = (g,p) => usableHours(p) > 0 && !blockingEnemy(g,p);
function spend(p, h, f = h) {
  p.acted = true;
  p.move -= h;
  p.fatigue += f;
}
export function armyStepCheck(g, army, target) {
  if (g.battle) return { err: "active", blocker: null, cost: 0 };
  const members = armyParties(g, army);
  if (members.length < 2) return { err: "company", blocker: null, cost: 0 };
  const lead = members[0],
    shadow = isShadow(lead);
  if (members.some((q) => blockingEnemy(g, q)))
    return { err: "occupied", blocker: null, cost: 0 };
  if (!target || !valid(target.x, target.y, g) || distance(lead, target) !== 1)
    return { err: "adjacent", blocker: null, cost: 0 };
  if (!shadow && hostileCityAt(g, target))
    return { err: "armyAssault", blocker: null, cost: 0 };
  const s = siteAt(g, lead),
    atAnyCity = !shadow && s?.type === "city";
  if (
    !shadow &&
    tile(g, lead) === 5 &&
    tile(g, target) === 5 &&
    !atAnyCity &&
    siteAt(g, target)?.type !== "city"
  )
    return { err: "water", blocker: null, cost: 0 };
  const cost = armyMoveCost(g, army, target);
  for (const q of members) {
    if (q.fatigue > 23) return { err: "fatigue", blocker: q, cost };
  }
  for (const q of members) {
    if (q.move < cost) return { err: "time", blocker: q, cost };
  }
  return { err: null, blocker: null, cost };
}
export function constructionStock(g) {
  const army = activeArmy(g);
  const pool = army ? armyParties(g, army) : party(g) ? [party(g)] : [];
  const total = bag();
  for (const q of pool) {
    for (const k of RES) total[k] += q.res?.[k] || 0;
  }
  return total;
}
function takeFromPool(pool, cost) {
  for (const [k, raw] of Object.entries(cost)) {
    let rem = raw || 0;
    for (const q of pool) {
      if (rem <= 0) break;
      const take = Math.min(rem, q.res?.[k] || 0);
      if (take > 0) {
        q.res[k] -= take;
        rem -= take;
      }
    }
  }
}
function pickBuilder(pool, hours, maxFatigue = 23) {
  let best = null;
  for (const q of pool) {
    if (q.fatigue > maxFatigue || q.move < hours) continue;
    if (!best || q.move > best.move) best = q;
  }
  return best;
}
function checkBuilderPool(pool, hours, maxFatigue = 23) {
  if (pool.every((q) => q.fatigue > maxFatigue)) return "fatigue";
  if (!pool.some((q) => q.fatigue <= maxFatigue && q.move >= hours)) return "time";
  return null;
}
export function armyGatherPool(g, army) {
  if (!army) return [];
  return armyParties(g, army).filter((q) => {
    const tm = crew(g, q.id);
    return q.fatigue <= 23 && q.move >= 12 && sum(q.res) + tm.length * 10 <= tm.length * 100;
  });
}
export function armyDeliverPool(g, army) {
  if (!army) return [];
  return armyParties(g, army).filter((q) => sum(q.res) > 0 && q.fatigue <= 23 && q.move >= 3);
}
export function armyTradePool(g, army) {
  if (!army) return [];
  return armyParties(g, army).filter((q) => sum(q.res) > 0 && q.fatigue <= 23 && q.move >= 3);
}
export function actionActor(g, action, hours) {
  const army = activeArmy(g);
  const members = army ? armyParties(g, army) : null;
  const p = army ? members[0] : party(g);
  if (!members || !p) return p;
  if (action === "build" || action === "restoreRuins") {
    let best = null,
      bestCost = Infinity,
      bestLeft = -Infinity;
    for (const q of members) {
      const cost = buildCost(g, q);
      if (q.fatigue > 23 || q.move < Math.min(24, cost)) continue;
      const left = q.move - cost;
      if (!best || cost < bestCost || (cost === bestCost && left > bestLeft)) {
        best = q;
        bestCost = cost;
        bestLeft = left;
      }
    }
    return best || p;
  }
  if (action === "tower" || action === "upgradeTower" || action === "pave") {
    return pickBuilder(members, hours, 23) || p;
  }
  if (action === "destroyTear") {
    const bearers = members.filter((q) =>
      crew(g, q.id).some((h) => heroAlive(h) && !!h.weapon?.sacred),
    );
    return pickBuilder(bearers, hours, 23) || bearers[0] || p;
  }
  if (action === "closeTear") {
    const bearers = members.filter((q) =>
      crew(g, q.id).some((h) => heroAlive(h) && (h.demonBlood || 0) > 0),
    );
    return pickBuilder(bearers, hours, 23) || bearers[0] || p;
  }
  if (action === "offer") {
    const bearers = members.filter((q) => q.blood > 0);
    return pickBuilder(bearers, 4, Infinity) || pickBuilder(members, 4, Infinity) || bearers[0] || p;
  }
  if (action === "rift" || action === "seal") {
    return pickBuilder(members, 4, Infinity) || p;
  }
  if (action === "scry") {
    return pickBuilder(members, 2, 23) || p;
  }
  if (action === "exit") {
    return pickBuilder(members, 4, 20) || p;
  }
  return p;
}
export function can(g, action, target) {
  const army = activeArmy(g),
    members = army ? armyParties(g, army) : null,
    p = army ? members[0] : party(g),
    shadow = isShadow(p),
    s = siteAt(g, p),
    atAnyCity = !shadow && s?.type === "city",
    atCity = atAnyCity && !(s.factionId > 0),
    atForeignCity = atAnyCity && s.factionId > 0,
    foreignHostile = atForeignCity && isAtWar(g, s.factionId, 0),
    team = crew(g, p.id),
    enemy = army
      ? members.map((q) => blockingEnemy(g, q)).find(Boolean) || null
      : blockingEnemy(g, p);
  if (g.battle) return "active";
  if (action === "forge") return Gear.maximum(g) ? null : "forge";
  if (action === "end" && captured(g)) return "defeated";
  if ((action === "hub" && s?.capital) || (action === "capital" && s?.hub)) return "incompatible";
  if (action === "end") return blockedParty(g) ? "lockDay" : null;
  if (enemy && !["fight", "capital", "hub"].includes(action))
    return "occupied";
  if (
    shadow &&
    !["move", "recover", "consecrate", "leaveVeil", "fight"].includes(action)
  )
    return "shadow";
  if (army) {
    if (action === "assault") return "armyAssault";
    if (action === "move") return armyStepCheck(g, army, target).err;
    if (action === "camp") {
      if (foreignHostile) return "hostileCity";
      const needy = members.filter(
        (q) => q.fatigue > 0 || crew(g, q.id).some(missingHp),
      );
      const pool = needy.length ? needy : members;
      return pool.some((q) => q.move >= 5) ? null : "time";
    }
    if (action === "recover") {
      const tired = members.filter((q) => q.fatigue > 0);
      if (!tired.length) return "rested";
      return tired.some((q) => q.move >= 1) ? null : "time";
    }
    if (action === "enterVeil") {
      if (shadow) return "stage";
      if (s?.type !== "tear") return "noTear";
      if (members.some((q) => q.fatigue > 23)) return "fatigue";
      if (members.some((q) => q.move < 2)) return "time";
      return null;
    }
    if (action === "leaveVeil") {
      if (!shadow) return "stage";
      if (s?.type !== "tear") return "noTear";
      if (members.some((q) => q.fatigue > 23)) return "fatigue";
      if (members.some((q) => q.move < 2)) return "time";
      return null;
    }
    if (action === "deliver") {
      if (!atCity) return atForeignCity ? "foreignCity" : "city";
      const loaded = members.filter((q) => sum(q.res) > 0);
      if (!loaded.length) return "empty";
      if (loaded.every((q) => q.fatigue > 23)) return "fatigue";
      if (!loaded.some((q) => q.fatigue <= 23 && q.move >= 3)) return "time";
      return null;
    }
    if (action === "gather") {
      const roomy = members.filter((q) => {
        const tm = crew(g, q.id);
        return sum(q.res) + tm.length * 10 <= tm.length * 100;
      });
      if (!roomy.length) return "capacity";
      if (roomy.every((q) => q.fatigue > 23)) return "fatigue";
      if (!roomy.some((q) => q.fatigue <= 23 && q.move >= 12)) return "time";
      return null;
    }
  }
  if (
    [
      "deliver",
      "loadCargo",
      "recruit",
      "capital",
      "hub",
      "family",
      "offer",
    ].includes(action) &&
    !atCity
  )
    return atForeignCity ? "foreignCity" : "city";
  if (action === "trade") {
    if (!atForeignCity) return "city";
    if (foreignHostile) return "hostileCity";
    if (members) {
      const loaded = members.filter((q) => sum(q.res) > 0);
      if (!loaded.length) return "empty";
      if (loaded.every((q) => q.fatigue > 23)) return "fatigue";
      if (!loaded.some((q) => q.fatigue <= 23 && q.move >= 3)) return "time";
      return null;
    }
    if (!sum(p.res)) return "empty";
    if (p.fatigue > 23) return "fatigue";
    if (p.move < 3) return "time";
    return null;
  }
  if (action === "assault") {
    const hc = hostileCityNear(g, p);
    if (!hc) return "stage";
    if (!crew(g, p.id).some((h) => h.groupId === 1 && heroAlive(h))) return "stage";
    if (p.fatigue > 23) return "fatigue";
    if (p.move < ASSAULT_HOURS) return "time";
    return null;
  }
  let hours = 0,
    maxFatigue = Infinity;
  switch (action) {
    case "move": {
      if (!target || !valid(target.x, target.y, g) || distance(p, target) !== 1)
        return "adjacent";
      const hc = !shadow ? hostileCityAt(g, target) : null;
      if (hc) {
        if (!crew(g, p.id).some((h) => h.groupId === 1 && heroAlive(h)))
          return "stage";
        hours = ASSAULT_HOURS;
        maxFatigue = 23;
        break;
      }
      if (
        !shadow &&
        tile(g, p) === 5 &&
        tile(g, target) === 5 &&
        !atAnyCity &&
        siteAt(g, target)?.type !== "city"
      )
        return "water";
      hours = moveCost(g, p, target);
      maxFatigue = 23;
      break;
    }
    case "gather":
      if (sum(p.res) + team.length * 10 > team.length * 100) return "capacity";
      hours = 12;
      maxFatigue = 23;
      break;
    case "build":
      if (s && s.type !== "tower") return "site";
      if (g.enemies.some((e) => !e.plane && distance(e, p) === 1)) return "near";
      if (members) {
        if (members.every((q) => q.fatigue > 23)) return "fatigue";
        return members.some((q) => q.fatigue <= 23 && q.move >= Math.min(24, buildCost(g, q)))
          ? null
          : "time";
      }
      hours = Math.min(24, buildCost(g));
      maxFatigue = 23;
      break;
    case "restoreRuins":
      if (s?.type !== "ruins") return "noRuins";
      if (g.enemies.some((e) => !e.plane && distance(e, p) === 1)) return "near";
      if (members) {
        if (members.every((q) => q.fatigue > 23)) return "fatigue";
        return members.some((q) => q.fatigue <= 23 && q.move >= Math.min(24, buildCost(g, q)))
          ? null
          : "time";
      }
      hours = Math.min(24, buildCost(g));
      maxFatigue = 23;
      break;
    case "tower": {
      if (s) return "site";
      const stock = members ? constructionStock(g) : p.res;
      if (!canAfford({ res: stock }, TOWER_COST[0])) return "resources";
      if (members) return checkBuilderPool(members, TOWER_HOURS[0], 23);
      hours = TOWER_HOURS[0];
      maxFatigue = 23;
      break;
    }
    case "upgradeTower": {
      if (s?.type !== "tower") return "site";
      if ((s.level || 1) >= 2) return "maxTower";
      const stock = members ? constructionStock(g) : p.res;
      const plan = towerDepositPlan({ res: stock }, s);
      if (plan.totalGive <= 0) return "resources";
      if (members) return checkBuilderPool(members, plan.hours, 23);
      hours = plan.hours;
      maxFatigue = 23;
      break;
    }
    case "pave": {
      if (atAnyCity) return "cityRoad";
      if (tile(g, p) === 5) return "waterRoad";
      if (hasRoad(g, p)) return "hasRoad";
      const stock = members ? constructionStock(g) : p.res;
      if ((stock.stones || 0) < roadCost(g, p)) return "resources";
      if (members) return checkBuilderPool(members, PAVE_HOURS, 23);
      hours = PAVE_HOURS;
      maxFatigue = 23;
      break;
    }
    case "camp":
      if (foreignHostile) return "hostileCity";
      hours = 5;
      break;
    case "recover":
      if (p.fatigue <= 0) return "rested";
      hours = 1;
      break;
    case "enterVeil":
      if (shadow) return "stage";
      if (s?.type !== "tear") return "noTear";
      hours = 2;
      maxFatigue = 23;
      break;
    case "leaveVeil":
      if (!shadow) return "stage";
      if (s?.type !== "tear") return "noTear";
      hours = 2;
      maxFatigue = 23;
      break;
    case "destroyTear": {
      if (shadow) return "shadow";
      if (s?.type !== "tear") return "noTear";
      const list = members || [p];
      const bearers = list.filter((q) =>
        crew(g, q.id).some((h) => heroAlive(h) && !!h.weapon?.sacred),
      );
      if (!bearers.length) return "noSacredWeapon";
      if (members) return checkBuilderPool(bearers, 4, 23);
      hours = 4;
      maxFatigue = 23;
      break;
    }
    case "closeTear": {
      if (shadow) return "shadow";
      if (s?.type !== "tear") return "noTear";
      if ((s.ttl ?? 0) <= 3) return "tearClosing";
      const list = members || [p];
      const bearers = list.filter((q) =>
        crew(g, q.id).some((h) => heroAlive(h) && (h.demonBlood || 0) > 0),
      );
      if (!bearers.length) return "noDemonBlood";
      if (members) return checkBuilderPool(bearers, 4, 23);
      hours = 4;
      maxFatigue = 23;
      break;
    }
    case "consecrate":
      if (!shadow) return "stage";
      if (isSouls(g, p)) return "souls";
      if (livingPower(g, p) <= 0) return "noLivingLevel";
      hours = 24;
      maxFatigue = 23;
      break;
    case "loadCargo":
      hours = 3;
      maxFatigue = 23;
      break;
    case "deliver":
      if (!sum(p.res)) return "empty";
      hours = 3;
      maxFatigue = 23;
      break;
    case "recruit": {
      const c = recruitmentCost(g.heroes, p.id);
      if (s.humans < 10) return "recruitMinPop";
      if (s.humans < c.people + 1) return "people";
      hours = Math.min(12, c.hours);
      maxFatigue = 20;
      break;
    }
    // Viewing the roster is free. familyStatus checks the 12-hour reserve at confirmation.
    case "family":
      break;
    case "scry":
      if (s && s.type !== "tower") return "scrySite";
      if (members) return checkBuilderPool(members, 2, 23);
      hours = 2;
      maxFatigue = 23;
      break;
    case "exit":
      if (s?.type === "exit" && waygateDestination(g).mode === "none")
        return "noOtherWorlds";
      if (members) return checkBuilderPool(members, 4, 20);
      hours = 4;
      maxFatigue = 20;
      break;
    case "seal":
      if (g.stage !== 0 || g.finished) return "stage";
      if (members) return members.some((q) => q.move >= 4) ? null : "time";
      hours = 4;
      break;
    case "offer":
      if (g.stage !== 1) return "stage";
      if (members ? !members.some((q) => q.blood > 0) : !p.blood) return "blood";
      if (s.humans < 100) return "anointMinPop";
      if (members) return members.some((q) => q.move >= 4) ? null : "time";
      hours = 4;
      break;
    case "rift":
      if (g.stage !== 2) return "stage";
      if (s?.type !== "rift") return "notAtRift";
      if (activeBoss(g)) return "bossAlive";
      if (members) return members.some((q) => q.move >= 4) ? null : "time";
      hours = 4;
      break;
  }
  if (p.fatigue > maxFatigue) return "fatigue";
  if (p.move < hours) return "time";
  return null;
}
function assaultCity(g, p, hc) {
  if (!hc) return refusal("stage");
  const fk = kingdomById(g, hc.factionId);
  const dmg = Math.max(1, partyLineLevel(g, p));
  // Destroying the last town also ends the war and removes the engaged army.
  const gb = g.groupBattle;
  const effHumans =
    hc.humans >= 40 &&
    !(g.armies || []).some((a) => a.defense && a.cityId === hc.id && a.level > 0)
      ? hc.humans - cityDefenseDraft(g, hc).draft
      : hc.humans;
  if (fk && gb?.isArmy && !gb.finishedDefeat && dmg >= effHumans &&
      g.armies.some(a => a.id === gb.enemyId && a.factionId === fk.id) &&
      factionCities(g, fk.id).length === 1) return refusal("active");
  syncCityDefense(g, { dissolve: false, rollFn: roll });
  if (fk) fk.lastSiegeDay = elapsedWorldDay(g);
  const popLoss = Math.min(dmg, hc.humans);
  hc.humans -= popLoss;
  if (fk) {
    // Carry partial hundreds across attacks so damage split into small hits costs the same.
    const loss = (fk.civilianLoss || 0) + popLoss;
    changeFavor(fk, -Math.ceil(loss / 100) + (fk.civilianLoss ? 1 : 0));
    fk.civilianLoss = loss % 100;
  }
  const def = hostileCityDefense(g, hc);
  const team = crew(g, p.id);
  const line = team.filter(
    (h) => h.groupId === 1 && h.health.damage < h.health.mainStat * 100,
  );
  if (def.pct > 0 && line.length) {
    syncHealth(team);
    for (const h of line) {
      const max = h.maxHp;
      const base = baseHp(h);
      const cur = availableHp(h, max);
      if (cur <= 0) continue;
      const hit = Math.max(1, Math.round(max * def.pct));
      const applied = Math.min(cur, hit);
      const bonusLeft = Math.max(0, max - base - (h.health.bonusDamage || 0));
      const absorbed = Math.min(applied, bonusLeft);
      h.health.bonusDamage = (h.health.bonusDamage || 0) + absorbed;
      h.health.damage = Math.min(base, h.health.damage + (applied - absorbed));
    }
    syncHealth(team);
  }
  spend(p, ASSAULT_HOURS);
  let plunder = 0;
  let kingdomDestroyed = false;
  const fell = hc.humans <= 0;
  if (fell) {
    plunder = raidValue(hc);
    if (fk) changeFavor(fk, -5 - Math.ceil(plunder / favorGoldPerPoint(g, fk)));
    g.gold += plunder;
    g.sites = g.sites.filter((o) => o !== hc);
    releaseCityDefense(g, hc);
    if (fk && !factionCities(g, fk.id).length) {
      g.armies = (g.armies || []).filter((a) => a.factionId !== fk.id);
      for (const other of g.kingdoms || []) {
        other.wars = (other.wars || []).filter((w) => w !== fk.id);
      }
      g.kingdoms = (g.kingdoms || []).filter((q) => q.id !== fk.id);
      kingdomDestroyed = true;
      adjustReputation(g, 10);
    }
  }
  const defNoteRu =
    def.pct > 0
      ? " · Ответка" +
        (def.garrison > 0 ? " (стены + гарнизон)" : " стен") +
        " ~" +
        Math.round(def.pct * 100) +
        "%."
      : ".";
  const defNoteEn =
    def.pct > 0
      ? " · Counter" +
        (def.garrison > 0 ? " (walls + garrison)" : " walls") +
        " ~" +
        Math.round(def.pct * 100) +
        "%."
      : ".";
  return done(
    g,
    "Штурм " +
      hc.name.ru +
      (fell
        ? " · Город пал! Трофей +" +
          plunder +
          " золота." +
          (kingdomDestroyed ? " Королевство уничтожено · Недоверие мира +10%." : "")
        : " · Жителей −" + popLoss + " (ост. " + hc.humans + ")" + defNoteRu),
    "Assault on " +
      hc.name.en +
      (fell
        ? " · City fell! Plunder +" +
          plunder +
          " gold." +
          (kingdomDestroyed ? " Kingdom destroyed · World distrust +10%." : "")
        : " · Pop −" + popLoss + " (" + hc.humans + " left)" + defNoteEn),
    { kind: "battle", assault: true, fell, kingdomDestroyed, target: { x: hc.x, y: hc.y } },
  );
}
export function move(g, x, y) {
  const to = { x, y };
  const army = activeArmy(g);
  if (army) {
    const check = armyStepCheck(g, army, to);
    if (check.err) {
      if (check.blocker && check.err === "fatigue") {
        return {
          ok: false,
          key: "fatigue",
          ru:
            partyName(check.blocker, "ru") +
            ": нужен отдых (усталость " +
            check.blocker.fatigue +
            ").",
          en:
            partyName(check.blocker, "en") +
            ": needs rest (fatigue " +
            check.blocker.fatigue +
            ").",
        };
      }
      if (check.blocker && check.err === "time") {
        return {
          ok: false,
          key: "time",
          ru:
            partyName(check.blocker, "ru") +
            ": не хватает часов (нужно " +
            check.cost +
            " ч, ост. " +
            check.blocker.move +
            " ч).",
          en:
            partyName(check.blocker, "en") +
            ": not enough hours (need " +
            check.cost +
            " h, " +
            check.blocker.move +
            " h left).",
        };
      }
      return refusal(check.err);
    }
    const members = armyParties(g, army);
    const lead = members[0];
    const cost = check.cost;
    for (const q of members) {
      spend(q, cost);
      Object.assign(q, to);
    }
    if (isShadow(lead)) {
      for (const q of members) cleanseStep(g, q);
      for (const tear of activeTears(g)) {
        const cr = Math.floor(
          vision - Math.hypot(lead.x - tear.x, lead.y - tear.y) - 1,
        );
        if (cr >= 0) reveal(g, tear, cr);
      }
    } else {
      reveal(g, lead);
      syncCityDefense(g, { dissolve: false, rollFn: roll, nearPos: lead });
    }
    const foe = members.map((q) => blockingEnemy(g, q)).find(Boolean);
    if (foe)
      return done(
        g,
        armyName(army, "ru", g) +
          " (" +
          members.length +
          " отр.) · Столкновение · Сила врага " +
          foe.level +
          ". Готов групповой бой.",
        armyName(army, "en", g) +
          " (" +
          members.length +
          " companies) · Encounter · Enemy strength " +
          foe.level +
          ". Group battle ready.",
        { kind: "contact" },
      );
    return { ok: true };
  }
  const err = can(g, "move", to);
  if (err) return refusal(err);
  const p = party(g);
  const hc = !isShadow(p) ? hostileCityAt(g, to) : null;
  if (hc) return assaultCity(g, p, hc);
  const cost = moveCost(g, p, to);
  spend(p, cost);
  Object.assign(p, to);
  leaveArmy(g, p.id, true);
  if (isShadow(p)) {
    cleanseStep(g, p);
    for (const tear of activeTears(g)) {
      const cr = Math.floor(vision - Math.hypot(p.x - tear.x, p.y - tear.y) - 1);
      if (cr >= 0) reveal(g, tear, cr);
    }
  } else {
    reveal(g, p);
    syncCityDefense(g, { dissolve: false, rollFn: roll, nearPos: p });
  }
  const foe = blockingEnemy(g, p);
  if (foe)
    return done(
      g,
      partyName(p,"ru")+" · Столкновение · Сила врага "+foe.level+". Подготовьте строй.",
      partyName(p,"en")+" · Encounter · Enemy strength "+foe.level+". Prepare your formation.",
      {kind:"contact"},
    );
  return { ok: true };
}
// Old cities already encode the two rolls in their current prices.
export function cityPolicy(s) {
  return Object.fromEntries(RES.map(k => {
    const ratio = s.resourseNeed[k] / ((s.resourseLevel[k] + 1) * 100);
    return [k, ratio === 0.5 || ratio === 2 ? ratio : 1];
  }));
}
function needs(g, s) {
  s.resourseNeed = Object.fromEntries(
    RES.map((k) => [k, (s.resourseLevel[k] + 1) * 100]),
  );
  s.resourseNeed[RES[roll(g, 0, 5)]] /= 2;
  s.resourseNeed[RES[roll(g, 0, 5)]] *= 2;
  s.policy = cityPolicy(s);
}
function createKingdomCity(g, pos, factionId, names) {
  const id = g.nextSite++;
  const nameSeed = { seed: g.seed ^ Math.imul(id, 2654435761) };
  const s = {
    id,
    type: "city",
    factionId,
    x: pos.x,
    y: pos.y,
    name: townName(g, (length) => Math.floor(random(nameSeed) * length), names),
    humans: roll(g, 3, 8),
    growth: 3,
    resourseLevel: bag(),
    resourseCurrent: bag(),
    altar: 0,
    hub: false,
    capital: false,
  };
  needs(g, s);
  g.sites = g.sites.filter((o) => !(o.type === "ruins" && o.x === pos.x && o.y === pos.y));
  g.sites.push(s);
  reveal(g, s, cityVision(s));
  return s;
}
function restoreRuins(g, p) {
  const ruin = siteAt(g, p);
  if (ruin?.type !== "ruins") return refusal("noRuins");
  spend(p, buildCost(g, p));
  g.sites = g.sites.filter((o) => o !== ruin);
  const created = [];
  const offendedIds = new Set();
  const offended = [];
  for (const pt of ruin.sites || []) {
    if (!valid(pt.x, pt.y, g)) continue;
    const existing = siteAt(g, pt);
    if (existing?.type === "city") continue;
    g.sites = g.sites.filter(
      (o) => !((o.type === "tower" || o.type === "ruins") && o.x === pt.x && o.y === pt.y),
    );
    const id = g.nextSite++;
    const nameSeed = { seed: g.seed ^ Math.imul(id, 2654435761) };
    const lv = Math.max(0, Math.trunc(pt.level || 0));
    const s = {
      id,
      type: "city",
      x: pt.x,
      y: pt.y,
      name: townName(g, (length) => Math.floor(random(nameSeed) * length)),
      humans: roll(g, 3, 8),
      growth: 3,
      resourseLevel: Object.fromEntries(RES.map((k) => [k, lv])),
      resourseCurrent: bag(),
      altar: 0,
      hub: false,
      capital: false,
      metropolis: false,
    };
    needs(g, s);
    g.sites.push(s);
    reveal(g, s, cityVision(s));
    created.push(s);
    for (const k of g.kingdoms || []) {
      if (
        !offendedIds.has(k.id) &&
        factionCities(g, k.id).some((c) => distance(c, s) <= BORDER_RANGE)
      ) {
        changeFavor(k, -25);
        offendedIds.add(k.id);
        offended.push(k);
      }
    }
  }
  const foe = spawnEnemy(g, p, 3);
  const namesRu = created.map((c) => c.name.ru).join(", ");
  const namesEn = created.map((c) => c.name.en).join(", ");
  const borderRu = offended.length
    ? " Нарушена граница: " +
      offended.map((k) => k.name.ru + " (−25% реп.)").join(", ") +
      "."
    : "";
  const borderEn = offended.length
    ? " Border encroached: " +
      offended.map((k) => k.name.en + " (−25% standing)").join(", ") +
      "."
    : "";
  return done(
    g,
    "Руины восстановлены (" +
      created.length +
      " пос.): " +
      namesRu +
      "." +
      borderRu +
      (foe ? " Восстановление привлекло монстров." : ""),
    "Ruins restored (" +
      created.length +
      " towns): " +
      namesEn +
      "." +
      borderEn +
      (foe ? " Restoration drew monsters." : ""),
    { kind: "build", restoredCount: created.length },
  );
}
function build(g, p) {
  spend(p, buildCost(g, p));
  const id = g.nextSite++;
  const nameSeed = { seed: g.seed ^ Math.imul(id, 2654435761) };
  const s = {
    id,
    type: "city",
    x: p.x,
    y: p.y,
    name: townName(g, length => Math.floor(random(nameSeed) * length)),
    humans: roll(g, 3, 8),
    growth: 3,
    resourseLevel: bag(),
    resourseCurrent: bag(),
    altar: 0,
    hub: false,
    capital: false,
  };
  needs(g, s);
  g.sites = g.sites.filter((o) => !(o.type === "tower" && o.x === p.x && o.y === p.y));
  g.sites.push(s);
  reveal(g, s, cityVision(s));
  // Building inside a kingdom's 5-tile border zone hurts standing with that kingdom (-25%)
  const offended = [];
  for (const k of g.kingdoms || []) {
    if (factionCities(g, k.id).some((c) => distance(c, s) <= BORDER_RANGE)) {
      changeFavor(k, -25);
      offended.push(k);
    }
  }
  const foe = spawnEnemy(g, p, 3);
  const borderRu = offended.length
    ? " Нарушена граница: " +
      offended.map((k) => k.name.ru + " (−25% реп.)").join(", ") +
      "."
    : "";
  const borderEn = offended.length
    ? " Border encroached: " +
      offended.map((k) => k.name.en + " (−25% standing)").join(", ") +
      "."
    : "";
  return done(
    g,
    "Основано поселение " +
      s.name.ru +
      "." +
      borderRu +
      (foe ? " Строительство привлекло монстров. Проверьте окрестности." : ""),
    "Founded " +
      s.name.en +
      "." +
      borderEn +
      (foe ? " Construction drew monsters. Check nearby tiles." : ""),
  );
}
export const spawnPower = (g, c) => Math.min(g.veil[idx(c.x, c.y, g)], Math.max(1, g.day));
export function spawnEnemy(g, origin, range = 0, guardian = false) {
  let c = origin;
  if (!c) {
    c = { x: roll(g, 1, g.size), y: roll(g, 1, g.size) };
  }
  let options = [];
  for (let r = range; r < g.size && !options.length; r++) {
    options = STEPS.map(([dx, dy]) => ({
      x: c.x + dx * r,
      y: c.y + dy * r,
    })).filter(
      (v) =>
        valid(v.x, v.y, g) &&
        !siteAt(g, v) &&
        !g.parties.some((p) => !p.plane && distance(p, v) === 0),
    );
  }
  if (!options.length) return null;
  const pos = options[roll(g, 0, options.length - 1)];
  const power = spawnPower(g, c);
  if (!guardian && power <= 0) return null;
  g.veil[idx(c.x, c.y, g)] -= power;
  const strength = guardian ? crisisDay(g) * (g.closed ? 2 : 1) : power;
  const old = enemyAt(g, pos);
  const onWater = tile(g, pos) === 5;
  if (old) {
    old.level += strength;
    if (guardian) old.blood = 1;
    if (onWater && old.ai === 5) old.ai = roll(g, 1, 3);
    return old;
  }
  const e = {
    id: g.nextEnemy++,
    ...pos,
    level: strength,
    ai: onWater ? roll(g, 1, 3) : roll(g, 1, 6),
    target: roll(g, 1, 2),
    blood: guardian ? 1 : 0,
    hold: false,
  };
  g.enemies.push(e);
  return e;
}
export function blockedParty(g) {
  if (g.groupBattle && !g.groupBattle.finishedDefeat) {
    const pending = g.groupBattle.members.find((m) => m.status === "pending");
    if (pending) {
      const p = g.parties.find((q) => q.id === pending.partyId);
      if (p) return p;
    }
  }
  return g.parties.find(
    (p) =>
      blockingEnemy(g, p) &&
      crew(g, p.id).some(
        (h) => h.groupId === 1 && h.health.damage < h.health.mainStat * 100,
      ),
  );
}
export function captured(g) {
  return (
    !g.battle &&
    g.parties.length > 0 &&
    g.parties.every(
      (p) =>
        !p.plane &&
        foeAt(g, p) &&
        crew(g, p.id).every(
          (hero) => hero.health.damage >= hero.health.mainStat * 100,
        ),
    )
  );
}
export function ensureShadowState(g) {
  if (!g.shadow) {
    const total = veilTotal(g);
    g.shadow = {
      startVeil: total,
      nextBossAt: total > 0 ? Math.floor(total / 2) : 0,
      bossesSpawned: 0,
      cleansed: 0,
    };
  }
  return g.shadow;
}
function checkShadowSuperboss(g) {
  if (!g.shadow) return [];
  const spawned = [];
  while (g.shadow.nextBossAt > 0) {
    const total = veilTotal(g);
    if (total > g.shadow.nextBossAt) break;
    if (total <= 0) {
      g.shadow.nextBossAt = 0;
      break;
    }
    let bestIdx = -1,
      bestVal = 0;
    for (let i = 0; i < g.veil.length; i++) {
      if (g.veil[i] > bestVal) {
        bestVal = g.veil[i];
        bestIdx = i;
      }
    }
    if (bestIdx < 0 || bestVal <= 0) {
      g.shadow.nextBossAt = 0;
      break;
    }
    g.veil[bestIdx] = 0;
    const x = (bestIdx % g.size) + 1,
      y = Math.floor(bestIdx / g.size) + 1;
    const old = enemyAt(g, { x, y, plane: 1 });
    let mob;
    if (old) {
      old.level += bestVal;
      old.boss = true;
      old.shadowBoss = true;
      old.hold = false;
      old.ai = roll(g, 1, 3);
      mob = old;
    } else {
      mob = {
        id: g.nextEnemy++,
        x,
        y,
        plane: 1,
        level: bestVal,
        ai: roll(g, 1, 3),
        target: 2,
        blood: 0,
        boss: true,
        shadowBoss: true,
        hold: false,
      };
      g.enemies.push(mob);
    }
    g.shadow.bossesSpawned++;
    const rem = veilTotal(g);
    g.shadow.nextBossAt = rem > 0 ? Math.floor(rem / 2) : 0;
    spawned.push(mob);
    note(
      g,
      "Пелена содрогнулась! В Изнанке воплотился Сверхбосс силы " +
        bestVal +
        (g.shadow.nextBossAt > 0
          ? " · следующий при " + g.shadow.nextBossAt + "."
          : "."),
      "The Veil trembles! A Shadow Superboss of strength " +
        bestVal +
        " manifested inside the Veil" +
        (g.shadow.nextBossAt > 0
          ? " · next at " + g.shadow.nextBossAt + "."
          : "."),
      "veil",
    );
  }
  return spawned;
}
function addShadowLoot(p, cleared) {
  if (!p || cleared <= 0) return 0;
  p.veilLoot = p.veilLoot || 0;
  p.veilLootRem = (p.veilLootRem || 0) + cleared;
  const gained = Math.floor(p.veilLootRem / 1000);
  if (gained > 0) {
    p.veilLoot += gained;
    p.veilLootRem -= gained * 1000;
  }
  return gained;
}
export function wipeShadowLoot(g, p) {
  if (!p) return 0;
  const lost = p.veilLoot || 0;
  p.veilLoot = 0;
  p.veilLootRem = 0;
  return lost;
}
function cleanseStep(g, p) {
  if (!isShadow(p) || isSouls(g, p)) return { cleared: 0, tiles: 0, essence: 0 };
  ensureShadowState(g);
  const k = idx(p.x, p.y, g);
  let cleared = 0,
    tiles = 0,
    essence = 0;
  if (g.veil[k] > 0) {
    cleared = g.veil[k];
    g.veil[k] = 0;
    tiles = 1;
    g.shadow.cleansed += cleared;
    essence = addShadowLoot(p, cleared);
    checkShadowSuperboss(g);
  }
  return { cleared, tiles, essence };
}
function consecrateTargets(g, p) {
  const power = livingPower(g, p);
  if (power <= 0) return { power: 0, chosen: [] };
  const R = Math.min(g.size, Math.ceil(Math.sqrt(power / Math.PI)) + 3);
  const cells = [];
  for (let dy = -R; dy <= R; dy++) {
    const ny = p.y + dy;
    if (ny < 1 || ny > g.size) continue;
    for (let dx = -R; dx <= R; dx++) {
      const nx = p.x + dx;
      if (nx < 1 || nx > g.size) continue;
      cells.push({
        x: nx,
        y: ny,
        d2: dx * dx + dy * dy,
        dm: Math.abs(dx) + Math.abs(dy),
      });
    }
  }
  cells.sort((a, b) => a.d2 - b.d2 || a.dm - b.dm || a.y - b.y || a.x - b.x);
  return { power, chosen: cells.slice(0, power) };
}
export function consecratePreview(g, p = party(g)) {
  if (!p) return { power: 0, totalCells: 0, dirtyCells: [], totalVeil: 0, essenceEst: 0 };
  const { power, chosen } = consecrateTargets(g, p);
  const dirtyCells = [];
  let totalVeil = 0;
  for (const c of chosen) {
    const k = idx(c.x, c.y, g);
    const val = g.veil[k] || 0;
    if (val > 0) {
      dirtyCells.push({ x: c.x, y: c.y, val });
      totalVeil += val;
    }
  }
  const essenceEst = Math.floor(((p.veilLootRem || 0) + totalVeil) / 1000);
  const remainingVeilAfter = Math.max(0, veilTotal(g) - totalVeil);
  const willSpawn = power > 0 && remainingVeilAfter > 0;
  return { power, totalCells: chosen.length, dirtyCells, totalVeil, essenceEst, remainingVeilAfter, willSpawn };
}
function consecrateArea(g, p) {
  ensureShadowState(g);
  const { power, chosen } = consecrateTargets(g, p);
  let cleared = 0,
    dirtyCleared = 0;
  for (const c of chosen) {
    const k = idx(c.x, c.y, g);
    if (g.veil[k] > 0) {
      cleared += g.veil[k];
      g.veil[k] = 0;
      dirtyCleared++;
    }
  }
  let essence = 0;
  if (cleared > 0) {
    g.shadow.cleansed += cleared;
    essence = addShadowLoot(p, cleared);
  }
  // Consecration counter-spawn: 1 Shadow monster on a random non-zero Veil tile, capped at living power
  let spawned = null;
  const active = [];
  for (let i = 0; i < g.veil.length; i++) if (g.veil[i] > 0) active.push(i);
  if (active.length > 0 && power > 0) {
    const pick = active[roll(g, 0, active.length - 1)];
    const mobPower = Math.min(g.veil[pick], power);
    if (mobPower > 0) {
      g.veil[pick] -= mobPower;
      const sx = (pick % g.size) + 1,
        sy = Math.floor(pick / g.size) + 1;
      let pos = { x: sx, y: sy };
      if (g.parties.some((q) => q.plane === 1 && q.x === sx && q.y === sy)) {
        const alt = STEPS.map(([dx, dy]) => ({ x: sx + dx, y: sy + dy })).filter(
          (v) =>
            valid(v.x, v.y, g) &&
            !g.parties.some((q) => q.plane === 1 && q.x === v.x && q.y === v.y),
        );
        if (alt.length) pos = alt[roll(g, 0, alt.length - 1)];
      }
      const old = enemyAt(g, { ...pos, plane: 1 });
      if (old) {
        old.level += mobPower;
        spawned = old;
      } else {
        spawned = {
          id: g.nextEnemy++,
          ...pos,
          plane: 1,
          level: mobPower,
          ai: roll(g, 1, 3),
          target: 2,
          blood: 0,
          hold: false,
        };
        g.enemies.push(spawned);
      }
    }
  }
  const bosses = checkShadowSuperboss(g);
  return { power, tiles: chosen.length, dirtyCleared, cleared, essence, spawned, bosses };
}
function spawnTear(g, chaosMode = false) {
  const towns = chaosMode ? null : allCities(g);
  const okTile = (pt) =>
    valid(pt.x, pt.y, g) &&
    (chaosMode || tile(g, pt) !== 5) &&
    !siteAt(g, pt) &&
    !g.parties.some((q) => !q.plane && distance(q, pt) === 0) &&
    (chaosMode || towns.every((c) => distance(c, pt) >= 3));
  let pos = null;
  for (let i = 0; i < 6000; i++) {
    const pt = { x: roll(g, 1, g.size), y: roll(g, 1, g.size) };
    if (okTile(pt)) {
      pos = pt;
      break;
    }
  }
  if (!pos) {
    for (let y = 1; y <= g.size && !pos; y++)
      for (let x = 1; x <= g.size && !pos; x++)
        if (okTile({ x, y })) pos = { x, y };
  }
  if (!pos) return null;
  const ttl = chaosMode && (g.stage || 0) >= 1 ? 1000 : roll(g, 8, 12);
  const tear = {
    id: g.nextSite++,
    type: "tear",
    ttl,
    discovered: isVeilVisible(g, pos, 0),
    ...pos,
  };
  g.sites.push(tear);
  if (!chaosMode) {
    note(
      g,
      "В мире открылся нестабильный Разрыв Пелены! Он выпускает монстров, но через него отряд может шагнуть внутрь Пелены.",
      "An unstable Veil Tear has opened in the world! It releases monsters, yet a company can step through it into the Shadow World.",
      "veil",
    );
  }
  return tear;
}
function reclaimShadowMonster(g) {
  if (veilTotal(g) > 0) return null;
  const candidates = (g.enemies || []).filter(
    (e) =>
      e.plane === 1 &&
      !e.gone &&
      e.level > 0 &&
      !(g.battle && !g.battle.enemyArmy && g.battle.enemyPartyId === e.id) &&
      !(
        g.groupBattle &&
        !g.groupBattle.isArmy &&
        !g.groupBattle.finishedDefeat &&
        g.groupBattle.enemyId === e.id
      ),
  );
  if (!candidates.length) return null;
  const reclaimedSet = new Set(candidates);
  let totalPower = 0;
  for (const m of candidates) {
    g.veil[idx(m.x, m.y, g)] += m.level;
    totalPower += m.level;
  }
  g.enemies = g.enemies.filter((e) => !reclaimedSet.has(e));
  if (candidates.length === 1) {
    const target = candidates[0];
    note(
      g,
      "Пелена иссякла и поглотила обратно " +
        (target.shadowBoss ? "Сверхбосса Изнанки" : "монстра Изнанки") +
        " (сила " +
        target.level +
        ") — в мире вновь проступила Пелена.",
      "The empty Veil reclaimed a " +
        (target.shadowBoss ? "Shadow Superboss" : "Shadow monster") +
        " (strength " +
        target.level +
        ") — Veil miasma returned to the world.",
      "veil",
    );
  } else {
    note(
      g,
      "Пелена иссякла и поглотила обратно всех монстров Изнанки (" +
        candidates.length +
        " · сила " +
        totalPower +
        ") — в мире вновь проступила Пелена.",
      "The empty Veil reclaimed all Shadow monsters (" +
        candidates.length +
        " · strength " +
        totalPower +
        ") — Veil miasma returned to the world.",
      "veil",
    );
  }
  return candidates;
}
function tearTurn(g) {
  const inChaos = ensureEpochState(g) === 3;
  if (!g.finished && !inChaos) return;
  reclaimShadowMonster(g);
  const currentTears = activeTears(g);
  let remVeil = veilTotal(g);
  let collapsedCount = 0;
  for (const tear of currentTears) {
    tear.ttl = (tear.ttl ?? 1) - 1;
    if (tear.ttl <= 0) {
      g.sites = g.sites.filter((s) => s !== tear);
      collapsedCount++;
      continue;
    }
    if (remVeil <= 0) continue;
    let bestIdx = -1,
      bestVal = 0;
    if (inChaos) {
      // Each Tear sees the Veil left by earlier Tears this turn.
      for (let k = 0; k < g.veil.length; k++) {
        if (g.veil[k] > bestVal) {
          bestVal = g.veil[k];
          bestIdx = k;
        }
      }
    } else {
      // Outside Chaos, search the 3x3 area, then the first non-empty ring.
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const x = tear.x + dx,
            y = tear.y + dy;
          if (!valid(x, y, g)) continue;
          const k = idx(x, y, g);
          if (g.veil[k] > bestVal) {
            bestVal = g.veil[k];
            bestIdx = k;
          }
        }
      }
      for (let r = 2; bestIdx < 0 && r < g.size; r++) {
        const y0 = tear.y - r,
          y1 = tear.y + r,
          x0 = tear.x - r,
          x1 = tear.x + r;
        const check = (x, y) => {
          if (!valid(x, y, g)) return;
          const k = idx(x, y, g);
          if (g.veil[k] > bestVal) {
            bestVal = g.veil[k];
            bestIdx = k;
          }
        };
        for (let x = x0; x <= x1; x++) {
          check(x, y0);
          check(x, y1);
        }
        for (let y = y0 + 1; y <= y1 - 1; y++) {
          check(x0, y);
          check(x1, y);
        }
      }
    }
    if (bestIdx >= 0 && bestVal > 0) {
      const power = Math.min(bestVal, crisisDay(g));
      if (power > 0) {
        g.veil[bestIdx] -= power;
        remVeil -= power;
        const canSpawnAt = (q) =>
          valid(q.x, q.y, g) &&
          siteAt(g, q)?.type !== "city" &&
          !g.parties.some((p) => !p.plane && distance(p, q) === 0);
        const validDirs = STEPS.map(([ax, ay]) => ({
          x: tear.x + ax,
          y: tear.y + ay,
        })).filter(canSpawnAt);
        if (validDirs.length) {
          const pos = validDirs[roll(g, 0, validDirs.length - 1)];
          const newAi = tile(g, pos) === 5 ? roll(g, 1, 3) : roll(g, 1, 6);
          const newTarget = roll(g, 1, 2);
          const old = enemyAt(g, pos);
          if (old) {
            old.level += power;
            if (!old.boss && !old.preferKingdomCity) {
              old.ai = newAi;
              old.target = newTarget;
              delete old.huntPartyId;
              delete old.targetCityId;
            }
          } else {
            g.enemies.push({
              id: g.nextEnemy++,
              ...pos,
              level: power,
              ai: newAi,
              target: newTarget,
              blood: 0,
              hold: false,
            });
          }
        }
      }
    }
  }
  if (collapsedCount > 0 && !inChaos) {
    const trapped = g.parties.filter((q) => q.plane === 1).length;
    note(
      g,
      "Разрыв Пелены схлопнулся!" +
        (trapped
          ? " Внутри Пелены остались отряды (" +
            trapped +
            ") — дождитесь следующего Разрыва."
          : ""),
      "The Veil Tear collapsed!" +
        (trapped
          ? " Companies remain trapped inside the Veil (" +
            trapped +
            ") — wait for the next Tear."
          : ""),
      "veil",
    );
  }
  if (inChaos) {
    spawnTear(g, true);
  } else if (
    !activeTear(g) &&
    g.day % 10 === 0 &&
    (veilTotal(g) > 0 || g.parties.some((q) => q.plane === 1))
  ) {
    spawnTear(g, false);
  }
  if (g.shadow) checkShadowSuperboss(g);
}
function direction(g, p, s) {
  const dx = s.x - p.x,
    dy = s.y - p.y;
  const ranges = [
    ["совсем близко", "very close"],
    ["неподалёку", "nearby"],
    ["далеко", "far"],
    ["очень далеко", "very far"],
    ["на краю мира", "across the world"],
  ];
  const one = (n, ru, en) => {
    const v = Math.abs(n),
      r = ranges[v < 10 ? 0 : v < 20 ? 1 : v < 40 ? 2 : v < 60 ? 3 : 4];
    return [ru + " — " + r[0], en + " — " + r[1]];
  };
  const hints = [];
  if (dy)
    hints.push(one(dy, dy < 0 ? "север" : "юг", dy < 0 ? "north" : "south"));
  if (dx)
    hints.push(one(dx, dx < 0 ? "запад" : "восток", dx < 0 ? "west" : "east"));
  return done(
    g,
    siteName(s, "ru") + ". " + hints.map((v) => v[0]).join(", ") + ".",
    siteName(s, "en") + ". " + hints.map((v) => v[1]).join(", ") + ".",
  );
}
function ringLand(g, center, minDist, maxDist, avoid = []) {
  const scale = Math.max(0.55, Math.min(1, g.size / 100));
  const lo = Math.max(8, Math.round(minDist * scale));
  const hi = Math.max(lo + 6, Math.round(maxDist * scale));
  const isClear = (pt, minSep) =>
    valid(pt.x, pt.y, g) &&
    tile(g, pt) !== 5 &&
    !siteAt(g, pt) &&
    !g.parties.some((q) => distance(pt, q) === 0) &&
    avoid.every((a) => distance(pt, a) >= minSep);
  for (let i = 0; i < 6000; i++) {
    const pt = { x: roll(g, 1, g.size), y: roll(g, 1, g.size) };
    const d = distance(pt, center);
    if (d >= lo && d <= hi && isClear(pt, 6)) return pt;
  }
  for (let i = 0; i < 4000; i++) {
    const pt = { x: roll(g, 1, g.size), y: roll(g, 1, g.size) };
    const d = distance(pt, center);
    if (d >= Math.max(6, lo - 6) && d <= hi + 16 && isClear(pt, 3)) return pt;
  }
  return freeLand(g);
}
function spawnCrisisWave(g, wave) {
  const c = crisisCity(g);
  if (!c) return;
  const spawnerCount = wave; // 1, 2, 3
  const bossMult = wave >= 3 ? 2 : 1;
  const bossStrength = crisisDay(g) * bossMult;
  const placed = [];
  for (let i = 0; i < spawnerCount; i++) {
    const pos = ringLand(g, c, 18, 35, placed);
    placed.push(pos);
    g.sites.push({
      id: g.nextSite++,
      type: "rift",
      wave,
      discovered: isVisible(g, pos),
      ...pos,
    });
  }
  const bossPos = ringLand(g, c, 18, 35, placed);
  const old = enemyAt(g, bossPos);
  if (old) {
    old.level += bossStrength;
    old.blood = 1;
    old.boss = true;
    delete old.preferKingdomCity;
    old.target = 1;
    old.targetCityId = c.id;
    old.ai = roll(g, 1, 3);
    old.hold = false;
  } else {
    g.enemies.push({
      id: g.nextEnemy++,
      ...bossPos,
      level: bossStrength,
      ai: roll(g, 1, 3),
      target: 1,
      targetCityId: c.id,
      blood: 1,
      boss: true,
      hold: false,
    });
  }
  g.crisis.wave = wave;
  g.crisis.bossAlive = true;
}
function snapshotCurrentWorld(g) {
  ensureEpochState(g);
  const curIdx = g.worldIndex ?? 0;
  return {
    index: curIdx,
    day: g.day,
    epoch: g.epoch,
    epochDays: [...(g.epochDays || [0, null, null, null])],
    hegemonId: g.hegemonId ?? null,
    hegemonName: g.hegemonName ? { ...g.hegemonName } : null,
    coalitionTargetId: g.coalitionTargetId ?? null,
    playerDominionDays: g.playerDominionDays || 0,
    playerDominionShown: !!g.playerDominionShown,
    chaosTotalDay: g.chaosTotalDay ?? null,
    elapsedDays: elapsedWorldDay(g),
    destroyed: isWorldDestroyed(g, curIdx),
    size: g.size,
    biome: g.biome ?? null,
    biomeRegion: g.biomeRegion ?? null,
    closed: g.closed,
    stage: g.stage,
    finished: !!g.finished,
    victoryDay: g.victoryDay ?? null,
    crisis: g.crisis ? structuredClone(g.crisis) : null,
    shadow: g.shadow ? structuredClone(g.shadow) : null,
    reputation: g.reputation || 0,
    kingdoms: structuredClone(g.kingdoms || []),
    usedKingdomNames: [...(g.usedKingdomNames || [])],
    paletteVersion: g.paletteVersion ?? 2,
    armies: structuredClone(g.armies || []),
    nextKingdom: g.nextKingdom || 1,
    nextArmy: g.nextArmy || 1,
    terrain: packRle(g.terrain),
    rich: packRle(g.rich),
    seen: packRle(g.seen),
    veil: packRle(g.veil),
    sites: structuredClone(g.sites),
    roads: [...(g.roads || [])],
    enemies: structuredClone(g.enemies),
    ghosts: structuredClone(g.ghosts || []),
    militia: structuredClone(g.militia || []),
    nextSite: g.nextSite,
    nextEnemy: g.nextEnemy,
    nextMilitia: g.nextMilitia,
    scry: g.scry ? { ...g.scry } : null,
    blockerPrev: g.blockerPrev ? { ...g.blockerPrev } : null,
  };
}
function restoreWorldSnapshot(g, snap) {
  const n = snap.size * snap.size;
  g.worldIndex = snap.index;
  g.day = snap.day;
  g.epoch = Number.isInteger(snap.epoch) ? snap.epoch : snap.finished ? 1 : 0;
  g.epochDays = Array.isArray(snap.epochDays)
    ? [...snap.epochDays]
    : [0, snap.finished ? (snap.victoryDay ?? snap.day ?? 0) : null, null, null];
  g.hegemonId = snap.hegemonId ?? null;
  g.hegemonName = snap.hegemonName ? { ...snap.hegemonName } : null;
  g.coalitionTargetId = snap.coalitionTargetId ?? null;
  g.playerDominionDays = Number.isInteger(snap.playerDominionDays) ? snap.playerDominionDays : 0;
  g.playerDominionShown = !!snap.playerDominionShown;
  g.chaosTotalDay = snap.chaosTotalDay ?? null;
  g.elapsedDays = Number.isInteger(snap.elapsedDays)
    ? snap.elapsedDays
    : Math.max(snap.chaosTotalDay || 0, snap.day || 0);
  g.size = snap.size;
  g.biome = snap.biome ?? null;
  g.biomeRegion = snap.biomeRegion ?? null;
  g.closed = snap.closed ?? 0;
  g.stage = snap.stage ?? 0;
  g.finished = !!snap.finished;
  if (snap.victoryDay != null) g.victoryDay = snap.victoryDay;
  else delete g.victoryDay;
  g.crisis = snap.crisis ? structuredClone(snap.crisis) : null;
  g.shadow = snap.shadow ? structuredClone(snap.shadow) : null;
  g.reputation = Number.isSafeInteger(snap.reputation) ? snap.reputation : 0;
  g.kingdoms = structuredClone(snap.kingdoms || []);
  g.usedKingdomNames = Array.isArray(snap.usedKingdomNames)
    ? [...snap.usedKingdomNames]
    : g.kingdoms.map((k) => k?.name?.en).filter(Boolean);
  g.paletteVersion = Number.isInteger(snap.paletteVersion) ? snap.paletteVersion : 1;
  g.armies = structuredClone(snap.armies || []);
  g.nextKingdom = Math.max(g.nextKingdom || 1, snap.nextKingdom || 1);
  g.nextArmy = Math.max(g.nextArmy || 1, snap.nextArmy || 1);
  g.terrain = unpackRle(snap.terrain, n);
  g.rich = unpackRle(snap.rich, n);
  g.seen = unpackRle(snap.seen, n);
  g.veil = unpackRle(snap.veil, n);
  g.sites = structuredClone(snap.sites || []);
  g.roads = [...(snap.roads || [])];
  g.enemies = structuredClone(snap.enemies || []);
  g.ghosts = structuredClone(snap.ghosts || []);
  g.militia = structuredClone(snap.militia || []);
  g.nextSite = Math.max(g.nextSite, snap.nextSite || 1);
  g.nextEnemy = Math.max(g.nextEnemy, snap.nextEnemy || 1);
  g.nextMilitia = Math.max(g.nextMilitia, snap.nextMilitia || 1);
  ensureKingdomState(g);
  if (snap.scry) g.scry = { ...snap.scry };
  else delete g.scry;
  if (snap.blockerPrev) g.blockerPrev = { ...snap.blockerPrev };
  else delete g.blockerPrev;
  ensureExit(g);
  rebalanceKingdomColors(g);
}
function failCrisis(g, lostCityName) {
  g.sites = g.sites.filter((s) => s.type !== "rift" && s.type !== "seal");
  g.enemies = g.enemies.filter((e) => !e.boss);
  for (const e of g.enemies) {
    if (!e.preferKingdomCity) delete e.targetCityId;
    delete e.huntPartyId;
  }
  for (const p of g.parties) p.blood = 0;
  g.closed = 0;
  g.stage = 0;
  g.finished = false;
  delete g.victoryDay;
  g.crisis = null;
  note(
    g,
    "Город-очаг «" +
      lostCityName.ru +
      "» пал! Страж и порталы исчезли, битва с Пеленой откатилась к 0/3.",
    'The rift anchor city "' +
      lostCityName.en +
      '" has fallen! The Guardian and portals vanished; Veil battle progress reset to 0/3.',
    "siege",
  );
}
function magic(g, p, action) {
  if (action === "scry") {
    spend(p, 2, 1);
    const n = spawnPower(g, p);
    g.scry = { day: g.day, x: p.x, y: p.y };
    return done(
      g,
      n > 0
        ? "Если основать поселение здесь сегодня, появится стая силой " +
            n +
            ". При слиянии с другой стаей их сила сложится."
        : "На этой клетке нет Пелены — основание поселения здесь сегодня не привлечёт монстров.",
      n > 0
        ? "Founding here today will attract a pack of strength " +
            n +
            ". If it joins another pack, their strengths add up."
        : "No Veil on this tile — founding a town here today will not attract monsters.",
    );
  }
  spend(p, 4);
  if (action === "seal") {
    g.stage = 1;
    g.crisis = null;
    for (const q of g.parties) q.blood = 0;
    return done(
      g,
      "Битва против Пелены начата! Этап 1: победите любую армию монстров, чтобы добыть кровь, и принесите её в выбранный город.",
      "The battle against the Veil has begun! Stage 1: defeat any monster pack to collect blood and bring it to a chosen city.",
      { kind: "veil" },
    );
  }
  if (action === "offer") {
    const c = siteAt(g, p);
    for (const q of g.parties) q.blood = 0;
    g.stage = 2;
    g.crisis = { cityId: c.id, wave: 1, bossAlive: true };
    spawnCrisisWave(g, 1);
    const wave1Pow = crisisDay(g);
    return done(
      g,
      c.name.ru +
        " окроплён кровью монстра! Волна 1/3: появился 1 портал-спаунер и Страж врат (сила " +
        wave1Pow +
        "). Страж идёт разрушить этот город!",
      c.name.en +
        " was anointed with monster blood! Wave 1/3: 1 portal spawner and the Rift Guardian (strength " +
        wave1Pow +
        ") appeared. The Guardian marches to destroy this city!",
      { kind: "veil" },
    );
  }
  if (action === "rift") {
    const s = siteAt(g, p);
    g.sites = g.sites.filter((o) => o !== s);
    const left = activeSpawners(g).length;
    if (left > 0) {
      return done(
        g,
        "Портал уничтожен! Осталось порталов в этой волне: " + left + ".",
        "Portal destroyed! Portals remaining in this wave: " + left + ".",
        { kind: "veil" },
      );
    }
    g.closed++;
    if (g.closed < MAX_WAVES) {
      const nextWave = g.closed + 1;
      spawnCrisisWave(g, nextWave);
      const bossPow = crisisDay(g) * (nextWave >= 3 ? 2 : 1);
      return done(
        g,
        "Волна " +
          g.closed +
          "/3 закрыта! Началась волна " +
          nextWave +
          "/3: открыто порталов — " +
          nextWave +
          ", вышел новый Страж врат (сила " +
          bossPow +
          ")!",
        "Wave " +
          g.closed +
          "/3 cleared! Wave " +
          nextWave +
          "/3 begins: " +
          nextWave +
          " portal spawners opened and a new Rift Guardian (strength " +
          bossPow +
          ") appeared!",
        { kind: "veil" },
      );
    }
    const wasChaos = ensureEpochState(g) === 3;
    const totalDay = worldDayTotal(g);
    g.stage = 0;
    g.finished = true;
    g.crisis = null;
    for (const e of g.enemies) {
      if (!e.preferKingdomCity) delete e.targetCityId;
      delete e.huntPartyId;
    }
    if (wasChaos) {
      ensureKingdomState(g);
      const leftDays = g.day;
      const openTears = activeTears(g).length;
      g.chaosTotalDay = null;
      g.epoch = 1;
      g.epochDays[1] = leftDays;
      g.hegemonId = null;
      g.hegemonName = null;
      g.victoryDay = leftDays;
      g.pendingEpochEvent = { type: "chaosSaved", day: leftDays, leftDays, totalDay, openTears };
      return done(
        g,
        "Все 3 волны Хаоса запечатаны! Обратный отсчёт остановлен — мир вернулся в Эпоху Королевств с дня " +
          leftDays +
          "." +
          (openTears
            ? " Осталось открытых Разрывов: " + openTears + " (их нужно закрыть вручную или дождаться схлопывания)."
            : ""),
        "All 3 Chaos waves sealed! The countdown halted — the world returns to the Age of Kingdoms from day " +
          leftDays +
          "." +
          (openTears
            ? " Open Tears remaining: " + openTears + " (close them manually or wait for them to expire)."
            : ""),
        { kind: "veil", epochEvent: g.pendingEpochEvent },
      );
    }
    g.epoch = 1;
    g.epochDays[1] = g.day;
    g.victoryDay = g.day;
    return done(
      g,
      "Все 3 волны закрыты! Рост Пелены в этом мире остановлен — наступила Эпоха Королевств.",
      "All 3 waves sealed! Veil growth in this world has stopped — the Age of Kingdoms begins.",
      { kind: "veil" },
    );
  }
  // Waygate ("exit")
  let s = ensureExit(g);
  if (distance(s, p) !== 0) {
    const res = direction(g, p, s);
    g.exitPing = { day: g.day, ru: res.ru, en: res.en };
    return res;
  }
  return jumpWorld(g, "auto", true);
}
export function largeCitiesPool(g) {
  const own = cities(g).filter((c) => (c.humans || 0) > 0);
  if (!own.length) return [];
  const sorted = own.slice().sort((a, b) => (b.humans || 0) - (a.humans || 0));
  const maxH = sorted[0].humans || 0;
  const topCount = Math.max(1, Math.ceil(sorted.length / 3));
  const pool = new Set([sorted[0]]);
  for (let i = 0; i < sorted.length; i++) {
    const c = sorted[i];
    const h = c.humans || 0;
    if (
      h >= maxH * 0.5 ||
      c.capital ||
      c.metropolis ||
      (i < topCount && h >= maxH * 0.25)
    ) {
      pool.add(c);
    }
  }
  return sorted.filter((c) => pool.has(c));
}
function pickLargeCity(g, pool) {
  if (!pool.length) return null;
  if (pool.length === 1) return pool[0];
  const weights = pool.map((c) => Math.max(1, Math.sqrt(c.humans || 1)));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = random(g) * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}
function classifyJumpUnits(g, activatorPartyId, activatorArmyId) {
  const units = [];
  const inArmy = new Set();
  const partyKind = (q) => {
    if (q.plane || blockingEnemy(g, q)) return "scatter";
    const st = siteAt(g, q);
    if (st?.type === "exit") return "gate";
    if (st?.type === "city" && !(st.factionId > 0)) return "city";
    return "scatter";
  };
  for (const a of playerArmies(g)) {
    const mems = armyParties(g, a);
    if (mems.length < 2) continue;
    for (const q of mems) inArmy.add(q.id);
    const kinds = mems.map(partyKind);
    const allGate = kinds.every((k) => k === "gate");
    const allCity = kinds.every((k) => k === "city");
    const isAct =
      activatorArmyId != null
        ? a.id === activatorArmyId
        : mems.some((q) => q.id === activatorPartyId);
    if (allGate) {
      units.push({ members: mems, army: a, kind: "gate", isActivator: isAct });
    } else if (allCity) {
      units.push({ members: mems, army: a, kind: "city", isActivator: isAct });
    } else {
      for (const q of mems) {
        units.push({
          members: [q],
          army: null,
          kind: "scatter",
          isActivator: q.id === activatorPartyId,
        });
      }
    }
  }
  for (const q of g.parties) {
    if (inArmy.has(q.id)) continue;
    units.push({
      members: [q],
      army: null,
      kind: partyKind(q),
      isActivator: activatorArmyId == null && q.id === activatorPartyId,
    });
  }
  return units;
}
export function jumpWorld(
  g,
  target = "auto",
  alreadySpent = false,
  fromCity = null,
  opts = null,
) {
  const viaCity = !!opts?.viaCity;
  const err = alreadySpent || fromCity ? null : can(g, "exit");
  if (err) return refusal(err);
  const actArmy = activeArmy(g);
  const p = actArmy ? armyParties(g, actArmy)[0] : party(g);
  const actor = alreadySpent || fromCity ? p : actionActor(g, "exit", 4) || p;
  const s = fromCity || siteAt(g, actor);
  if (!fromCity && s?.type !== "exit") return refusal("stage");
  const info = worldChoices(g);
  const curIdx = g.worldIndex ?? 0;
  let mode = "new",
    targetIdx = null;
  if (target === "new") {
    if (!info.canOpenNew) return refusal("stage");
    mode = "new";
  } else if (Number.isInteger(target)) {
    if (isWorldDestroyed(g, target)) return refusal("worldDestroyed");
    if (target === curIdx || !g.worldSnapshots?.[target]) return refusal("stage");
    mode = "loop";
    targetIdx = target;
  } else {
    if (info.canOpenNew) mode = "new";
    else {
      const others = info.worlds.filter((w) => !w.current && !w.destroyed);
      if (!others.length) return refusal("noOtherWorlds");
      const pos = others.findIndex((w) => w.index > curIdx);
      targetIdx = others[pos >= 0 ? pos : 0].index;
      mode = "loop";
    }
  }
  ensureDarkState(g);
  const perPartyCost = DARK_COSTS.cityWaygate.essence;
  const units = classifyJumpUnits(g, p?.id, actArmy?.id ?? null);
  const targetHasOwnCities =
    mode === "loop" &&
    (g.worldSnapshots?.[targetIdx]?.sites || []).some(
      (o) => o.type === "city" && !(o.factionId > 0) && (o.humans || 0) > 0,
    );
  const activatorUnit = units.find((u) => u.isActivator) || null;
  if (viaCity) {
    const minEssence =
      targetHasOwnCities && activatorUnit?.kind === "city"
        ? activatorUnit.members.length * perPartyCost
        : perPartyCost;
    if ((g.darkEssence || 0) < minEssence) return refusal("essence");
  }
  if (!alreadySpent) spend(actor, 4);
  if (g.tournament) g.tournament = null;
  g.worldSnapshots ??= [];
  g.worldSnapshots[curIdx] = snapshotCurrentWorld(g);
  g.worlds[curIdx] = {
    day: g.day,
    size: g.size,
    victoryDay: g.victoryDay ?? null,
    saved: !!g.finished,
    biome: g.biome ?? null,
    biomeRegion: g.biomeRegion ?? null,
  };
  g.forge.pile = [];
  g.forge.work = 0;
  delete g.dawn;
  delete g.exitPing;
  clearGroupBattle(g);

  const placeUnits = () => {
    // Temporarily park parties off-map so old coordinates never collide with ensureExit/freeLand.
    for (const q of g.parties) {
      q.plane = 0;
      q.x = -1;
      q.y = -1;
      q.blood = 0;
    }
    const gate = ensureExit(g);
    const largePool = largeCitiesPool(g);
    let availEss = g.darkEssence || 0;
    let essenceSpent = 0;
    let gateCount = 0,
      cityCount = 0,
      scatterCount = 0;

    // 1) Gate units arrive at the Waygate (both in saved and new worlds).
    for (const u of units) {
      if (u.kind !== "gate") continue;
      for (const q of u.members) {
        q.x = gate.x;
        q.y = gate.y;
        reveal(g, q);
        gateCount++;
      }
    }

    // 2) City units: activator first, then others; pay perPartyCost per member if target has large cities.
    const cityUnits = units
      .filter((u) => u.kind === "city")
      .sort((a, b) => (a.isActivator ? -1 : b.isActivator ? 1 : 0));
    if (largePool.length > 0) {
      for (const u of cityUnits) {
        const cost = u.members.length * perPartyCost;
        if (availEss >= cost) {
          availEss -= cost;
          essenceSpent += cost;
          const dest = pickLargeCity(g, largePool);
          for (const q of u.members) {
            q.x = dest.x;
            q.y = dest.y;
            reveal(g, q);
            cityCount++;
          }
        } else {
          for (const q of u.members) {
            Object.assign(q, freeLand(g));
            reveal(g, q);
            scatterCount++;
          }
        }
      }
    } else {
      // No own cities in target world (e.g., new world or all cities razed).
      if (viaCity) {
        const actCost = Math.min(availEss, perPartyCost);
        availEss -= actCost;
        essenceSpent += actCost;
      }
      for (const u of cityUnits) {
        for (const q of u.members) {
          Object.assign(q, freeLand(g));
          reveal(g, q);
          scatterCount++;
        }
      }
    }

    // 3) Field / foreign / blocked / Shadow World units scatter onto safe land.
    for (const u of units) {
      if (u.kind !== "scatter") continue;
      for (const q of u.members) {
        Object.assign(q, freeLand(g));
        reveal(g, q);
        scatterCount++;
      }
    }

    if (essenceSpent > 0) {
      g.darkEssence = Math.max(0, (g.darkEssence || 0) - essenceSpent);
    }
    pruneArmies(g);
    const landing =
      gateCount && !cityCount && !scatterCount
        ? "gate"
        : cityCount && !gateCount && !scatterCount
          ? "city"
          : scatterCount && !gateCount && !cityCount
            ? "random"
            : "mixed";
    const ruParts = [
      gateCount ? "у Врат: " + gateCount : "",
      cityCount ? "в крупных городах: " + cityCount : "",
      scatterCount ? "разбросаны: " + scatterCount : "",
    ].filter(Boolean);
    const enParts = [
      gateCount ? "at Waygate: " + gateCount : "",
      cityCount ? "in large towns: " + cityCount : "",
      scatterCount ? "scattered: " + scatterCount : "",
    ].filter(Boolean);
    const essRu = essenceSpent > 0 ? " · −" + essenceSpent + " Эсс." : "";
    const essEn = essenceSpent > 0 ? " · −" + essenceSpent + " Ess." : "";
    return {
      landing,
      landingCounts: { gate: gateCount, city: cityCount, scatter: scatterCount },
      essenceSpent,
      summaryRu: ruParts.join(", ") + essRu,
      summaryEn: enParts.join(", ") + essEn,
    };
  };

  if (mode === "loop") {
    g.gateRuleSeen = true;
    const snap = g.worldSnapshots[targetIdx];
    restoreWorldSnapshot(g, snap);
    const out = placeUnits();
    return done(
      g,
      "Отряды вернулись в Мир " +
        (targetIdx + 1) +
        " (день " +
        g.day +
        " · " +
        out.summaryRu +
        "). Предыдущий мир поставлен на паузу.",
      "Companies returned to World " +
        (targetIdx + 1) +
        " (day " +
        g.day +
        " · " +
        out.summaryEn +
        "). The previous world is paused until you return.",
      {
        jump: true,
        looped: true,
        landing: out.landing,
        landingCounts: out.landingCounts,
        essenceSpent: out.essenceSpent,
      },
    );
  }
  const used = new Set(savedWorldIndices(g));
  let newIdx = 0;
  while (used.has(newIdx)) newIdx++;
  g.militia = [];
  g.sites = [];
  g.roads = [];
  g.enemies = [];
  g.ghosts = [];
  g.closed = 0;
  g.stage = 0;
  g.finished = false;
  g.crisis = null;
  g.shadow = null;
  delete g.blockerPrev;
  g.reputation = 0;
  g.kingdoms = [];
  g.usedKingdomNames = [];
  g.paletteVersion = 2;
  g.armies = [];
  g.epoch = 0;
  g.epochDays = [0, null, null, null];
  g.hegemonId = null;
  g.hegemonName = null;
  g.coalitionTargetId = null;
  g.playerDominionDays = 0;
  g.playerDominionShown = false;
  g.chaosTotalDay = null;
  g.elapsedDays = 0;
  g.allWorldsDestroyed = false;
  delete g.victoryDay;
  delete g.scry;
  g.day = 0;
  const worldBase = Number.isInteger(g.worldSeed) ? g.worldSeed >>> 0 : (g.seed >>> 0);
  g.worldSeed = worldBase;
  g.seed = (worldBase ^ Math.imul((newIdx + 1) >>> 0, 0x9e3779b1)) >>> 0;
  g.size = roll(g, 50, 150);
  const unlocked = Math.min(5, Math.max(0, newIdx - 1));
  landscape(g, newIdx ? roll(g, unlocked ? 1 : 0, unlocked) : 0);
  g.jumps = Math.max(g.jumps + 1, newIdx);
  g.worldIndex = newIdx;
  const out = placeUnits();
  generateRuins(g);
  return done(
    g,
    "Отряды перешли в новый Мир " +
      worldNumber(g) +
      " (" +
      out.summaryRu +
      "). Предыдущий мир сохранён на паузе.",
    "All companies entered new World " +
      worldNumber(g) +
      " (" +
      out.summaryEn +
      "). The previous world was saved on pause.",
    {
      jump: true,
      landing: out.landing,
      landingCounts: out.landingCounts,
      essenceSpent: out.essenceSpent,
    },
  );
}
// Net changes per resource, independent of the expedition journal's retention limit.
function recordSupply(g, c, k, amount, kind, level) {
  if (!amount) return;
  const ledger = (c.ledger ??= {});
  const entries = (ledger[k] ??= []);
  entries.push({ day: g.day, amount, kind, level });
  if (entries.length > 12) entries.shift();
  if (k === "ore" && level === 1) c.smithyStart = entries.slice();
}
export function loadCargo(g, cityId, amounts) {
  const reason = can(g, "loadCargo");
  if (reason) return refusal(reason);
  const p = party(g), city = siteAt(g, p);
  if (city.id !== cityId) return refusal("city");
  const quantities = RES.map(k => amounts?.[k] ?? 0);
  if (quantities.some((n, i) => !Number.isSafeInteger(n) || n < 0 ||
      n > (city.resourseCurrent[RES[i]] || 0))) return refusal("resources");
  const total = quantities.reduce((a, n) => a + n, 0);
  if (!total) return refusal("empty");
  if (total + sum(p.res) > crew(g, p.id).length * 100) return refusal("capacity");
  quantities.forEach((n, i) => {
    if (!n) return;
    recordSupply(g, city, RES[i], -n, "load");
    city.resourseCurrent[RES[i]] -= n;
    p.res[RES[i]] += n;
  });
  spend(p, 3);
  return done(g, city.name.ru + " · Погружено " + total + " ед.", city.name.en + " · Loaded " + total + " units.");
}

export function act(g, key) {
  const err = can(g, key);
  if (err) return refusal(err);
  const army = activeArmy(g),
    members = army ? armyParties(g, army) : null,
    p = army ? members[0] : party(g),
    s = siteAt(g, p),
    team = crew(g, p.id),
    t = tile(g, p);
  if (army) {
    if (key === "gather") {
      let total = 0,
        count = 0;
      for (const q of members) {
        const tm = crew(g, q.id);
        if (
          q.fatigue > 23 ||
          q.move < 12 ||
          sum(q.res) + tm.length * 10 > tm.length * 100
        )
          continue;
        const n = tm.length * 10;
        spend(q, 12);
        q.res[RES[t]] += n;
        total += n;
        count++;
      }
      return done(
        g,
        armyName(army, "ru", g) +
          " (" +
          count +
          " отр.) · Собрано: " +
          NAMES.res[t][0].toLowerCase() +
          " × " +
          total +
          " · " +
          NAMES.terrain[t][0] +
          " (" +
          p.x +
          ", " +
          p.y +
          ").",
        armyName(army, "en", g) +
          " (" +
          count +
          " companies) · Gathered " +
          total +
          " " +
          NAMES.res[t][1].toLowerCase() +
          " · " +
          NAMES.terrain[t][1] +
          " (" +
          p.x +
          ", " +
          p.y +
          ").",
      );
    }
    if (key === "camp" || key === "recover") {
      const needy =
        key === "camp"
          ? members.filter(
              (q) => q.fatigue > 0 || crew(g, q.id).some(missingHp),
            )
          : members.filter((q) => q.fatigue > 0);
      const pool = key === "camp" && !needy.length ? members : needy;
      let count = 0,
        maxH = 0;
      for (const q of pool) {
        const h = key === "camp" ? 5 : Math.min(q.fatigue, q.move);
        if (h <= 0 || (key === "camp" && q.move < 5)) continue;
        q.acted = true;
        q.move -= h;
        q.fatigue = Math.max(0, q.fatigue - h);
        restore(g, q, h);
        count++;
        if (h > maxH) maxH = h;
      }
      if (isShadow(p)) {
        return done(
          g,
          armyName(army, "ru", g) +
            " (" +
            count +
            " отр.) · Снятие усталости (без лечения) · до " +
            maxH +
            " ч.",
          armyName(army, "en", g) +
            " (" +
            count +
            " companies) · Fatigue recovery (no healing) · up to " +
            maxH +
            " h.",
        );
      }
      return done(
        g,
        armyName(army, "ru", g) +
          " (" +
          count +
          " отр.) · Отдых и лечение · " +
          (key === "camp" ? "5" : "до " + maxH) +
          " ч.",
        armyName(army, "en", g) +
          " (" +
          count +
          " companies) · Rest and healing · " +
          (key === "camp" ? "5" : "up to " + maxH) +
          " h.",
        { kind: "heal" },
      );
    }
    if (key === "enterVeil") {
      ensureShadowState(g);
      let cleared = 0;
      for (const q of members) {
        spend(q, 2);
        q.plane = 1;
        cleared += cleanseStep(g, q).cleared;
      }
      return done(
        g,
        armyName(army, "ru", g) +
          " (" +
          members.length +
          " отр.) шагнула в Разрыв — в мир за Пеленой!" +
          (cleared > 0 ? " Очищено силы Пелены: " + cleared + "." : ""),
        armyName(army, "en", g) +
          " (" +
          members.length +
          " companies) stepped through the Tear into the Shadow World!" +
          (cleared > 0 ? " Cleansed Veil strength: " + cleared + "." : ""),
        { kind: "veil", planeSwitch: true },
      );
    }
    if (key === "leaveVeil") {
      let banked = 0,
        firstMagicUnlock = false,
        firstPathChoice = false;
      for (const q of members) {
        spend(q, 2);
        const alive = !isSouls(g, q);
        if (alive) {
          const b = q.veilLoot || 0;
          if (b > 0) {
            ensureDarkState(g);
            const wasUnlocked = !!g.magicUnlocked;
            g.darkEssence = (g.darkEssence || 0) + b;
            q.veilLoot = 0;
            g.magicUnlocked = true;
            if (!wasUnlocked) firstMagicUnlock = true;
            if (!g.pathChoiceSeen) firstPathChoice = true;
            banked += b;
          }
        } else {
          wipeShadowLoot(g, q);
        }
        q.plane = 0;
      }
      reveal(g, p);
      const foe = members.map((q) => blockingEnemy(g, q)).find(Boolean);
      return done(
        g,
        armyName(army, "ru", g) +
          " (" +
          members.length +
          " отр.) вышла из Пелены обратно в мир." +
          (banked > 0 ? " Добыто Тёмной Эссенции: +" + banked + "." : "") +
          (foe ? " Столкновение с врагом силы " + foe.level + "!" : ""),
        armyName(army, "en", g) +
          " (" +
          members.length +
          " companies) emerged from the Shadow World back to the surface." +
          (banked > 0 ? " Banked Dark Essence: +" + banked + "." : "") +
          (foe ? " Encounter with enemy strength " + foe.level + "!" : ""),
        {
          kind: foe ? "contact" : "veil",
          planeSwitch: true,
          banked,
          firstMagicUnlock,
          firstPathChoice,
        },
      );
    }
    if (key === "deliver") {
      const totals = bag();
      let count = 0;
      for (const q of members) {
        if (!sum(q.res) || q.fatigue > 23 || q.move < 3) continue;
        for (const k of RES) {
          if (!q.res[k]) continue;
          recordSupply(g, s, k, q.res[k], "delivery");
          s.resourseCurrent[k] += q.res[k];
          totals[k] += q.res[k];
          q.res[k] = 0;
        }
        spend(q, 3);
        count++;
      }
      const items = RES.filter((k) => totals[k]).map((k) => [
        RES.indexOf(k),
        totals[k],
      ]);
      const manifest = (i) =>
        items.map(([ix, n]) => NAMES.res[ix][i] + ": " + n).join(", ");
      return done(
        g,
        s.name.ru +
          " · Доставлено (" +
          count +
          " отр.) · " +
          manifest(0) +
          ".",
        "Delivered to " +
          s.name.en +
          " (" +
          count +
          " companies) · " +
          manifest(1) +
          ".",
        { deliveredKeys: RES.filter((k) => totals[k]) },
      );
    }
  }
  switch (key) {
    case "gather": {
      const n = team.length * 10;
      spend(p, 12);
      p.res[RES[t]] += n;
      return done(
        g,
        "Собрано: " +
          NAMES.res[t][0].toLowerCase() +
          " × " +
          n +
          " · " +
          NAMES.terrain[t][0] +
          " (" +
          p.x +
          ", " +
          p.y +
          ").",
        "Gathered " +
          n +
          " " +
          NAMES.res[t][1].toLowerCase() +
          " · " +
          NAMES.terrain[t][1] +
          " (" +
          p.x +
          ", " +
          p.y +
          ").",
      );
    }
    case "camp":
    case "recover": {
      const h = key === "camp" ? 5 : Math.min(p.fatigue, p.move);
      p.acted = true;
      p.move -= h;
      p.fatigue = Math.max(0, p.fatigue - h);
      restore(g, p, h);
      if (isShadow(p)) {
        return done(
          g,
          partyName(p, "ru") + " · Снятие усталости (без лечения) · " + h + " ч.",
          partyName(p, "en") + " · Fatigue recovery (no healing) · " + h + " h.",
        );
      }
      return done(
        g,
        partyName(p,"ru")+" · Отдых и лечение · " + h + " ч.",
        partyName(p,"en")+" · Rest and healing · " + h + " h.",
        {kind:"heal"},
      );
    }
    case "enterVeil": {
      spend(p, 2);
      p.plane = 1;
      leaveArmy(g, p.id, true);
      ensureShadowState(g);
      const stepRes = cleanseStep(g, p);
      return done(
        g,
        partyName(p, "ru") +
          " шагнул в Разрыв — в мир за Пеленой!" +
          (stepRes.cleared > 0
            ? " Очищено силы Пелены: " + stepRes.cleared + "."
            : ""),
        partyName(p, "en") +
          " stepped through the Tear into the Shadow World!" +
          (stepRes.cleared > 0
            ? " Cleansed Veil strength: " + stepRes.cleared + "."
            : ""),
        { kind: "veil", planeSwitch: true },
      );
    }
    case "leaveVeil": {
      spend(p, 2);
      const alive = !isSouls(g, p);
      let banked = 0;
      let firstMagicUnlock = false;
      let firstPathChoice = false;
      if (alive) {
        banked = p.veilLoot || 0;
        if (banked > 0) {
          ensureDarkState(g);
          const wasUnlocked = !!g.magicUnlocked;
          g.darkEssence = (g.darkEssence || 0) + banked;
          p.veilLoot = 0;
          g.magicUnlocked = true;
          if (!wasUnlocked) firstMagicUnlock = true;
          if (!g.pathChoiceSeen) firstPathChoice = true;
        }
      } else {
        wipeShadowLoot(g, p);
      }
      p.plane = 0;
      leaveArmy(g, p.id, true);
      reveal(g, p);
      syncCityDefense(g, { dissolve: false, rollFn: roll });
      const foe = blockingEnemy(g, p);
      return done(
        g,
        partyName(p, "ru") +
          " вышел из Пелены обратно в мир." +
          (banked > 0 ? " Добыто Тёмной Эссенции: +" + banked + "." : "") +
          (foe ? " Столкновение с врагом силы " + foe.level + "!" : ""),
        partyName(p, "en") +
          " emerged from the Shadow World back to the surface." +
          (banked > 0 ? " Banked Dark Essence: +" + banked + "." : "") +
          (foe ? " Encounter with enemy strength " + foe.level + "!" : ""),
        {
          kind: foe ? "contact" : "veil",
          planeSwitch: true,
          banked,
          firstMagicUnlock,
          firstPathChoice,
        },
      );
    }
    case "consecrate": {
      spend(p, 24);
      const res = consecrateArea(g, p);
      const allCleared = res.cleared > 0 && veilTotal(g) === 0;
      return done(
        g,
        partyName(p, "ru") +
          " провёл Освящение (" +
          res.dirtyCleared +
          " из " +
          res.tiles +
          " кл., очищено силы " +
          res.cleared +
          ")." +
          (res.spawned
            ? " Пелена откликнулась: в Изнанке порождён монстр силы " +
              res.spawned.level +
              "."
            : allCleared
              ? " Вся Пелена мира очищена — новый монстр не появился."
              : ""),
        partyName(p, "en") +
          " performed Consecration (" +
          res.dirtyCleared +
          " of " +
          res.tiles +
          " tiles, cleared " +
          res.cleared +
          " Veil)." +
          (res.spawned
            ? " The Veil retaliated: spawned a Shadow monster of strength " +
              res.spawned.level +
              "."
            : allCleared
              ? " All Veil in this world is cleared — no monster spawned."
              : ""),
        { kind: "veil" },
      );
    }
    case "destroyTear": {
      const worker = actionActor(g, "destroyTear", 4) || p;
      spend(worker, 4);
      g.sites = g.sites.filter((o) => o !== s);
      return done(
        g,
        "Разрыв Пелены мгновенно разрушен святым оружием!",
        "The Veil Tear was instantly destroyed by a Sacred weapon!",
        { kind: "veil" },
      );
    }
    case "closeTear": {
      const worker = actionActor(g, "closeTear", 4) || p;
      spend(worker, 4);
      s.ttl = 3;
      return done(
        g,
        "Портал Разрыва запечатывается силой крови Пелены — он схлопнется через 3 хода.",
        "The Tear is being sealed by Veil blood — it will collapse in 3 turns.",
        { kind: "veil" },
      );
    }
    case "build": {
      const worker = actionActor(g, "build") || p;
      return build(g, worker);
    }
    case "restoreRuins": {
      const worker = actionActor(g, "restoreRuins") || p;
      return restoreRuins(g, worker);
    }
    case "tower": {
      const pool = members || [p];
      const worker = actionActor(g, "tower", TOWER_HOURS[0]) || p;
      takeFromPool(pool, TOWER_COST[0]);
      spend(worker, TOWER_HOURS[0]);
      const tSite = { id: g.nextSite++, type: "tower", level: 1, x: p.x, y: p.y };
      g.sites.push(tSite);
      const r = towerVision(g, tSite);
      reveal(g, tSite, r);
      return done(
        g,
        "Построена дозорная башня I (обзор " + r + ").",
        "Built Watchtower I (vision " + r + ").",
      );
    }
    case "upgradeTower": {
      const pool = members || [p];
      const stock = members ? constructionStock(g) : p.res;
      const plan = towerDepositPlan({ res: stock }, s);
      const worker = actionActor(g, "upgradeTower", plan.hours) || p;
      if (!s.paid) s.paid = { stones: 0, wood: 0, gems: 0 };
      const items = [];
      takeFromPool(pool, plan.give);
      for (const [k, amt] of Object.entries(plan.give)) {
        if (!amt) continue;
        s.paid[k] = (s.paid[k] || 0) + amt;
        items.push([RES.indexOf(k), amt]);
      }
      spend(worker, plan.hours);
      const manifest = (i) =>
        items.map(([ix, n]) => NAMES.res[ix][i] + " × " + n).join(", ");
      if (plan.willFinish) {
        s.level = 2;
        delete s.paid;
        const r = towerVision(g, s);
        reveal(g, s, r);
        return done(
          g,
          "Дозорная башня улучшена до II уровня (обзор " + r + ").",
          "Upgraded to Watchtower II (vision " + r + ").",
        );
      }
      const remList = (i) =>
        Object.entries(towerRemaining(s))
          .filter(([, n]) => n > 0)
          .map(([k, n]) => NAMES.res[RES.indexOf(k)][i] + " " + n)
          .join(", ");
      return done(
        g,
        "Внесено в башню II: " + manifest(0) + ". Осталось: " + remList(0) + ".",
        "Delivered to Watchtower II: " + manifest(1) + ". Remaining: " + remList(1) + ".",
      );
    }
    case "pave": {
      const pool = members || [p];
      const worker = actionActor(g, "pave", PAVE_HOURS) || p;
      const stones = roadCost(g, p);
      takeFromPool(pool, { stones });
      spend(worker, PAVE_HOURS);
      if (!Array.isArray(g.roads)) g.roads = [];
      g.roads.push(idx(p.x, p.y, g));
      return done(
        g,
        "Дорога проложена (" + stones + " камня). Переход через клетку ускорен.",
        "Road paved (" + stones + " stone). Travel across this tile is faster.",
      );
    }
    case "deliver": {
      const items = RES.filter((k) => p.res[k]).map((k) => [
        RES.indexOf(k),
        p.res[k],
      ]);
      const manifest = (i) =>
        items.map(([idx, n]) => NAMES.res[idx][i] + ": " + n).join(", ");
      for (const k of RES) {
        recordSupply(g, s, k, p.res[k], "delivery");
        s.resourseCurrent[k] += p.res[k];
        p.res[k] = 0;
      }
      spend(p, 3);
      return done(
        g,
        s.name.ru + " · Доставлено · " + manifest(0) + ".",
        "Delivered to " + s.name.en + " · " + manifest(1) + ".",
      );
    }
    case "trade": {
      s.policy ??= cityPolicy(s);
      const traders = army ? armyTradePool(g, army) : [p];
      let earned = 0,
        sold = 0;
      for (const q of traders) {
        for (const k of RES) {
          const qty = q.res[k] || 0;
          if (!qty) continue;
          const rate = s.policy[k] >= 2 || (s.resourseCurrent[k] || 0) < 20 ? 2 : 1;
          earned += qty * rate;
          sold += qty;
          s.resourseCurrent[k] = (s.resourseCurrent[k] || 0) + qty;
          q.res[k] = 0;
        }
        spend(q, 3);
      }
      g.gold += earned;
      const fk = kingdomById(g, s.factionId);
      const countTagRu = army && traders.length > 1 ? " (" + traders.length + " отр.)" : "";
      const countTagEn = army && traders.length > 1 ? " (" + traders.length + " companies)" : "";
      return done(
        g,
        "Торговля в " +
          s.name.ru +
          (fk ? " (" + fk.name.ru + ")" : "") +
          countTagRu +
          " · Продано " +
          sold +
          " ед. за " +
          earned +
          " золота.",
        "Traded in " +
          s.name.en +
          (fk ? " (" + fk.name.en + ")" : "") +
          countTagEn +
          " · Sold " +
          sold +
          " units for " +
          earned +
          " gold.",
      );
    }
    case "assault": {
      return assaultCity(g, p, hostileCityNear(g, p));
    }
    case "recruit": {
      const cost = recruitmentCost(g.heroes, p.id);
      s.humans = Math.max(0, s.humans - cost.people);
      spend(p, cost.hours);
      addHero(g, p);
      fillRanks(g, p.id);
      return done(
        g,
        "Новый герой присоединился к отряду (−" + cost.people + " жит.).",
        "A new hero joined the company (−" + cost.people + " pop).",
      );
    }
    case "capital":
      return toggleCityCapital(g, s.id);
    case "hub":
      return toggleCityHub(g, s.id);
    case "scry":
    case "seal":
    case "offer":
    case "rift": {
      const worker = actionActor(g, key, key === "scry" ? 2 : 4) || p;
      return magic(g, worker, key);
    }
    case "exit": {
      const worker = actionActor(g, "exit", 4) || p;
      return magic(g, worker, key);
    }
    case "end":
      return endDay(g);
    default:
      return refusal("stage");
  }
}
export const townLevel = (c) => sum(c.resourseLevel);
export const townStage = (c) => {
  const lv = townLevel(c);
  return lv >= 500 ? 5 : lv >= 200 ? 4 : lv >= 100 ? 3 : lv >= 50 ? 2 : lv >= 10 ? 1 : 0;
};
export const metropolisRadius = (c) =>
  c?.metropolis && townLevel(c) >= METROPOLIS_MIN_LEVEL
    ? Math.min(METROPOLIS_MAX_RADIUS, Math.floor(townLevel(c) / 100))
    : 0;
export function metropolisFactors(g, c, occupiedCityTiles = null) {
  const r = metropolisRadius(c);
  const factors = bag();
  if (!c || r <= 0) {
    if (c && valid(c.x, c.y, g)) {
      factors[RES[tile(g, c)]] = g.rich[idx(c.x, c.y, g)] || 0;
    }
    return { radius: 0, factors, tileCount: c ? 1 : 0 };
  }
  const cityTiles = occupiedCityTiles || new Set(allCities(g).map((o) => idx(o.x, o.y, g)));
  const ownKey = idx(c.x, c.y, g);
  let tileCount = 0;
  const minY = Math.max(1, c.y - r),
    maxY = Math.min(g.size, c.y + r);
  const minX = Math.max(1, c.x - r),
    maxX = Math.min(g.size, c.x + r);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (Math.abs(x - c.x) + Math.abs(y - c.y) > r) continue;
      const k = idx(x, y, g);
      if (k !== ownKey && cityTiles.has(k)) continue;
      factors[RES[g.terrain[k]]] += g.rich[k] || 0;
      tileCount++;
    }
  }
  return { radius: r, factors, tileCount };
}
export function toggleCityCapital(g, cityId) {
  if (!g || g.battle) return refusal("active");
  const s = cities(g).find((c) => c.id === Number(cityId));
  if (!s) return refusal("city");
  if (s.hub) return refusal("incompatible");
  const next = !s.capital;
  for (const c of cities(g)) {
    c.capital = false;
    if (c.blockerActive) c.blockerActive = false;
  }
  delete g.blockerPrev;
  s.capital = next;
  const firstRedirect = next && !g.redirectTipSeen;
  if (firstRedirect) g.redirectTipSeen = true;
  return done(
    g,
    next
      ? "Ресурсы перенаправлены в " + s.name.ru + "."
      : "Перенаправление ресурсов отключено.",
    next
      ? "Supplies redirected to " + s.name.en + "."
      : "Supply redirection disabled.",
    { kind: "build", firstRedirect },
  );
}
export function toggleCityHub(g, cityId) {
  if (!g || g.battle) return refusal("active");
  const s = cities(g).find((c) => c.id === Number(cityId));
  if (!s) return refusal("city");
  if (s.capital) return refusal("incompatible");
  if (s.blockerActive) {
    s.blockerActive = false;
    delete g.blockerPrev;
  }
  s.hub = !s.hub;
  return done(
    g,
    s.hub
      ? s.name.ru + " стало складом ресурсов."
      : s.name.ru + " снова развивается.",
    s.hub
      ? s.name.en + " designated as a resource hub."
      : s.name.en + " upgrades resumed.",
  );
}
export function toggleCityMetropolis(g, cityId) {
  if (!g || g.battle) return refusal("active");
  const s = cities(g).find((c) => c.id === Number(cityId));
  if (!s) return refusal("city");
  const next = !s.metropolis;
  if (next && townLevel(s) < METROPOLIS_MIN_LEVEL)
    return refusal("metropolisLevel");
  for (const c of cities(g)) c.metropolis = false;
  s.metropolis = next;
  const r = metropolisRadius(s);
  return done(
    g,
    next
      ? s.name.ru + " провозглашено Столицей (радиус сбора " + r + " кл.)."
      : "Статус Столицы снят с " + s.name.ru + ".",
    next
      ? s.name.en + " proclaimed Capital (harvest radius " + r + " tiles)."
      : "Capital status removed from " + s.name.en + ".",
    { kind: "build" },
  );
}
export function blockerNetworkState(g, city) {
  const all = cities(g).filter((c) => c.humans > 0);
  if (!city || !all.includes(city)) {
    return { connected: false, reached: 0, total: all.length, missing: all };
  }
  if (all.length <= 1) {
    return { connected: true, reached: all.length, total: all.length, missing: [] };
  }
  const visited = new Set([city.id]);
  const queue = [city];
  while (queue.length) {
    const cur = queue.shift();
    for (const nb of roadLinks(g, cur, all)) {
      if (!visited.has(nb.id)) {
        visited.add(nb.id);
        queue.push(nb);
      }
    }
  }
  const missing = all.filter((c) => !visited.has(c.id));
  return {
    connected: missing.length === 0,
    reached: visited.size,
    total: all.length,
    missing,
  };
}
export function blockerState(g, city) {
  const level = Math.max(0, city?.blockerLevel || 0);
  const progress = Math.max(0, city?.blockerProgress || 0);
  const need = level + 1;
  const active = !!city?.blockerActive;
  const radius = level > 0 ? BORDER_RANGE + level : 0;
  const epochOk = (g?.epoch ?? 0) >= 1 || !!g?.finished;
  const net = city ? blockerNetworkState(g, city) : { connected: false, reached: 0, total: 0, missing: [] };
  const besieged = city ? isCityBesieged(g, city) : false;
  return { level, progress, need, active, radius, epochOk, net, besieged };
}
function pauseBlockerCity(g, city) {
  if (!city) return;
  city.blockerActive = false;
  city.capital = false;
  const prev = g.blockerPrev;
  if (prev) {
    const towns = cities(g).filter((c) => c.humans > 0);
    if (prev.hubId) {
      const h = towns.find((c) => c.id === prev.hubId);
      if (h && !h.capital && !h.blockerActive) h.hub = true;
    }
    if (prev.capitalId) {
      const cap = towns.find((c) => c.id === prev.capitalId);
      if (cap && !cap.hub && !cap.blockerActive) {
        for (const c of towns) c.capital = false;
        cap.capital = true;
      }
    }
    delete g.blockerPrev;
  }
}
export function toggleCityBlocker(g, cityId) {
  if (!g || g.battle) return refusal("active");
  if (!((g.epoch ?? 0) >= 1 || g.finished)) return refusal("blockerEpoch");
  const s = cities(g).find((c) => c.id === Number(cityId) && c.humans > 0);
  if (!s) return refusal("city");
  if (s.blockerActive) {
    pauseBlockerCity(g, s);
    return done(
      g,
      "Строительство Блокиратора в «" + s.name.ru + "» поставлено на паузу.",
      'Blocker construction in "' + s.name.en + '" paused.',
      { kind: "build" },
    );
  }
  if (isCityBesieged(g, s)) return refusal("blockerBesieged");
  const net = blockerNetworkState(g, s);
  if (!net.connected) return refusal("blockerNetwork");
  const towns = cities(g);
  const hadActiveBlocker = towns.some((c) => c.blockerActive);
  if (!hadActiveBlocker) {
    const prevCap = towns.find((c) => c.capital && !c.blockerActive);
    const prevCapitalId = prevCap ? prevCap.id : null;
    const prevHubId = s.hub ? s.id : null;
    if (prevCapitalId || prevHubId) {
      g.blockerPrev = { capitalId: prevCapitalId, hubId: prevHubId };
    } else {
      delete g.blockerPrev;
    }
  } else if (s.hub && g.blockerPrev && !g.blockerPrev.hubId) {
    g.blockerPrev.hubId = s.id;
  }
  for (const c of towns) {
    c.blockerActive = false;
    c.capital = false;
  }
  s.hub = false;
  s.capital = true;
  s.blockerActive = true;
  s.blockerLevel ??= 0;
  s.blockerProgress ??= 0;
  return done(
    g,
    "Блокиратор в «" + s.name.ru + "» запущен! Все ресурсы сети направляются сюда и сгорают в прогресс (+1 дн./ход).",
    'Blocker started in "' + s.name.en + '"! All network supplies divert here and burn into progress (+1/day).',
    { kind: "build" },
  );
}
export function damageCityBlocker(g, city) {
  if (!city || city.factionId > 0) return false;
  const lv = city.blockerLevel || 0;
  if (lv <= 0) return false;
  city.blockerLevel = Math.max(0, lv - 1);
  note(
    g,
    "Осада повредила Блокиратор в «" +
      city.name.ru +
      "»: уровень снижен до " +
      city.blockerLevel +
      (city.blockerLevel > 0 ? " (радиус " + (BORDER_RANGE + city.blockerLevel) + " кл.)." : "."),
    'Siege damaged the Blocker in "' +
      city.name.en +
      '": level dropped to ' +
      city.blockerLevel +
      (city.blockerLevel > 0 ? " (radius " + (BORDER_RANGE + city.blockerLevel) + " tiles)." : "."),
    "siege",
  );
  return true;
}
export function remoteRecruitCost(g, city) {
  const gold = Math.max(1, (g?.heroes?.length || 0)) * 1000;
  const res = Object.fromEntries(
    RES.map((k) => [k, Math.floor((city?.resourseCurrent?.[k] || 0) * 0.1)]),
  );
  return { gold, res, people: 1 };
}
export function canRemoteRecruit(g, cityId) {
  if (!g || g.battle) return "active";
  const s = cities(g).find((c) => c.id === Number(cityId));
  if (!s) return "city";
  if (isCityBesieged(g, s)) return "besieged";
  if (s.humans < 10) return "recruitMinPop";
  const cost = remoteRecruitCost(g, s);
  if ((g.gold || 0) < cost.gold) return "gold";
  return null;
}
export function remoteRecruit(g, cityId) {
  const err = canRemoteRecruit(g, cityId);
  if (err) return refusal(err);
  const s = cities(g).find((c) => c.id === Number(cityId));
  const cost = remoteRecruitCost(g, s);
  g.gold -= cost.gold;
  for (const k of RES) {
    if (cost.res[k] > 0) {
      s.resourseCurrent[k] = Math.max(0, s.resourseCurrent[k] - cost.res[k]);
      recordSupply(g, s, k, -cost.res[k], "recruit");
    }
  }
  s.humans = Math.max(1, s.humans - cost.people);
  const np = newParty(g, { x: s.x, y: s.y });
  addHero(g, np, { groupId: 1, partyPosition: 1 });
  reveal(g, np);
  g.selected = np.id;
  g.selectedArmy = null;
  return done(
    g,
    s.name.ru +
      " · Нанят новый рекрут (" +
      partyName(np, "ru") +
      ") · −" +
      cost.gold +
      " золота, −10% запасов, −1 жит.",
    s.name.en +
      " · Recruited a new hero (" +
      partyName(np, "en") +
      ") · −" +
      cost.gold +
      " gold, −10% stockpiles, −1 pop.",
    { partyId: np.id },
  );
}
export function setCityRoute(g, cityId, resource, targets) {
  if (!g || g.battle) return refusal("active");
  const s = cities(g).find((c) => c.id === Number(cityId));
  if (!s) return refusal("city");
  if (!resource || !Array.isArray(targets) || !targets.length) {
    delete s.route;
    return done(
      g,
      s.name.ru + " · Маршрут поставок удалён.",
      s.name.en + " · Supply route removed.",
    );
  }
  if (!RES.includes(resource)) return refusal("stage");
  const ownIds = new Set(cities(g).filter((c) => c.id !== s.id).map((c) => c.id));
  const clean = [...new Set(targets.map(Number).filter((id) => ownIds.has(id)))];
  if (!clean.length) {
    delete s.route;
    return done(
      g,
      s.name.ru + " · Маршрут поставок удалён.",
      s.name.en + " · Supply route removed.",
    );
  }
  s.route = { resource, targets: clean };
  const rName = NAMES.res[RES.indexOf(resource)];
  return done(
    g,
    s.name.ru + " · Маршрут: " + rName[0] + " → " + clean.length + " пос.",
    s.name.en + " · Route: " + rName[1] + " → " + clean.length + " town(s).",
  );
}
export function goldUpgradeCost(city, key) {
  const lv = city?.resourseLevel?.[key] || 0;
  return (lv + 1) * 1000;
}
export function upgradeCityWithGold(g, cityId, key) {
  if (!g || g.battle) return refusal("active");
  if (!RES.includes(key)) return refusal("stage");
  const s = cities(g).find((c) => c.id === Number(cityId));
  if (!s) return refusal("city");
  if (key === "ore" && (s.resourseLevel?.ore || 0) >= 100000)
    return refusal("stage");
  const cost = goldUpgradeCost(s, key);
  if (g.gold < cost) return refusal("gold");
  g.gold -= cost;
  s.policy ??= cityPolicy(s);
  s.resourseLevel[key] = (s.resourseLevel[key] || 0) + 1;
  s.resourseNeed[key] = (s.resourseLevel[key] + 1) * 100 * s.policy[key];
  grantGovernorsCityXp(g, s, townLevel(s));
  revealHumanSeen(g);
  const idxRes = RES.indexOf(key);
  const n = NAMES.facilities[idxRes];
  return done(
    g,
    s.name.ru + " · " + n[0] + " " + s.resourseLevel[key] + " · −" + cost + " золота.",
    s.name.en + " · " + n[1] + " " + s.resourseLevel[key] + " · −" + cost + " gold.",
    { kind: "build", city: s, key, level: s.resourseLevel[key], cost },
  );
}
const raidValue = c => Math.max(50, townLevel(c) * 20);
export function favorGoldPerPoint(g, k) {
  const pop = k ? factionPop(g, k.id) : 0;
  const raw = 15 + 2 * Math.sqrt(Math.max(0, pop));
  return Math.max(20, Math.round(raw / 5) * 5);
}
export const peaceCost = (g, k) =>
  Math.max(0, -(k?.favor || 0)) * favorGoldPerPoint(g, k);
function changeFavor(k, amount) {
  if (k) k.favor = (k.favor || 0) + amount;
}

// One issuer per target. The nearest threatened town sets the base price.
// Recompute from the live world so dead or departed targets cannot be cashed twice.
export function monsterOrders(g, enemies = g.enemies) {
  if (!g.kingdoms?.length) return [];
  const realms = new Map(
    g.kingdoms
      .filter((k) => !isHegemon(g, k.id))
      .map((k) => [
        k.id,
        {
          kingdom: k,
          towns: [],
          strongest: 0,
          budget: 0,
        },
      ]),
  );
  for (const c of g.sites) {
    const info = realms.get(c.factionId);
    if (!info || c.type !== "city" || c.humans <= 0) continue;
    info.towns.push(c);
    info.budget += raidValue(c) + c.humans;
  }
  for (const a of g.armies || []) {
    const info = realms.get(a.factionId);
    if (info) info.strongest = Math.max(info.strongest, a.level);
  }
  const orders = [];
  for (const e of enemies) {
    if (!e || e.plane || e.gone || e.level <= 0) continue;
    let nearest = 9, city, issuer;
    for (const realm of realms.values()) {
      for (const c of realm.towns) {
        const d = distance(c, e);
        if (d < nearest) { nearest = d; city = c; issuer = realm; }
      }
    }
    if (!issuer) continue;
    const { kingdom, strongest, budget } = issuer;
    const gap = Math.max(0, e.level - strongest);
    const reward = Math.min(budget, raidValue(city) + 25 + 2 * e.level + 12 * gap);
    orders.push({ enemy: e, kingdom, city, reward, range: distance(party(g), e) });
  }
  return orders;
}

export function playerVictory(g, enemy, level = enemy.level) {
  if (enemy.factionId > 0) {
    changeFavor(kingdomById(g, enemy.factionId), -10);
    return 0;
  }
  // Settle the target and its order together, only on the final victory.
  const index = g.enemies.findIndex(e => e.id === enemy.id && !!e.plane === !!enemy.plane);
  if (index < 0) return 0;
  const [defeated] = g.enemies.splice(index, 1);
  const monsterDrop =
    (g.reputation || 0) > 0
      ? Math.min(g.reputation, Math.floor(Math.max(0, level || 0) / 100))
      : 0;
  if (monsterDrop > 0) {
    g.reputation -= monsterDrop;
    note(
      g,
      "Победа над монстрами (" +
        level +
        ") снизила недоверие мира на " +
        monsterDrop +
        "% (теперь " +
        (g.reputation > 0 ? "+" + g.reputation : g.reputation) +
        "%).",
      "Slaying monsters (" +
        level +
        ") reduced world distrust by " +
        monsterDrop +
        "% (now " +
        (g.reputation > 0 ? "+" + g.reputation : g.reputation) +
        "%).",
      "build",
    );
  }
  const [order] = monsterOrders(g, [{ ...defeated, level }]);
  guardianFell(g, defeated);
  if (!order) return 0;
  const { kingdom, reward } = order;
  const increase = 20;
  changeFavor(kingdom, increase);
  g.gold += reward;
  note(g, kingdom.name.ru + " · Приказ выполнен. +" + reward + " золота, репутация +" + increase + "%.",
    kingdom.name.en + " · Order completed. +" + reward + " gold, standing +" + increase + "%.", "build");
  return reward;
}

export function declareWarOn(g, kingdomId) {
  const k = kingdomById(g, Number(kingdomId));
  if (!k) return refusal("stage");
  k.manualWar = true;
  setWar(g, 0, k.id, true);
  // Declaring war wipes any positive standing and applies -30% war guilt.
  const prevFavor = k.favor || 0;
  k.favor = Math.min(0, prevFavor) - 30;
  const favorLost = prevFavor - k.favor;
  // Breaking peace while in green Sanctity immediately strips 50% of the green bar.
  let sanctityLost = 0;
  if ((g.reputation || 0) < 0) {
    const prev = g.reputation;
    g.reputation = Math.min(0, prev + 50);
    sanctityLost = g.reputation - prev;
    if (g.reputation >= 0 && g.forge?.autoSacred) g.forge.autoSacred = false;
  }
  // Push any surface company standing inside this kingdom's city outside the gates
  for (const q of g.parties) {
    if (q.plane) continue;
    const s = siteAt(g, q);
    if (s?.type === "city" && s.factionId === k.id) {
      const exitSpot = STEPS.map(([dx, dy]) => ({ x: q.x + dx, y: q.y + dy })).find(
        (pt) =>
          valid(pt.x, pt.y, g) &&
          tile(g, pt) !== 5 &&
          !hostileCityAt(g, pt) &&
          !enemyAt(g, pt) &&
          !hostileArmyAt(g, pt),
      );
      if (exitSpot) {
        q.x = exitSpot.x;
        q.y = exitSpot.y;
        reveal(g, q);
      }
    }
  }
  syncCityDefense(g, { dissolve: false, rollFn: roll });
  return done(
    g,
    "Вы объявили войну державе «" +
      kingdomTitle(g, k, "ru") +
      "»! Репутация −" +
      favorLost +
      "% (сейчас " +
      k.favor +
      "%)." +
      (sanctityLost ? " Святость снижена на " + sanctityLost + "%." : ""),
    'You declared war on "' +
      kingdomTitle(g, k, "en") +
      '"! Standing −' +
      favorLost +
      "% (now " +
      k.favor +
      "%)." +
      (sanctityLost ? " Sanctity reduced by " + sanctityLost + "%." : ""),
    { kind: "siege" },
  );
}
export function proposePeace(g, kingdomId) {
  const k = kingdomById(g, Number(kingdomId));
  if (!k || !isAtWar(g, k.id, 0)) return refusal("stage");
  if (unfinishedBattle(g)) return refusal("active");
  if (isHegemon(g, k.id)) {
    return {
      ok: false,
      rejected: true,
      ru:
        "Мир отвергнут! Гегемон «" +
        kingdomTitle(g, k, "ru") +
        "» не приемлет мира — Империя стремится к полному господству над миром.",
      en:
        'Peace rejected! The Hegemon "' +
        kingdomTitle(g, k, "en") +
        '" refuses all peace — the Empire demands absolute dominion over the world.',
    };
  }
  if (g.coalitionTargetId === 0 && factionPop(g, k.id) >= 1500) {
    return {
      ok: false,
      rejected: true,
      ru:
        "Мир отвергнут! Держава «" +
        kingdomTitle(g, k, "ru") +
        "» состоит в Коалиции против вашей империи. Снизьте долю своих городов ниже 40%.",
      en:
        'Peace rejected! "' +
        kingdomTitle(g, k, "en") +
        '" is part of the Coalition against your empire. Reduce your share of towns below 40%.',
    };
  }
  if ((g.reputation || 0) >= 100) {
    return {
      ok: false,
      rejected: true,
      ru:
        "Мир отвергнут! Недоверие мира достигло " +
        g.reputation +
        "% — королевства считают вас порождением Пелены. Снизьте недоверие ниже 100%.",
      en:
        "Peace rejected! World distrust is at " +
        g.reputation +
        "% — kingdoms view you as spawn of the Veil. Lower distrust below 100%.",
    };
  }
  const myTowns = cities(g);
  const foeTowns = factionCities(g, k.id);
  let minDist = Infinity;
  for (const a of myTowns) {
    for (const b of foeTowns) {
      const d = distance(a, b);
      if (d < minDist) minDist = d;
    }
  }
  const alliedPeace = (k.favor || 0) >= 100 || (g.reputation || 0) <= -100;
  if (minDist <= BORDER_RANGE && !alliedPeace) {
    return {
      ok: false,
      rejected: true,
      minDist,
      ru:
        "Мир отвергнут! Держава «" +
        kingdomTitle(g, k, "ru") +
        "» не пойдёт на мир, пока нарушено правило 5 пограничных клеток (мин. дистанция: " +
        minDist +
        " кл.).",
      en:
        'Peace rejected! "' +
        kingdomTitle(g, k, "en") +
        '" refuses peace while the 5-tile border rule is violated (closest cities: ' +
        minDist +
        " tiles).",
    };
  }
  const cost = peaceCost(g, k);
  if (cost > g.gold) return { ...refusal("gold"), rejected: true,
    ru: "Для заключения мира требуется " + cost + " золота.",
    en: "Peace requires " + cost + " gold." };
  g.gold -= cost;
  if (cost) k.favor = 0;
  k.manualWar = false;
  setWar(g, 0, k.id, false);
  return done(
    g,
    "Мир заключён! «" + kingdomTitle(g, k, "ru") + "» приняло ваше предложение мира.",
    'Peace accepted! "' + kingdomTitle(g, k, "en") + '" agreed to peace.',
    { kind: "build", accepted: true },
  );
}

export function evaluatePeaceOffer(g, kingdomId) {
  const k = kingdomById(g, kingdomId);
  if (!k || !isAtWar(g, 0, k.id)) return { k, ok: false, reason: "notAtWar", cost: 0, minDist: Infinity };
  if (isHegemon(g, k.id)) return { k, ok: false, reason: "hegemon", cost: 0, minDist: Infinity };
  if (g.coalitionTargetId === 0 && factionPop(g, k.id) >= 1500) {
    return { k, ok: false, reason: "coalition", cost: 0, minDist: Infinity };
  }
  if ((g.reputation || 0) >= 100) return { k, ok: false, reason: "reputation", cost: 0, minDist: Infinity };
  const myTowns = cities(g);
  const foeTowns = factionCities(g, k.id);
  let minDist = Infinity;
  for (const a of myTowns) {
    for (const b of foeTowns) {
      const d = distance(a, b);
      if (d < minDist) minDist = d;
    }
  }
  const alliedPeace = (k.favor || 0) >= 100 || (g.reputation || 0) <= -100;
  if (minDist <= BORDER_RANGE && !alliedPeace) {
    return { k, ok: false, reason: "border", cost: 0, minDist };
  }
  const cost = peaceCost(g, k);
  return { k, ok: true, reason: null, cost, minDist };
}

export function bulkPeaceSummary(g) {
  const warKingdoms = (g.kingdoms || []).filter((k) => isAtWar(g, 0, k.id));
  const willing = [];
  const refused = [];
  for (const k of warKingdoms) {
    const ev = evaluatePeaceOffer(g, k.id);
    if (ev.ok) willing.push(ev);
    else refused.push(ev);
  }
  // Free peace offers first, then cheaper ones, then larger realms
  willing.sort((a, b) => a.cost - b.cost || factionPop(g, b.k.id) - factionPop(g, a.k.id));
  const affordable = [];
  const tooExpensive = [];
  let goldLeft = g.gold || 0;
  let totalCost = 0;
  for (const ev of willing) {
    if (ev.cost <= goldLeft) {
      goldLeft -= ev.cost;
      totalCost += ev.cost;
      affordable.push(ev);
    } else {
      tooExpensive.push({ ...ev, ok: false, reason: "gold" });
    }
  }
  return {
    warCount: warKingdoms.length,
    willing,
    affordable,
    totalCost,
    refused,
    tooExpensive,
  };
}

export function proposePeaceAllWilling(g) {
  const sum = bulkPeaceSummary(g);
  if (!sum.affordable.length) {
    return {
      ok: false,
      count: 0,
      totalCost: 0,
      accepted: [],
      refusedCount: sum.refused.length + sum.tooExpensive.length,
      ru: "Ни одно из воюющих королевств сейчас не готово принять мир.",
      en: "None of the warring kingdoms are willing to accept peace right now.",
    };
  }
  const accepted = [];
  let totalCost = 0;
  for (const ev of sum.affordable) {
    const k = ev.k;
    const cost = peaceCost(g, k);
    if (cost > g.gold) continue;
    g.gold -= cost;
    totalCost += cost;
    if (cost) k.favor = 0;
    k.manualWar = false;
    setWar(g, 0, k.id, false);
    accepted.push(k);
  }
  syncCityDefense(g, { dissolve: true, rollFn: roll });
  const ruMsg =
    "Мир заключён с " +
    accepted.length +
    " держ." +
    (totalCost ? " (потрачено " + totalCost + " з.)" : " (бесплатно)") +
    ".";
  const enMsg =
    "Peace agreed with " +
    accepted.length +
    " realm" +
    (accepted.length === 1 ? "" : "s") +
    (totalCost ? " (" + totalCost + " g spent)" : " (free)") +
    ".";
  note(g, ruMsg, enMsg, "build");
  return {
    ok: true,
    count: accepted.length,
    totalCost,
    accepted,
    refusedCount: sum.refused.length + sum.tooExpensive.length,
    ru: ruMsg,
    en: enMsg,
  };
}
export function tradeValue(g, p = party(g), s = siteAt(g, p)) {
  if (!p || !s || s.type !== "city" || !(s.factionId > 0)) return 0;
  const pol = s.policy || cityPolicy(s);
  let earned = 0;
  for (const k of RES) {
    const qty = p.res[k] || 0;
    if (!qty) continue;
    earned += qty * (pol[k] >= 2 || (s.resourseCurrent?.[k] || 0) < 20 ? 2 : 1);
  }
  return earned;
}
export function armyTradeValue(g, army, s) {
  if (!army || !s || s.type !== "city" || !(s.factionId > 0)) return 0;
  const ready = armyTradePool(g, army);
  const traders = ready.length ? ready : armyParties(g, army).filter((q) => sum(q.res) > 0);
  const pol = s.policy || cityPolicy(s);
  const cur = { ...(s.resourseCurrent || {}) };
  let earned = 0;
  for (const q of traders) {
    for (const k of RES) {
      const qty = q.res[k] || 0;
      if (!qty) continue;
      const rate = pol[k] >= 2 || (cur[k] || 0) < 20 ? 2 : 1;
      earned += qty * rate;
      cur[k] = (cur[k] || 0) + qty;
    }
  }
  return earned;
}
export const roadNeed = (a, b) => Math.max(2, distance(a, b));
export const governorsOf = (c) => (Array.isArray(c?.governors) ? c.governors : []);
export function governorSlots(c) {
  const lv = townLevel(c);
  return lv >= 200 ? 3 : lv >= 100 ? 2 : 1;
}
export const governorLevelSum = (c) =>
  governorsOf(c).reduce((sumLv, h) => sumLv + Math.max(0, h?.level || 0), 0);
export function governorTermDays(hero) {
  return Math.max(10, Math.max(0, hero?.level || 0));
}
export function effectiveFacilityLevel(g, c, key) {
  const base = c?.resourseLevel?.[key] || 0;
  if (!c || c.type !== "city" || c.factionId > 0) return base;
  if (RES[tile(g, c)] !== key) return base;
  return base + governorLevelSum(c);
}
export function cityGrowthPerDay(g, c) {
  if (!c || c.type !== "city") return 0;
  const isPlayer = !(c.factionId > 0);
  const baseWood = c.resourseLevel?.wood || 0;
  const govLv = isPlayer ? governorLevelSum(c) : 0;
  return (c.growth || 0) + baseWood + govLv;
}
export function cityDefenceBreakdown(g, c) {
  if (!c || c.type !== "city") {
    return { troops: 0, governors: 0, walls: 0, baseWalls: 0, govWalls: 0, total: 0, troopHeroes: [], governorHeroes: [] };
  }
  const isPlayer = !(c.factionId > 0);
  const troopHeroes = isPlayer ? garrison(g, c).filter(heroAlive) : [];
  const troops = isPlayer
    ? troopHeroes.reduce((n, h) => n + Math.max(0, h.level || 0), 0)
    : cityGarrisonPower(g, c);
  const governorHeroes = isPlayer ? governorsOf(c) : [];
  const governors = isPlayer ? governorLevelSum(c) : 0;
  const baseWalls = c.resourseLevel?.gems || 0;
  const walls = isPlayer ? effectiveFacilityLevel(g, c, "gems") : baseWalls;
  const govWalls = walls - baseWalls;
  return {
    troops,
    governors,
    walls,
    baseWalls,
    govWalls,
    total: troops + governors + walls,
    troopHeroes,
    governorHeroes,
  };
}
function grantGovernorsCityXp(g, c, newTownLv) {
  const govs = governorsOf(c);
  if (!govs.length) return;
  const xp = Math.floor(Math.max(0, newTownLv) / 10);
  if (xp <= 0) return;
  // Automatic upgrades and gold purchases share one promotion per governor per elapsed world day.
  const dayKey = worldNumber(g) + "/" + elapsedWorldDay(g);
  for (const h of govs) {
    if (h.governorLevelDay === dayKey) continue;
    const gained = gainExperience(h, Math.min(xp, xpForLevel(h) - h.currentExp), () => random(g));
    if (gained > 0) {
      h.governorLevelDay = dayKey;
      syncHealth([h]);
      note(
        g,
        "Управленец " + h.name + " " + h.surname + " (" + c.name.ru + ") достиг " + h.level + "-го уровня.",
        "Governor " + h.name + " " + h.surname + " (" + c.name.en + ") reached level " + h.level + ".",
        "build",
      );
    }
  }
}
export function evacuateGovernors(g, c, capturedByFoe = false) {
  const govs = governorsOf(c);
  if (!govs.length) return null;
  const np = newParty(g, { x: c.x, y: c.y });
  for (const h of govs) {
    delete h.governorCityId;
    delete h.governorSince;
    delete h.governorUnlockDay;
    h.partyId = np.id;
    h.groupId = 0;
    h.partyPosition = 0;
    if (capturedByFoe) {
      syncHealth([h]);
      h.health.damage = Math.max(h.health.damage || 0, Math.max(1, h.maxHp || 100 * h.health.mainStat));
      h.currentHp = 0;
    }
    g.heroes.push(h);
  }
  c.governors = [];
  fillRanks(g, np.id);
  syncHealth(crew(g, np.id));
  if (capturedByFoe) {
    for (const h of crew(g, np.id)) {
      h.health.damage = Math.max(h.health.damage || 0, Math.max(1, h.maxHp || 100 * h.health.mainStat));
      h.currentHp = 0;
    }
    note(
      g,
      "Управленцы из павшего города «" + c.name.ru + "» (" + govs.length + ") попали в плен на руинах.",
      "Governors from fallen \"" + c.name.en + "\" (" + govs.length + ") were captured in the ruins.",
      "siege",
    );
  } else {
    note(
      g,
      "Управленцы из «" + c.name.ru + "» (" + govs.length + ") собрались в отряд " + partyName(np, "ru") + ".",
      "Governors from \"" + c.name.en + "\" (" + govs.length + ") formed " + partyName(np, "en") + ".",
      "build",
    );
  }
  return np;
}
export function assignGovernor(g, cityId, heroId) {
  if (!g || unfinishedBattle(g)) return refusal("active");
  const c = cities(g).find((s) => s.id === Number(cityId));
  if (!c) return refusal("city");
  const p = party(g);
  if (!p || isShadow(p) || distance(p, c) !== 0) return refusal("governorHere");
  if (blockingEnemy(g, p)) return refusal("occupied");
  const h = g.heroes.find((x) => x.id === Number(heroId));
  if (!h) return refusal("stage");
  if (isTournamentLockedHero(g, h.id)) return refusal("tournamentLock");
  const hp = g.parties.find((q) => q.id === h.partyId);
  if (!hp || isShadow(hp) || distance(hp, c) !== 0) return refusal("governorHere");
  if (blockingEnemy(g, hp)) return refusal("occupied");
  const govs = (c.governors ??= []);
  if (govs.length >= governorSlots(c)) return refusal("governorFull");
  const teamBefore = crew(g, hp.id);
  const willDisband = teamBefore.length <= 1;
  if (willDisband && !hasOtherFreeSurfaceParty(g, hp)) {
    return refusal("governorLastParty");
  }
  // Unequip real gear safely to Forge Storage before retiring to city post
  let unequipped = 0;
  for (const slot of ["weapon", "armour"]) {
    if (h[slot]?.id) {
      g.forge.store.push(h[slot]);
      h[slot] = { level: 0, equipmentClass: slot === "weapon" ? h[slot].equipmentClass : 0 };
      unequipped++;
    }
  }
  g.heroes = g.heroes.filter((x) => x !== h);
  h.groupId = 0;
  h.partyPosition = 0;
  h.governorCityId = c.id;
  h.governorSince = elapsedWorldDay(g);
  const term = governorTermDays(h);
  h.governorUnlockDay = h.governorSince + term;
  govs.push(h);
  let disbandedName = null;
  if (willDisband) {
    // Auto-deposit any carried cargo into this city before disbanding the empty company
    for (const k of RES) {
      const amt = hp.res?.[k] || 0;
      if (amt > 0) {
        c.resourseCurrent[k] = (c.resourseCurrent[k] || 0) + amt;
        recordSupply(g, c, k, amt, "delivery");
        hp.res[k] = 0;
      }
    }
    disbandedName = { ru: partyName(hp, "ru"), en: partyName(hp, "en") };
    g.parties = g.parties.filter((q) => q.id !== hp.id);
    if (Array.isArray(g.playerArmies)) {
      for (const a of g.playerArmies) {
        a.members = a.members.filter((id) => id !== hp.id);
      }
      pruneArmies(g);
    }
    if (g.selected === hp.id) {
      const next =
        g.parties.find((q) => !q.plane && distance(q, c) === 0) ||
        g.parties.find((q) => !q.plane && !blockingEnemy(g, q)) ||
        g.parties[0];
      const na = next ? armyOf(g, next.id) : null;
      g.selectedArmy = na ? na.id : null;
      g.selected = na ? na.members[0] : next ? next.id : g.selected;
    }
  } else {
    fillRanks(g, hp.id);
    syncHealth(crew(g, hp.id));
    const cap = crew(g, hp.id).length * 100;
    let overflow = sum(hp.res) - cap;
    if (overflow > 0) {
      for (const k of RES) {
        if (overflow <= 0) break;
        const amt = hp.res?.[k] || 0;
        if (amt <= 0) continue;
        const drop = Math.min(amt, overflow);
        hp.res[k] -= drop;
        c.resourseCurrent[k] = (c.resourseCurrent[k] || 0) + drop;
        recordSupply(g, c, k, drop, "delivery");
        overflow -= drop;
      }
    }
  }
  revealHumanSeen(g);
  return done(
    g,
    h.name +
      " " +
      h.surname +
      " (ур. " +
      h.level +
      ") назначен управленцем в «" +
      c.name.ru +
      "» на " +
      term +
      " дн." +
      (unequipped ? " Снаряжение отправлено на склад." : "") +
      (disbandedName ? " Пустой отряд «" + disbandedName.ru + "» распущен." : ""),
    h.name +
      " " +
      h.surname +
      " (Lv. " +
      h.level +
      ") assigned as governor in \"" +
      c.name.en +
      "\" for " +
      term +
      " days." +
      (unequipped ? " Equipped gear moved to Storage." : "") +
      (disbandedName ? " Empty company \"" + disbandedName.en + "\" disbanded." : ""),
    { kind: "build", disbanded: !!disbandedName, unequipped },
  );
}
export function recallGovernor(g, cityId, heroId) {
  if (!g || unfinishedBattle(g)) return refusal("active");
  const c = cities(g).find((s) => s.id === Number(cityId));
  if (!c) return refusal("city");
  const p = party(g);
  if (!p || isShadow(p) || distance(p, c) !== 0) return refusal("governorHere");
  if (blockingEnemy(g, p)) return refusal("occupied");
  const govs = governorsOf(c);
  const ix = govs.findIndex((x) => x.id === Number(heroId));
  if (ix < 0) return refusal("stage");
  const h = govs[ix];
  if (elapsedWorldDay(g) < (h.governorUnlockDay || 0)) return refusal("governorLocked");
  govs.splice(ix, 1);
  if (!govs.length) delete c.governors;
  delete h.governorCityId;
  delete h.governorSince;
  delete h.governorUnlockDay;
  h.partyId = p.id;
  h.groupId = 0;
  h.partyPosition = 0;
  g.heroes.push(h);
  fillRanks(g, p.id);
  syncHealth(crew(g, p.id));
  return done(
    g,
    h.name + " " + h.surname + " вернулся в отряд «" + partyName(p, "ru") + "».",
    h.name + " " + h.surname + " returned to \"" + partyName(p, "en") + "\".",
    { kind: "build" },
  );
}

export function roadLinks(g, s, pool = null) {
  const list = pool || factionCities(g, s.factionId || 0);
  const out = [];
  const stones = effectiveFacilityLevel(g, s, "stones");
  for (const c of list) {
    if (c === s) continue;
    const d = Math.abs(s.x - c.x) + Math.abs(s.y - c.y);
    const need = d > 2 ? d : 2;
    const otherStones = effectiveFacilityLevel(g, c, "stones");
    if ((stones >= otherStones ? stones : otherStones) >= need)
      out.push(c);
  }
  return out;
}
export function abandonCity(g, cityId) {
  if (g.battle) return refusal("active");
  const s = cities(g).find((c) => c.id === Number(cityId));
  if (!s) return refusal("city");
  const others = cities(g)
    .filter((c) => c.id !== s.id)
    .sort((a, b) => distance(a, s) - distance(b, s) || a.id - b.id);
  const movedPop = s.humans || 0;
  if (others.length > 0) {
    const n = others.length;
    const basePop = Math.floor(movedPop / n);
    const remPop = movedPop % n;
    for (let i = 0; i < n; i++) {
      others[i].humans += basePop + (i < remPop ? 1 : 0);
    }
    for (const k of RES) {
      const total = s.resourseCurrent[k] || 0;
      if (total <= 0) continue;
      const baseR = Math.floor(total / n);
      const remR = total % n;
      for (let i = 0; i < n; i++) {
        const share = baseR + (i < remR ? 1 : 0);
        if (share > 0) {
          others[i].resourseCurrent[k] = (others[i].resourseCurrent[k] || 0) + share;
          recordSupply(g, others[i], k, share, "roads");
        }
      }
    }
  }
  const wasAnchor = g.crisis?.cityId === s.id;
  evacuateGovernors(g, s, false);
  g.sites = g.sites.filter((x) => x !== s);
  g.militia = (g.militia || []).filter((m) => m.cityId !== s.id);
  for (const c of cities(g)) {
    if (c.route?.targets) {
      c.route.targets = c.route.targets.filter((id) => id !== s.id);
      if (!c.route.targets.length) delete c.route;
    }
  }
  revealAll(g);
  if (wasAnchor) failCrisis(g, s.name);
  return done(
    g,
    others.length > 0
      ? "Поселение «" +
          s.name.ru +
          "» покинуто. Жители (" +
          movedPop +
          ") и запасы распределены по остальным городам."
      : "Поселение «" + s.name.ru + "» покинуто.",
    others.length > 0
      ? 'Settlement "' +
          s.name.en +
          '" abandoned. Inhabitants (' +
          movedPop +
          ") and supplies distributed among your other towns."
      : 'Settlement "' + s.name.en + '" abandoned.',
    { kind: "build", abandoned: true, wasAnchor },
  );
}
function isCityBesieged(g, s, ctx = null) {
  if (ctx?.besiegedIds) return ctx.besiegedIds.has(s.id);
  const fid = s.factionId || 0;
  const mobs = ctx ? ctx.surfaceEnemies : g.enemies;
  if (fid && g.ghosts?.some(e => distance(e, s) <= 1)) return true;
  for (const e of mobs) {
    if (!e.plane && Math.abs(e.x - s.x) + Math.abs(e.y - s.y) <= 1) return true;
  }
  const armies = ctx ? ctx.activeArmies : g.armies || [];
  for (const a of armies) {
    if (
      a.level > 0 &&
      Math.abs(a.x - s.x) + Math.abs(a.y - s.y) <= 1 &&
      isAtWar(g, a.factionId, fid)
    )
      return true;
  }
  return false;
}
// Only the higher road (lower ID on ties) initiates an exchange.
// Its level is therefore the maximum used by roadLinks. Keep pool order.
function exchangeLinks(s, pool, out) {
  out.length = 0;
  const road = s.resourseLevel.stones;
  if (road < 2) return;
  for (const c of pool) {
    if (Math.abs(s.x - c.x) + Math.abs(s.y - c.y) > road) continue;
    const other = c.resourseLevel.stones;
    if (road > other || (road === other && s.id < c.id)) out.push(c);
  }
}

// AI towns have no custom routes or supply ledger. Accumulate all resources
// in the same neighbour order and leave each division remainder at the hub.
function shareKingdomStock(stock, links) {
  const total = { ...stock };
  for (const c of links) {
    const other = c.resourseCurrent;
    total.food += other.food;
    total.stones += other.stones;
    total.wood += other.wood;
    total.herbs += other.herbs;
    total.ore += other.ore;
    total.gems += other.gems;
  }
  for (const k of RES) {
    const part = Math.floor(total[k] / (links.length + 1));
    stock[k] = total[k] - part * links.length;
    total[k] = part;
  }
  for (const c of links) {
    const other = c.resourseCurrent;
    other.food = total.food;
    other.stones = total.stones;
    other.wood = total.wood;
    other.herbs = total.herbs;
    other.ore = total.ore;
    other.gems = total.gems;
  }
}

function dawnCities(g, cityList, report, ctx) {
  // Phase 0: determine unbesieged cities (besieged cities do not produce, upgrade, feed, or share)
  const activeCities = [];
  const activeByFaction = new Map();
  for (const s of cityList) {
    if (s.humans <= 0) continue;
    if (isCityBesieged(g, s, ctx)) continue;
    activeCities.push(s);
    const fid = s.factionId || 0;
    let arr = activeByFaction.get(fid);
    if (!arr) {
      arr = [];
      activeByFaction.set(fid, arr);
    }
    arr.push(s);
  }
  activeCities.sort((a, b) => a.id - b.id);

  // Check active Blocker city (Epochs II-IV): must be connected to all living player towns and not besieged
  const rawBlocker =
    (g.epoch >= 1 || g.finished)
      ? cityList.find((s) => !(s.factionId > 0) && s.humans > 0 && s.blockerActive) || null
      : null;
  let blockerRunning = null;
  let blockerBesieged = false;
  if (rawBlocker) {
    const net = blockerNetworkState(g, rawBlocker);
    if (!net.connected) {
      pauseBlockerCity(g, rawBlocker);
      note(
        g,
        "Строительство Блокиратора в «" +
          rawBlocker.name.ru +
          "» поставлено на паузу: город не связан сетью дорог со всеми вашими поселениями.",
        'Blocker construction in "' +
          rawBlocker.name.en +
          '" paused: the town is no longer linked by roads to all of your settlements.',
        "build",
      );
    } else if (activeCities.includes(rawBlocker)) {
      blockerRunning = rawBlocker;
    } else {
      blockerBesieged = true;
    }
  }
  const effectiveCapital = blockerBesieged
    ? null
    : cityList.find((s) => !(s.factionId > 0) && s.humans > 0 && s.capital) || null;
  const activeCapital =
    effectiveCapital && activeCities.includes(effectiveCapital)
      ? effectiveCapital
      : null;

  // Phase 1: Harvest
  const allCityTiles = new Set(cityList.filter((s) => s.humans > 0).map((s) => idx(s.x, s.y, g)));
  for (const s of activeCities) {
    const isPlayer = !(s.factionId > 0);
    if (isPlayer && s.metropolis && townLevel(s) >= METROPOLIS_MIN_LEVEL) {
      const { factors } = metropolisFactors(g, s, allCityTiles);
      for (const k of RES) {
        if (!factors[k]) continue;
        const yieldToday = Math.floor((roll(g, 0, s.humans) * factors[k]) / 5);
        recordSupply(g, s, k, yieldToday, "harvest");
        s.resourseCurrent[k] += yieldToday;
        report.output.push({ id: s.id, key: k, amount: yieldToday });
      }
      continue;
    }
    const t = tile(g, s);
    const yieldToday = Math.floor(
      (roll(g, 0, s.humans) * g.rich[idx(s.x, s.y, g)]) / 5,
    );
    if (isPlayer) recordSupply(g, s, RES[t], yieldToday, "harvest");
    s.resourseCurrent[RES[t]] += yieldToday;
    if (isPlayer) report.output.push({ id: s.id, key: RES[t], amount: yieldToday });
  }

  // Precompute active custom route connections for player cities
  const playerActive = activeByFaction.get(0) || [];
  const activeRouteTargets = new Map();
  for (const s of playerActive) {
    if (!s.route?.resource || !s.route?.targets?.length) continue;
    const links = new Set(roadLinks(g, s, playerActive).map((c) => c.id));
    const validTargets = s.route.targets
      .map((id) => playerActive.find((c) => c.id === id))
      .filter((c) => c && c.id !== s.id && links.has(c.id))
      .sort((a, b) => a.id - b.id);
    if (validTargets.length) activeRouteTargets.set(s.id, validTargets);
  }

  // Phase 2: Upgrades
  const upgradeOrder = ["food", "wood", "stones", "herbs", "ore", "gems"];
  for (const s of activeCities) {
    const isPlayer = !(s.factionId > 0);
    const canUpgrade = isPlayer
      ? !blockerRunning && !s.hub && (!effectiveCapital || s.capital)
      : true;
    if (!canUpgrade) continue;
    const routedOutRes = isPlayer && activeRouteTargets.has(s.id) ? s.route.resource : null;
    const stock = s.resourseCurrent,
      lv = s.resourseLevel;
    s.policy ??= cityPolicy(s);
    const nextUp = () =>
      upgradeOrder.find((k) => k !== routedOutRes && stock[k] >= s.resourseNeed[k]);
    for (let k = nextUp(); k; k = nextUp()) {
      const price = s.resourseNeed[k];
      if (isPlayer) {
        const costs = (report.spent[s.id] ??= {});
        costs[k] = (costs[k] || 0) + price;
        recordSupply(g, s, k, -price, "upgrade", lv[k] + 1);
      }
      stock[k] -= price;
      lv[k]++;
      s.resourseNeed[k] = (lv[k] + 1) * 100 * s.policy[k];
      if (isPlayer) {
        grantGovernorsCityXp(g, s, townLevel(s));
        const n = NAMES.facilities[RES.indexOf(k)];
        note(
          g,
          s.name.ru +
            " · " +
            n[0] +
            " " +
            lv[k] +
            " · " +
            NAMES.res[RES.indexOf(k)][0] +
            " −" +
            price +
            ".",
          s.name.en +
            " · " +
            n[1] +
            " " +
            lv[k] +
            " · " +
            NAMES.res[RES.indexOf(k)][1] +
            " −" +
            price +
            ".",
          "build",
        );
      }
    }
  }

  // Phase 3a: Custom resource routes for player cities (suspended while Blocker burns network supplies)
  const routedPairs = new Set();
  if (!blockerRunning) {
    for (const s of [...playerActive].sort((a, b) => a.id - b.id)) {
      const targets = activeRouteTargets.get(s.id);
      if (!targets?.length) continue;
      const k = s.route.resource;
      const raw = s.resourseCurrent[k] || 0;
      const send = k === "food" && tile(g, s) === 0 ? Math.floor(raw * 0.75) : raw;
      routedPairs.add(s.id + ":" + k);
      for (const c of targets) routedPairs.add(c.id + ":" + k);
      if (send <= 0) continue;
      const base = Math.floor(send / targets.length);
      const rem = send % targets.length;
      recordSupply(g, s, k, -send, "route");
      s.resourseCurrent[k] -= send;
      for (let i = 0; i < targets.length; i++) {
        const share = base + (i < rem ? 1 : 0);
        if (share <= 0) continue;
        recordSupply(g, targets[i], k, share, "route");
        targets[i].resourseCurrent[k] += share;
      }
    }
  }

  // Phase 3b: Logistics exchange (order-independent, excluding besieged towns & routed pairs)
  for (const [fid, pool] of activeByFaction.entries()) {
    const isPlayer = fid === 0;
    if (isPlayer && blockerRunning) {
      // Divert all resources from every connected player town into the Blocker and burn them
      for (const c of pool) {
        if (c === blockerRunning) continue;
        for (const k of RES) {
          const n = c.resourseCurrent[k] || 0;
          if (n > 0) {
            recordSupply(g, c, k, -n, "capital");
            recordSupply(g, blockerRunning, k, n, "capital");
            c.resourseCurrent[k] = 0;
            blockerRunning.resourseCurrent[k] = (blockerRunning.resourseCurrent[k] || 0) + n;
          }
        }
      }
      for (const k of RES) {
        const burned = blockerRunning.resourseCurrent[k] || 0;
        if (burned > 0) {
          recordSupply(g, blockerRunning, k, -burned, "blocker");
          blockerRunning.resourseCurrent[k] = 0;
        }
      }
      blockerRunning.blockerProgress = (blockerRunning.blockerProgress || 0) + 1;
      const need = (blockerRunning.blockerLevel || 0) + 1;
      if (blockerRunning.blockerProgress >= need) {
        blockerRunning.blockerLevel = (blockerRunning.blockerLevel || 0) + 1;
        blockerRunning.blockerProgress = 0;
        const rad = BORDER_RANGE + blockerRunning.blockerLevel;
        note(
          g,
          "Блокиратор в «" +
            blockerRunning.name.ru +
            "» достиг ур. " +
            blockerRunning.blockerLevel +
            " (зона запрета стройки ИИ: " +
            rad +
            " кл.)!",
          'Blocker in "' +
            blockerRunning.name.en +
            '" reached Lv. ' +
            blockerRunning.blockerLevel +
            " (AI no-build radius: " +
            rad +
            " tiles)!",
          "build",
        );
      }
      continue;
    }
    if (isPlayer && effectiveCapital) {
      if (activeCapital) {
        const links = roadLinks(g, activeCapital, pool);
        for (const c of links) {
          for (const k of RES) {
            if (routedPairs.has(c.id + ":" + k)) continue;
            const n =
              k === "food"
                ? tile(g, c) === 0
                  ? Math.floor(c.resourseCurrent.food * 0.75)
                  : 0
                : c.resourseCurrent[k];
            if (n > 0) {
              recordSupply(g, c, k, -n, "capital");
              recordSupply(g, activeCapital, k, n, "capital");
              c.resourseCurrent[k] -= n;
              activeCapital.resourseCurrent[k] += n;
            }
          }
        }
      }
      continue;
    }
    // Sort deterministically by logistics level desc, then id asc so list order never affects sharing
    if (!isPlayer) {
      const sorted = pool.slice().sort(
        (a, b) => b.resourseLevel.stones - a.resourseLevel.stones || a.id - b.id,
      );
      const n = sorted.length;
      if (n < 2) continue;
      const sx = new Int16Array(n);
      const sy = new Int16Array(n);
      const sr = new Int32Array(n);
      const stocks = new Array(n);
      for (let i = 0; i < n; i++) {
        const c = sorted[i];
        sx[i] = c.x;
        sy[i] = c.y;
        sr[i] = c.resourseLevel.stones;
        stocks[i] = c.resourseCurrent;
      }
      const linked = [];
      for (let i = 0; i < n - 1; i++) {
        const road = sr[i];
        if (road < 2) break; // sorted desc by stones: all remaining have stones < 2!
        const x0 = sx[i], y0 = sy[i];
        linked.length = 0;
        const st0 = stocks[i];
        let tf = st0.food, ts = st0.stones, tw = st0.wood, th = st0.herbs, to = st0.ore, tg = st0.gems;
        // Because sorted is strictly ordered by (stones desc, id asc), every j > i satisfies
        // (road > other || (road === other && s.id < c.id)) and no j <= i ever can.
        for (let j = i + 1; j < n; j++) {
          let dx = sx[j] - x0;
          if (dx < 0) dx = -dx;
          if (dx > road) continue;
          let dy = sy[j] - y0;
          if (dy < 0) dy = -dy;
          if (dx + dy > road) continue;
          const os = stocks[j];
          tf += os.food;
          ts += os.stones;
          tw += os.wood;
          th += os.herbs;
          to += os.ore;
          tg += os.gems;
          linked.push(os);
        }
        const cnt = linked.length;
        if (!cnt) continue;
        const div = cnt + 1;
        const pf = Math.floor(tf / div);
        const ps = Math.floor(ts / div);
        const pw = Math.floor(tw / div);
        const ph = Math.floor(th / div);
        const po = Math.floor(to / div);
        const pg = Math.floor(tg / div);
        st0.food = tf - pf * cnt;
        st0.stones = ts - ps * cnt;
        st0.wood = tw - pw * cnt;
        st0.herbs = th - ph * cnt;
        st0.ore = to - po * cnt;
        st0.gems = tg - pg * cnt;
        for (let li = 0; li < cnt; li++) {
          const os = linked[li];
          os.food = pf;
          os.stones = ps;
          os.wood = pw;
          os.herbs = ph;
          os.ore = po;
          os.gems = pg;
        }
      }
      continue;
    }
    const sorted = [...pool].sort(
      (a, b) => effectiveFacilityLevel(g, b, "stones") - effectiveFacilityLevel(g, a, "stones") || a.id - b.id,
    );
    const baseLinks = [], unrouted = [];
    for (const s of sorted) {
      exchangeLinks(s, pool, baseLinks);
      if (!baseLinks.length) continue;
      const stock = s.resourseCurrent;
      for (const k of RES) {
        if (routedPairs.has(s.id + ":" + k)) continue;
        let links = baseLinks;
        if (routedPairs.size) {
          unrouted.length = 0;
          for (const c of baseLinks)
            if (!routedPairs.has(c.id + ":" + k)) unrouted.push(c);
          links = unrouted;
        }
        if (!links.length) continue;
        let all = stock[k];
        for (const c of links) all += c.resourseCurrent[k];
        const part = Math.floor(all / (links.length + 1));
        for (const c of links) {
          recordSupply(g, c, k, part - c.resourseCurrent[k], "roads");
          c.resourseCurrent[k] = part;
        }
        recordSupply(g, s, k, all - part * links.length - stock[k], "roads");
        stock[k] = all - part * links.length;
      }
    }
  }

  // Phase 4: Feeding, growth, starvation & abandonment of empty towns
  const emptied = [];
  for (const s of activeCities) {
    const isPlayer = !(s.factionId > 0);
    const stock = s.resourseCurrent,
      lv = s.resourseLevel;
    const effFood = isPlayer ? effectiveFacilityLevel(g, s, "food") : lv.food;
    const consumption = Math.max(0, Math.floor(s.humans / 10) - effFood);
    if (isPlayer) recordSupply(g, s, "food", -Math.min(stock.food, consumption), "meals");
    stock.food -= consumption;
    const plagued = g.parties.some(
      (q) =>
        !q.plane &&
        q.x === s.x &&
        q.y === s.y &&
        crew(g, q.id).some((h) => Gear.hasDemonEffect(h, 5)),
    );
    if (stock.food > 0 && !plagued) s.humans += cityGrowthPerDay(g, s);
    if (stock.food < 0) {
      s.humans = Math.max(0, s.humans - roll(g, 1, 3));
      stock.food = 0;
      if (s.humans <= 0) emptied.push(s);
    }
  }
  // Also purge any city already at 0 pop
  for (const s of cityList) {
    if (s.humans <= 0 && !emptied.includes(s)) emptied.push(s);
  }
  for (const s of emptied) {
    const isPlayer = !(s.factionId > 0);
    const wasAnchor = g.crisis?.cityId === s.id;
    if (isPlayer) evacuateGovernors(g, s, false);
    g.sites = g.sites.filter((x) => x !== s);
    g.militia = (g.militia || []).filter((m) => m.cityId !== s.id);
    if (isPlayer) {
      for (const c of cities(g)) {
        if (c.route?.targets) {
          c.route.targets = c.route.targets.filter((id) => id !== s.id);
          if (!c.route.targets.length) delete c.route;
        }
      }
    }
    if (isPlayer || g.seen[idx(s.x, s.y, g)]) {
      note(
        g,
        s.name.ru + " опустело и исчезло.",
        s.name.en + " became deserted and vanished.",
        "siege",
      );
    }
    if (wasAnchor) failCrisis(g, s.name);
  }
}
function enemyStep(g, e, target) {
  let style = e.ai === 6 ? roll(g, 1, 5) : e.ai;
  if (style === 5 || distance(e, target) === 0) return;
  if (style === 4) {
    const opts = STEPS.map(([dx, dy]) => ({ x: e.x + dx, y: e.y + dy })).filter(
      (q) => valid(q.x, q.y, g),
    );
    return Object.assign(e, opts[roll(g, 0, opts.length - 1)]);
  }
  const dx = Math.sign(target.x - e.x),
    dy = Math.sign(target.y - e.y);
  if (dx && (!dy || style === 2 || (style !== 3 && roll(g, 0, 1)))) e.x += dx;
  else if (dy) e.y += dy;
}
export function guardianFell(g, e) {
  if (e?.shadowBoss) {
    note(
      g,
      "Сверхбосс Изнанки повержен!",
      "A Shadow Superboss has been slain!",
      "contact",
    );
  } else if (e?.boss) {
    if (g.crisis) g.crisis.bossAlive = false;
    note(
      g,
      "Страж врат повержен! Теперь отряды могут подойти к порталам-спаунерам и уничтожить их.",
      "The Rift Guardian has fallen! Companies can now approach the portal spawners and destroy them.",
      "contact",
    );
  } else if (e?.blood) {
    note(g, "Страж врат повержен.", "The Rift Guardian has fallen.", "contact");
  }
}

export function garrison(g, c) {
  return g.parties.filter(p => !p.plane && distance(p, c) === 0).flatMap(p => crew(g, p.id));
}
export const defence = (g, c) => cityDefenceBreakdown(g, c).total;

function recallMilitia(g) {
  g.militia = g.militia.filter(m => {
    const c = allCities(g).find(s => s.id === m.cityId);
    if (!c) return false;
    const fid = c.factionId || 0;
    if (
      (fid && g.ghosts?.some(e => distance(e, m) <= 1)) ||
      g.enemies.some(e => !e.plane && !e.hold && distance(e, m) <= 1) ||
      (g.armies || []).some(a => a.level > 0 && distance(a, m) <= 1 && isAtWar(g, a.factionId, fid))
    ) return true;
    c.humans += m.level * 10;
    if (!fid)
      note(g, c.name.ru + " · Вернулись ополченцы · " + m.level * 10,
        c.name.en + " · Militia returned · " + m.level * 10);
    return false;
  });
}

function intercept(g, e) {
  if (e?.plane === 1) return false;
  let fought = false;
  for (const m of g.militia) {
    if (!m.level || distance(m, e)) continue;
    const c = allCities(g).find(s => s.id === m.cityId);
    if (e.ghost && !(c?.factionId > 0)) continue;
    fought = true;
    const loss = Math.min(m.level, e.level);
    m.level -= loss;
    e.level -= loss;
    if (c && !(c.factionId > 0)) note(g, c.name.ru + " · Бой ополчения · Потери " + loss * 10 + " · Остаток силы врага " + e.level,
      c.name.en + " · Militia battle · Lost " + loss * 10 + " people · Enemy strength left " + e.level,"siege");
    if (!e.level) {
      e.gone = true;
      if (!e.ghost) guardianFell(g, e);
      break;
    }
  }
  if (fought) g.militia = g.militia.filter(m => m.level > 0);
  return fought;
}

function musterMilitia(g) {
  const towns = allCities(g);
  const townById = new Map();
  const cityByTile = new Map();
  for (const c of towns) {
    townById.set(c.id, c);
    cityByTile.set(idx(c.x, c.y, g), c);
  }
  g.militia = g.militia.filter(m => townById.has(m.cityId));
  const militiaByCity = new Map();
  for (const m of g.militia) {
    let arr = militiaByCity.get(m.cityId);
    if (!arr) { arr = []; militiaByCity.set(m.cityId, arr); }
    arr.push(m);
  }
  const partyTiles = new Set();
  for (const p of g.parties) {
    if (!p.plane) partyTiles.add(idx(p.x, p.y, g));
  }
  const warMap = new Map();
  for (const k of g.kingdoms || []) warMap.set(k.id, new Set(k.wars || []));
  const fastWar = (a, b) => a !== b && ((a > 0 && !!warMap.get(a)?.has(b)) || (b > 0 && !!warMap.get(b)?.has(a)));

  const besiegedIds = new Set();
  const approachByCity = new Map();
  const addApproach = (cid, unit) => {
    let arr = approachByCity.get(cid);
    if (!arr) { arr = []; approachByCity.set(cid, arr); }
    arr.push(unit);
  };
  const D1 = [[0,0],[1,0],[-1,0],[0,1],[0,-1]];
  const D2 = [[2,0],[-2,0],[0,2],[0,-2],[1,1],[1,-1],[-1,1],[-1,-1]];
  for (const e of g.enemies.concat(g.ghosts || [])) {
    if (e.plane) continue;
    for (const [dx, dy] of D1) {
      const nx = e.x + dx, ny = e.y + dy;
      if (!valid(nx, ny, g)) continue;
      const c = cityByTile.get(idx(nx, ny, g));
      if (c && (!e.ghost || c.factionId > 0)) besiegedIds.add(c.id);
    }
    if (!e.hold) {
      for (const [dx, dy] of D2) {
        const nx = e.x + dx, ny = e.y + dy;
        if (!valid(nx, ny, g)) continue;
        const c = cityByTile.get(idx(nx, ny, g));
        if (c && (!e.ghost || c.factionId > 0)) addApproach(c.id, e);
      }
    }
  }
  for (const a of g.armies || []) {
    if (!(a.level > 0)) continue;
    for (const [dx, dy] of D1) {
      const nx = a.x + dx, ny = a.y + dy;
      if (!valid(nx, ny, g)) continue;
      const c = cityByTile.get(idx(nx, ny, g));
      if (c && fastWar(a.factionId, c.factionId || 0)) besiegedIds.add(c.id);
    }
    for (const [dx, dy] of D2) {
      const nx = a.x + dx, ny = a.y + dy;
      if (!valid(nx, ny, g)) continue;
      const c = cityByTile.get(idx(nx, ny, g));
      if (c && fastWar(a.factionId, c.factionId || 0)) addApproach(c.id, a);
    }
  }
  if (!approachByCity.size) return;

  for (const c of towns) {
    const rawApproaches = approachByCity.get(c.id);
    if (!rawApproaches || besiegedIds.has(c.id)) continue;
    const fid = c.factionId || 0;
    const effOre = fid ? c.resourseLevel.ore : effectiveFacilityLevel(g, c, "ore");
    if (!effOre || (!fid && partyTiles.has(idx(c.x, c.y, g)))) continue;
    const guards = militiaByCity.get(c.id) || [];
    const deployed = guards.reduce((n, m) => n + m.level, 0);
    // Every point represents ten people. All four posts share the town's budget.
    let budget = Math.min(effOre, Math.floor((c.humans + deployed * 10) / 100)) - deployed;
    if (budget <= 0) continue;
    const posts = [];
    const approaches = rawApproaches.slice().sort(
      (a, b) => Number(Math.abs(a.x - c.x) === 1) - Number(Math.abs(b.x - c.x) === 1),
    );
    for (const e of approaches) {
      if (guards.some(m => distance(m, e) === 1) || posts.some(m => distance(m, e) === 1)) continue;
      const options = STEPS.map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy }))
        .filter(q => valid(q.x, q.y, g) && distance(e, q) === 1 && !partyTiles.has(idx(q.x, q.y, g)));
      if (options.length) posts.push(options.length === 1 ? options[0] : options[roll(g, 0, 1)]);
    }
    for (const [i, post] of posts.entries()) {
      if (budget < 1) break;
      const level = Math.ceil(budget / (posts.length - i));
      c.humans -= level * 10;
      budget -= level;
      g.militia.push({ ...post, level, type: "militia", cityId: c.id, id: g.nextMilitia++ });
      if (!fid)
        note(g, c.name.ru + " · Вышло ополчение · " + level * 10 + " жителей",
          c.name.en + " · Militia deployed · " + level * 10 + " people");
    }
  }
}

// Keep the captor's id for rescue and group-battle references. Only the
// surviving surplus gets a new id and takes its normal turn.
export function postPrisonGuard(g, enemy) {
  if (!enemy || enemy.boss || enemy.plane || enemy.defense || enemy.level <= 0) return null;
  let levels = 0, prisoners = false;
  for (const p of g.parties) {
    if (p.plane || distance(p, enemy)) continue;
    const team = crew(g, p.id);
    if (!team.length || team.some(h => h.groupId === 1 && heroAlive(h))) continue;
    prisoners = true;
    for (const h of team) levels += h.level;
  }
  enemy.hold = prisoners;
  if (!prisoners) return null;
  const guard = Math.max(1, levels + Math.ceil(levels / 20));
  if (enemy.level <= guard) return null;
  const army = enemy.factionId > 0;
  const mobile = {
    ...enemy, id: army ? g.nextArmy++ : g.nextEnemy++,
    level: enemy.level - guard, hold: false,
  };
  enemy.level = guard;
  if (!army) enemy.blood = 0;
  (army ? g.armies : g.enemies).push(mobile);
  return mobile;
}

function clashArmy(g, e) {
  if (e.gone || e.level <= 0 || e.plane === 1) return;
  for (const a of g.armies || []) {
    if (a.level <= 0 || a.x !== e.x || a.y !== e.y) continue;
    const loss = Math.min(a.level, e.level);
    a.level -= loss;
    e.level -= loss;
    if (a.level && !e.level) a.victories = (a.victories || 0) + 1;
    if (e.level <= 0) {
      e.gone = true;
      if (!e.ghost) guardianFell(g, e);
      break;
    }
  }
}

function siegeByMonster(g, e, siegeCity) {
  const isPlayerCity = !(siegeCity.factionId > 0);
  if (!isPlayerCity) {
    const fk = kingdomById(g, siegeCity.factionId);
    if (fk) fk.lastSiegeDay = elapsedWorldDay(g);
  }
  const def = isPlayerCity ? garrison(g, siegeCity) : [];
  const rawDef = isPlayerCity
    ? defence(g, siegeCity)
    : siegeCity.resourseLevel.gems + cityGarrisonPower(g, siegeCity);
  const effDef = e.boss ? Math.floor(rawDef / 2) : rawDef;
  const rawLoss = Math.max(1, e.level) * (e.boss ? 2 : 1);
  const loss = Math.min(rawLoss, siegeCity.humans);
  const hit = Math.min(e.level, effDef);
  siegeCity.humans -= loss;
  e.level -= hit;
  if (isPlayerCity) damageCityBlocker(g, siegeCity);
  if (hit && def.length) {
    for (const h of def) if (h.groupId === 1) gainExperience(h, hit, () => random(g));
  }
  if (e.ghost) {
    note(g, "Призраки атаковали " + siegeCity.name.ru + " · Потери жителей " + loss + " · Потери призраков " + hit,
      "Ghosts attacked " + siegeCity.name.en + " · Residents lost " + loss + " · Ghosts lost " + hit, "siege");
  }
  if (isPlayerCity) {
    note(
      g,
      siegeCity.name.ru + (e.boss ? " под натиском Стража! Потери жителей " : " под атакой. Потери жителей ") + loss + " · Урон врагу " + hit + ".",
      siegeCity.name.en + (e.boss ? " is assaulted by the Guardian! Inhabitants lost " : " is under siege. Inhabitants lost ") + loss + " · Damage dealt " + hit + ".", "siege",
    );
  }
  if (e.level < 1) {
    e.gone = true;
    if (!e.ghost) guardianFell(g, e);
  }
  if (siegeCity.humans <= 0) {
    const lostName = siegeCity.name;
    const wasAnchor = g.crisis?.cityId === siegeCity.id;
    if (isPlayerCity && governorsOf(siegeCity).length) {
      const captorAlive = !e.gone && e.level > 0 && !e.boss;
      if (captorAlive) {
        e.x = siegeCity.x;
        e.y = siegeCity.y;
        e.hold = true;
      }
      evacuateGovernors(g, siegeCity, captorAlive);
    }
    g.sites = g.sites.filter((s) => s !== siegeCity);
    if (!isPlayerCity) releaseCityDefense(g, siegeCity);
    if (isPlayerCity || g.seen[idx(siegeCity.x, siegeCity.y, g)]) {
      note(g, siegeCity.name.ru + " разрушено.", siegeCity.name.en + " was destroyed.", "siege");
    }
    if (wasAnchor) {
      failCrisis(g, lostName);
      return true;
    }
  }
  return false;
}

function invaders(g) {
  // Eligible companies do not move during the invasion. Retain party order
  // for equal distances and keep city losses visible to subsequent enemies.
  const able = new Set(g.heroes.filter(heroAlive).map(h => h.partyId));
  // A healthy reserve in a captured company must not draw the departing pack back.
  const held = new Set();
  for (const e of g.enemies) if (e.hold && !e.plane && !e.boss) held.add(idx(e.x, e.y, g));
  const playerTargets = g.parties.filter(p => !p.plane && able.has(p.id) && !hasVeilFriend(g, p) &&
    (!held.has(idx(p.x, p.y, g)) || crew(g, p.id).some(h => h.groupId === 1 && heroAlive(h))));
  const shadowTargets = g.parties.filter(p => p.plane === 1 && able.has(p.id) && !hasVeilFriend(g, p));
  const towns = allCities(g);
  const nearest = (e, items) =>
    items.reduce(
      (a, b) => (!a || distance(e, b) < distance(e, a) ? b : a),
      null,
    );
  for (const e of g.enemies) {
    if (e.plane === 1) {
      e.hold = false;
      if (shadowTargets.length) {
        const st = nearest(e, shadowTargets);
        if (st && distance(e, st) > 0) {
          const prevAi = e.ai;
          e.ai = prevAi >= 1 && prevAi <= 3 ? prevAi : roll(g, 1, 3);
          enemyStep(g, e, st);
        }
      } else {
        const opts = STEPS.map(([dx, dy]) => ({ x: e.x + dx, y: e.y + dy })).filter(
          (q) => valid(q.x, q.y, g),
        );
        if (opts.length) Object.assign(e, opts[roll(g, 0, opts.length - 1)]);
      }
      continue;
    }
    if (e.hold && !e.boss) {
      postPrisonGuard(g, e);
      if (e.hold) continue;
    }
    if (intercept(g, e)) continue;
    clashArmy(g, e);
    if (e.gone) continue;
    const livingTowns = towns.filter((s) => s.humans > 0);
    let forcedCity = e.targetCityId
      ? livingTowns.find((s) => s.id === e.targetCityId) || null
      : null;
    if (e.preferKingdomCity && !e.boss) {
      // Older summons have no assigned town. A lost assignment may go to any owner.
      if (e.targetCityId == null) forcedCity = nearest(e, livingTowns.filter(s => s.factionId > 0));
      forcedCity ??= nearest(e, livingTowns);
      e.targetCityId = forcedCity?.id ?? 0;
      delete e.huntPartyId;
      if (forcedCity) e.target = 1;
    }
    const c = forcedCity || nearest(e, livingTowns);
    const allTargets = [
      ...playerTargets,
      ...(g.armies || []).filter((a) => a.level > 0),
    ];
    const forcedParty = e.huntPartyId
      ? playerTargets.find((q) => q.id === e.huntPartyId) || null
      : null;
    const target = forcedParty || nearest(e, allTargets);
    if (e.boss && forcedCity) {
      e.target = 1;
    } else if (e.huntPartyId && forcedParty) {
      e.target = 2;
    } else if (e.huntPartyId && !forcedParty) {
      delete e.huntPartyId;
      e.target = c ? 1 : 2;
    } else if (e.targetCityId && !forcedCity) {
      delete e.targetCityId;
    }
    if (!c) e.target = 2;
    if (e.target === 2 && target) {
      const old = { x: e.x, y: e.y };
      if (distance(e, target) <= 1 && siteAt(g, target)?.type === "city") {
        e.target = 1;
        delete e.huntPartyId;
      } else {
        enemyStep(g, e, target);
        if (siteAt(g, e)?.type === "city") {
          Object.assign(e, old);
          e.target = 1;
          delete e.huntPartyId;
        } else {
          clashArmy(g, e);
        }
      }
    }
    let siegeCity = c;
    if (e.target !== 1 || !siegeCity) continue;
    if (distance(e, siegeCity) > 1) {
      const old = { x: e.x, y: e.y };
      enemyStep(g, e, siegeCity);
      const blocker = siteAt(g, e);
      if (blocker?.type === "city" && blocker.humans > 0) {
        Object.assign(e, old);
        siegeCity = blocker;
      } else {
        continue;
      }
    }
    if (siegeByMonster(g, e, siegeCity)) break;
  }
  for (const e of g.enemies)
    if (!e.gone && !e.plane && (!e.hold || e.boss)) {
      intercept(g, e);
      clashArmy(g, e);
    }
  if (g.armies) g.armies = g.armies.filter((a) => a.level > 0);
  const groups = new Map();
  g.enemies = g.enemies.filter((e) => {
    if (e.gone) return false;
    const planeKey = e.plane === 1 ? 1 : 0;
    const k = idx(e.x, e.y, g) + "/" + planeKey + "/" + (e.boss ? "boss" : e.hold),
      host = groups.get(k);
    if (!host) {
      groups.set(k, e);
      return true;
    }
    host.level += e.level;
    host.blood = Math.max(host.blood, e.blood);
    if (planeKey === 1) {
      host.plane = 1;
      host.hold = false;
      if (e.shadowBoss || host.shadowBoss) {
        host.shadowBoss = true;
        host.boss = true;
      }
      host.ai = roll(g, 1, 3);
      return false;
    }
    if (e.boss || host.boss) {
      const b = host.boss ? host : e;
      host.boss = true;
      host.blood = 1;
      host.hold = false;
      host.target = 1;
      host.targetCityId = b.targetCityId;
      host.ai = b.ai >= 1 && b.ai <= 3 ? b.ai : roll(g, 1, 3);
      delete host.huntPartyId;
    } else if (host.preferKingdomCity || e.preferKingdomCity) {
      if (!host.preferKingdomCity) host.targetCityId = e.targetCityId;
      host.preferKingdomCity = true;
      host.target = 1;
      delete host.huntPartyId;
      host.ai = roll(g, 1, 3);
    } else if (e.targetCityId || host.targetCityId) {
      host.targetCityId = host.targetCityId || e.targetCityId;
      host.target = 1;
      host.ai = roll(g, 1, 3);
    } else if (e.huntPartyId || host.huntPartyId) {
      host.huntPartyId = host.huntPartyId || e.huntPartyId;
      host.target = 2;
      host.ai = roll(g, 1, 3);
    } else {
      host.ai = roll(g, 1, 5);
    }
    return false;
  });
}
function spawnerTurn(g) {
  if (g.stage !== 2 || !g.crisis || g.finished) return;
  const anchor = crisisCity(g);
  if (!anchor) return;
  const able = new Set(
    g.heroes
      .filter((h) => h.health.damage < h.health.mainStat * 100)
      .map((h) => h.partyId),
  );
  const healthyParties = g.parties.filter(
    (q) => !q.plane && able.has(q.id) && !hasVeilFriend(g, q),
  );
  for (const sp of activeSpawners(g)) {
    let bestIdx = -1,
      bestVal = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = sp.x + dx,
          y = sp.y + dy;
        if (!valid(x, y, g)) continue;
        const k = idx(x, y, g);
        if (g.veil[k] > bestVal) {
          bestVal = g.veil[k];
          bestIdx = k;
        }
      }
    }
    if (bestIdx < 0 || bestVal <= 0) continue;
    const power = Math.min(bestVal, crisisDay(g));
    if (power <= 0) continue;
    g.veil[bestIdx] -= power;

    // Mode 1: nearest healthy player party within 8 tiles; else Mode 2: anchor city
    let nearParty = null,
      bestDist = 9;
    for (const q of healthyParties) {
      const d = distance(sp, q);
      if (d <= 8 && d < bestDist) {
        bestDist = d;
        nearParty = q;
      }
    }
    const goal = nearParty || anchor;
    const dx = Math.sign(goal.x - sp.x),
      dy = Math.sign(goal.y - sp.y);
    const dirOpts = [];
    if (dx) dirOpts.push({ x: sp.x + dx, y: sp.y });
    if (dy) dirOpts.push({ x: sp.x, y: sp.y + dy });
    const canSpawnAt = (q) =>
      valid(q.x, q.y, g) &&
      siteAt(g, q)?.type !== "city" &&
      !g.parties.some((p) => !p.plane && distance(p, q) === 0);
    let validDirs = dirOpts.filter(canSpawnAt);
    if (!validDirs.length) {
      validDirs = STEPS.map(([ax, ay]) => ({ x: sp.x + ax, y: sp.y + ay })).filter(
        canSpawnAt,
      );
    }
    if (!validDirs.length) continue;
    const pos = validDirs[roll(g, 0, validDirs.length - 1)];
    const old = enemyAt(g, pos);
    if (old) {
      old.level += power;
      if (!old.boss && !old.preferKingdomCity) {
        if (nearParty) {
          old.target = 2;
          old.huntPartyId = nearParty.id;
          delete old.targetCityId;
        } else {
          old.target = 1;
          old.targetCityId = anchor.id;
          delete old.huntPartyId;
        }
        old.ai = roll(g, 1, 3);
      }
    } else {
      const mob = {
        id: g.nextEnemy++,
        ...pos,
        level: power,
        ai: roll(g, 1, 3),
        target: nearParty ? 2 : 1,
        blood: 0,
        hold: false,
      };
      if (nearParty) mob.huntPartyId = nearParty.id;
      else mob.targetCityId = anchor.id;
      g.enemies.push(mob);
    }
  }
}
function veilTurn(g) {
  const flag = new Uint8Array(g.size * g.size);
  for (let x = 1; x <= g.size; x++)
    for (let y = 1; y <= g.size; y++) {
      const i = idx(x, y, g),
        [dx, dy] = STEPS[roll(g, 0, 3)];
      if (flag[i] || !valid(x + dx, y + dy, g)) continue;
      const j = idx(x + dx, y + dy, g);
      g.veil[j] += g.veil[i];
      g.veil[i] = 0;
      flag[j] = 1;
    }
  if (!g.finished) {
    for (let i = 0; i < g.veil.length; i++) g.veil[i]++;
  }
  spawnEnemy(g);
}
// Kingdom-wide forge runs once per dawn using Top-3 unbesieged smithies.
function forgeMorning(g, report) {
  const res = Gear.produceKingdom(g, () => random(g));
  if (!res.made || !res.item) return;
  const i = res.item;
  const itemTitle = i.slot === "weapon" ? weaponName : armourName;
  const ruTier = ["", "белый", "зелёный", "синий", "фиолетовый", "легендарный"][i.tier];
  const enTier = ["", "Common", "Uncommon", "Rare", "Epic", "Legendary"][i.tier];
  report.items.push({
    id: i.id,
    slot: i.slot,
    equipmentClass: i.equipmentClass,
    tier: i.tier,
    recycled: res.recycled,
    gold: res.gold,
    power: res.power,
  });
  if (res.recycled) {
    const fullNoteRu = g.forge.pile.length >= Gear.limit ? " (кузня 150/150)" : "";
    const fullNoteEn = g.forge.pile.length >= Gear.limit ? " (smithy 150/150)" : "";
    note(
      g,
      "Кузницы королевства · " + itemTitle(i.equipmentClass, "ru") + " (" + ruTier + ", Т" + i.tier + ") · автопродано" + fullNoteRu + " · Золото +" + res.gold,
      "Kingdom smithies · " + itemTitle(i.equipmentClass, "en") + " (" + enTier + ", T" + i.tier + ") · auto-sold" + fullNoteEn + " · Gold +" + res.gold,
      "build",
    );
    return;
  }
  const threshold = g.forge.notifyTier ?? 3;
  const alert = threshold > 0 && i.tier >= threshold && g.forge.pile.includes(i);
  const ovRu = res.overflowSold ? " · кузня 150/150, слабейший предмет продан (+" + res.gold + " з.)" : "";
  const ovEn = res.overflowSold ? " · smithy 150/150, weakest item auto-sold (+" + res.gold + " g)" : "";
  const entry = note(
    g,
    (alert ? "★ " : "") + "Кузницы королевства · Выкован " + ruTier + " предмет · " + itemTitle(i.equipmentClass, "ru") + " (Тир " + i.tier + ")" + ovRu,
    (alert ? "★ " : "") + "Kingdom smithies · Forged " + enTier + " " + itemTitle(i.equipmentClass, "en") + " (Tier " + i.tier + ")" + ovEn,
    alert ? "rare" + i.tier : "build",
  );
  if (alert) report.rare.push(entry);
}

function holyForgeMorning(g, report) {
  if (!g.forge?.autoSacred) return;
  if ((g.reputation || 0) >= 0) {
    g.forge.autoSacred = false;
    return;
  }
  if (Gear.storeFull(g)) {
    g.forge.autoSacred = false;
    note(
      g,
      "Святая кузня · Автопокупка отключена: Хранилище переполнено (" +
        g.forge.store.length +
        "/" +
        Gear.storeLimit +
        ").",
      "Holy Forge · Auto-buy turned off: Storage is full (" +
        g.forge.store.length +
        "/" +
        Gear.storeLimit +
        ").",
      "build",
    );
    return;
  }
  if (g.forge.sacredDay === sacredDayKey(g) || (g.gold || 0) < SACRED_FORGE_COST) return;
  const sr = forgeSacredGold(g);
  if (sr.ok && sr.item) {
    report.items.push({
      id: sr.item.id,
      slot: sr.item.slot,
      equipmentClass: sr.item.equipmentClass,
      tier: 6,
      sacred: true,
      gold: SACRED_FORGE_COST,
    });
  }
}
function visibleSurfaceEnemies(g) {
  if (!g.enemies.some(e => !e.plane)) return [];
  const vis = computeVisible(g, 0);
  return g.enemies.filter(e => !e.plane && vis[idx(e.x, e.y, g)]);
}
function endDay(g) {
  ensureEpochState(g);
  if (g.allWorldsDestroyed) {
    return done(
      g,
      "Все миры уже поглощены Хаосом.",
      "All worlds have already been consumed by Chaos.",
    );
  }
  // Record actual outcomes, including the random harvest before consumption.
  const old = cities(g).map((c) => ({
    id: c.id,
    name: c.name,
    population: c.humans,
    levels: { ...c.resourseLevel },
  }));
  const injuries = new Map(g.heroes.map((h) => [h.id, missingHp(h)]));
  const known = new Set(visibleSurfaceEnemies(g).map(e => e.id));
  const report = {
    battles: g.log.filter(e => e.world === worldNumber(g) && e.day === g.day && e.kind === "battle"),
    output: [],
    items: [],
    rare: [],
    spent: {},
    towns: [],
    threats: [],
    healed: [],
    recovery: [],
  };
  g.elapsedDays = elapsedWorldDay(g) + 1;
  if (g.epoch === 3) {
    g.chaosTotalDay = (g.chaosTotalDay ?? g.day) + 1;
    g.day = Math.max(0, g.day - 1);
    if (g.day <= 0) {
      return collapseCurrentWorld(g);
    }
  } else {
    g.day++;
  }
  delete g.scry;
  delete g.exitPing;
  const surplusGather = [];
  for (const p of g.parties) {
    p.acted = false;
    p.move += 24;
    const h = Math.max(0, Math.min(p.move, p.fatigue));
    report.recovery.push({ id: p.id, hours: h });
    p.move -= h;
    p.fatigue -= h;
    const surplus = Math.max(0, p.move - 32);
    restore(g, p, h + surplus);
    p.move = Math.min(p.move, 32);
    if (surplus > 0) surplusGather.push({ p, surplus });
  }
  const citiesByFaction = new Map();
  const cityByTile = new Map();
  const cityList = allCities(g);
  let playerCapital = null;
  for (const c of cityList) {
    const fid = c.factionId || 0;
    let arr = citiesByFaction.get(fid);
    if (!arr) {
      arr = [];
      citiesByFaction.set(fid, arr);
    }
    arr.push(c);
    cityByTile.set(idx(c.x, c.y, g), c);
    if (fid === 0 && c.capital) playerCapital = c;
  }
  const surfaceEnemies = g.enemies.filter((e) => !e.plane);
  const activeArmies = (g.armies || []).filter((a) => a.level > 0);
  const besiegedIds = new Set();
  const warMap = new Map();
  for (const k of g.kingdoms || []) warMap.set(k.id, new Set(k.wars || []));
  const fastWar = (a, b) => a !== b && ((a > 0 && !!warMap.get(a)?.has(b)) || (b > 0 && !!warMap.get(b)?.has(a)));
  const D1 = [[0,0],[1,0],[-1,0],[0,1],[0,-1]];
  for (const e of surfaceEnemies.concat(g.ghosts || [])) {
    for (const [dx, dy] of D1) {
      const nx = e.x + dx, ny = e.y + dy;
      if (!valid(nx, ny, g)) continue;
      const c = cityByTile.get(idx(nx, ny, g));
      if (c && (!e.ghost || c.factionId > 0)) besiegedIds.add(c.id);
    }
  }
  for (const a of activeArmies) {
    for (const [dx, dy] of D1) {
      const nx = a.x + dx, ny = a.y + dy;
      if (!valid(nx, ny, g)) continue;
      const c = cityByTile.get(idx(nx, ny, g));
      if (c && fastWar(a.factionId, c.factionId || 0)) besiegedIds.add(c.id);
    }
  }
  const cityCtx = {
    citiesByFaction,
    playerCapital,
    surfaceEnemies,
    activeArmies,
    besiegedIds,
  };
  // Surplus hours (>32) of companies resting in player settlements convert directly into city supplies
  for (const { p, surplus } of surplusGather) {
    if (p.plane || blockingEnemy(g, p)) continue;
    const c = siteAt(g, p);
    if (!c || c.type !== "city" || c.factionId > 0 || isCityBesieged(g, c, cityCtx)) continue;
    const team = crew(g, p.id);
    if (!team.some(heroAlive)) continue;
    const k = RES[tile(g, c)];
    const amt = Math.floor((surplus * team.length * 10) / 12);
    if (amt <= 0) continue;
    c.resourseCurrent[k] += amt;
    recordSupply(g, c, k, amt, "surplus");
    (report.surplus ??= []).push({ cityId: c.id, partyId: p.id, key: k, amount: amt, hours: surplus });
  }
  dawnCities(g, cityList, report, cityCtx);
  revealAll(g);
  forgeMorning(g, report);
  holyForgeMorning(g, report);
  recallMilitia(g);
  invaders(g);
  ghostTurn(g);
  report.battles.push(...g.log.filter(e=>e.day===g.day && e.world===worldNumber(g) && e.kind==="siege"));
  musterMilitia(g);
  veilTurn(g);
  if (!g.finished) spawnerTurn(g);
  if (g.finished || g.epoch === 3) {
    tearTurn(g);
    // Finish the Empire's Veil and Tear turns before switching to Chaos.
    if (g.epoch === 2) checkEpochTransitions(g);
    let names;
    kingdomsTurn(g, {
      valid,
      idx,
      tile,
      distance,
      roll,
      random,
      note,
      siteAt,
      enemyAt,
      spawnEnemy,
      createKingdomCity: (world, pos, fid) =>
        createKingdomCity(world, pos, fid, names ??= townNameRegistry(world)),
      playerVictory,
      defence,
      guardianFell,
      gainExperience,
      garrison,
      evacuateGovernors,
      postPrisonGuard,
      damageCityBlocker,
    });
  }
  checkEpochTransitions(g);
  if (g.epoch === 1 && g.finished && !g.playerDominionShown) {
    const pTowns = cities(g).filter((c) => c.humans > 0);
    if (
      pTowns.length > 0 &&
      (g.kingdoms || []).length === 0 &&
      veilTotal(g) === 0 &&
      monsterTotal(g) === 0 &&
      shadowMonsterTotal(g) === 0
    ) {
      g.playerDominionDays = (g.playerDominionDays || 0) + 1;
      if (g.playerDominionDays >= 5) {
        g.playerDominionShown = true;
        const pPop = pTowns.reduce((a, c) => a + c.humans, 0);
        g.pendingEpochEvent = {
          type: "playerDominion",
          day: g.day,
          cities: pTowns.length,
          pop: pPop,
        };
        note(
          g,
          "Мир обрёл равновесие под вашей властью! Новых королевств нет уже 5 дней.",
          "The world has reached balance under your dominion! No new kingdoms have emerged for 5 days.",
          "build",
        );
      }
    } else {
      g.playerDominionDays = 0;
    }
  }
  report.healed = g.heroes
    .filter((h) => injuries.get(h.id) > missingHp(h))
    .map((h) => h.id);
  report.threats = visibleSurfaceEnemies(g)
    .filter((e) => !known.has(e.id))
    .map((e) => ({ x: e.x, y: e.y }));
  const remaining = new Map(cities(g).map(c => [c.id, c]));
  const producing = new Set(report.output.map(v => v.id));
  for (const prev of old) {
    const c = remaining.get(prev.id);
    report.towns.push({
      id: prev.id,
      name: prev.name,
      lost: !c,
      delta: (c?.humans ?? 0) - prev.population,
      blocked: !producing.has(prev.id),
      upgrades: c
        ? RES.filter((k) => c.resourseLevel[k] > prev.levels[k]).map((key) => ({
            key,
            level: c.resourseLevel[key],
            spent: report.spent[c.id]?.[key],
          }))
        : [],
    });
  }
  delete report.spent;
  g.dawn = report;
  return done(g, "Начался день " + g.day + ".", "Day " + g.day + " has begun.");
}
export function fillRanks(g, id) {
  const team = crew(g, id),
    reserves = team
      .filter((h) => h.groupId !== 1)
      .sort(
        (a, b) =>
          Number(a.health.damage >= 100 * a.health.mainStat) -
          Number(b.health.damage >= 100 * b.health.mainStat),
      );
  for (let n = 1; n <= 5 && reserves.length; n++)
    if (!team.some((h) => h.groupId === 1 && h.partyPosition === n))
      Object.assign(reserves.shift(), { groupId: 1, partyPosition: n });
}
export function transfer(g, ids, targetId) {
  if (g.battle) return refusal("active");
  const src = party(g),
    own = crew(g),
    chosen = own.filter((h) => ids.includes(h.id));
  if (blockingEnemy(g, src)) return refusal("occupied");
  if (!chosen.length || (!targetId && chosen.length === own.length))
    return refusal("members");
  if (chosen.some((h) => isTournamentLockedHero(g, h.id)))
    return refusal("tournamentLock");
  let target = targetId ? g.parties.find((p) => p.id === targetId) : null;
  if (
    targetId &&
    (!target ||
      target === src ||
      distance(src, target) !== 0 ||
      (target.plane || 0) !== (src.plane || 0))
  )
    return refusal("company");
  if (!target) {
    target = newParty(g, { x: src.x, y: src.y });
    if (src.plane === 1) target.plane = 1;
    target.move = src.move;
    target.fatigue = src.fatigue;
  }
  target.acted = !!(target.acted || src.acted);
  target.move = Math.min(target.move, src.move);
  target.fatigue = Math.max(target.fatigue, src.fatigue);
  let cargoRemaining = Math.floor((sum(src.res) * chosen.length) / own.length);
  for (const k of RES) {
    const moved = Math.floor((src.res[k] * chosen.length) / own.length);
    src.res[k] -= moved;
    target.res[k] += moved;
    cargoRemaining -= moved;
  }
  // Place the rounding remainder so both companies keep their carrying capacity.
  for (const k of RES) {
    if (cargoRemaining === 0) break;
    const moved = Math.min(src.res[k], cargoRemaining);
    src.res[k] -= moved;
    target.res[k] += moved;
    cargoRemaining -= moved;
  }
  const blood = Math.floor((src.blood * chosen.length) / own.length);
  src.blood -= blood;
  target.blood += blood;
  if (src.veilLoot) {
    const movedLoot = Math.floor((src.veilLoot * chosen.length) / own.length);
    src.veilLoot -= movedLoot;
    target.veilLoot = (target.veilLoot || 0) + movedLoot;
  }
  for (const h of chosen) {
    h.partyId = target.id;
    h.groupId = 0;
    h.partyPosition = 0;
  }
  if (!crew(g, src.id).length) {
    addShadowLoot(target, src.veilLootRem || 0);
    g.parties = g.parties.filter((p) => p !== src);
    chooseParty(g, target.id);
  }
  fillRanks(g, target.id);
  fillRanks(g, src.id);
  pruneArmies(g);
  return done(g, "Состав отрядов изменён.", "Company rosters updated.");
}
export function canRebirth(g, hero) {
  const p = party(g);
  const city = p && !isShadow(p) ? siteAt(g, p) : null;
  return !!(
    !g.battle &&
    hero &&
    hero.partyId === g.selected &&
    rebirthGain(hero) > 0 &&
    city &&
    city.type === "city" &&
    !(city.factionId > 0) &&
    !blockingEnemy(g, p)
  );
}
export function rebirth(g, heroId, manualAlloc = null) {
  if (g.battle) return refusal("active");
  const hero = crew(g).find((h) => h.id === heroId);
  if (!hero) return refusal("stage");
  const p = party(g);
  const city = p && !isShadow(p) ? siteAt(g, p) : null;
  if (!city || city.type !== "city" || city.factionId > 0 || blockingEnemy(g, p))
    return refusal("city");
  const gain = rebirthGain(hero);
  if (!gain) return { ok: false, reason: "noGain" };
  ensureDarkState(g);
  let manualPts = 0;
  if (manualAlloc && typeof manualAlloc === "object") {
    for (const k of ["str", "dex", "mag", "chr"]) {
      const add = Math.max(0, Math.trunc(manualAlloc[k] || 0));
      const capLeft = Math.max(0, 18 - (hero[k] || 0));
      manualPts += Math.min(add, capLeft, Math.max(0, gain - manualPts));
    }
  }
  const soulsCost = manualPts * DARK_COSTS.rebirthStat.souls;
  if (soulsCost > 0 && (g.souls || 0) < soulsCost) return refusal("soulsLow");
  const result = reincarnate(hero, () => random(g), manualAlloc);
  if (!result.ok) return result;
  const usedPts = result.manualPoints || 0;
  if (usedPts > 0) {
    g.souls = Math.max(0, (g.souls || 0) - usedPts * DARK_COSTS.rebirthStat.souls);
    addDemonBlood(g, hero, usedPts * DARK_COSTS.rebirthStat.blood);
  }
  fillRanks(g, hero.partyId);
  syncHealth(crew(g, hero.partyId));
  return done(g, "Перерождение завершено.", "Rebirth complete.", result);
}
export function surrender(g) {
  const p = party(g),
    e = enemyAt(g, p);
  if (!e || g.battle) return refusal("stage");
  const team = crew(g);
  for (const h of team) {
    h.health.damage = Math.max(h.health.damage, baseHp(h));
    h.health.bonusDamage = Math.max(
      h.health.bonusDamage || 0,
      maxHealth(h, team) - baseHp(h),
    );
  }
  syncHealth(team);
  postPrisonGuard(g, e);
  return {ok:true, ...note(g,
    partyName(p,"ru")+" · Сдача · Сила врага "+e.level+". Отряд в плену.",
    partyName(p,"en")+" · Surrender · Enemy strength "+e.level+". Company captured.", "battle")};

}
export function partyLineLevel(g, p) {
  if (!p) return 0;
  return crew(g, p.id)
    .filter((h) => h.groupId === 1 && heroAlive(h))
    .reduce((a, h) => a + h.level, 0);
}
function partyHealthyLevel(g, p) {
  if (!p) return 0;
  return crew(g, p.id)
    .filter(heroAlive)
    .reduce((a, h) => a + h.level, 0);
}
export function healthyOnTile(g, x, y, plane = 0) {
  const pl = plane === 1 ? 1 : 0;
  return g.parties
    .filter(
      (p) =>
        p.x === x &&
        p.y === y &&
        (p.plane ? 1 : 0) === pl &&
        crew(g, p.id).some((h) => h.groupId === 1 && heroAlive(h)),
    )
    .sort(
      (a, b) =>
        partyLineLevel(g, b) - partyLineLevel(g, a) ||
        partyHealthyLevel(g, b) - partyHealthyLevel(g, a) ||
        a.id - b.id,
    );
}
function takePartySnapshot(g, partyId) {
  const p = g.parties.find((q) => q.id === partyId);
  if (!p) return null;
  return {
    move: p.move,
    fatigue: p.fatigue,
    blood: p.blood,
    acted: !!p.acted,
    heroes: structuredClone(crew(g, partyId)),
  };
}
function restorePartySnapshot(g, partyId, snap) {
  const p = g.parties.find((q) => q.id === partyId);
  if (!p || !snap) return;
  p.move = snap.move;
  p.fatigue = snap.fatigue;
  p.blood = snap.blood;
  p.acted = snap.acted;
  const restored = new Map(
    structuredClone(snap.heroes).map((h) => [h.id, h]),
  );
  // Equipment stays in the live inventory, even in older mid-battle saves.
  g.heroes = g.heroes.map(h => {
    const before = h.partyId === partyId && restored.get(h.id);
    return before ? { ...before, weapon: h.weapon, armour: h.armour } : h;
  });
  syncHealth(crew(g, partyId));
}
export function clearGroupBattle(g) {
  if (!g) return;
  delete g.groupBattle;
  for (const p of g.parties || []) delete p.groupBattle;
}
function sortGroupMembers(g, gb) {
  const byId = new Map(g.parties.map((p) => [p.id, p]));
  gb.members.sort((a, b) => {
    const pa = byId.get(a.partyId),
      pb = byId.get(b.partyId);
    const la = pa ? partyLineLevel(g, pa) : a.lineLevel ?? 0;
    const lb = pb ? partyLineLevel(g, pb) : b.lineLevel ?? 0;
    if (lb !== la) return lb - la;
    const ha = pa ? partyHealthyLevel(g, pa) : 0;
    const hb = pb ? partyHealthyLevel(g, pb) : 0;
    return hb - ha || a.partyId - b.partyId;
  });
}
function allocateByWeights(total, items, weightFn) {
  const n = items.length;
  if (!n || total <= 0) {
    for (const item of items) item.slice = 0;
    return;
  }
  if (total < n) {
    for (let i = 0; i < n; i++) itemSlice(items[i], i >= n - total ? 1 : 0);
    return;
  }
  const extra = total - n;
  const weights = items.map((item) => Math.max(1, weightFn(item)));
  const sumW = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (extra * w) / sumW);
  const floors = raw.map((v) => Math.floor(v));
  let rem = extra - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; k < rem; k++) floors[order[k].i]++;
  for (let i = 0; i < n; i++) items[i].slice = 1 + floors[i];
}
function itemSlice(m, v) {
  m.slice = v;
}
export function distributeGroupSlices(g, gb = g.groupBattle) {
  if (!gb) return;
  sortGroupMembers(g, gb);
  const pending = gb.members.filter((m) => m.status === "pending");
  const byId = new Map(g.parties.map((p) => [p.id, p]));
  allocateByWeights(gb.remaining, pending, (m) =>
    Math.max(1, partyLineLevel(g, byId.get(m.partyId))),
  );
}
export function nextGroupFighter(g, gb = g.groupBattle) {
  if (!gb || gb.finishedDefeat) return null;
  sortGroupMembers(g, gb);
  const active = gb.members.filter((m) => m.status === "pending" && m.slice > 0);
  return active.length ? active[active.length - 1] : null;
}
function allocateZeroAllowed(total, items, weightFn) {
  const n = items.length;
  if (!n || total <= 0) {
    for (const item of items) item.slice = 0;
    return;
  }
  const weights = items.map((item) => Math.max(1, weightFn(item)));
  const sumW = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (total * w) / sumW);
  const floors = raw.map((v) => Math.floor(v));
  let rem = total - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; k < rem; k++) floors[order[k].i]++;
  for (let i = 0; i < n; i++) items[i].slice = floors[i];
}
export function adjustGroupSlider(g, partyId, rawValue) {
  const gb = g?.groupBattle;
  if (!gb || gb.finishedDefeat) return false;
  const pending = gb.members.filter((m) => m.status === "pending");
  if (pending.length < 2) return false;
  const target = pending.find((m) => m.partyId === partyId);
  if (!target) return false;
  const others = pending.filter((m) => m !== target);
  const maxVal = Math.max(0, gb.remaining);
  const parsed = Math.round(Number(rawValue));
  const nextVal = Math.max(0, Math.min(maxVal, Number.isFinite(parsed) ? parsed : 0));
  if (nextVal === target.slice) return false;
  target.slice = nextVal;
  const otherPool = gb.remaining - nextVal;
  if (otherPool <= 0) {
    for (const m of others) m.slice = 0;
    return true;
  }
  const nonZeroOthers = others.filter((m) => m.slice > 0);
  const recipients = nonZeroOthers.length ? nonZeroOthers : others;
  if (recipients.length === 1) {
    for (const m of others) m.slice = 0;
    recipients[0].slice = otherPool;
  } else {
    const byId = new Map(g.parties.map((p) => [p.id, p]));
    const prev = nonZeroOthers.length
      ? recipients.map((m) => Math.max(1, m.slice))
      : recipients.map((m) => Math.max(1, partyLineLevel(g, byId.get(m.partyId))));
    for (const m of others) m.slice = 0;
    allocateZeroAllowed(otherPool, recipients, (m) => prev[recipients.indexOf(m)]);
  }
  return true;
}
export function applyGroupSlices(g, slicesByPartyId) {
  const gb = g?.groupBattle;
  if (!gb || gb.finishedDefeat) return false;
  const pending = gb.members.filter((m) => m.status === "pending");
  if (pending.length < 2) return false;
  let sum = 0;
  for (const m of pending) {
    const raw = slicesByPartyId.get(m.partyId);
    const v = Math.max(0, Math.floor(Number(raw) || 0));
    m.slice = v;
    sum += v;
  }
  // Enforce exact invariant sum === gb.remaining (excess/deficit lands on strongest pending company pending[0])
  if (sum !== gb.remaining) {
    const diff = gb.remaining - sum;
    if (diff > 0) {
      pending[0].slice += diff;
    } else {
      let cut = -diff;
      for (const m of pending) {
        if (cut <= 0) break;
        const take = Math.min(m.slice, cut);
        m.slice -= take;
        cut -= take;
      }
    }
  }
  return true;
}
export function syncGroupBattle(g, enemy) {
  if (!g || !enemy) return null;
  const isArmy = !!(enemy.factionId > 0);
  if (
    g.groupBattle &&
    (g.groupBattle.enemyId !== enemy.id || !!g.groupBattle.isArmy !== isArmy)
  ) {
    const oldEnemy = g.groupBattle.isArmy
      ? (g.armies || []).find((q) => q.id === g.groupBattle.enemyId)
      : g.enemies.find((q) => q.id === g.groupBattle.enemyId);
    if (!oldEnemy) clearGroupBattle(g);
    else return null;
  }
  const plane = enemy.plane === 1 ? 1 : 0;
  const healthy = healthyOnTile(g, enemy.x, enemy.y, plane);
  const existing =
    g.groupBattle?.enemyId === enemy.id && !!g.groupBattle.isArmy === isArmy
      ? g.groupBattle
      : null;
  if (!existing) {
    if (healthy.length < 2 || enemy.level < 2) return null;
    const gb = {
      enemyId: enemy.id,
      isArmy,
      x: enemy.x,
      y: enemy.y,
      checkpointEnemy: enemy.level,
      remaining: enemy.level,
      wonGold: 0,
      wonSouls: 0,
      activePartyId: null,
      activeSlice: 0,
      finishedDefeat: false,
      rollbackNote: null,
      members: healthy.map((p) => ({
        partyId: p.id,
        status: "pending",
        slice: 1,
        defeatedSlice: 0,
        lineLevel: partyLineLevel(g, p),
        snapshot: takePartySnapshot(g, p.id),
      })),
    };
    for (const p of healthy) p.groupBattle = 1;
    g.groupBattle = gb;
    distributeGroupSlices(g, gb);
    return gb;
  }
  // A restored preparation screen can be reopened and its shares redistributed.
  if (!g.battle) {
    existing.activePartyId = null;
    existing.activeSlice = 0;
  }
  existing.members = existing.members.filter((m) =>
    g.parties.some(
      (p) =>
        p.id === m.partyId &&
        p.x === enemy.x &&
        p.y === enemy.y &&
        (p.plane ? 1 : 0) === plane,
    ),
  );
  let joined = false;
  for (const p of healthy) {
    if (!existing.members.some((m) => m.partyId === p.id)) {
      existing.members.push({
        partyId: p.id,
        status: "pending",
        slice: 1,
        defeatedSlice: 0,
        lineLevel: partyLineLevel(g, p),
        snapshot: takePartySnapshot(g, p.id),
      });
      p.groupBattle = 1;
      joined = true;
    }
  }
  if (joined && existing.finishedDefeat) existing.finishedDefeat = false;
  for (const m of existing.members) {
    const p = g.parties.find((q) => q.id === m.partyId);
    if (p && m.status === "pending") m.lineLevel = partyLineLevel(g, p);
  }
  const pending = existing.members.filter((m) => m.status === "pending");
  const sumSlices = pending.reduce((a, m) => a + m.slice, 0);
  if (joined || (pending.length && sumSlices !== existing.remaining)) {
    distributeGroupSlices(g, existing);
  } else {
    sortGroupMembers(g, existing);
  }
  return existing;
}
export function refreshGroupSnapshot(g, partyId) {
  const gb = g?.groupBattle;
  if (!gb) return;
  const m = gb.members.find((q) => q.partyId === partyId && q.status === "pending");
  if (m) m.snapshot = takePartySnapshot(g, partyId);
}
export function resolveGroupBattleStep(g, battle, partyObj, enemy, result) {
  const gb = g?.groupBattle;
  if (!gb || !battle?.groupSlice || gb.enemyId !== battle.enemyPartyId ||
      !!gb.isArmy !== !!battle.enemyArmy)
    return { handled: false };
  const member = gb.members.find((m) => m.partyId === partyObj.id);
  if (!member) return { handled: false };
  gb.activePartyId = null;
  gb.activeSlice = 0;
  gb.rollbackNote = null;
  const won = result.status === "victory";
  if (won) {
    member.status = "won";
    member.defeatedSlice = battle.monsterLevel;
    member.slice = 0;
    partyObj.groupBattle = 2;
    gb.wonGold += result.gold;
    gb.wonSouls = (gb.wonSouls || 0) + (result.souls || 0);
    gb.remaining = Math.max(0, gb.remaining - battle.monsterLevel);
    if (gb.remaining <= 0) {
      const finalSouls = gb.wonSouls || 0;
      if (finalSouls > 0) { g.souls = (g.souls || 0) + finalSouls; g.altarUnlocked = true; }
      if (enemy) {
        result.bounty = playerVictory(g, enemy, gb.checkpointEnemy || battle.monsterLevel);
        if (enemy.factionId > 0) {
          const totalKilled = gb.checkpointEnemy || battle.monsterLevel;
          if (gb.members.some((m) => m.status === "won" && crew(g, m.partyId).some((h) => (h.demonBlood || 0) >= 100))) {
            seedVeilFromMonsterHuman(g, partyObj.id, totalKilled, true);
          }
          g.armies = (g.armies || []).filter((q) => q !== enemy);
        }
      }
      clearGroupBattle(g);
      return { handled: true, reopen: false, finished: "victory", finalSouls };
    }
    if (enemy) enemy.level = gb.remaining;
    const pending = gb.members.filter((m) => m.status === "pending");
    const sumSlices = pending.reduce((a, m) => a + m.slice, 0);
    if (pending.length && sumSlices !== gb.remaining) {
      distributeGroupSlices(g, gb);
    } else {
      sortGroupMembers(g, gb);
    }
    return { handled: true, reopen: true, finished: null };
  }
  // Defeat: subtract monsters killed in this fight from checkpoint total
  const killed = Math.max(
    0,
    battle.monsterLevel - (result.enemyRemaining ?? battle.monsterLevel),
  );
  member.status = "lost";
  member.slice = 0;
  partyObj.groupBattle = -1;
  const winners = gb.members.filter((m) => m.status === "won");
  if (winners.length > 0) {
    const namesRu = [],
      namesEn = [];
    for (const w of winners) {
      const wp = g.parties.find((q) => q.id === w.partyId);
      if (wp) {
        namesRu.push(partyName(wp, "ru"));
        namesEn.push(partyName(wp, "en"));
        wp.groupBattle = 1;
      }
      restorePartySnapshot(g, w.partyId, w.snapshot);
      w.status = "pending";
      w.defeatedSlice = 0;
    }
    g.gold = Math.max(0, g.gold - gb.wonGold);
    gb.wonGold = 0;
    gb.wonSouls = 0;
    gb.remaining = Math.max(1, gb.checkpointEnemy - killed);
    gb.checkpointEnemy = gb.remaining;
    if (enemy) {
      enemy.level = gb.remaining;
    }
    for (const m of gb.members) {
      if (m.status === "pending") {
        m.snapshot = takePartySnapshot(g, m.partyId);
        const mp = g.parties.find((q) => q.id === m.partyId);
        if (mp) m.lineLevel = partyLineLevel(g, mp);
      }
    }
    distributeGroupSlices(g, gb);
    gb.rollbackNote = {
      ru:
        "Поражение «" +
        partyName(partyObj, "ru") +
        "» отменило предварительные победы (" +
        namesRu.join(", ") +
        ") — их состояние восстановлено. Потери врага: " +
        killed +
        ", осталось силы: " +
        gb.remaining +
        ".",
      en:
        'Defeat of "' +
        partyName(partyObj, "en") +
        '" rolled back provisional victories (' +
        namesEn.join(", ") +
        ") and restored those companies. Enemy losses: " +
        killed +
        ", remaining strength: " +
        gb.remaining +
        ".",
    };
  } else {
    gb.remaining = Math.max(1, gb.remaining - killed);
    gb.checkpointEnemy = gb.remaining;
    gb.wonGold = 0;
    gb.wonSouls = 0;
    if (enemy) {
      enemy.level = gb.remaining;
    }
    for (const m of gb.members) {
      if (m.status === "pending") {
        m.snapshot = takePartySnapshot(g, m.partyId);
        const mp = g.parties.find((q) => q.id === m.partyId);
        if (mp) m.lineLevel = partyLineLevel(g, mp);
      }
    }
    distributeGroupSlices(g, gb);
  }
  const hasPending = gb.members.some((m) => m.status === "pending");
  if (!hasPending) {
    gb.finishedDefeat = true;
    postPrisonGuard(g, enemy);
    if (enemy) gb.checkpointEnemy = gb.remaining = enemy.level;
    return { handled: true, reopen: true, finished: "defeat" };
  }
  return { handled: true, reopen: true, finished: null };
}

export const DARK_COSTS = Object.freeze({
  shadowPath: { essence: 5, rep: 1 },
  enterVeil: { essence: 10, rep: 2 },
  teleportCity: { essence: 15, rep: 2 },
  cityWaygate: { essence: 3 },
  demonicForge: { essence: 30, humans: 200, rep: 5 },
  bribe: { gold: 1000, rep: -10 },
  pilgrimage: { essence: 120, rep: -25 },
  rebirthStat: { souls: 50, blood: 10 },
  childSex: { souls: 10, blood: 5 },
  childRate: { souls: 5, blood: 2 },
  childTalent: { souls: 10, blood: 5 },
  childDarkPair: { souls: 20, blood: 10 },
});

export function ensureDarkState(g) {
  if (!g) return;
  if (!Number.isSafeInteger(g.darkEssence) || g.darkEssence < 0) g.darkEssence = 0;
  if (!Number.isSafeInteger(g.souls) || g.souls < 0) g.souls = 0;
  if (!Number.isSafeInteger(g.reputation))
    g.reputation = 0;
  g.altarUnlocked = !!(g.altarUnlocked || g.souls > 0);
  g.magicUnlocked = !!(g.magicUnlocked || g.darkEssence > 0 || g.souls > 0);
  g.pathChoiceSeen = !!g.pathChoiceSeen;
  g.magicHintShown = !!g.magicHintShown;
  for (const p of g.parties || []) {
    if (!Number.isSafeInteger(p.veilLoot) || p.veilLoot < 0) p.veilLoot = 0;
    if (!Number.isSafeInteger(p.veilLootRem) || p.veilLootRem < 0) p.veilLootRem = 0;
  }
  for (const h of g.heroes || []) {
    if (!Number.isSafeInteger(h.demonBlood) || h.demonBlood < 0) h.demonBlood = 0;
    if (h.demonBlood > 100) h.demonBlood = 100;
    h.monsterHuman = !!(h.monsterHuman || h.demonBlood >= 100);
  }
}

export function adjustReputation(g, delta) {
  ensureDarkState(g);
  const prev = g.reputation || 0;
  const next = prev + Math.trunc(delta || 0);
  g.reputation = next;
  if (prev < 100 && next >= 100) {
    for (const k of g.kingdoms || []) setWar(g, k.id, 0, true);
    syncCityDefense(g, { dissolve: false, rollFn: roll });
    note(
      g,
      "Недоверие мира достигло 100%! Все королевства объявили вам войну, а Солидарность людей больше не открывает монстров.",
      "World distrust reached 100%! All kingdoms declared war on you, and Human Solidarity no longer reveals monsters.",
      "siege",
    );
  }
  if (prev < 200 && next >= 200) {
    for (const k of g.kingdoms || []) {
      setWar(g, k.id, 0, true);
    }
    syncCityDefense(g, { dissolve: false, rollFn: roll });
    note(
      g,
      "Недоверие достигло 200%! Королевства прекратили любые переговоры и больше не принимают дары — снизить недоверие можно только уничтожая монстров.",
      "World distrust reached 200%! Kingdoms severed diplomacy and refuse all gifts — you can only lower distrust by slaying monsters.",
      "siege",
    );
  }
  if (next >= 0 && g.forge?.autoSacred) {
    g.forge.autoSacred = false;
  }
  if (prev > -100 && next <= -100) {
    for (const k of g.kingdoms || []) {
      if (isHegemon(g, k.id)) continue;
      if (k.favor < 0 || unfinishedBattle(g)) continue;
      k.manualWar = false;
      setWar(g, k.id, 0, false);
    }
    note(
      g,
      "Достигнута полная Святость (−100%)! Королевства не строят в радиусе 5 клеток от ваших городов. Долги за войну сохраняются.",
      "Full Sanctity reached (−100%)! Kingdoms keep a 5-tile buffer around your towns. War debts still apply.",
      "build",
    );
  }
  return next;
}

export function addDemonBlood(g, hero, delta) {
  if (!hero || delta <= 0) return false;
  ensureDarkState(g);
  hero.demonBlood = Math.min(100, (hero.demonBlood || 0) + Math.trunc(delta));
  if (hero.demonBlood >= 100 && !hero.monsterHuman) {
    hero.monsterHuman = true;
    adjustReputation(g, 10);
    note(
      g,
      (hero.name || "Герой") +
        " достиг 100% крови демонов и стал Монстро-человеком! Недоверие мира +10%.",
      (hero.name || "Hero") +
        " reached 100% demon blood and became a Monster-Human! World distrust +10%.",
      "veil",
    );
    return true;
  }
  return false;
}

export function seedVeilFromMonsterHuman(g, partyId, enemyLevel, force = false) {
  if (!g || !enemyLevel || enemyLevel <= 0) return 0;
  const hasMH = force || crew(g, partyId).some((h) => (h.demonBlood || 0) >= 100);
  if (!hasMH || !Array.isArray(g.veil) || !g.veil.length) return 0;
  const amount = Math.max(1, Math.trunc(enemyLevel));
  const k = roll(g, 0, g.veil.length - 1);
  g.veil[k] = (g.veil[k] || 0) + amount;
  return amount;
}

export function topPilgrimageCapitals(g) {
  if (!g || !Array.isArray(g.kingdoms)) return [];
  const ranked = [];
  for (const k of g.kingdoms) {
    const towns = factionCities(g, k.id).filter((c) => c.humans > 0);
    if (!towns.length) continue;
    const pop = towns.reduce((a, c) => a + (c.humans || 0), 0);
    const capital = towns.reduce((best, c) =>
      c.humans > best.humans || (c.humans === best.humans && c.id < best.id)
        ? c
        : best,
    );
    ranked.push({
      kingdom: k,
      capital,
      pop,
      atWar: isAtWar(g, k.id, 0),
    });
  }
  ranked.sort((a, b) => b.pop - a.pop || a.kingdom.id - b.kingdom.id);
  return ranked.slice(0, 3);
}

export function tearActionState(g) {
  const army = activeArmy(g);
  const members = army ? armyParties(g, army) : [party(g)].filter(Boolean);
  const p = members[0];
  if (!p || isShadow(p)) {
    return { tear: null, ttl: 0, hasSacred: false, hasDemon: false, canDestroy: false, canClose: false, alreadyClosing: false };
  }
  const s = siteAt(g, p);
  if (s?.type !== "tear") {
    return { tear: null, ttl: 0, hasSacred: false, hasDemon: false, canDestroy: false, canClose: false, alreadyClosing: false };
  }
  const heroes = members.flatMap((q) => crew(g, q.id)).filter(heroAlive);
  const hasSacred = heroes.some((h) => !!h.weapon?.sacred);
  const hasDemon = heroes.some((h) => (h.demonBlood || 0) > 0);
  const ttl = s.ttl ?? 0;
  return {
    tear: s,
    ttl,
    hasSacred,
    hasDemon,
    canDestroy: hasSacred,
    canClose: hasDemon && ttl > 3,
    alreadyClosing: ttl <= 3,
  };
}

export function pilgrimageCapitalAt(g, p = party(g)) {
  if (!p || isShadow(p)) return null;
  const s = siteAt(g, p);
  if (!s || s.type !== "city" || !(s.factionId > 0)) return null;
  const entry = topPilgrimageCapitals(g).find((e) => e.capital.id === s.id);
  if (!entry || entry.atWar || isHegemon(g, entry.kingdom.id)) return null;
  return entry;
}

export function maxKingdomPop(g) {
  let best = 0;
  for (const q of g.kingdoms || []) {
    const p = factionPop(g, q.id);
    if (p > best) best = p;
  }
  return best;
}

export function bribeTerms(g, k, maxPop = null) {
  const rate = favorGoldPerPoint(g, k);
  const step = -DARK_COSTS.bribe.rep;
  const rep = g.reputation || 0;
  const blockaded = rep >= 200;
  if (!k || isHegemon(g, k.id) || blockaded) {
    return {
      cost: 0,
      gain: 0,
      voice: 0,
      relief: 0,
      alliedBonus: 0,
      rate,
      armyBoost: 0,
      econGold: 0,
      giftedToday: false,
      fundingOnly: false,
      hegemon: !!(k && isHegemon(g, k.id)),
      blockaded: !!(k && !isHegemon(g, k.id) && blockaded),
      allowed: false,
    };
  }
  const curDay = elapsedWorldDay(g);
  const giftedToday = k.lastGiftDay === curDay;
  const pop = factionPop(g, k.id);
  const topPop = maxPop != null ? maxPop : maxKingdomPop(g);
  const voice = topPop > 0 ? Math.min(step, Math.floor(step * Math.sqrt(pop / topPop))) : 0;
  const debtPoints = Math.max(0, -(k.favor || 0));
  const debt = debtPoints * rate;
  const points = debtPoints > 0 ? Math.min(debtPoints, step) : step;
  const cost = points * rate;
  const gain = (k.favor || 0) < 100 ? points : 0;
  // At 100%..199% distrust all realms are at war with the player, yet still accept gifts.
  const diplomatic = !isAtWar(g, 0, k.id) || rep >= 100;
  // World distrust drops by voice weight (1%..10% via sqrt scale) when debt-free.
  const baseRelief =
    diplomatic && !debt && voice > 0
      ? Math.min(Math.max(0, rep), voice)
      : 0;
  // One-time milestone bonus on reaching 100%+ personal standing with any non-Hegemon realm: at least max(1, voice).
  const reachesAllied = (k.favor || 0) + gain >= 100;
  const oneTimeTarget =
    diplomatic && !debt && !k.alliedReliefUsed && rep > 0 && reachesAllied
      ? Math.max(1, voice)
      : 0;
  const alliedBonus =
    oneTimeTarget > baseRelief
      ? Math.min(Math.max(0, rep - baseRelief), oneTimeTarget - baseRelief)
      : 0;
  const relief = baseRelief + alliedBonus;
  const rawArmyBoost = Math.floor(cost / 10);
  const armyCap = Math.floor(pop * 0.5);
  const armyBoost = Math.min(rawArmyBoost, armyCap);
  const econGold = Math.max(0, cost - armyBoost * 10);
  const canFund = !isAtWar(g, 0, k.id) && (armyBoost > 0 || econGold > 0);
  const fundingOnly = canFund && !debt && gain === 0 && relief === 0;
  return {
    cost,
    gain,
    voice,
    relief,
    alliedBonus,
    rate,
    armyBoost,
    econGold,
    giftedToday,
    fundingOnly,
    hegemon: false,
    blockaded: false,
    allowed: !giftedToday && (!!debt || canFund || (diplomatic && (gain > 0 || relief > 0))),
  };
}

function investKingdomEconomy(g, k, gold) {
  if (!(gold > 0)) return { levels: 0, resAmt: 0, resKey: null };
  const towns = factionCities(g, k.id).filter((c) => c.humans > 0);
  if (!towns.length) return { levels: 0, resAmt: 0, resKey: null };
  const capital = towns.reduce((best, c) =>
    c.humans > best.humans || (c.humans === best.humans && c.id < best.id) ? c : best,
  );
  capital.policy ??= cityPolicy(capital);
  let left = Math.floor(gold);
  let levels = 0;
  const eligible = () =>
    RES.filter((key) => !(key === "ore" && (capital.resourseLevel[key] || 0) >= 100000));
  // 1. Spend on whole facility levels (cheapest next level, tie-break by closest to upgrade)
  while (left > 0) {
    let bestKey = null;
    let bestPrice = Infinity;
    let bestMissing = Infinity;
    for (const key of eligible()) {
      const price = goldUpgradeCost(capital, key);
      if (price > left) continue;
      const missing = Math.max(0, (capital.resourseNeed[key] || 100) - (capital.resourseCurrent[key] || 0));
      if (price < bestPrice || (price === bestPrice && missing < bestMissing)) {
        bestPrice = price;
        bestMissing = missing;
        bestKey = key;
      }
    }
    if (!bestKey) break;
    left -= bestPrice;
    capital.resourseLevel[bestKey] = (capital.resourseLevel[bestKey] || 0) + 1;
    capital.resourseNeed[bestKey] = (capital.resourseLevel[bestKey] + 1) * 100 * capital.policy[bestKey];
    levels++;
  }
  // 2. Convert remaining gold into resources for the facility closest to its next upgrade
  let resAmt = 0;
  let resKey = null;
  if (left > 0) {
    const keys = eligible();
    if (keys.length) {
      resAmt = Math.max(1, Math.floor(left / 10));
      const unfinished = keys
        .map((key) => ({
          key,
          missing: (capital.resourseNeed[key] || 100) - (capital.resourseCurrent[key] || 0),
        }))
        .filter((x) => x.missing > 0)
        .sort((a, b) => a.missing - b.missing);
      resKey = unfinished.length
        ? unfinished[0].key
        : keys[roll(g, 0, keys.length - 1)];
      capital.resourseCurrent[resKey] = (capital.resourseCurrent[resKey] || 0) + resAmt;
    }
  }
  return { levels, resAmt, resKey };
}

export function bribeReputation(g, id) {
  ensureDarkState(g);
  if (g.battle) return refusal("active");
  if ((g.reputation || 0) >= 200) return refusal("blockade");
  const k = id == null
    ? g.kingdoms.find(q => {
        const tm = bribeTerms(g, q);
        return tm.allowed && tm.relief > 0;
      })
    : kingdomById(g, id);
  if (!k || (id == null && g.reputation <= 0)) return refusal("noDistrust");
  if (isHegemon(g, k.id)) return refusal("hegemon");
  const { cost, gain, relief, alliedBonus, armyBoost, econGold, giftedToday, fundingOnly, blockaded, allowed } = bribeTerms(g, k);
  if (blockaded) return refusal("blockade");
  if (giftedToday) return refusal("giftedToday");
  if (!allowed) return refusal("stage");
  if (g.gold < cost) return refusal("gold");
  g.gold -= cost;
  k.lastGiftDay = elapsedWorldDay(g);
  changeFavor(k, gain);
  if (relief > 0) g.reputation = Math.max(0, (g.reputation || 0) - relief);
  if (alliedBonus > 0) k.alliedReliefUsed = true;
  let armyRu = "", armyEn = "";
  if (armyBoost > 0) {
    ensureKingdomState(g);
    const field = factionArmies(g, k.id)
      .filter((a) => !a.defense && a.level > 0)
      .sort((a, b) => b.level - a.level || a.id - b.id);
    if (field.length) {
      field[0].level += armyBoost;
      armyRu = " · Армия +" + armyBoost + " (сила " + field[0].level + ")";
      armyEn = " · Army +" + armyBoost + " (strength " + field[0].level + ")";
    } else {
      const towns = factionCities(g, k.id).filter((c) => c.humans > 0);
      if (towns.length) {
        const capital = towns.reduce((best, c) =>
          c.humans > best.humans || (c.humans === best.humans && c.id < best.id) ? c : best,
        );
        g.armies.push({
          id: g.nextArmy++,
          victories: 0,
          factionId: k.id,
          x: capital.x,
          y: capital.y,
          level: armyBoost,
          ai: roll(g, 1, 3),
        });
        armyRu = " · В столице " + capital.name.ru + " собрана армия (" + armyBoost + ")";
        armyEn = " · Army raised in " + capital.name.en + " (" + armyBoost + ")";
      }
    }
  }
  let econRu = "", econEn = "";
  const econ = investKingdomEconomy(g, k, econGold);
  if (econ.levels > 0 || econ.resAmt > 0) {
    const partsRu = [], partsEn = [];
    if (econ.levels > 0) {
      partsRu.push("+" + econ.levels + " ур.");
      partsEn.push("+" + econ.levels + " Lv.");
    }
    if (econ.resAmt > 0 && econ.resKey) {
      const ri = RES.indexOf(econ.resKey);
      partsRu.push("+" + econ.resAmt + " " + NAMES.res[ri][0]);
      partsEn.push("+" + econ.resAmt + " " + NAMES.res[ri][1]);
    }
    econRu = " · Развитие: " + partsRu.join(", ");
    econEn = " · Economy: " + partsEn.join(", ");
  }
  if (fundingOnly) {
    return done(
      g,
      k.name.ru + " · Помощь державе · −" + cost + " золота" + armyRu + econRu + ".",
      k.name.en + " · Realm aid · −" + cost + " gold" + armyEn + econEn + ".",
      { armyBoost, econGold, econ },
    );
  }
  return done(
    g,
    k.name.ru +
      " · Репутация " +
      k.favor +
      "%" +
      (relief > 0 ? " · Мир −" + relief + "%" : "") +
      " · −" +
      cost +
      " золота" +
      armyRu +
      econRu +
      ".",
    k.name.en +
      " · Standing " +
      k.favor +
      "%" +
      (relief > 0 ? " · World −" + relief + "%" : "") +
      " · −" +
      cost +
      " gold" +
      armyEn +
      econEn +
      ".",
    { armyBoost, econGold, econ },
  );
}

function cityMagicCheck(g, essenceCost) {
  ensureDarkState(g);
  if (g.battle) return { err: refusal("active") };
  const army = activeArmy(g);
  const members = army ? armyParties(g, army) : null;
  const p = members ? members[0] : party(g);
  if (!p || (members ? members.some(isShadow) : isShadow(p))) return { err: refusal("shadow") };
  if (members ? members.some((q) => blockingEnemy(g, q)) : blockingEnemy(g, p))
    return { err: refusal("occupied") };
  const s = siteAt(g, p);
  if (!s || s.type !== "city" || s.factionId > 0)
    return { err: refusal(s?.type === "city" ? "foreignCity" : "city") };
  if ((g.darkEssence || 0) < essenceCost) return { err: refusal("essence") };
  return { p, city: s, army, members };
}

export function castShadowPath(g) {
  const { err, p, army, members } = cityMagicCheck(g, DARK_COSTS.shadowPath.essence);
  if (err) return err;
  const ownCities = cities(g);
  const okSpot = (pt) =>
    valid(pt.x, pt.y, g) &&
    tile(g, pt) !== 5 &&
    !siteAt(g, pt) &&
    !g.parties.some((q) => !q.plane && distance(q, pt) === 0) &&
    !enemyAt(g, { ...pt, plane: 0 }) &&
    ownCities.every((c) => distance(c, pt) >= 10);
  let dest = null;
  for (let i = 0; i < 6000; i++) {
    const pt = { x: roll(g, 1, g.size), y: roll(g, 1, g.size) };
    if (okSpot(pt)) {
      dest = pt;
      break;
    }
  }
  if (!dest) {
    for (let y = 1; y <= g.size && !dest; y++)
      for (let x = 1; x <= g.size && !dest; x++)
        if (okSpot({ x, y })) dest = { x, y };
  }
  if (!dest) return refusal("noSpot");
  g.darkEssence -= DARK_COSTS.shadowPath.essence;
  adjustReputation(g, DARK_COSTS.shadowPath.rep);
  if (members) {
    for (const q of members) {
      q.x = dest.x;
      q.y = dest.y;
    }
  } else {
    leaveArmy(g, p.id, true);
    p.x = dest.x;
    p.y = dest.y;
  }
  reveal(g, p);
  syncCityDefense(g, { dissolve: false, rollFn: roll });
  const labelRu = army
    ? armyName(army, "ru", g) + " (" + members.length + " отр.)"
    : partyName(p, "ru");
  const labelEn = army
    ? armyName(army, "en", g) + " (" + members.length + " companies)"
    : partyName(p, "en");
  return done(
    g,
    "Путь теней перенёс " +
      labelRu +
      " в (" +
      dest.x +
      ", " +
      dest.y +
      ") · Эссенция −" +
      DARK_COSTS.shadowPath.essence +
      ".",
    "Shadow Path teleported " +
      labelEn +
      " to (" +
      dest.x +
      ", " +
      dest.y +
      ") · Essence −" +
      DARK_COSTS.shadowPath.essence +
      ".",
    { kind: "veil", dest },
  );
}

export function hasOtherFreeSurfaceParty(g, exclude = party(g)) {
  if (!g || !exclude) return false;
  const skip = Array.isArray(exclude)
    ? new Set(exclude.map((q) => q.id))
    : new Set([exclude.id]);
  return g.parties.some(
    (q) =>
      !q.plane &&
      !skip.has(q.id) &&
      !blockingEnemy(g, q) &&
      crew(g, q.id).some(heroAlive),
  );
}

export function hasDemonBloodMember(g, target = null) {
  if (!g) return false;
  const army = target ? null : activeArmy(g);
  const list = Array.isArray(target)
    ? target
    : target
      ? [target]
      : army
        ? armyParties(g, army)
        : party(g)
          ? [party(g)]
          : [];
  return list.some((q) => crew(g, q.id).some((h) => (h.demonBlood || 0) > 0));
}

export function enterVeilCost(g, target = null) {
  if (hasDemonBloodMember(g, target)) {
    return { essence: 0, rep: 0, free: true };
  }
  return {
    essence: DARK_COSTS.enterVeil.essence,
    rep: DARK_COSTS.enterVeil.rep,
    free: false,
  };
}

export function castEnterVeilCity(g) {
  const preArmy = activeArmy(g);
  const preTarget = preArmy ? armyParties(g, preArmy) : party(g);
  const cost = enterVeilCost(g, preTarget);
  const { err, p, army, members } = cityMagicCheck(g, cost.essence);
  if (err) return err;
  if (!hasOtherFreeSurfaceParty(g, members || p)) return refusal("lastSurfaceParty");
  if (cost.essence > 0) g.darkEssence -= cost.essence;
  if (cost.rep > 0) adjustReputation(g, cost.rep);
  if (members) {
    for (const q of members) q.plane = 1;
  } else {
    leaveArmy(g, p.id, true);
    p.plane = 1;
  }
  ensureShadowState(g);
  const stepRes = cleanseStep(g, p);
  const labelRu = army
    ? armyName(army, "ru", g) + " (" + members.length + " отр.) ушла"
    : partyName(p, "ru") + " ушёл";
  const labelEn = army
    ? armyName(army, "en", g) + " (" + members.length + " companies)"
    : partyName(p, "en");
  const costNoteRu = cost.free
    ? "бесплатно — Дети Пелены"
    : "Эссенция −" + cost.essence;
  const costNoteEn = cost.free
    ? "free — Children of the Veil"
    : "Essence −" + cost.essence;
  return done(
    g,
    labelRu +
      " за Пелену из города (" +
      costNoteRu +
      ")." +
      (stepRes.cleared > 0 ? " Очищено: " + stepRes.cleared + "." : ""),
    labelEn +
      " entered the Shadow World from the city (" +
      costNoteEn +
      ")." +
      (stepRes.cleared > 0 ? " Cleansed: " + stepRes.cleared + "." : ""),
    { kind: "veil", planeSwitch: true, free: cost.free },
  );
}

export function castTeleportCity(g, cityId) {
  const { err, p, city, army, members } = cityMagicCheck(g, DARK_COSTS.teleportCity.essence);
  if (err) return err;
  const target = cities(g).find((c) => c.id === Number(cityId));
  if (!target || target.id === city.id) return refusal("city");
  g.darkEssence -= DARK_COSTS.teleportCity.essence;
  adjustReputation(g, DARK_COSTS.teleportCity.rep);
  if (members) {
    for (const q of members) {
      q.x = target.x;
      q.y = target.y;
    }
  } else {
    leaveArmy(g, p.id, true);
    p.x = target.x;
    p.y = target.y;
  }
  reveal(g, p);
  syncCityDefense(g, { dissolve: false, rollFn: roll });
  const labelRu = army
    ? armyName(army, "ru", g) + " (" + members.length + " отр.) переместилась"
    : partyName(p, "ru") + " переместился";
  const labelEn = army
    ? armyName(army, "en", g) + " (" + members.length + " companies)"
    : partyName(p, "en");
  return done(
    g,
    labelRu +
      " в " +
      target.name.ru +
      " · Эссенция −" +
      DARK_COSTS.teleportCity.essence +
      ".",
    labelEn +
      " teleported to " +
      target.name.en +
      " · Essence −" +
      DARK_COSTS.teleportCity.essence +
      ".",
    { kind: "veil", target },
  );
}

export const GHOST_MIN = 100;
export function ghostQuote(g, cityId, level) {
  const city = cities(g).find(c => c.id === cityId);
  const max = Math.max(0, Math.min((city?.humans || 0) - 1, g.souls || 0));
  const validLevel = Number.isSafeInteger(level) && level >= GHOST_MIN;
  const risk = validLevel && (g.epoch === 1 || g.epoch === 2) ? Math.min(1, level / 100000) : 0;
  return { city, max, risk, rep: validLevel ? 1 + Math.ceil(level / 1000) : 0,
    ok: !!city && validLevel && level <= max && !unfinishedBattle(g) };
}

export function summonGhosts(g, cityId, level) {
  if (unfinishedBattle(g)) return refusal("active");
  const { city, risk, rep, ok } = ghostQuote(g, cityId, level);
  if (!ok) return refusal(level > (g.souls || 0) ? "soulsLow" : "ghostCost");
  g.altarUnlocked = true;
  city.humans -= level;
  g.souls -= level;
  g.ghosts ??= [];
  let unit = g.ghosts.find(u => !distance(u, city));
  if (!unit) {
    unit = { id: g.nextEnemy++, x: city.x, y: city.y, level: 0, ghost: true };
    g.ghosts.push(unit);
  }
  unit.level += level;
  adjustReputation(g, rep);
  const result = done(g,
    city.name.ru + " · Призваны призраки +" + level + " · Недоверие +" + rep + "%",
    city.name.en + " · Ghosts summoned +" + level + " · Distrust +" + rep + "%",
    { kind: "veil", unit });
  if (risk && random(g) < risk) result.epochEvent = enterChaos(g, "ghosts");
  return result;
}

function advanceGhost(g, unit, to) {
  const city = siteAt(g, to);
  if (city?.type === "city" && city.factionId > 0 && city.humans > 0) {
    const fk = kingdomById(g, city.factionId);
    siegeByMonster(g, unit, city);
    if (city.humans <= 0) {
      g.militia = (g.militia || []).filter(m => m.cityId !== city.id);
      const stillAlive = fk && factionCities(g, fk.id).some((c) => c.humans > 0);
      cleanupFallen(g, note);
      if (fk && !stillAlive) {
        adjustReputation(g, 10);
        note(
          g,
          "Призраки уничтожили королевство «" + fk.name.ru + "» · Недоверие мира +10%.",
          'Ghosts destroyed "' + fk.name.en + '" · World distrust +10%.',
          "siege",
        );
      }
    }
  } else {
    unit.x = to.x;
    unit.y = to.y;
    reveal(g, unit, 1);
    const other = g.ghosts.find(u => u !== unit && !distance(u, unit));
    if (other) {
      unit.level += other.level;
      if (other.lastOrderDay !== undefined) {
        unit.lastOrderDay = Math.max(unit.lastOrderDay ?? 0, other.lastOrderDay);
      }
      other.gone = true;
      g.ghosts = g.ghosts.filter(u => u !== other);
    }
    intercept(g, unit);
    clashArmy(g, unit);
    if (g.armies?.some(a => a.level <= 0)) g.armies = g.armies.filter(a => a.level > 0);
  }
  if (unit.gone) g.ghosts = g.ghosts.filter(u => u !== unit);
}

export function stepGhost(g, id, x, y) {
  if (unfinishedBattle(g)) return refusal("active");
  const unit = g.ghosts?.find(u => u.id === id);
  if (!unit || !valid(x, y, g) || distance(unit, {x, y}) !== 1 ||
      unit.lastOrderDay === elapsedWorldDay(g)) return refusal("ghostOrder");
  const cost = unit.level;
  if (!(g.souls >= cost)) return refusal("soulsLow");
  g.souls -= cost;
  unit.lastOrderDay = elapsedWorldDay(g);
  advanceGhost(g, unit, {x, y});
  if (g.epoch === 2) checkEpochTransitions(g);
  return done(g, "Приказ призракам · Души −" + cost + " · Осталось силы " + unit.level,
    "Ghost order · Souls −" + cost + " · Strength left " + unit.level, {kind: "veil", unit});
}

export function ghostTurn(g) {
  if (!g.ghosts?.length) return;
  const towns = allCities(g).filter(c => c.factionId > 0);
  // Iterate the original roster. A unit absorbed before its turn loses its move.
  for (const unit of g.ghosts) {
    if (unit.gone) continue;
    let target = null, best = Infinity;
    for (const c of towns) {
      if (c.humans <= 0) continue;
      const d = distance(unit, c);
      if (d < best) { target = c; best = d; }
    }
    for (const army of g.armies || []) {
      if (army.level <= 0 || !(army.factionId > 0)) continue;
      const d = distance(unit, army);
      if (d < best) { target = army; best = d; }
    }
    if (!target) continue;
    const to = { x: unit.x, y: unit.y, ai: 1 };
    enemyStep(g, to, target);
    advanceGhost(g, unit, to);
  }
}
export function castCityWaygate(g, target = "auto") {
  const { err, city } = cityMagicCheck(g, DARK_COSTS.cityWaygate.essence);
  if (err) return err;
  if (waygateDestination(g).mode === "none") return refusal("noOtherWorlds");
  return jumpWorld(g, target, true, city, { viaCity: true });
}

export function demonicForgeCity(g) {
  const p = party(g);
  if (!p || isShadow(p) || blockingEnemy(g, p)) return null;
  const city = siteAt(g, p);
  return city?.type === "city" && !(city.factionId > 0) ? city : null;
}

export function forgeDemonicItem(g, cityId) {
  ensureDarkState(g);
  if (unfinishedBattle(g)) return refusal("active");
  const p = party(g);
  if (!p || isShadow(p)) return refusal("shadow");
  if (blockingEnemy(g, p)) return refusal("occupied");
  const city = demonicForgeCity(g);
  if (!city || (cityId != null && cityId !== city.id)) return refusal("city");
  if (!Gear.maximum(g)) return refusal("forge");
  if (Gear.storeFull(g)) return refusal("storeFull");
  if (g.darkEssence < DARK_COSTS.demonicForge.essence) return refusal("essence");
  if (city.humans < DARK_COSTS.demonicForge.humans + 1) return refusal("people");
  const k = roll(g, 1, 6);
  city.humans -= DARK_COSTS.demonicForge.humans;
  g.darkEssence -= DARK_COSTS.demonicForge.essence;
  adjustReputation(g, DARK_COSTS.demonicForge.rep);
  const created = Gear.forgeDemonic(g, k, () => random(g));
  const title = created.slot === "weapon" ? weaponName : armourName;
  const eff = created.demonEffect ? Gear.demonEffectInfo(created.demonEffect) : null;
  return done(
    g,
    "Выкован Демонический предмет Т6: " +
      title(created.equipmentClass, "ru") +
      (eff ? " [" + eff.ru + "]" : "") +
      " · Эссенция −" +
      DARK_COSTS.demonicForge.essence +
      ", жители −" +
      DARK_COSTS.demonicForge.humans +
      ", недоверие +" +
      DARK_COSTS.demonicForge.rep +
      "%.",
    "Forged Demonic T6 item: " +
      title(created.equipmentClass, "en") +
      (eff ? " [" + eff.en + "]" : "") +
      " · Essence −" +
      DARK_COSTS.demonicForge.essence +
      ", residents −" +
      DARK_COSTS.demonicForge.humans +
      ", distrust +" +
      DARK_COSTS.demonicForge.rep +
      "%.",
    { kind: "veil", item: created },
  );
}

export function canHolyForge(g) {
  const unlocked = (g?.reputation || 0) < 0;
  const usedToday = g?.forge?.sacredDay === sacredDayKey(g);
  const storeFull = Gear.storeFull(g);
  const lowGold = (g?.gold || 0) < SACRED_FORGE_COST;
  const inBattle = unfinishedBattle(g);
  return {
    unlocked,
    usedToday,
    storeFull,
    lowGold,
    inBattle,
    cost: SACRED_FORGE_COST,
    ok: unlocked && !usedToday && !storeFull && !lowGold && !inBattle,
  };
}

export function forgeSacredGold(g) {
  ensureDarkState(g);
  if (unfinishedBattle(g)) return refusal("active");
  if ((g.reputation || 0) >= 0) return refusal("sacredOnly");
  const dayKey = sacredDayKey(g);
  if (g.forge?.sacredDay === dayKey) return refusal("sacredToday");
  if (Gear.storeFull(g)) return refusal("storeFull");
  if ((g.gold || 0) < SACRED_FORGE_COST) return refusal("gold");
  g.gold -= SACRED_FORGE_COST;
  g.forge.sacredDay = dayKey;
  const k = roll(g, 1, 6);
  const created = Gear.forgeSacred(g, k, () => random(g));
  const title = created.slot === "weapon" ? weaponName : armourName;
  return done(
    g,
    "Святая кузня · Выкована Священная вещь Т6 — " +
      title(created.equipmentClass, "ru") +
      " (в Хранилище) · −" +
      SACRED_FORGE_COST.toLocaleString("ru") +
      " золота.",
    "Holy Forge · Forged Sacred T6 " +
      title(created.equipmentClass, "en") +
      " (to Storage) · −" +
      SACRED_FORGE_COST.toLocaleString("en") +
      " gold.",
    { kind: "build", item: created },
  );
}

export function toggleAutoSacred(g) {
  if (!g?.forge) return false;
  if (g.forge.autoSacred) {
    g.forge.autoSacred = false;
    return true;
  }
  if ((g.reputation || 0) >= 0) return false;
  if (Gear.storeFull(g)) return false;
  g.forge.autoSacred = true;
  return true;
}

export function pilgrimageConsecrate(g, kind = null) {
  ensureDarkState(g);
  if (g.battle) return refusal("active");
  const entry = pilgrimageCapitalAt(g);
  if (!entry) return refusal("pilgrimageSite");
  if (Gear.storeFull(g)) return refusal("storeFull");
  if ((g.darkEssence || 0) < DARK_COSTS.pilgrimage.essence) return refusal("essence");
  const k = Number.isInteger(kind) && kind >= 1 && kind <= 6 ? kind : roll(g, 1, 6);
  g.darkEssence -= DARK_COSTS.pilgrimage.essence;
  changeFavor(entry.kingdom, 30);
  adjustReputation(g, DARK_COSTS.pilgrimage.rep);
  const created = Gear.forgeSacred(g, k, () => random(g));
  const title = created.slot === "weapon" ? weaponName : armourName;
  return done(
    g,
    "Паломничество в " +
      entry.capital.name.ru +
      "! Освящена Пелена (−" +
      DARK_COSTS.pilgrimage.essence +
      " Эссенции): на склад поступила Священная вещь Т6 — " +
      title(created.equipmentClass, "ru") +
      ". Репутация " +
      DARK_COSTS.pilgrimage.rep +
      "%.",
    "Pilgrimage to " +
      entry.capital.name.en +
      "! Consecrated the Veil (−" +
      DARK_COSTS.pilgrimage.essence +
      " Essence): received Sacred T6 " +
      title(created.equipmentClass, "en") +
      " in Storage. Reputation " +
      DARK_COSTS.pilgrimage.rep +
      "%.",
    { kind: "build", item: created },
  );
}

// ============================================================================
// EPOCHS OF THE WORLD (Veil -> Kingdoms -> Empire -> Chaos -> Collapse / Salvation)
// ============================================================================
export function enterChaos(g, cause = "empire") {
  ensureKingdomState(g);
  ensureEpochState(g);
  const totalDay = Math.max(1, worldDayTotal(g));
  g.epoch = 3;
  g.playerDominionDays = 0;
  g.playerDominionShown = false;
  g.epochDays[3] = totalDay;
  g.chaosTotalDay = totalDay;
  g.day = totalDay;
  g.finished = false;
  g.stage = 0;
  g.closed = 0;
  g.crisis = null;
  if (g.shadow) g.shadow.nextBossAt = 0;
  const heg = g.hegemonName ? { ...g.hegemonName } : null;
  g.pendingEpochEvent = {
    type: cause === "empire" ? "chaosEmpire" : "chaosGhosts",
    hegemon: heg,
    day: g.day,
    totalDay,
  };
  if (cause === "empire") {
    note(
      g,
      "Империя" +
        (heg ? " «" + heg.ru + "»" : "") +
        " пала, но её колдуны провели последний обряд, вновь призвав Пелену в мир! Наступила Эпоха Хаоса — время пошло вспять (" +
        g.day +
        " дн. до гибели мира).",
      "The Empire" +
        (heg ? ' "' + heg.en + '"' : "") +
        " has fallen, yet its sorcerers completed a final rite, summoning the Veil back into the world! The Age of Chaos begins — time flows backward (" +
        g.day +
        " days until world collapse).",
      "veil",
    );
  } else {
    note(
      g,
      "Призыв призраков разорвал Пелену! Наступила Эпоха Хаоса — Разрывы рвут небо каждый день, а время мира пошло вспять (" +
        g.day +
        " дн. до гибели).",
      "Summoning ghosts tore the Veil! The Age of Chaos begins — Tears open every day and world time runs backward (" +
        g.day +
        " days until collapse).",
      "veil",
    );
  }
  return g.pendingEpochEvent;
}

export function checkEpochTransitions(g) {
  ensureEpochState(g);
  // Epoch 1 (Kingdoms) -> Epoch 2 (Empire)
  if (g.epoch === 1 && g.finished) {
    if (veilTotal(g) === 0 && shadowMonsterTotal(g) === 0 && (g.kingdoms || []).length > 0) {
      let topK = null,
        topPop = 0,
        topCities = 0,
        totalPop = 0;
      for (const k of g.kingdoms) {
        const cs = factionCities(g, k.id).filter((c) => c.humans > 0);
        const pop = cs.reduce((a, c) => a + c.humans, 0);
        totalPop += pop;
        if (pop > topPop || (pop === topPop && topK && k.id < topK.id)) {
          topPop = pop;
          topCities = cs.length;
          topK = k;
        }
      }
      const otherPop = totalPop - topPop;
      const playerCities = cities(g).filter((c) => c.humans > 0).length;
      const minHegCities = Math.max(5, playerCities * 2);
      if (
        topK &&
        topPop >= 10000 &&
        topCities >= minHegCities &&
        topPop >= 100 * (otherPop + 1)
      ) {
        g.epoch = 2;
        g.epochDays[2] = g.day;
        g.hegemonId = topK.id;
        topK.wasHegemon = true;
        g.hegemonName = { ...topK.name };
        setWar(g, topK.id, 0, true);
        g.pendingEpochEvent = {
          type: "empire",
          hegemon: { ...topK.name },
          pop: topPop,
          cities: topCities,
          day: g.day,
        };
        note(
          g,
          "Наступила Эпоха Империи! " +
            kingdomTitle(g, topK, "ru") +
            " подчинило мир и объявило вам вечную войну.",
          "The Age of Empire has begun! " +
            kingdomTitle(g, topK, "en") +
            " claimed dominion over the world and declared eternal war on you.",
          "siege",
        );
        return "empire";
      }
    }
    return null;
  }
  // Epoch 2 (Empire) -> Epoch 3 (Chaos) when Hegemon falls to <= 1 city
  if (g.epoch === 2) {
    const leftCities = g.hegemonId
      ? factionCities(g, g.hegemonId).filter((c) => c.humans > 0).length
      : 0;
    if (leftCities <= 1) {
      enterChaos(g, "empire");
      return "chaosEmpire";
    }
  }
  return null;
}

function collapseCurrentWorld(g) {
  ensureEpochState(g);
  const curIdx = g.worldIndex ?? 0;
  const totalDay = worldDayTotal(g);
  if (!g.destroyedWorlds.includes(curIdx)) g.destroyedWorlds.push(curIdx);
  g.worldSnapshots ??= [];
  g.worldSnapshots[curIdx] = { ...snapshotCurrentWorld(g), destroyed: true };
  g.worlds[curIdx] = {
    day: 0,
    chaosTotalDay: totalDay,
    size: g.size,
    victoryDay: g.victoryDay ?? null,
    saved: false,
    destroyed: true,
    biome: g.biome ?? null,
    biomeRegion: g.biomeRegion ?? null,
  };
  g.forge.pile = [];
  g.forge.work = 0;
  delete g.dawn;
  delete g.exitPing;
  clearGroupBattle(g);
  g.battle = null;
  if (g.tournament) g.tournament = null;

  const used = new Set(savedWorldIndices(g));
  let freeIdx = -1;
  for (let i = 0; i < MAX_WORLDS; i++) {
    if (!used.has(i)) {
      freeIdx = i;
      break;
    }
  }
  if (freeIdx >= 0) {
    g.militia = [];
    g.sites = [];
    g.roads = [];
    g.enemies = [];
    g.ghosts = [];
    g.closed = 0;
    g.stage = 0;
    g.finished = false;
    g.crisis = null;
    g.shadow = null;
    g.reputation = 0;
    g.kingdoms = [];
    g.usedKingdomNames = [];
    g.paletteVersion = 2;
    g.armies = [];
    g.epoch = 0;
    g.epochDays = [0, null, null, null];
    g.hegemonId = null;
    g.hegemonName = null;
    g.coalitionTargetId = null;
    g.playerDominionDays = 0;
    g.playerDominionShown = false;
    g.chaosTotalDay = null;
    g.elapsedDays = 0;
    g.allWorldsDestroyed = false;
    delete g.victoryDay;
    delete g.scry;
    g.day = 0;
    const worldBase = Number.isInteger(g.worldSeed) ? g.worldSeed >>> 0 : (g.seed >>> 0);
    g.worldSeed = worldBase;
    g.seed = (worldBase ^ Math.imul((freeIdx + 1) >>> 0, 0x9e3779b1)) >>> 0;
    g.size = roll(g, 50, 150);
    const unlocked = Math.min(5, Math.max(0, freeIdx - 1));
    landscape(g, freeIdx ? roll(g, unlocked ? 1 : 0, unlocked) : 0);
    g.jumps = Math.max(g.jumps + 1, freeIdx);
    g.worldIndex = freeIdx;
    for (const q of g.parties) {
      q.plane = 0;
      q.move = Math.min(32, Math.max(q.move, 24));
      Object.assign(q, freeLand(g));
      q.blood = 0;
      reveal(g, q);
    }
    pruneArmies(g);
    ensureExit(g);
    generateRuins(g);
    g.pendingEpochEvent = {
      type: "worldCollapsed",
      collapsedWorld: curIdx + 1,
      newWorld: freeIdx + 1,
      isNew: true,
      totalDay,
    };
    return done(
      g,
      "Мир #" + (curIdx + 1) + " погиб в Хаосе! Отряды выбросило в новый Мир #" + (freeIdx + 1) + ".",
      "World #" + (curIdx + 1) + " collapsed in Chaos! Companies were cast into new World #" + (freeIdx + 1) + ".",
      { kind: "veil", collapsed: true, epochEvent: g.pendingEpochEvent },
    );
  }
  const survivors = savedWorldIndices(g).filter(
    (i) => i !== curIdx && !isWorldDestroyed(g, i) && g.worldSnapshots?.[i],
  );
  if (survivors.length > 0) {
    const destIdx = survivors[roll(g, 0, survivors.length - 1)];
    restoreWorldSnapshot(g, g.worldSnapshots[destIdx]);
    for (const q of g.parties) {
      q.plane = 0;
      q.move = Math.min(32, Math.max(q.move, 24));
      Object.assign(q, freeLand(g));
      q.blood = 0;
      reveal(g, q);
    }
    pruneArmies(g);
    g.pendingEpochEvent = {
      type: "worldCollapsed",
      collapsedWorld: curIdx + 1,
      newWorld: destIdx + 1,
      isNew: false,
      totalDay,
    };
    return done(
      g,
      "Мир #" + (curIdx + 1) + " погиб в Хаосе! Отряды выбросило в Мир #" + (destIdx + 1) + ".",
      "World #" + (curIdx + 1) + " collapsed in Chaos! Companies were cast into World #" + (destIdx + 1) + ".",
      { kind: "veil", collapsed: true, epochEvent: g.pendingEpochEvent },
    );
  }
  // All 8 worlds destroyed -> End of Time finale
  g.allWorldsDestroyed = true;
  g.pendingEpochEvent = {
    type: "allWorldsDestroyed",
    collapsedWorld: curIdx + 1,
    totalDay,
  };
  return done(
    g,
    "Мир #" + (curIdx + 1) + " пал последним — все 8 миров поглощены Хаосом!",
    "World #" + (curIdx + 1) + " was the last to fall — all 8 worlds have been consumed by Chaos!",
    { kind: "veil", collapsed: true, allDestroyed: true, epochEvent: g.pendingEpochEvent },
  );
}

export function applySmartFormation(g, spec) {
  if (!g || !spec || !Array.isArray(spec.slots) || !spec.slots.length) {
    return refusal("stage");
  }
  if (unfinishedBattle(g)) return refusal("active");
  const pid = spec.partyId ?? g.selected;
  const p = g.parties.find((q) => q.id === pid);
  if (!p) return refusal("stage");
  const roster = crew(g, p.id);
  const byId = new Map(roster.map((h) => [h.id, h]));
  const usedIds = new Set();
  const usedPos = new Set();
  for (const s of spec.slots) {
    const h = byId.get(s.heroId);
    const pos = Math.trunc(Number(s.pos));
    if (!h || usedIds.has(h.id) || pos < 1 || pos > 5 || usedPos.has(pos)) {
      return refusal("stage");
    }
    if (s.targetClass != null && ![1, 2, 3].includes(s.targetClass)) {
      return refusal("stage");
    }
    usedIds.add(h.id);
    usedPos.add(pos);
  }
  const lockedIds = isTournamentLockedParty(g, p.id)
    ? new Set(g.tournament.rosters[p.id] || [])
    : null;
  if (lockedIds) {
    if (usedIds.size !== lockedIds.size || [...lockedIds].some((id) => !usedIds.has(id))) {
      return refusal("tournamentLock");
    }
  }
  const hasClassChange = spec.slots.some(
    (s) => s.targetClass && s.targetClass !== byId.get(s.heroId).weapon.equipmentClass,
  );
  if (hasClassChange && Gear.equipmentLocked(g, p.id)) {
    return refusal("active");
  }
  let changedSlots = 0;
  let changedClasses = 0;
  let unequipped = 0;
  for (const h of roster) {
    if (!usedIds.has(h.id) && (h.groupId === 1 || h.partyPosition !== 0)) {
      h.groupId = 0;
      h.partyPosition = 0;
      changedSlots++;
    }
  }
  for (const s of spec.slots) {
    const h = byId.get(s.heroId);
    const pos = Math.trunc(Number(s.pos));
    if (h.groupId !== 1 || h.partyPosition !== pos) changedSlots++;
    h.groupId = 1;
    h.partyPosition = pos;
    if (s.targetClass && s.targetClass !== h.weapon.equipmentClass) {
      changedClasses++;
      if (h.weapon?.id) {
        g.forge.store.push(h.weapon);
        unequipped++;
      }
      if (h.armour?.id) {
        g.forge.store.push(h.armour);
        unequipped++;
      }
      h.weapon = { level: 0, equipmentClass: s.targetClass };
      h.armour = { level: 0, equipmentClass: 0 };
    }
  }
  syncHealth(crew(g, p.id));
  const ruParts = ["Строй отряда обновлён."];
  const enParts = ["Company formation updated."];
  if (changedClasses) {
    ruParts.push("Сменено классов: " + changedClasses + ".");
    enParts.push("Classes changed: " + changedClasses + ".");
  }
  if (unequipped) {
    ruParts.push("Снятое снаряжение (" + unequipped + ") отправлено на Склад.");
    enParts.push("Unequipped gear (" + unequipped + ") moved to Storage.");
  }
  return {
    ok: true,
    changedSlots,
    changedClasses,
    unequipped,
    ru: ruParts.join(" "),
    en: enParts.join(" "),
  };
}

// ============================================================================
// Royal Tournament (v0.15ia)
// Independent of any specific town object; any proclaimed Capital opens it.
// ============================================================================

export function capitalCity(g) {
  return cities(g).find((c) => !!c.metropolis) || null;
}

export function ensureTournamentState(g) {
  if (!g) return;
  if (!Array.isArray(g.tournamentHistory)) g.tournamentHistory = [];
  if (!Number.isInteger(g.nextTournament) || g.nextTournament < 1) {
    g.nextTournament = g.tournamentHistory.length + 1;
  }
  if (g.championPartyId === undefined) g.championPartyId = null;
  if (g.tournament === undefined) g.tournament = null;
}

export function isTournamentLockedParty(g, partyId) {
  const tr = g?.tournament;
  return !!(tr && Array.isArray(tr.activeIds) && tr.activeIds.includes(partyId));
}

export function isTournamentLockedHero(g, heroId) {
  const tr = g?.tournament;
  if (!tr || !Array.isArray(tr.activeIds)) return false;
  for (const pid of tr.activeIds) {
    const list = tr.rosters?.[pid];
    if (Array.isArray(list) && list.includes(heroId)) return true;
  }
  return false;
}

function shuffleWithRng(g, list) {
  const arr = list.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = roll(g, 0, i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildTournamentRound(g, tr, roundNum, participantIds) {
  const shuffled = shuffleWithRng(g, participantIds);
  const nextMatches = [];
  let nextId = tr.nextMatchId || 1;
  const count = shuffled.length;
  for (let i = 0; i < count; i += 2) {
    const aId = shuffled[i];
    const bId = i + 1 < count ? shuffled[i + 1] : null;
    const pA = g.parties.find((q) => q.id === aId);
    const pB = bId != null ? g.parties.find((q) => q.id === bId) : null;
    const aName = pA ? { ru: partyName(pA, "ru"), en: partyName(pA, "en") } : { ru: "#" + aId, en: "#" + aId };
    const bName = pB ? { ru: partyName(pB, "ru"), en: partyName(pB, "en") } : null;
    if (bId == null) {
      nextMatches.push({
        id: nextId++,
        round: roundNum,
        aId,
        bId: null,
        aName,
        bName: null,
        status: "done",
        outcome: "bye",
        winnerIds: [aId],
        hours: 0,
      });
    } else {
      nextMatches.push({
        id: nextId++,
        round: roundNum,
        aId,
        bId,
        aName,
        bName,
        status: "pending",
        outcome: null,
        winnerIds: [],
        hours: 0,
      });
    }
  }
  tr.nextMatchId = nextId;
  tr.matches.push(...nextMatches);
}

export function startTournament(g) {
  ensureTournamentState(g);
  if (unfinishedBattle(g)) return refusal("active");
  if (!capitalCity(g)) return refusal("tournamentNoCapital");
  if (g.tournament) return { ok: true, tournament: g.tournament };
  if ((g.parties || []).length < 2) return refusal("tournamentMinParties");

  const rosters = {};
  const activeIds = [];
  for (const p of g.parties) {
    const line = crew(g, p.id).filter((h) => h.groupId === 1);
    rosters[p.id] = line.map((h) => h.id);
    activeIds.push(p.id);
  }
  const id = g.nextTournament++;
  const tr = {
    id,
    startedDay: g.day,
    round: 1,
    nextMatchId: 1,
    participants: activeIds.length,
    rosters,
    activeIds,
    matches: [],
  };
  buildTournamentRound(g, tr, 1, activeIds);
  g.tournament = tr;
  return done(
    g,
    "Объявлен Королевский турнир #" + id + "! В сетку включены все отряды (" + activeIds.length + ").",
    "Royal Tournament #" + id + " has begun! All companies (" + activeIds.length + ") entered the bracket.",
    { kind: "build", tournament: tr },
  );
}

export function tournamentPartyIssues(g, partyId) {
  const tr = g?.tournament;
  const issues = [];
  const cap = capitalCity(g);
  const p = (g.parties || []).find((q) => q.id === partyId);
  if (!cap) {
    issues.push({
      code: "noCapital",
      ru: "В этом мире не назначена Столица (город ур. 200+).",
      en: "No Capital (town Lv. 200+) is proclaimed in this world.",
    });
  }
  if (!p) {
    issues.push({
      code: "missing",
      ru: "Отряд больше не существует.",
      en: "Company no longer exists.",
    });
    return { ok: false, issues };
  }
  if (cap && (p.plane || distance(p, cap) !== 0)) {
    issues.push({
      code: "notInCapital",
      ru: "Отряд не в Столице «" + cap.name.ru + "» (" + cap.x + ", " + cap.y + ").",
      en: 'Company is not in Capital "' + cap.name.en + '" (' + cap.x + ", " + cap.y + ").",
    });
  }
  if (blockingEnemy(g, p)) {
    issues.push({
      code: "occupied",
      ru: "Отряд связан боем или находится в плену.",
      en: "Company is engaged by an enemy or captured.",
    });
  }
  const team = crew(g, p.id);
  const active = team.filter((h) => h.groupId === 1);
  const locked = tr?.rosters?.[partyId];
  if (
    !active.length ||
    (Array.isArray(locked) &&
      (active.length !== locked.length || locked.some((id) => !active.some((h) => h.id === id))))
  ) {
    issues.push({
      code: "roster",
      ru: "Зафиксированный состав активной пятёрки нарушен или недоступен.",
      en: "Locked active lineup is incomplete or unavailable.",
    });
  }
  const wounded = active.filter((h) => (h.health?.damage || 0) > 0 || (h.health?.bonusDamage || 0) > 0);
  if (wounded.length) {
    issues.push({
      code: "wounded",
      ru: "Ведущая пятёрка не восстановлена (ранено/неполное HP: " + wounded.length + ").",
      en: "Active lineup is not at full health (" + wounded.length + " injured).",
    });
  }
  if ((p.move || 0) < 24) {
    issues.push({
      code: "hours",
      ru: "Недостаточно часов для боя (" + (p.move || 0) + " / 24 ч).",
      en: "Not enough hours to fight (" + (p.move || 0) + " / 24 h).",
    });
  }
  return { ok: issues.length === 0, issues };
}

export function tournamentMatchStatus(g, matchId) {
  const tr = g?.tournament;
  const m = tr?.matches?.find((x) => x.id === matchId);
  if (!m) return null;
  if (m.status !== "pending") return { match: m, ready: false, a: { ok: true, issues: [] }, b: { ok: true, issues: [] } };
  const a = tournamentPartyIssues(g, m.aId);
  const b = tournamentPartyIssues(g, m.bId);
  return { match: m, ready: a.ok && b.ok, a, b };
}

export function prepareTournamentMatch(g, matchId) {
  if (unfinishedBattle(g)) return refusal("active");
  const st = tournamentMatchStatus(g, matchId);
  if (!st || st.match.status !== "pending") return refusal("stage");
  if (!st.ready) return refusal("tournamentNotReady");
  const m = st.match;
  const pA = g.parties.find((q) => q.id === m.aId);
  const pB = g.parties.find((q) => q.id === m.bId);
  const swapSides = roll(g, 0, 1) === 1;
  const leftP = swapSides ? pB : pA;
  const rightP = swapSides ? pA : pB;
  const leftTeam = crew(g, leftP.id).filter((h) => h.groupId === 1);
  const rightTeam = crew(g, rightP.id).filter((h) => h.groupId === 1);
  const leftStrength = Math.max(1, leftTeam.reduce((s, h) => s + Math.max(1, h.level || 0), 0));
  const rightStrength = Math.max(1, rightTeam.reduce((s, h) => s + Math.max(1, h.level || 0), 0));
  const battle = createTournamentBattle(leftTeam, rightTeam, {
    leftPartyId: leftP.id,
    rightPartyId: rightP.id,
    leftName: { ru: partyName(leftP, "ru"), en: partyName(leftP, "en") },
    rightName: { ru: partyName(rightP, "ru"), en: partyName(rightP, "en") },
    leftStrength,
    rightStrength,
    matchId: m.id,
    rng: () => random(g),
  });
  if (battle.status === "invalid") return refusal("stage");
  g.battle = battle;
  return { ok: true, battle };
}

export function settleTournamentBattle(g, battle = g?.battle) {
  if (!battle?.tournament || battle.status === "active") return refusal("unfinished");
  ensureTournamentState(g);
  const tr = g.tournament;
  const leftP = g.parties.find((q) => q.id === battle.leftPartyId);
  const rightP = g.parties.find((q) => q.id === battle.rightPartyId);

  const snapSide = (pid) => {
    const team = crew(g, pid).filter((x) => x.groupId === 1);
    return team
      .slice()
      .sort((a, b) => a.partyPosition - b.partyPosition)
      .map((h) => {
        const max = maxHealth(h, team);
        return {
          id: h.id,
          level: h.level,
          hp: availableHp(h, max),
          xp: h.currentExp,
          limit: (h.level + 1) * 100,
        };
      });
  };
  const leftPrior = snapSide(battle.leftPartyId);
  const rightPrior = snapSide(battle.rightPartyId);

  const res = applyTournamentBattleResult(battle, g.heroes, { rng: () => random(g) });
  if (!res.ok) return res;

  if (leftP) {
    leftP.acted = true;
    leftP.move -= res.hours;
    leftP.fatigue += res.fatigue;
  }
  if (rightP) {
    rightP.acted = true;
    rightP.move -= res.hours;
    rightP.fatigue += res.fatigue;
  }

  let champion = null;
  let roundAdvanced = false;
  if (tr) {
    const m = tr.matches.find((x) => x.id === battle.matchId);
    if (m && m.status === "pending") {
      m.status = "done";
      m.hours = res.hours;
      if (res.status === "draw") {
        m.outcome = "draw";
        m.winnerIds = [m.aId, m.bId];
      } else {
        const leftWon = res.status === "victory";
        const winId = leftWon ? battle.leftPartyId : battle.rightPartyId;
        const loseId = leftWon ? battle.rightPartyId : battle.leftPartyId;
        m.outcome = winId === m.aId ? "a" : "b";
        m.winnerIds = [winId];
        // Immediately unlock eliminated company's roster!
        tr.activeIds = tr.activeIds.filter((id) => id !== loseId);
      }

      const roundMatches = tr.matches.filter((x) => x.round === tr.round);
      if (roundMatches.every((x) => x.status === "done")) {
        if (tr.activeIds.length === 1) {
          const champId = tr.activeIds[0];
          const champP = g.parties.find((q) => q.id === champId);
          const champName = champP
            ? { ru: partyName(champP, "ru"), en: partyName(champP, "en") }
            : m.aId === champId
              ? m.aName
              : m.bName;
          const runnerId = m.aId === champId ? m.bId : m.aId;
          const runnerP = g.parties.find((q) => q.id === runnerId);
          const runnerName = runnerP
            ? { ru: partyName(runnerP, "ru"), en: partyName(runnerP, "en") }
            : m.aId === runnerId
              ? m.aName
              : m.bName;
          g.championPartyId = champId;
          const histEntry = {
            id: tr.id,
            world: worldNumber(g),
            startedDay: tr.startedDay,
            finishedDay: g.day,
            championId: champId,
            championName: champName,
            runnerUpName: runnerName,
            participants: tr.participants,
            rounds: tr.round,
          };
          g.tournamentHistory.unshift(histEntry);
          champion = histEntry;
          g.tournament = null;
          note(
            g,
            "🏆 Королевский турнир #" + tr.id + " завершён! Чемпион: «" + champName.ru + "» (финалист: «" + runnerName.ru + "»).",
            '🏆 Royal Tournament #' + tr.id + ' complete! Champion: "' + champName.en + '" (runner-up: "' + runnerName.en + '").',
            "build",
          );
        } else if (tr.activeIds.length >= 2) {
          tr.round++;
          buildTournamentRound(g, tr, tr.round, tr.activeIds);
          roundAdvanced = true;
        }
      }
    }
  }

  g.battle = null;
  const report = {
    tournament: true,
    matchId: battle.matchId,
    status: res.status,
    forcedFinish: res.forcedFinish,
    hours: res.hours,
    fatigue: res.fatigue,
    champion,
    roundAdvanced,
    left: {
      partyId: battle.leftPartyId,
      name: battle.leftName,
      won: res.left.won,
      alive: res.left.alive,
      fighters: leftPrior,
      levelUps: res.left.levelUps,
      skillUps: res.left.skillUps,
      moveAfter: leftP?.move ?? 0,
      fatigueAfter: leftP?.fatigue ?? 0,
    },
    right: {
      partyId: battle.rightPartyId,
      name: battle.rightName,
      won: res.right.won,
      alive: res.right.alive,
      fighters: rightPrior,
      levelUps: res.right.levelUps,
      skillUps: res.right.skillUps,
      moveAfter: rightP?.move ?? 0,
      fatigueAfter: rightP?.fatigue ?? 0,
    },
  };
  return { ok: true, report };
}

export function runTournamentFastMatch(g, matchId) {
  const prep = prepareTournamentMatch(g, matchId);
  if (!prep.ok) return prep;
  const b = prep.battle;
  const rng = () => random(g);
  for (let i = 0; i < 180 && b.status === "active"; i++) {
    combatTakeAction(b, "auto", null, rng);
  }
  if (b.status === "active") {
    return {
      ok: true,
      settled: false,
      visual: true,
      battle: b,
      ru: "Бой затянулся — открыт просмотр сражения. С 10-го раунда можно завершить бой принудительно.",
      en: "The match is prolonged — switching to live spectator view. You can force-finish from Round 10.",
    };
  }
  const settled = settleTournamentBattle(g, b);
  if (!settled.ok) return settled;
  return { ok: true, settled: true, visual: false, report: settled.report };
}

const MAP_LAYERS_KEY = "wayfarers.minimap.layers.v1";
export const MAP_LAYER_KEYS = Object.freeze([
  "myRealm",
  "monsters",
  "portals",
  "borders",
  "hostile",
  "neutral",
  "vision",
  "blockers",
]);
function defaultMapLayers() {
  return {
    myRealm: true,
    monsters: true,
    portals: true,
    borders: true,
    hostile: true,
    neutral: true,
    vision: true,
    blockers: true,
  };
}
let mapLayers = (() => {
  const base = defaultMapLayers();
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(MAP_LAYERS_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        for (const k of MAP_LAYER_KEYS) {
          if (typeof parsed[k] === "boolean") base[k] = parsed[k];
        }
      }
    }
  } catch {}
  return base;
})();
function saveMapLayers() {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(MAP_LAYERS_KEY, JSON.stringify(mapLayers));
    }
  } catch {}
}
export function getMapLayers() {
  return { ...mapLayers };
}
export function hasCustomMapLayers() {
  return MAP_LAYER_KEYS.some((k) => !mapLayers[k]);
}
export function setMapLayer(key, value) {
  if (!MAP_LAYER_KEYS.includes(key)) return getMapLayers();
  mapLayers[key] = value === undefined ? !mapLayers[key] : !!value;
  saveMapLayers();
  return getMapLayers();
}
export function setOnlyMapLayer(key) {
  if (!MAP_LAYER_KEYS.includes(key)) return getMapLayers();
  for (const k of MAP_LAYER_KEYS) mapLayers[k] = k === key;
  saveMapLayers();
  return getMapLayers();
}
export function setAllMapLayers(value) {
  const v = !!value;
  for (const k of MAP_LAYER_KEYS) mapLayers[k] = v;
  saveMapLayers();
  return getMapLayers();
}
export function overviewCounts(g, inShadow = false) {
  if (!g) return { myRealm: 0, monsters: 0, portals: 0, hostile: 0, neutral: 0, blockers: 0 };
  if (inShadow) {
    const myRealm = (g.parties || []).filter((p) => p.plane === 1).length;
    const monsters = (g.enemies || []).filter((e) => e.plane === 1 && e.level > 0).length;
    const portals = (g.sites || []).filter((s) => s.type === "tear").length;
    return { myRealm, monsters, portals, hostile: 0, neutral: 0, blockers: 0 };
  }
  const vis0 = computeVisible(g, 0);
  const hVis = computeHumanVisible(g);
  const myTowns = cities(g).filter((c) => c.humans > 0);
  const blockers = myTowns.filter((c) => (c.blockerLevel || 0) > 0).length;
  let monsters = 0;
  for (const e of g.enemies || []) {
    if (e.plane || !(e.level > 0)) continue;
    const mk = idx(e.x, e.y, g);
    if (g.seen[mk] && (vis0[mk] || hVis[mk] || e.boss)) monsters++;
  }
  let portals = 0;
  for (const s of g.sites || []) {
    if (s.type !== "tear" && s.type !== "rift" && s.type !== "exit") continue;
    const mk = idx(s.x, s.y, g);
    if (!g.seen[mk] && s.type !== "tear") continue;
    if ((s.type === "tear" || s.type === "rift") && !s.discovered && !vis0[mk] && !hVis[mk]) continue;
    portals++;
  }
  let hostile = 0, neutral = 0;
  for (const c of allCities(g)) {
    if (!(c.factionId > 0) || !(c.humans > 0)) continue;
    if (!g.seen[idx(c.x, c.y, g)]) continue;
    if (isAtWar(g, 0, c.factionId)) hostile++;
    else neutral++;
  }
  return { myRealm: myTowns.length, monsters, portals, hostile, neutral, blockers };
}
export function describeOverviewTile(g, x, y, langCode = "ru") {
  if (!g || !valid(x, y, g)) return "";
  const isRu = langCode === "ru";
  const tx = (ru, en) => (isRu ? ru : en);
  const mk = idx(x, y, g);
  const coords = x + ", " + y;
  if (!g.seen[mk]) return coords + " · " + tx("Туман войны", "Fog of war");
  const parts = [coords];
  const s = siteAt(g, { x, y });
  if (s) {
    if (s.type === "city") {
      const k = s.factionId > 0 ? kingdomById(g, s.factionId) : null;
      parts.push(
        siteName(s, isRu ? "ru" : "en") +
          (k ? " (" + k.name[isRu ? "ru" : "en"] + (isAtWar(g, 0, k.id) ? " · ⚔" : "") + ")" : "") +
          (s.blockerLevel > 0 ? " · " + tx("Блокиратор ур. ", "Blocker Lv. ") + s.blockerLevel : ""),
      );
    } else if (s.type === "tear") {
      parts.push(tx("Разрыв Пелены", "Veil Tear") + (s.ttl != null ? " (" + s.ttl + " " + tx("дн.", "d") + ")" : ""));
    } else if (s.type === "rift") {
      parts.push(tx("Портал вторжения", "Invasion portal"));
    } else if (s.type === "exit") {
      parts.push(tx("Врата исхода", "Waygate"));
    } else if (s.type === "tower") {
      parts.push(tx("Дозорная башня", "Watchtower"));
    } else if (s.type === "ruins") {
      parts.push(tx("Руины", "Ruins"));
    }
  }
  const vis0 = computeVisible(g, 0);
  const hVis = computeHumanVisible(g);
  if (vis0[mk] || hVis[mk]) {
    const e = enemyAt(g, { x, y });
    if (e && e.level > 0) {
      parts.push(tx("Монстры · сила ", "Monsters · str ") + e.level);
    }
  }
  if (vis0[mk]) {
    const a = armyAt(g, { x, y });
    if (a && a.level > 0) {
      const ak = kingdomById(g, a.factionId);
      parts.push(
        (ak ? ak.name[isRu ? "ru" : "en"] : tx("Армия", "Army")) + " · " + tx("сила ", "str ") + a.level,
      );
    }
  }
  return parts.join(" · ");
}
