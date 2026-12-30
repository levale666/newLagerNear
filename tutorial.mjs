import * as W from "./world.mjs";
import * as H from "./hero.mjs";
import * as B from "./combat.mjs";
import * as Gear from "./gear.mjs";
import { battleMarks } from "./battle-marks.mjs";
import { t, lang, esc, btn, icon } from "./ui.mjs";

export const TUTORIAL_SIZE = 20;

// Hand-crafted 20x20 static map:
// P=0 Plains (Food, 1h), H=1 Hills (Stone, 2h), F=2 Forest (Wood, 3h),
// M=3 Marsh (Herbs, 4h), G=4 Mountains (Ore, 5h), R=5 River (Gems, 5h).
// Center: (10,10)=P start, (11,10)=P x2.0 Town #1, (11,9)=H x2.0 Town #2,
// (10,9)=F x1.8, (12,9)=M x1.8, (12,11)=G x1.8, (14,10)=P monster spawn.
const MAP_ROWS = [
  "FFFFFHHHPPPPMMMMGGGG", // y=1
  "FFFFHHHPPPPPMMMMGGGG", // y=2
  "FFFHHHPPPPPPPMMMGGGG", // y=3
  "FFHHHPPPPPPPPMMMGGGG", // y=4
  "FFHHPPPPPPPPPMMMGGGG", // y=5
  "FHHPPPPPPPPPPPMMGGGG", // y=6
  "FHPPPPPHHHPPMMMMGGGG", // y=7
  "HPPPPPHHHFFMMMMMGGGG", // y=8
  "PPPPPPPHHFHMPPPPGGGG", // y=9  (10,9)=F, (11,9)=H, (12,9)=M
  "PPPPPPPRPPPPPPPMMGGG", // y=10 (8,10)=R, (10,10)=P, (11,10)=P, (14,10)=P
  "PPPPPPPRRPPGPPPMMGGG", // y=11 (8,11)=R, (9,11)=R, (12,11)=G
  "PPPPPPPPRPPGGPPMMGGG", // y=12
  "PPPFFFPPPRPPGGPPMMGG", // y=13
  "PPFFFFFPPPRPPGGPPMGG", // y=14
  "PPFFFFFFPPRRPPGGPPGG", // y=15
  "PPPFFFFFPPPRRPPGGPPP", // y=16
  "PPPPFFFFPPPPRRPPPPPP", // y=17
  "PPPPPFFPPPPPPRPPPPPP", // y=18 (18,18)=P Waygate
  "PPPPPPPPPPPPPPRPPPPP", // y=19
  "PPPPPPPPPPPPPPPRPPPP", // y=20
];

const CHAR_TERRAIN = { P: 0, H: 1, F: 2, M: 3, G: 4, R: 5 };

// Richness values 1..10 (displayed as val/5, e.g. 10 -> 2.0, 9 -> 1.8, 6 -> 1.2)
const RICH_OVERRIDES = {
  "10,10": 6,  // Start plains 1.2
  "11,10": 10, // Town #1 prime plains 2.0
  "11,9": 10,  // Town #2 prime hills 2.0
  "10,9": 9,   // Forest 1.8
  "12,9": 9,   // Marsh 1.8
  "12,10": 7,  // Plains 1.4
  "13,10": 6,  // Plains 1.2
  "14,10": 6,  // Monster spawn plains 1.2
  "12,11": 9,  // Mountains 1.8
  "8,10": 9,   // River 1.8
  "9,11": 9,   // River 1.8
};

const HERO_SPECS = [
  // Active line 1-4 + Commander 5
  { ru: ["Алан", "Крепкий"], en: ["Alan", "Ironhand"], sex: 1, portrait: 8, cls: 1, pos: 1, str: 15, dex: 11, mag: 8, chr: 10, hp: 14, atk: 5, def: 4, lead: 4 },
  { ru: ["Берта", "Щит"], en: ["Berta", "Shield"], sex: 2, portrait: 0, cls: 1, pos: 2, str: 14, dex: 11, mag: 8, chr: 10, hp: 14, atk: 5, def: 4, lead: 4 },
  { ru: ["Лира", "Сокол"], en: ["Lyra", "Hawk"], sex: 2, portrait: 1, cls: 2, pos: 3, str: 9, dex: 15, mag: 9, chr: 10, hp: 12, atk: 5, def: 3, lead: 4 },
  { ru: ["Орин", "Искра"], en: ["Orin", "Spark"], sex: 1, portrait: 9, cls: 3, pos: 4, str: 8, dex: 10, mag: 15, chr: 11, hp: 12, atk: 5, def: 3, lead: 4 },
  { ru: ["Гаральд", "Ведущий"], en: ["Harald", "Guide"], sex: 1, portrait: 10, cls: 1, pos: 5, str: 11, dex: 10, mag: 10, chr: 15, hp: 13, atk: 3, def: 4, lead: 10 },
  // Reserve 6-10
  { ru: ["Томас", "Степной"], en: ["Tomas", "Steppe"], sex: 1, portrait: 11, cls: 1, pos: 0, str: 13, dex: 10, mag: 8, chr: 9, hp: 12, atk: 4, def: 3, lead: 3 },
  { ru: ["Вера", "Луч"], en: ["Vera", "Ray"], sex: 2, portrait: 2, cls: 2, pos: 0, str: 9, dex: 13, mag: 9, chr: 10, hp: 11, atk: 4, def: 3, lead: 3 },
  { ru: ["Кай", "Ветроход"], en: ["Kai", "Windstride"], sex: 1, portrait: 12, cls: 2, pos: 0, str: 10, dex: 13, mag: 8, chr: 10, hp: 11, atk: 4, def: 3, lead: 3 },
  { ru: ["Мира", "Травница"], en: ["Mira", "Herbalist"], sex: 2, portrait: 3, cls: 3, pos: 0, str: 8, dex: 10, mag: 13, chr: 11, hp: 11, atk: 4, def: 3, lead: 4 },
  { ru: ["Дарий", "Кремень"], en: ["Darius", "Flint"], sex: 1, portrait: 13, cls: 1, pos: 0, str: 13, dex: 10, mag: 8, chr: 10, hp: 12, atk: 4, def: 3, lead: 3 },
];

export const CHAPTERS = [
  {
    id: 0,
    ru: "Глава 1 · Шаги, время и усталость",
    en: "Chapter 1 · Movement, time & fatigue",
    shortRu: "1. Шаги и время",
    shortEn: "1. Steps & time",
  },
  {
    id: 1,
    ru: "Глава 2 · Пелена, монстры и бой",
    en: "Chapter 2 · The Veil, monsters & combat",
    shortRu: "2. Пелена и бой",
    shortEn: "2. Veil & battle",
  },
  {
    id: 2,
    ru: "Глава 3 · Система долга и отряды",
    en: "Chapter 3 · Time debt & companies",
    shortRu: "3. Система долга",
    shortEn: "3. Time debt",
  },
  {
    id: 3,
    ru: "Глава 4 · Города, логистика и кузня",
    en: "Chapter 4 · Towns, logistics & smithy",
    shortRu: "4. Города и кузня",
    shortEn: "4. Towns & gear",
  },
];

function makeSkill(stat, plus = 6, minus = 4) {
  return {
    mainStat: stat,
    expingPlus: plus,
    expingMinus: minus,
    currentExp: 0,
    damage: 0,
  };
}

function buildStaticHero(spec, id, partyId) {
  const inLine = spec.pos > 0;
  const h = {
    id,
    partyId,
    groupId: inLine ? 1 : 0,
    partyPosition: spec.pos,
    recomendedPosition: 0,
    sex: spec.sex,
    name: spec.ru[0],
    surname: spec.ru[1],
    nameRu: spec.ru[0] + " " + spec.ru[1],
    nameEn: spec.en[0] + " " + spec.en[1],
    portrait: spec.portrait,
    old: 22 + (id % 9),
    level: 0,
    currentExp: 0,
    currentHp: spec.hp * 100,
    maxHp: spec.hp * 100,
    hpLost: 0,
    fertility: 0,
    generation: 0,
    parent1: 0,
    parent2: 0,
    demonBlood: 0,
    monsterHuman: false,
    str: spec.str,
    dex: spec.dex,
    mag: spec.mag,
    chr: spec.chr,
    MeleeAtack: makeSkill(spec.cls === 1 ? spec.atk : 2),
    RangeAtack: makeSkill(spec.cls === 2 ? spec.atk : 2),
    MagicAtack: makeSkill(spec.cls === 3 ? spec.atk : 2),
    MeleeDef: makeSkill(spec.def),
    RangeDef: makeSkill(spec.def),
    MagicDef: makeSkill(spec.def),
    leadership: makeSkill(spec.lead),
    health: makeSkill(spec.hp),
    weapon: { equipmentClass: spec.cls, level: 0 },
    armour: { equipmentClass: 0, level: 0 },
    talentList: Array(H.TALENT_SLOTS + 1).fill(null),
  };
  return h;
}

function makeStarterTown(g, id, x, y, nameRu, nameEn, opts = {}) {
  const s = {
    id,
    type: "city",
    x,
    y,
    name: { ru: nameRu, en: nameEn },
    humans: opts.humans ?? 12,
    growth: 3,
    resourseLevel: { ...W.bag(), ...(opts.levels || {}) },
    resourseCurrent: { ...W.bag(), ...(opts.stock || {}) },
    resourseNeed: W.bag(),
    altar: 0,
    hub: false,
    capital: false,
  };
  s.policy = W.cityPolicy(s);
  for (const k of W.RES) {
    s.resourseNeed[k] = (s.resourseLevel[k] + 1) * 100 * s.policy[k];
  }
  g.sites.push(s);
  W.reveal(g, s, W.cityVision(s));
  return s;
}

function makeTutorialBaseWorld() {
  const n = TUTORIAL_SIZE * TUTORIAL_SIZE;
  const terrain = new Array(n).fill(0);
  const rich = new Array(n).fill(5);
  const seen = new Array(n).fill(0);
  const veil = new Array(n).fill(0);

  for (let y = 1; y <= TUTORIAL_SIZE; y++) {
    const row = MAP_ROWS[y - 1];
    for (let x = 1; x <= TUTORIAL_SIZE; x++) {
      const k = (y - 1) * TUTORIAL_SIZE + (x - 1);
      const ch = row[x - 1] || "P";
      terrain[k] = CHAR_TERRAIN[ch] ?? 0;
      const key = `${x},${y}`;
      rich[k] = RICH_OVERRIDES[key] ?? (4 + ((x * 7 + y * 13) % 5));
      veil[k] = 0;
    }
  }
  // Seed Veil under (11,10) so scry & town founding reliably produce strength 3
  veil[(10 - 1) * TUTORIAL_SIZE + (11 - 1)] = 3;
  // Small veil under (11,9) and (10,9) for Town #2 & Town #3
  veil[(9 - 1) * TUTORIAL_SIZE + (11 - 1)] = 1;
  veil[(9 - 1) * TUTORIAL_SIZE + (10 - 1)] = 1;

  const g = {
    version: W.VERSION,
    size: TUTORIAL_SIZE,
    schemaVersion: W.SCHEMA,
    tutorialWorld: true,
    tut: { step: 0, done: false },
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
    seed: 20260717,
    worldSeed: 20260717,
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
    restHintPending: false,
    leaderTut: { seenWait: true, seenSwap: true, seenBandage: true, seenBattle: true, done: true },
    forge: Gear.fresh(),
    nextParty: 2,
    nextCompany: 2,
    nextHero: 11,
    nextSite: 2,
    nextEnemy: 1,
    terrain,
    rich,
    seen,
    veil,
    parties: [
      {
        id: 1,
        number: 1,
        name: "",
        x: 10,
        y: 10,
        move: 24,
        fatigue: 0,
        blood: 0,
        veilLoot: 0,
        veilLootRem: 0,
        res: W.bag(),
      },
    ],
    sites: [
      { id: 1, type: "exit", x: 18, y: 18 },
    ],
    roads: [],
    enemies: [],
    ghosts: [],
    heroes: [],
    portraitHistory: { 1: [], 2: [] },
    log: [],
    selected: 1,
    tutorial: 6,
    journey: { off: true },
    debtSeen: true,
    exitSeen: true,
    battle: null,
    finished: false,
  };

  for (let i = 0; i < HERO_SPECS.length; i++) {
    const h = buildStaticHero(HERO_SPECS[i], i + 1, 1);
    g.heroes.push(h);
    g.portraitHistory[h.sex].push(h.portrait);
  }
  H.syncHealth(g.heroes);
  W.reveal(g, g.parties[0]);
  W.note(
    g,
    "Учебная экспедиция прибыла на тренировочную карту 20×20.",
    "Training expedition arrived on the 20×20 tutorial map.",
  );
  return g;
}

function ensureStarterForgeItem(g) {
  if (!g.forge) g.forge = Gear.fresh();
  const hasAny =
    g.forge.pile.length > 0 ||
    g.forge.store.length > 0 ||
    g.heroes.some((h) => h.weapon?.id || h.armour?.id);
  if (hasAny) return;
  const id1 = g.forge.next++;
  g.forge.pile.push({
    id: id1,
    slot: "armour",
    level: 1,
    equipmentClass: 1,
    tier: 2,
    bonuses: [{ key: "health", value: 8 }],
    locked: false,
  });
  const id2 = g.forge.next++;
  g.forge.pile.push({
    id: id2,
    slot: "weapon",
    level: 1,
    equipmentClass: 1,
    tier: 2,
    bonuses: [{ key: "damage", value: 6 }],
    locked: false,
  });
}

export function chapterStartStep(chapterIndex) {
  const idx = STEPS.findIndex((s) => s.chapter === chapterIndex);
  return idx >= 0 ? idx : 0;
}

export function createTutorialWorld(chapter = 0) {
  const ch = Math.max(0, Math.min(CHAPTERS.length - 1, Number(chapter) || 0));
  const g = makeTutorialBaseWorld();
  const p = g.parties[0];

  if (ch === 0) {
    g.tut = { step: chapterStartStep(0), done: false };
    return g;
  }

  if (ch === 1) {
    // End of Ch. 1: Day 2, standing on Plains (11,10) x2.0 with 100 stone, 8 h, 0 fatigue
    g.day = 2;
    g.elapsedDays = 1;
    p.x = 11;
    p.y = 10;
    p.move = 8;
    p.fatigue = 0;
    p.res.stones = 100;
    g.veil[W.idx(11, 10, g)] = 3;
    W.reveal(g, p);
    g.tut = { step: chapterStartStep(1), done: false };
    return g;
  }

  if (ch === 2) {
    // Start of Ch. 3: Day 3, Town #1 founded at (11,10) with Logistics 1, battle just won at (14,10),
    // company exhausted (fatigue 28 > 23, move 2) and Alan has slight battle wound so rest/debt flow naturally.
    g.day = 3;
    g.elapsedDays = 2;
    g.gold = 5;
    makeStarterTown(g, g.nextSite++, 11, 10, "Рассвет", "Daybreak", {
      humans: 14,
      levels: { stones: 1 },
      stock: { food: 40, stones: 120 },
    });
    p.x = 14;
    p.y = 10;
    p.move = 2;
    p.fatigue = 28;
    // Give line heroes XP from the first victory
    for (const h of g.heroes.filter((u) => u.groupId === 1)) {
      h.currentExp = 15;
    }
    // Slight wound on Alan so player sees dawn healing
    g.heroes[0].health.damage = 260;
    H.syncHealth(g.heroes);
    W.reveal(g, p);
    g.tut = { step: chapterStartStep(2), done: false };
    return g;
  }

  // ch === 3: Towns (starter triad Food+Stone+Wood), logistics & smithy
  g.day = 8;
  g.elapsedDays = 7;
  g.gold = 15;
  makeStarterTown(g, g.nextSite++, 11, 10, "Рассвет", "Daybreak", {
    humans: 26,
    levels: { food: 1, stones: 2, ore: 1 },
    stock: { food: 120, stones: 80, ore: 60 },
  });
  makeStarterTown(g, g.nextSite++, 11, 9, "Каменка", "Stonecrest", {
    humans: 14,
    levels: { stones: 2 },
    stock: { stones: 90 },
  });
  makeStarterTown(g, g.nextSite++, 10, 9, "Бор", "Pinehold", {
    humans: 9,
    levels: { wood: 1 },
    stock: { wood: 70 },
  });
  p.x = 11;
  p.y = 10;
  p.move = 24;
  p.fatigue = 0;
  // Split 3 reserve heroes into Company #2 at Town #3
  const p2 = {
    id: g.nextParty++,
    number: g.nextCompany++,
    name: "",
    x: 10,
    y: 9,
    move: 12,
    fatigue: 0,
    blood: 0,
    veilLoot: 0,
    veilLootRem: 0,
    res: W.bag(),
  };
  g.parties.push(p2);
  for (const h of g.heroes.slice(7, 10)) {
    h.partyId = p2.id;
    h.groupId = 1;
  }
  B.assignFormation(g.heroes, p2.id);
  H.syncHealth(W.crew(g, p.id));
  H.syncHealth(W.crew(g, p2.id));
  ensureStarterForgeItem(g);
  W.reveal(g, p);
  W.reveal(g, p2);
  g.tut = { step: chapterStartStep(3), done: false };
  return g;
}

export const isTutorial = (g) => !!g?.tutorialWorld;

// Helper: find one adjacent step from `from` toward `goal` on the 20x20 grid
function nextStepToward(g, from, goal) {
  if (!from || !goal || (from.x === goal.x && from.y === goal.y)) return null;
  const dx = goal.x - from.x;
  const dy = goal.y - from.y;
  const candidates = [];
  if (dx !== 0) candidates.push({ x: from.x + Math.sign(dx), y: from.y });
  if (dy !== 0) candidates.push({ x: from.x, y: from.y + Math.sign(dy) });
  // Prefer valid non-water tiles
  for (const c of candidates) {
    if (W.valid(c.x, c.y, g) && W.tile(g, c) !== 5) return c;
  }
  return candidates.find((c) => W.valid(c.x, c.y, g)) || null;
}

function tutorialEnemy(g) {
  return g.enemies.find((e) => !e.plane) || null;
}

function town1(g) {
  const list = W.cities(g);
  return list.find((c) => c.x === 11 && c.y === 10) || list[0] || null;
}

function smallCompany(g) {
  if (g.parties.length < 2) return null;
  return [...g.parties].sort(
    (a, b) => W.crew(g, a.id).length - W.crew(g, b.id).length,
  )[0];
}

function hasBattleVictory(g) {
  return g.log.some(
    (e) =>
      e.kind === "battle" &&
      (e.en?.includes("Victory") || e.ru?.includes("Победа")),
  );
}

function playerAttackCount(b) {
  if (!b?.log) return 0;
  return b.log.filter(
    (e) =>
      (e.code === "hit" || e.code === "crit" || e.code === "miss") &&
      b.units.find((u) => u.id === e.actor)?.groupId === 1,
  ).length;
}

function hasPlayerSwap(b) {
  return !!b?.log?.some(
    (e) =>
      e.code === "swap" &&
      b.units.find((u) => u.id === e.actor)?.groupId === 1,
  );
}

function hasPlayerBandage(b) {
  return !!b?.log?.some(
    (e) =>
      e.code === "bandage" &&
      b.units.find((u) => u.id === e.actor)?.groupId === 1,
  );
}

function battleActor(g) {
  return g?.battle && g.battle.status === "active" ? B.currentUnit(g.battle) : null;
}

function isPlayerLeaderTurn(g) {
  const a = battleActor(g);
  return !!(a && a.groupId === 1 && a.partyPosition === 5);
}

function isPlayerFrontTurn(g) {
  const a = battleActor(g);
  return !!(a && a.groupId === 1 && a.partyPosition >= 1 && a.partyPosition <= 4);
}

function woundedFrontAlly(b) {
  if (!b?.units) return null;
  const front = b.units.filter(
    (u) => u.groupId === 1 && u.partyPosition >= 1 && u.partyPosition <= 4 && u.currentHp > 0,
  );
  const wounded = front
    .filter((u) => u.currentHp < u.maxHp)
    .sort((a, c) => a.currentHp / a.maxHp - c.currentHp / c.maxHp);
  return wounded[0] || front[0] || null;
}

function pickPreferredEnemySelector(g, preferCounter = false) {
  const b = g?.battle;
  const actor = battleActor(g);
  if (!b || !actor || actor.groupId !== 1 || actor.partyPosition === 5) {
    return ".battle-line.east .combatant.targetable";
  }
  const enemies = B.allowedTargets(b, "attack");
  if (!enemies.length) return ".battle-line.east .combatant.targetable";
  const marks = battleMarks(b);
  const scored = enemies.map((e) => {
    const f = B.forecast(b, actor, e);
    const kill = e.currentHp <= f.damage ? 1 : 0;
    const marked = marks.skull?.id === e.id || marks.fragile?.id === e.id ? 1 : 0;
    const counter = f.counter ? 1 : 0;
    return { e, kill, marked, counter, expected: f.expected, hp: e.currentHp };
  });
  scored.sort((a, c) =>
    preferCounter
      ? c.counter - a.counter || c.marked - a.marked || c.expected - a.expected
      : c.kill - a.kill || c.marked - a.marked || c.counter - a.counter || a.hp - c.hp,
  );
  return `.battle-line.east [data-act="battleTarget:${scored[0].e.id}"]`;
}

export function tutorialSplitSelection(g) {
  if (!isTutorial(g)) return [];
  const p = W.party(g);
  if (!p) return [];
  const reserve = W.crew(g, p.id).filter((h) => h.groupId === 0);
  if (reserve.length >= 3) return reserve.slice(0, 3).map((h) => h.id);
  return W.crew(g, p.id).slice(-3).map((h) => h.id);
}

function ch1NeedsDawn(g, stepId) {
  const p = W.party(g);
  if (!p) return false;
  if (p.fatigue > 23) return true;
  if (stepId === "ch1_move_plains") {
    const nxt = nextStepToward(g, p, { x: 11, y: 10 });
    return !!nxt && p.move < W.moveCost(g, p, nxt);
  }
  if (stepId === "ch1_move_hills") {
    const nxt = nextStepToward(g, p, { x: 11, y: 9 });
    return !!nxt && p.move < W.moveCost(g, p, nxt);
  }
  if (stepId === "ch1_gather") {
    if (p.x !== 11 || p.y !== 9) {
      const nxt = nextStepToward(g, p, { x: 11, y: 9 });
      return !!nxt && p.move < W.moveCost(g, p, nxt);
    }
    return p.move < 12;
  }
  if (stepId === "ch1_return_plains") {
    const nxt = nextStepToward(g, p, { x: 11, y: 10 });
    return !!nxt && p.move < W.moveCost(g, p, nxt);
  }
  return false;
}

export function blockActionReason(g, key) {
  if (!isTutorial(g)) return null;
  const step = currentStep(g);
  if (!step) return null;
  const ch1PreEnd = [
    "ch1_intro",
    "ch1_move_plains",
    "ch1_move_hills",
    "ch1_gather",
    "ch1_return_plains",
  ];
  if (ch1PreEnd.includes(step.id)) {
    // Allow End Day ONLY if player genuinely ran out of hours/fatigue for the current step (prevents any deadlock!)
    if (key === "end") {
      if (ch1NeedsDawn(g, step.id)) return null;
      return t(
        "Сначала выполните текущий шаг обучения (или переключите главу через «Главы» внизу).",
        "Complete the current tutorial step first (or switch chapters via «Chapters» below).",
      );
    }
    // Prevent off-script actions in Chapter 1 (like gathering food on start tile or building early)
    const allowed = step.id === "ch1_gather" ? ["gather"] : [];
    if (!allowed.includes(key)) {
      return t(
        "В Главе 1 сначала выполните подсвеченный шаг обучения.",
        "In Chapter 1, follow the highlighted tutorial step first.",
      );
    }
  }
  return null;
}

function starterPlateItem(g) {
  const pile = g?.forge?.pile || [];
  const store = g?.forge?.store || [];
  const all = [...pile, ...store];
  return (
    all.find((q) => q.slot === "armour" && q.equipmentClass === 1) ||
    all.find((q) => q.slot === "armour") ||
    all[0] ||
    null
  );
}

function selectedForgeItem(g, ui) {
  const sel = Number(ui?.inventory?.selected || 0);
  if (!sel) return null;
  const pile = g?.forge?.pile || [];
  const store = g?.forge?.store || [];
  return pile.find((q) => q.id === sel) || store.find((q) => q.id === sel) || null;
}

function hasSelectedForgeItem(g, ui) {
  return !!selectedForgeItem(g, ui);
}

export function blockTransferReason(g, checkedIds) {
  if (!isTutorial(g)) return null;
  if (currentStep(g)?.id === "ch3_split_company" && (!Array.isArray(checkedIds) || checkedIds.length !== 3)) {
    return t(
      "Для урока системы долга выберите ровно 3 героев резерва (чтобы стройка стоила 46 ч и ушла в долг).",
      "For the Time Debt lesson, select exactly 3 reserve heroes (so building costs 46 h and triggers debt).",
    );
  }
  return null;
}

function fallbackPreBattleTarget(g, ui) {
  if (ui.modal === "prepare") return { selector: '[data-act="launchBattle"]' };
  if (W.engageableEnemy(g)) {
    if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
    return { selector: '[data-act="prepare"]' };
  }
  const e = tutorialEnemy(g);
  if (e && ui.view === "map") {
    return { tile: nextStepToward(g, W.party(g), e) || { x: e.x, y: e.y } };
  }
  return null;
}

export function prepareTutorialBattle(g) {
  if (!isTutorial(g) || !g.battle) return;
  const b = g.battle;
  // Ensure the slot-1 warrior starts with a safe opening skirmish hit off bonus HP
  // so the player always experiences Leader Swap and Bandage on slot 5.
  const anyWounded = b.units.some(
    (u) => u.groupId === 1 && u.partyPosition >= 1 && u.partyPosition <= 4 && u.currentHp < u.maxHp,
  );
  if (!anyWounded) {
    const front =
      b.units.find((u) => u.groupId === 1 && u.partyPosition === 1 && u.currentHp > 0) ||
      b.units.find((u) => u.groupId === 1 && u.partyPosition < 5 && u.currentHp > 0);
    if (front && front.maxHp > 600) {
      B.takeDamage(front, Math.min(380, Math.floor(front.maxHp * 0.2)));
    }
  }
}

export function isBattlePaused(g) {
  if (!isTutorial(g) || !g.battle) return false;
  return !!currentStep(g)?.pauseBattle;
}

export const STEPS = [
  // =================== CHAPTER 1: MOVEMENT, TIME & FATIGUE ===================
  {
    id: "ch1_intro",
    chapter: 0,
    mode: "info",
    title: {
      ru: "Добро пожаловать в New Lager Near!",
      en: "Welcome to New Lager Near!",
    },
    body: {
      ru: "Перед вами учебный мир 20×20. Один всадник на карте ведёт сразу весь отряд из 10 героев: 4 сражаются в строю, 5-й командует, ещё 5 идут в резерве. Все 10 вместе собирают и носят груз.",
      en: "Welcome to the 20×20 training world. One rider leads all 10 heroes at once: 4 fight on the front line, the 5th commands, and 5 travel in reserve. All 10 gather and carry supplies together.",
    },
    why: {
      ru: "Сверху показаны День, запас часов (24 ч) и Усталость (0). Почти каждое действие тратит часы и повышает усталость.",
      en: "At the top you see the Day, available hours (24 h), and Fatigue (0). Nearly every action spends hours and adds fatigue.",
    },
    target: () => ({ selector: ".status-set" }),
    done: () => false,
  },
  {
    id: "ch1_move_plains",
    chapter: 0,
    mode: "action",
    title: {
      ru: "Первый шаг: цена перехода",
      en: "First step: movement cost",
    },
    body: {
      ru: "Нажмите на подсвеченную клетку Равнины справа (11, 10). Цена любого шага равна сумме клетки выхода и клетки входа: Равнина (1) + Равнина (1) = 2 ч.",
      en: "Click the highlighted Plains tile to the right (11, 10). Every step costs the exit tile plus the entry tile: Plains (1) + Plains (1) = 2 h.",
    },
    why: {
      ru: "У этой равнины максимальное плодородие ×2.0 — запомните её, скоро мы построим здесь первый город.",
      en: "This plains tile has maximum ×2.0 richness — remember it, we will found our first town here soon.",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      if (ch1NeedsDawn(g, "ch1_move_plains")) return { selector: '[data-act="world:end"]' };
      return { tile: nextStepToward(g, W.party(g), { x: 11, y: 10 }) || { x: 11, y: 10 } };
    },
    done: (g) => {
      const p = W.party(g);
      return (p.x === 11 && p.y === 10) || p.res.stones >= 100 || W.cities(g).length > 0;
    },
  },
  {
    id: "ch1_move_hills",
    chapter: 0,
    mode: "action",
    title: {
      ru: "Биомы и рельеф",
      en: "Biomes & terrain cost",
    },
    body: {
      ru: "Теперь шагните вверх на Холмы (11, 9). Холмы тяжелее равнины (2 ч), поэтому переход Равнина (1) → Холмы (2) стоит 3 ч.",
      en: "Now step north onto the Hills (11, 9). Hills are heavier than plains (2 h), so Plains (1) → Hills (2) costs 3 h.",
    },
    why: {
      ru: "Лес (3), Болото (4), Горы и Река (5) ещё дороже. Каждый биом даёт свой ресурс — на Холмах это Камень.",
      en: "Forest (3), Marsh (4), Mountains & River (5) cost even more. Each biome yields its own resource — Hills yield Stone.",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      if (ch1NeedsDawn(g, "ch1_move_hills")) return { selector: '[data-act="world:end"]' };
      return { tile: nextStepToward(g, W.party(g), { x: 11, y: 9 }) || { x: 11, y: 9 } };
    },
    done: (g) => {
      const p = W.party(g);
      return (p.x === 11 && p.y === 9) || p.res.stones >= 100 || W.cities(g).length > 0;
    },
  },
  {
    id: "ch1_gather",
    chapter: 0,
    mode: "action",
    title: {
      ru: "Сбор ресурсов",
      en: "Gathering resources",
    },
    body: (g) => {
      if (ch1NeedsDawn(g, "ch1_gather")) {
        const p = W.party(g);
        return {
          ru: `Для сбора камня нужно 12 ч (сейчас ${p.move} ч, усталость ${p.fatigue}). Нажмите «Завершить день», чтобы восстановиться к утру.`,
          en: `Gathering stone needs 12 h (currently ${p.move} h, fatigue ${p.fatigue}). Click «End day» to recover overnight.`,
        };
      }
      return {
        ru: "Нажмите «Собрать камень × 100» (12 ч). Каждый из 10 героев собирает по 10 ед. ресурса клетки — даже те, кто в резерве.",
        en: "Click «Gather stone × 100» (12 h). Every hero in the company gathers 10 units of the tile's resource — including reserves.",
      };
    },
    why: {
      ru: "Справа на кнопке видно, сколько часов останется после действия. Сбор также добавит +12 усталости.",
      en: "The button shows how many hours will remain afterward. Gathering also adds +12 fatigue.",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      if (ch1NeedsDawn(g, "ch1_gather")) return { selector: '[data-act="world:end"]' };
      const p = W.party(g);
      if (p.x !== 11 || p.y !== 9) {
        return { tile: nextStepToward(g, p, { x: 11, y: 9 }) || { x: 11, y: 9 } };
      }
      return { selector: '[data-act="world:gather"]' };
    },
    done: (g) => W.party(g).res.stones >= 100 || W.cities(g).length > 0,
  },
  {
    id: "ch1_return_plains",
    chapter: 0,
    mode: "action",
    title: (g) =>
      ch1NeedsDawn(g, "ch1_return_plains")
        ? {
            ru: "Восстановите часы перед возвращением",
            en: "Recover hours before returning",
          }
        : {
            ru: "Возврат и порог усталости",
            en: "Returning & the fatigue limit",
          },
    body: (g) => {
      const p = W.party(g);
      const next = nextStepToward(g, p, { x: 11, y: 10 }) || { x: 11, y: 10 };
      const cost = W.moveCost(g, p, next);
      if (ch1NeedsDawn(g, "ch1_return_plains")) {
        return {
          ru: `Для возвращения на равнину нужно ${cost} ч (сейчас ${p.move} ч, усталость ${p.fatigue}). Нажмите «Завершить день».`,
          en: `Returning to the plains needs ${cost} h (currently ${p.move} h, fatigue ${p.fatigue}). Click «End day».`,
        };
      }
      const left = p.move - cost;
      const fat = p.fatigue + cost;
      return {
        ru: `Вернитесь на богатую Равнину (11, 10) за ${cost} ч. После шага останется ${left} ч и накопится ${fat} усталости (порог блокировки активных дел — 23).`,
        en: `Step back onto the rich Plains (11, 10) for ${cost} h. Afterward you'll have ${left} h left and ${fat} fatigue (active actions lock above 23).`,
      };
    },
    why: {
      ru: "Когда усталость превышает 23, отряд не может идти, собирать или строить — нужен отдых или новый день.",
      en: "Once fatigue exceeds 23, a company cannot march, gather, or build until it rests or a new dawn arrives.",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      if (ch1NeedsDawn(g, "ch1_return_plains")) return { selector: '[data-act="world:end"]' };
      return { tile: nextStepToward(g, W.party(g), { x: 11, y: 10 }) || { x: 11, y: 10 } };
    },
    done: (g) => {
      const p = W.party(g);
      return (p.x === 11 && p.y === 10 && p.res.stones >= 100) || W.cities(g).length > 0;
    },
  },
  {
    id: "ch1_end_day1",
    chapter: 0,
    mode: "action",
    title: {
      ru: "Завершите день: как усталость тратит утро",
      en: "End the day: how fatigue eats morning hours",
    },
    body: (g) => {
      const p = W.party(g);
      const tom = W.tomorrowHours(p);
      return {
        ru: `Нажмите «Завершить день». Каждое утро даёт +24 ч, но сначала они 1 к 1 сжигают накопленную усталость! Из ${p.move} + 24 − ${p.fatigue} утром останется ${tom} ч.`,
        en: `Click «End day». Each dawn adds +24 h, but first pays off fatigue 1-for-1! From ${p.move} + 24 − ${p.fatigue}, you will wake up with ${tom} h.`,
      };
    },
    why: {
      ru: "Неиспользованные часы переносятся на следующий день (максимум 32 ч), а усталость уменьшает завтрашний запас.",
      en: "Unused hours carry over (up to a 32 h cap), while fatigue reduces tomorrow's usable hours.",
    },
    target: () => ({ selector: '[data-act="world:end"]' }),
    done: (g) => {
      const p = W.party(g);
      return !p.acted && p.x === 11 && p.y === 10 && p.res.stones >= 100;
    },
  },

  // =================== CHAPTER 2: VEIL, MONSTERS & FIRST BATTLE ===================
  {
    id: "ch2_scry",
    chapter: 1,
    mode: "action",
    title: (g) => {
      const err = W.can(g, "scry");
      return err === "time" || err === "fatigue"
        ? {
            ru: "Восстановите часы перед разведкой Пелены",
            en: "Recover hours before reading the Veil",
          }
        : {
            ru: "Пелена под картой: проверьте силу",
            en: "The hidden Veil: read its strength",
          };
    },
    body: (g, ui) => {
      const p = W.party(g);
      const err = W.can(g, "scry");
      if (err === "time" || err === "fatigue") {
        return {
          ru: `Для разведки Пелены нужно 2 ч (сейчас ${p.move} ч, усталость ${p.fatigue}). Нажмите «Завершить день», чтобы восстановиться к утру.`,
          en: `Reading the Veil needs 2 h (currently ${p.move} h, fatigue ${p.fatigue}). Click «End day» to recover overnight.`,
        };
      }
      return ui.view !== "magic"
        ? {
            ru: "Откройте вкладку «Пелена» в верхнем меню — там находится разведка скрытой Пелены под картой.",
            en: "Open «The Veil» tab in the top menu to inspect the hidden Veil beneath the map.",
          }
        : {
            ru: "Нажмите «Заглянуть за Пелену» (2 ч), чтобы узнать, какую стаю монстров привлечёт постройка города на этой клетке.",
            en: "Click «Read the Veil» (2 h) to see what monster pack founding a town here will awaken today.",
          };
    },
    why: {
      ru: "Под картой лежит невидимая Пелена: каждый день на каждой клетке копится +1 силы, сгустки случайно перетекают и сливаются. Основание города всегда вытягивает стаю из-под клетки в радиусе 3 шагов!",
      en: "Beneath the map lies an invisible Veil: every tile gains +1 strength daily and pockets drift and merge. Founding a town always draws a pack from beneath that tile within 3 steps!",
    },
    target: (g, ui) => {
      const err = W.can(g, "scry");
      if (err === "time" || err === "fatigue") return { selector: '[data-act="world:end"]' };
      if (ui.view !== "magic") return { selector: '[data-act="nav:magic"]' };
      return { selector: '[data-act="world:scry"]' };
    },
    done: (g) => !!g.scry || W.cities(g).length >= 1,
  },
  {
    id: "ch2_wait_dawn",
    chapter: 1,
    mode: "action",
    title: {
      ru: "Накопите часы к основанию города",
      en: "Gather hours to found a settlement",
    },
    body: (g) => {
      const p = W.party(g);
      const cost = W.buildCost(g, p);
      const tom = W.tomorrowHours(p);
      return {
        ru: `Вы узнали прогноз Пелены на сегодня. Сейчас у отряда ${p.move} ч (усталость ${p.fatigue}), а основание первого города стоит ${cost} ч. Завершите день — утром будет ${tom} ч.`,
        en: `You read today's Veil forecast. You currently have ${p.move} h (fatigue ${p.fatigue}), while founding your first town takes ${cost} h. End the day — dawn will give ${tom} h.`,
      };
    },
    why: {
      ru: "Каждый рассвет из случайной клетки карты также выходит одна дикая стая силой не выше текущего дня. Поэтому на ранних днях враги слабее!",
      en: "Each dawn also spawns a wild pack from a random tile with strength capped by the current day — so early days are safer!",
    },
    target: () => ({ selector: '[data-act="world:end"]' }),
    done: (g) => {
      if (W.cities(g).length >= 1) return true;
      const p = W.party(g);
      return p.fatigue <= 23 && p.move >= Math.min(24, W.buildCost(g, p));
    },
  },
  {
    id: "ch2_build_town1",
    chapter: 1,
    mode: "action",
    title: (g) => {
      const p = W.party(g);
      const err = p.x === 11 && p.y === 10 ? W.can(g, "build") : null;
      return err === "time" || err === "fatigue"
        ? {
            ru: "Восстановите часы перед постройкой города",
            en: "Recover hours before founding the town",
          }
        : {
            ru: "Основать первое поселение",
            en: "Found your first settlement",
          };
    },
    body: (g, ui) => {
      const p = W.party(g);
      const cost = W.buildCost(g, p);
      const err = p.x === 11 && p.y === 10 ? W.can(g, "build") : null;
      if (err === "time" || err === "fatigue") {
        return {
          ru: `Для основания поселения нужно ${cost} ч (сейчас ${p.move} ч, усталость ${p.fatigue}). Нажмите «Завершить день».`,
          en: `Founding a settlement needs ${cost} h (currently ${p.move} h, fatigue ${p.fatigue}). Click «End day».`,
        };
      }
      if (ui.view !== "map") {
        return {
          ru: "Вернитесь на вкладку «Карта» в верхнем меню, чтобы основать первое поселение.",
          en: "Return to the «Map» tab in the top menu to found your first settlement.",
        };
      }
      if (!ui.buildMenu) {
        return {
          ru: "Нажмите «Стройка» на панели справа, чтобы открыть список построек на этой клетке.",
          en: "Click «Build» on the right panel to open construction options for this tile.",
        };
      }
      return {
        ru: `Нажмите «Основать поселение» (${cost} ч). Равнина ×2.0 даст Еду для быстрого роста населения. За ночь Пелена усилилась — сегодня стая будет уже силы 3!`,
        en: `Click «Found settlement» (${cost} h). Rich ×2.0 Plains supply Food for fast population growth. Overnight the Veil grew stronger — today's pack will be strength 3!`,
      };
    },
    why: {
      ru: "Средняя добыча города ≈ половина жителей × плодородие клетки. Чем богаче клетка (×1.8–2.0), тем мощнее город!",
      en: "Average daily town harvest ≈ half its population × tile richness. Richer tiles (×1.8–2.0) grow much faster!",
    },
    target: (g, ui) => {
      const p = W.party(g);
      const err = p.x === 11 && p.y === 10 ? W.can(g, "build") : null;
      if (err === "time" || err === "fatigue") return { selector: '[data-act="world:end"]' };
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      if (p.x !== 11 || p.y !== 10) {
        return { tile: nextStepToward(g, p, { x: 11, y: 10 }) || { x: 11, y: 10 } };
      }
      if (!ui.buildMenu) return { selector: '[data-act="buildMenu:1"]' };
      return { selector: '[data-act="world:build"]' };
    },
    done: (g) => W.cities(g).length >= 1,
  },
  {
    id: "ch2_deliver",
    chapter: 1,
    mode: "action",
    title: (g) => {
      const err = W.can(g, "deliver");
      return err === "time" || err === "fatigue"
        ? {
            ru: "Восстановите часы перед передачей груза",
            en: "Recover hours before delivering cargo",
          }
        : {
            ru: "Передайте собранный камень городу",
            en: "Deliver your stone to the town",
          };
    },
    body: (g) => {
      const p = W.party(g);
      const err = W.can(g, "deliver");
      if (err === "time" || err === "fatigue") {
        return {
          ru: `Для передачи ресурсов нужно 3 ч (сейчас ${p.move} ч, усталость ${p.fatigue}). Нажмите «Завершить день», чтобы восстановиться к утру.`,
          en: `Delivering supplies needs 3 h (currently ${p.move} h, fatigue ${p.fatigue}). Click «End day» to recover overnight.`,
        };
      }
      return {
        ru: "Пока мы в городе, нажмите «Передать ресурсы» (3 ч), чтобы сдать 100 камня на склад. Завтра утром город сам улучшит Логистику!",
        en: "While in town, click «Deliver supplies» (3 h) to unload 100 stone into the stockpile. Tomorrow morning the town will upgrade Logistics automatically!",
      };
    },
    why: {
      ru: "Поселения тратят накопленные ресурсы на улучшения сами каждый рассвет — ручная доставка ускоряет старт в разы.",
      en: "Settlements automatically spend stockpiles on upgrades each dawn — manual deliveries jumpstart early growth.",
    },
    target: (g, ui) => {
      const err = W.can(g, "deliver");
      if (err === "time" || err === "fatigue") return { selector: '[data-act="world:end"]' };
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      const c = town1(g), p = W.party(g);
      if (c && (p.x !== c.x || p.y !== c.y)) {
        return { tile: nextStepToward(g, p, c) || { x: c.x, y: c.y } };
      }
      return { selector: '[data-act="world:deliver"]' };
    },
    done: (g) => W.party(g).res.stones === 0 || hasBattleVictory(g),
  },
  {
    id: "ch2_explain_monsters",
    chapter: 1,
    mode: "info",
    title: {
      ru: "Стройка привлекла монстров! Что значит их сила?",
      en: "Construction drew monsters! What does strength mean?",
    },
    body: {
      ru: "В 3 клетках от города появилась стая силы 3 (подсвечена на карте). Сила — это не один враг, а стая из 5 монстров (4 бойца + командир) уровня ⌊сила / 10⌋, плюс очки силы идут в их характеристики.",
      en: "3 tiles from town, a strength-3 pack emerged (highlighted on the map). Strength is not one enemy, but a 5-monster pack (4 fighters + commander) of level ⌊strength / 10⌋, with strength points added to their stats.",
    },
    why: {
      ru: "Не сравнивайте уровень отряда и силу стаи напрямую! Смотрите на цвет риска (зелёный — безопасно, жёлтый — возможны раны, оранжевый/красный — риск плена) и перехватывайте врага до осады города.",
      en: "Never compare company level and pack strength directly! Watch the risk colour (green = safe, yellow = wounds, orange/red = capture risk) and intercept foes before they besiege your town.",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      const e = tutorialEnemy(g);
      return e ? { tile: { x: e.x, y: e.y } } : null;
    },
    done: () => false,
  },
  {
    id: "ch2_march_enemy",
    chapter: 1,
    mode: "action",
    title: {
      ru: "Перехватите стаю",
      en: "Intercept the monster pack",
    },
    body: {
      ru: "Идите на восток к стае монстров (подсвечена следующая клетка пути). Если монстр подойдёт вплотную к городу, начнётся осада и производство остановится.",
      en: "March east toward the monster pack (the next tile on the path is highlighted). If a monster reaches a town, siege halts all production.",
    },
    why: {
      ru: "Совет: правый клик по врагу на карте открывает подробный прогноз боя без траты часов.",
      en: "Tip: right-clicking any enemy on the map shows a detailed combat forecast without spending hours.",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      const e = tutorialEnemy(g);
      if (!e) return null;
      return { tile: nextStepToward(g, W.party(g), e) || { x: e.x, y: e.y } };
    },
    done: (g) => !!W.engageableEnemy(g) || !!g.battle || hasBattleVictory(g),
  },
  {
    id: "ch2_prepare_fight",
    chapter: 1,
    mode: "action",
    noDialogSkip: true,
    title: (g, ui) =>
      ui.modal === "prepare"
        ? {
            ru: "Окно подготовки: строй 4 + 1 и прогноз",
            en: "Battle prep: 4 + 1 formation & forecast",
          }
        : {
            ru: "Подготовка к бою",
            en: "Prepare for battle",
          },
    body: (g, ui) =>
      ui.modal === "prepare"
        ? {
            ru: "Места 1–4 атакуют (зелёные точки — свои позиции: Меч 1–2, Лук 2–3, Магия 3–4; портреты можно перетаскивать), а 5-й Лидер усиливает HP/урон и перевязывает раны. Ниже виден прогноз из 10 автобоёв. Нажмите подсвеченную кнопку «Вступить в бой» внизу слева!",
            en: "Slots 1–4 attack (green dots mark ideal slots: Sword 1–2, Bow 2–3, Magic 3–4; drag portraits to swap), while the 5th Leader boosts HP/damage and bandages wounds. Below is a 10-battle auto forecast. Click the highlighted «Enter battle» button at bottom-left!",
          }
        : {
            ru: "Отряд на одной клетке с врагом. Нажмите «Подготовиться к бою» на панели справа, чтобы проверить строй и прогноз перед сражением.",
            en: "Your company is on the enemy tile. Click «Prepare for battle» on the right panel to inspect your formation and forecast.",
          },
    why: (g, ui) =>
      ui.modal === "prepare"
        ? {
            ru: "«Умный планировщик» подбирает оптимальный строй, «Изменить строй» открывает резерв, «Быстрый бой» проводит бой мгновенно. Треугольник оружия (▲): Меч → Лук → Посох → Меч.",
            en: "«Smart planner» optimizes your lineup, «Change formation» opens reserves, «Quick battle» resolves instantly. Weapon triangle (▲): Sword → Bow → Staff → Sword.",
          }
        : {
            ru: "Перед каждым боем можно переставить героев, оценить шансы на победу и выбрать ручной или быстрый бой.",
            en: "Before every fight you can adjust heroes, check win odds, and choose manual or quick battle.",
          },
    target: (g, ui) => {
      if (ui.modal === "prepare") return { selector: '[data-act="launchBattle"]' };
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      return { selector: '[data-act="prepare"]' };
    },
    done: (g) => !!g.battle || hasBattleVictory(g),
  },
  {
    id: "ch2_b1_marks",
    chapter: 1,
    mode: "info",
    pauseBattle: true,
    noDialogSkip: true,
    title: (g, ui) =>
      !g.battle
        ? ui.modal === "prepare"
          ? {
              ru: "Нажмите «Вступить в бой» внизу слева",
              en: "Click «Enter battle» at bottom-left",
            }
          : {
              ru: "Начните бой с монстрами",
              en: "Start the battle with monsters",
            }
        : {
            ru: "Боевые значки: кого бить первым",
            en: "Battle marks: who to strike first",
          },
    body: (g, ui) =>
      !g.battle
        ? ui.modal === "prepare"
          ? {
              ru: "Бой ещё не начался — нажмите подсвеченную кнопку «Вступить в бой» внизу слева!",
              en: "Battle hasn't started yet — click the highlighted «Enter battle» button at bottom-left!",
            }
          : {
              ru: "Бой ещё не начался. Нажмите «Подготовиться к бою» на панели справа, затем «Вступить в бой».",
              en: "Battle hasn't started yet. Click «Prepare for battle» on the right panel, then «Enter battle».",
            }
        : {
            ru: "Посмотрите на значки в углах карточек бойцов: Череп — самый опасный враг (бьёт сильнее всех), Треснувший щит — самый уязвимый враг, Щит — самый стойкий боец, Клинок — ваш сильнейший дамагер.",
            en: "Look at the seals on fighter cards: Skull = most dangerous enemy (highest damage), Cracked shield = most vulnerable enemy, Shield = toughest fighter, Blade = your top damage dealer.",
          },
    why: (g) =>
      !g.battle
        ? {
            ru: "Внутри боя мы шаг за шагом разберём роли бойцов, значки, замену Лидера и перевязку.",
            en: "Inside battle we'll step through fighter roles, seals, Leader swap, and bandaging.",
          }
        : {
            ru: "Значки рассчитываются при старте боя для позиций 1–4. Выгоднее первым выбивать Череп или Треснувший щит. Нажмите «Далее», чтобы сделать первый удар!",
            en: "Seals are calculated at battle start for slots 1–4. Taking out Skull or Cracked shield first lowers incoming damage fast. Click Next to make your first strike!",
          },
    target: (g, ui) => {
      if (!g.battle) return fallbackPreBattleTarget(g, ui);
      const marks = battleMarks(g.battle);
      const id = marks.skull?.id ?? marks.fragile?.id;
      return id != null
        ? {
            selector: `.battle-line.east [data-act="battleTarget:${id}"] .combat-seals, .battle-line.east [data-act="battleTarget:${id}"]`,
          }
        : {
            selector:
              ".battle-line.east .seal-skull, .battle-line.east .seal-fragile, .battle-line.east .combat-seals",
          };
    },
    done: (g) => !g.battle && hasBattleVictory(g),
  },
  {
    id: "ch2_b2_attack_triangle",
    chapter: 1,
    mode: "action",
    noDialogSkip: true,
    title: (g) =>
      isPlayerLeaderTurn(g)
        ? {
            ru: "Ход Лидера — пока нажмите «Пропуск»",
            en: "Leader's turn — click «Wait» for now",
          }
        : {
            ru: "Удар бойца: знак ▲, меткость и урон",
            en: "Fighter strike: ▲ counter, hit chance & damage",
          },
    body: (g) => {
      if (!g.battle) {
        return {
          ru: "Вернитесь в бой: нажмите «Подготовиться к бою» → «Вступить в бой».",
          en: "Enter the battle: click «Prepare for battle» → «Enter battle».",
        };
      }
      const a = battleActor(g);
      if (isPlayerLeaderTurn(g)) {
        return {
          ru: "Сейчас ходит Лидер (5-я позиция) — с неё нельзя атаковать. Нажмите «Пропуск» внизу, чтобы передать ход бойцам передовой.",
          en: "It's your Leader's turn (slot 5) — they cannot attack directly. Click «Wait» below to pass the turn to front-line fighters.",
        };
      }
      if (!a || a.groupId !== 1) {
        return {
          ru: "Сейчас ход противника — дождитесь хода вашего бойца.",
          en: "Enemy's turn — wait for your fighter.",
        };
      }
      const nameRu = H.heroName(a, "ru").split(" ")[0];
      const nameEn = H.heroName(a, "en").split(" ")[0];
      return {
        ru: `Ходит ${nameRu} (золотая рамка). Знак ▲ под врагом означает преимущество оружия (Меч → Лук → Посох → Меч) — такой удар точнее и сильнее. Сравните прогноз попадания и среднего урона под врагами справа и нажмите на подсвеченную цель.`,
        en: `${nameEn}'s turn (gold highlight). The ▲ mark means weapon advantage (Sword → Bow → Staff → Sword) — your hit is more accurate and hits harder. Compare hit chance and average damage under each enemy on the right and click the highlighted target.`,
      };
    },
    why: {
      ru: "Своя позиция в строю (Меч 1–2, Лук 2–3, Посох 3–4) тоже усиливает урон. Подробные формулы меткости и комплектов всегда доступны в Полевом справочнике.",
      en: "Standing in your ideal slot (Sword 1–2, Bow 2–3, Staff 3–4) also boosts damage. Detailed hit-chance and set formulas are always available in the Field Guide.",
    },
    target: (g, ui) => {
      if (!g.battle) return fallbackPreBattleTarget(g, ui);
      if (isPlayerLeaderTurn(g)) return { selector: '[data-act="combat:wait"]' };
      if (!isPlayerFrontTurn(g)) return null;
      return { selector: pickPreferredEnemySelector(g, true) };
    },
    done: (g) => (!g.battle && hasBattleVictory(g)) || (!!g.battle && playerAttackCount(g.battle) >= 1),
  },
  {
    id: "ch2_b3_skill_xp",
    chapter: 1,
    mode: "info",
    pauseBattle: true,
    noDialogSkip: true,
    title: {
      ru: "Успешная и неуспешная атака качают навыки",
      en: "Hits & misses both train live skills",
    },
    body: {
      ru: "Внизу в журнале виден итог удара. В бою навыки качаются от каждого действия: попадание тренирует атаку по скорости «успеха», промах — по скорости «неудачи». У цели наоборот: уклонение качает защиту и выносливость от «успеха», а полученный удар — от «неудачи».",
      en: "The battle log below shows your strike. Every exchange trains live skills: hits grow attack via the 'success' rate, misses via the 'failure' rate. For defenders it's inverted: dodging trains defence & vitality via 'success', taking a hit via 'failure'.",
    },
    why: {
      ru: "Если навык атаки вырос прямо посреди боя — сразу повышается скорость хода (инициатива) этого бойца. А за добивание врага последний удар даёт дополнительный опыт!",
      en: "If an attack skill levels up mid-battle, that fighter's turn speed (initiative) increases immediately. Landing the finishing blow also awards bonus XP!",
    },
    target: (g, ui) => {
      if (!g.battle) return fallbackPreBattleTarget(g, ui);
      return { selector: ".combat-log" };
    },
    done: (g) => !g.battle && hasBattleVictory(g),
  },
  {
    id: "ch2_b4_to_leader",
    chapter: 1,
    mode: "action",
    noDialogSkip: true,
    title: {
      ru: "Атакуйте дальше до хода Лидера",
      en: "Keep attacking until your Leader's turn",
    },
    body: (g) => {
      const a = battleActor(g);
      if (!a || a.groupId !== 1) {
        return {
          ru: "Сейчас ходит противник — дождитесь хода следующего вашего бойца.",
          en: "Enemy's turn — wait for your next fighter.",
        };
      }
      const nameRu = H.heroName(a, "ru").split(" ")[0];
      const nameEn = H.heroName(a, "en").split(" ")[0];
      return {
        ru: `Ходит ${nameRu}. Атакуйте подсвеченного врага (обратите внимание, как меняются ▲ и шанс попадания у разных классов), пока в очереди ходов вверху не подойдёт Лидер на 5-й позиции слева.`,
        en: `${nameEn}'s turn. Strike the highlighted enemy (notice how ▲ and hit odds shift across weapon classes) until your 5th-slot Leader comes up in the turn order at top.`,
      };
    },
    why: {
      ru: "Алан в 1-й позиции уже получил царапину в начале схватки — когда дойдёт ход до Лидера, мы разберём замену бойца и перевязку!",
      en: "Alan in slot 1 already took an opening hit — once the Leader acts, we'll practice swapping and bandaging!",
    },
    target: (g, ui) => {
      if (!g.battle) return fallbackPreBattleTarget(g, ui);
      if (!isPlayerFrontTurn(g)) return null;
      return { selector: pickPreferredEnemySelector(g) };
    },
    done: (g) =>
      (!g.battle && hasBattleVictory(g)) ||
      isPlayerLeaderTurn(g) ||
      (!!g.battle && (hasPlayerSwap(g.battle) || hasPlayerBandage(g.battle))),
  },
  {
    id: "ch2_b5_leader_swap",
    chapter: 1,
    mode: "action",
    noDialogSkip: true,
    title: (g) =>
      isPlayerLeaderTurn(g)
        ? {
            ru: "Ход Лидера: замена раненого и значок ауры",
            en: "Leader's turn: swap wounded & aura badge",
          }
        : {
            ru: "Доведите очередь до Лидера",
            en: "Advance to the Leader's turn",
          },
    body: (g) => {
      if (!g.battle) {
        return {
          ru: "Начните бой, чтобы отработать замену Лидера.",
          en: "Enter the battle to practice Leader swap.",
        };
      }
      if (!isPlayerLeaderTurn(g)) {
        return {
          ru: "Атакуйте врага справа, пока ход снова не дойдёт до вашего Лидера на 5-й позиции.",
          en: "Attack an enemy on the right until your 5th-slot Leader acts again.",
        };
      }
      const ally = woundedFrontAlly(g.battle);
      const nameRu = ally ? H.heroName(ally, "ru").split(" ")[0] : "союзника";
      const nameEn = ally ? H.heroName(ally, "en").split(" ")[0] : "your ally";
      return {
        ru: `Посмотрите на значок «⚑ Лидер» внизу слева: он показывает бонус урона строя и стартовое HP. Сейчас ${nameRu} ранен — нажмите на подсвеченного ${nameRu}, чтобы поменять его местами с Лидером и увести в тыл на перевязку!`,
        en: `Check the «⚑ Leader» badge at bottom-left: it shows live squad damage and starting HP bonuses. ${nameEn} is wounded — click highlighted ${nameEn} to swap them with the Leader and pull them back to slot 5 for bandaging!`,
      };
    },
    why: {
      ru: "Что сохраняется при уходе Лидера вперёд: стартовый бонус HP остаётся у всех на весь бой! Что меняется: бонус УРОНА строя пересчитывается под нового 5-го бойца (вы сразу увидите это на значке слева). Если НЕ подменить вовремя и боец падёт (0 HP) — Лидер выскочит сам (неудача в Лидерство), а бонус урона упадёт до 0%!",
      en: "What stays when the Leader steps forward: starting HP bonus is kept all battle! What changes: squad DAMAGE bonus recalculates from the new slot-5 hero (watch the bottom-left badge!). If a fighter falls (0 HP) before you swap, the Leader jumps in automatically (Leadership failure) and squad damage bonus drops to 0%!",
    },
    target: (g, ui) => {
      if (!g.battle) return fallbackPreBattleTarget(g, ui);
      if (isPlayerLeaderTurn(g)) {
        const ally = woundedFrontAlly(g.battle);
        return ally
          ? { selector: `.battle-line.west [data-act="battleTarget:${ally.id}"]` }
          : { selector: ".battle-line.west .combatant.targetable" };
      }
      if (isPlayerFrontTurn(g)) return { selector: pickPreferredEnemySelector(g) };
      return null;
    },
    done: (g) =>
      (!g.battle && hasBattleVictory(g)) ||
      (!!g.battle && (hasPlayerSwap(g.battle) || hasPlayerBandage(g.battle))),
  },
  {
    id: "ch2_b6_bandage",
    chapter: 1,
    mode: "action",
    noDialogSkip: true,
    title: (g) =>
      isPlayerLeaderTurn(g)
        ? {
            ru: "Перевязка: временные HP и красные ранения",
            en: "Bandage: temporary HP & red wounds",
          }
        : {
            ru: "Посмотрите на значок ауры и дождитесь хода 5-й позиции",
            en: "Check the aura badge & wait for slot 5's turn",
          },
    body: (g) => {
      if (!g.battle) {
        return {
          ru: "Вернитесь в бой.",
          en: "Return to battle.",
        };
      }
      if (isPlayerLeaderTurn(g) && B.allowedTargets(g.battle, "bandage").length) {
        return {
          ru: "Посмотрите на значок «⚑ Поз. 5» внизу слева: урон строя пересчитался под нового бойца в тылу, а стартовое HP у всех сохранилось (✓)! Теперь нажмите подсвеченную кнопку «Перевязка» внизу, чтобы восстановить +20% временного HP.",
          en: "Look at the «⚑ Slot 5» badge at bottom-left: squad damage recalculated for the new rear hero, while starting HP stayed intact (✓)! Now click the highlighted «Bandage» button below to restore +20% temporary HP.",
        };
      }
      return {
        ru: "Заметили, как поменялся значок «⚑ Поз. 5» внизу слева? Бонус урона строя пересчитался, а стартовое HP у всех сохранилось! Сделайте удар, пока ход не дойдёт до раненого бойца на 5-й позиции для перевязки.",
        en: "Notice how the «⚑ Slot 5» badge at bottom-left updated? Squad damage recalculated while starting HP stayed intact! Strike until the wounded hero in slot 5 gets their turn to bandage.",
      };
    },
    why: {
      ru: "Перевязка даёт временные HP только на этот бой и качает Выносливость. Когда кончаются реальные HP, дальнейшие потери уходят в красные ранения (−HP), которые после боя нужно снимать отдыхом или в городе с Травами.",
      en: "Bandaging grants temporary HP for this battle only and trains Vitality. Once real HP run out, further losses become red wounds (−HP) that require dawn rest or Herbs in town to heal.",
    },
    target: (g, ui) => {
      if (!g.battle) return fallbackPreBattleTarget(g, ui);
      if (isPlayerLeaderTurn(g)) {
        return B.allowedTargets(g.battle, "bandage").length
          ? { selector: '[data-act="combat:bandage"]' }
          : { selector: '[data-act="combat:wait"]' };
      }
      if (isPlayerFrontTurn(g)) return { selector: pickPreferredEnemySelector(g) };
      return null;
    },
    done: (g) =>
      (!g.battle && hasBattleVictory(g)) ||
      (!!g.battle &&
        (hasPlayerBandage(g.battle) ||
          (isPlayerLeaderTurn(g) && B.allowedTargets(g.battle, "bandage").length === 0))),
  },
  {
    id: "ch2_b7_finish_battle",
    chapter: 1,
    mode: "action",
    noDialogSkip: true,
    title: {
      ru: "Добейте стаю (вручную или «Автобой»)",
      en: "Finish the pack (manually or Auto battle)",
    },
    body: (g) =>
      isPlayerLeaderTurn(g)
        ? {
            ru: "Когда на 5-й позиции раненых нет и менять никого не нужно, Лидер просто нажимает «Пропуск» внизу. Добейте оставшихся врагов вручную или включите «Автобой»!",
            en: "When nobody in slot 5 needs bandaging or swapping, simply click «Wait» below. Finish off the remaining enemies manually or toggle «Auto battle»!",
          }
        : {
            ru: "Отлично! Вы освоили значки, треугольник ▲, прокачку навыков, смену Лидера с живым значком ауры и перевязку. Добейте оставшихся врагов вручную или нажмите «Автобой» внизу справа.",
            en: "Great job! You've mastered seals, the ▲ triangle, live skill training, Leader swap with the aura badge, and bandaging. Finish off the pack manually or click «Auto battle» below.",
          },
    why: {
      ru: "После победы в окне итогов вы увидите полученный опыт, золото и двойную усталость за раунды боя.",
      en: "After victory the battle report shows earned XP, gold, and double fatigue for the rounds fought.",
    },
    target: (g, ui) => {
      if (!g.battle) return fallbackPreBattleTarget(g, ui);
      if (isPlayerLeaderTurn(g)) {
        return B.allowedTargets(g.battle, "bandage").length
          ? { selector: '[data-act="combat:bandage"]' }
          : { selector: '[data-act="combat:wait"]' };
      }
      return { selector: '[data-act="auto"]' };
    },
    done: (g) => !g.battle && hasBattleVictory(g),
  },

  // =================== CHAPTER 3: TIME DEBT SYSTEM & COMPANIES ===================
  {
    id: "ch3_battle_aftermath",
    chapter: 2,
    mode: "action",
    title: (g) => {
      const p = W.party(g);
      return p.fatigue <= 20
        ? {
            ru: "Накопите часы на дорогу и стройку",
            en: "Gather hours for marching & building",
          }
        : {
            ru: "Усталость после боя и лечение ранений",
            en: "Post-battle fatigue & wound recovery",
          };
    },
    body: (g) => {
      const p = W.party(g);
      if (p.fatigue <= 20) {
        return {
          ru: `Отряд восстановился после боя (усталость ${p.fatigue}), но осталось всего ${p.move} ч. Завершите ещё один день, чтобы накопить время на дорогу и строительство.`,
          en: `Your company recovered from combat (fatigue ${p.fatigue}), but only ${p.move} h remain. End one more day to build up hours for marching and building.`,
        };
      }
      return {
        ru: `Бой тратит по 1 ч и ДВОЙНУЮ усталость (×2) за каждый раунд! Сейчас усталость ${p.fatigue} (выше 23 — отряд не может двигаться). Нажмите «Завершить день», чтобы на рассвете снять усталость и залечить раны.`,
        en: `Combat spends 1 h and DOUBLE fatigue (×2) per round! Fatigue is now ${p.fatigue} (above 23 — the company cannot move). Click «End day» so dawn clears fatigue and heals wounds.`,
      };
    },
    why: {
      ru: "Если в бою пробито основное здоровье, возникают красные ранения (−HP): отдых сначала погашает этот минус, а в своём городе с Травами лечение идёт в разы быстрее.",
      en: "When base HP runs out, red wounds (−HP) accumulate: rest pays off this deficit first, and towns with Herbs heal much faster.",
    },
    target: () => ({ selector: '[data-act="world:end"]' }),
    done: (g) => {
      const p = W.party(g);
      return (p.fatigue <= 20 && p.move >= 8) || g.parties.length >= 2 || W.cities(g).length >= 2;
    },
  },
  {
    id: "ch3_build_town2",
    chapter: 2,
    mode: "action",
    title: (g) => {
      const p = W.party(g);
      return p.x === 11 && p.y === 9 && (p.fatigue > 23 || p.move < Math.min(24, W.buildCost(g, p)))
        ? {
            ru: "Накопите часы для постройки на Холмах",
            en: "Gather hours to build on the Hills",
          }
        : {
            ru: "Второе поселение: открываем сеть и «Отряды»",
            en: "Second settlement: unlocking network & Companies",
          };
    },
    body: (g, ui) => {
      const p = W.party(g);
      const cost = W.buildCost(g, p);
      if (p.x === 11 && p.y === 9) {
        if (p.fatigue > 23 || p.move < Math.min(24, cost)) {
          return {
            ru: `Отряд уже на Холмах (11, 9), но для постройки нужно ${cost} ч (сейчас ${p.move} ч, усталость ${p.fatigue}). Нажмите «Завершить день».`,
            en: `Your company is already on the Hills (11, 9), but building needs ${cost} h (currently ${p.move} h, fatigue ${p.fatigue}). Click «End day».`,
          };
        }
        return !ui.buildMenu
          ? {
              ru: "Отряд на Холмах ×2.0 (11, 9)! Нажмите «Стройка» на панели справа.",
              en: "You're on the ×2.0 Hills (11, 9)! Click «Build» on the right panel.",
            }
          : {
              ru: `Нажмите «Основать поселение» (${cost} ч). Второй город откроет управление отрядами и обмен ресурсами по логистике!`,
              en: `Click «Found settlement» (${cost} h). Your second town unlocks company splitting and logistics sharing!`,
            };
      }
      return {
        ru: "Пройдите на Холмы ×2.0 (11, 9) рядом с первым городом и нажмите «Стройка → Основать поселение». Второй город откроет управление отрядами и обмен ресурсами!",
        en: "March to the ×2.0 Hills (11, 9) next to your first town and click «Build → Found settlement». Your second town unlocks company splitting and logistics!",
      };
    },
    why: {
      ru: "Холмы добывают Камень для Логистики — соседние Равнина (Еда) и Холмы (Камень) образуют крепкое ядро королевства.",
      en: "Hills produce Stone for Logistics — adjacent Plains (Food) and Hills (Stone) form a strong starter core.",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      const p = W.party(g);
      if (p.x !== 11 || p.y !== 9) {
        const next = nextStepToward(g, p, { x: 11, y: 9 }) || { x: 11, y: 9 };
        if (p.fatigue > 23 || p.move < W.moveCost(g, p, next)) {
          return { selector: '[data-act="world:end"]' };
        }
        return { tile: next };
      }
      if (p.fatigue > 23 || p.move < Math.min(24, W.buildCost(g, p))) {
        return { selector: '[data-act="world:end"]' };
      }
      if (!ui.buildMenu) return { selector: '[data-act="buildMenu:1"]' };
      return { selector: '[data-act="world:build"]' };
    },
    done: (g) => W.cities(g).length >= 2,
  },
  {
    id: "ch3_split_company",
    chapter: 2,
    mode: "action",
    noDialogSkip: true,
    title: (g, ui) =>
      ui.modal === "split"
        ? {
            ru: "Создайте малый отряд из 3 героев",
            en: "Create a small company of 3 heroes",
          }
        : {
            ru: "Разделение отряда (подготовка к системе долга)",
            en: "Split a company (setting up Time Debt)",
          },
    body: (g, ui) =>
      ui.modal === "split"
        ? {
            ru: "Мы заранее отметили 3 героев из резерва — нажмите подсвеченную кнопку «Создать отряд · 3» внизу. Малый отряд строит дольше (46 ч), и на нём мы наглядно увидим систему долга!",
            en: "We pre-selected 3 reserve heroes for you — click the highlighted «Create company · 3» button below. Smaller companies take longer to build (46 h), showing Time Debt clearly!",
          }
        : {
            ru: "Теперь на панели справа открылась кнопка «Отряды»! Нажмите её, чтобы выделить 3 героев резерва во второй отряд.",
            en: "Now the «Companies» button is unlocked on the right panel! Click it to split 3 reserve heroes into a second company.",
          },
    why: {
      ru: "Время постройки города = (120 + 10 × число городов) / число героев. Для 3 героев при 2 городах это 46 ч!",
      en: "Founding time = (120 + 10 × towns) / heroes. For 3 heroes with 2 towns, that's 46 h!",
    },
    target: (g, ui) => {
      if (ui.modal === "split") return { selector: '[data-act="transfer"]' };
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      return { selector: '[data-act="split"]' };
    },
    done: (g) => g.parties.length >= 2 || W.cities(g).length >= 3,
  },
  {
    id: "ch3_move_p2_forest",
    chapter: 2,
    mode: "action",
    title: (g) => {
      const sm = smallCompany(g) || W.party(g);
      return sm.x === 10 && sm.y === 9
        ? {
            ru: "Накопите 24 ч для начала стройки в долг",
            en: "Gather 24 h to begin building on debt",
          }
        : {
            ru: "Отведите малый отряд в Лес",
            en: "Move the small company into the Forest",
          };
    },
    body: (g) => {
      const sm = smallCompany(g) || W.party(g);
      if (sm && g.selected !== sm.id) {
        return {
          ru: "Сначала выберите созданный малый отряд (из 3 героев) в списке отрядов справа.",
          en: "First select your new small company (3 heroes) in the companies list on the right.",
        };
      }
      if (sm.x === 10 && sm.y === 9) {
        return {
          ru: `Отряд уже в Лесу (10, 9)! Для начала постройки нужно минимум 24 ч и усталость не выше 23 (сейчас ${sm.move} ч, усталость ${sm.fatigue}). Нажмите «Завершить день».`,
          en: `Your company is already in the Forest (10, 9)! Starting construction needs at least 24 h and fatigue ≤ 23 (currently ${sm.move} h, fatigue ${sm.fatigue}). Click «End day».`,
        };
      }
      const next = nextStepToward(g, sm, { x: 10, y: 9 }) || { x: 10, y: 9 };
      const cost = W.moveCost(g, sm, next);
      if (sm.fatigue > 23 || sm.move < cost) {
        return {
          ru: `Для шага в Лес нужно ${cost} ч (сейчас ${sm.move} ч, усталость ${sm.fatigue}). Нажмите «Завершить день», чтобы восстановиться к утру.`,
          en: `Stepping into the Forest needs ${cost} h (currently ${sm.move} h, fatigue ${sm.fatigue}). Click «End day» to recover overnight.`,
        };
      }
      return {
        ru: "Шагните малым отрядом на 1 клетку влево — в богатый Лес ×1.8 (10, 9).",
        en: "Step your small company 1 tile west into the rich ×1.8 Forest (10, 9).",
      };
    },
    why: {
      ru: "Даже если постройка стоит 35–46 ч, игра разрешает начать её, как только у отряда есть 24 ч — недостающие часы возьмутся в долг!",
      en: "Even when building costs 35–46 h, the game lets you start once you have 24 h — the remaining hours are borrowed as debt!",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      const sm = smallCompany(g);
      if (sm && g.selected !== sm.id) {
        return { selector: `[data-act="company:${sm.id}"]` };
      }
      const p = W.party(g);
      if (p.x !== 10 || p.y !== 9) {
        const next = nextStepToward(g, p, { x: 10, y: 9 }) || { x: 10, y: 9 };
        if (p.fatigue > 23 || p.move < W.moveCost(g, p, next)) {
          return { selector: '[data-act="world:end"]' };
        }
        return { tile: next };
      }
      return { selector: '[data-act="world:end"]' };
    },
    done: (g) => {
      if (W.cities(g).length >= 3) return true;
      const sm = smallCompany(g) || W.party(g);
      return (
        sm.x === 10 &&
        sm.y === 9 &&
        sm.fatigue <= 23 &&
        sm.move >= Math.min(24, W.buildCost(g, sm))
      );
    },
  },
  {
    id: "ch3_trigger_debt",
    chapter: 2,
    mode: "action",
    title: {
      ru: "Система долга: уходим в минус!",
      en: "Time Debt: going into the minus!",
    },
    body: (g, ui) =>
      !ui.buildMenu
        ? {
            ru: "Откройте «Стройка» на панели справа — сейчас посмотрим, как выглядит уход часов в долг.",
            en: "Open «Build» on the right panel to see how borrowing hours into Time Debt looks.",
          }
        : {
            ru: "Посмотрите на кнопку «Основать поселение»: на ней светится красный ярлык «долг · X дн.» и отрицательный остаток часов (−ч). Нажмите её, чтобы увидеть долг в деле!",
            en: "Look at «Found settlement»: it shows a red «debt · X d» badge and negative remaining hours (−h). Click it to see Time Debt firsthand!",
          },
    why: {
      ru: "Долг времени позволяет выполнить дорогую задачу (стройку, найм или тяжёлый бой) сейчас, расплатившись часами будущих рассветов.",
      en: "Time debt lets you complete an expensive task (building, recruitment, or a tough battle) now, paying it back over future dawns.",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      const sm = smallCompany(g);
      if (sm && g.selected !== sm.id) {
        return { selector: `[data-act="company:${sm.id}"]` };
      }
      if (!ui.buildMenu) return { selector: '[data-act="buildMenu:1"]' };
      return { selector: '[data-act="world:build"]' };
    },
    done: (g) => W.cities(g).length >= 3,
  },
  {
    id: "ch3_clear_debt",
    chapter: 2,
    mode: "action",
    title: {
      ru: "Как списывается долг на рассвете",
      en: "How Time Debt clears at dawn",
    },
    body: {
      ru: "Посмотрите на панель сверху: у отряда отрицательные часы (−ч) и высокая усталость! Нажмите «Завершить день» — каждое утро +24 ч сначала погашают минус часов, затем усталость 1 к 1.",
      en: "Look at the top bar: negative hours (−h) and high fatigue! Click «End day» — each morning's +24 h pays off negative hours first, then fatigue 1-for-1.",
    },
    why: {
      ru: "Пока малый отряд отсыпается с 0 ч, ваш основной отряд полностью свободен и может действовать!",
      en: "While the small company recovers at 0 h, your main company stays completely free to act!",
    },
    target: (g, ui) => {
      if (ui.modal === "debt") return { selector: '[data-act="close"]' };
      return { selector: '[data-act="world:end"]' };
    },
    done: (g) => {
      const sm = smallCompany(g);
      return W.cities(g).length >= 3 && (!sm || sm.move >= 0);
    },
  },

  // =================== CHAPTER 4: TOWNS, LOGISTICS & SMITHY ===================
  {
    id: "ch4_town_view",
    chapter: 3,
    mode: "action",
    title: {
      ru: "Управление поселением",
      en: "Inspecting your settlement",
    },
    body: {
      ru: "Нажмите «Управлять поселением» на панели справа (если отряд не в городе — сначала выберите Отряд 1). Внутри видны все 6 ресурсов города и его постройки: Продовольствие, Логистика, Рост, Лечение, Кузница и Оборона.",
      en: "Click «Manage settlement» on the right panel (if needed, select Company 1 first). Inside you see all 6 resources and facilities: Provisions, Logistics, Housing, Healing, Smithy, and Defences.",
    },
    why: {
      ru: "Поселения сами добывают ресурс своей клетки и улучшаются каждое утро, если не находятся в осаде.",
      en: "Towns harvest their tile's resource and upgrade automatically every morning unless besieged.",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      const p = W.party(g);
      const here = W.siteAt(g, p);
      if (!here || here.type !== "city") {
        const inTown = g.parties.find((q) => W.siteAt(g, q)?.type === "city");
        if (inTown) return { selector: `[data-act="company:${inTown.id}"]` };
      }
      return { selector: '.action-card[data-act="localTown"], [data-act="localTown"]' };
    },
    done: (g, ui) => ui.view === "town" || !!ui.roads,
  },
  {
    id: "ch4_logistics",
    chapter: 3,
    mode: "action",
    title: {
      ru: "Сеть поселений и Логистика",
      en: "Settlement network & Logistics",
    },
    body: {
      ru: "Вернитесь на Карту и нажмите кнопку «Логистика и снабжение» на панели карты, чтобы увидеть золотые линии обмена между вашими поселениями (Еда + Камень + Древесина)!",
      en: "Return to the Map and click «Logistics and supplies» on the map toolbar to see the golden exchange lines linking your settlements (Food + Stone + Wood)!",
    },
    why: {
      ru: "Для связи соседних городов нужна Логистика ур. 2 хотя бы в одном из них.",
      en: "Adjacent towns link once either reaches Logistics Lv. 2.",
    },
    target: (g, ui) => {
      if (ui.view !== "map") return { selector: '[data-act="nav:map"]' };
      return { selector: '[data-act="map:roads"]' };
    },
    done: (g, ui) => ui.view === "map" && !!ui.roads,
  },
  {
    id: "ch4_network_explain",
    chapter: 3,
    mode: "info",
    corner: "top-left",
    title: {
      ru: "Как работает сеть и как получить Кузню в обычной игре",
      en: "How the network works & unlocking the Smithy in a real game",
    },
    body: {
      ru: "Посмотрите на золотые линии на карте: три поселения соединены! Равнина добывает Еду, Холмы — Камень, Лес — Древесину. Каждое утро связанные города автоматически делятся запасами друг с другом.",
      en: "Look at the golden lines on the map: all three towns are linked! Plains harvest Food, Hills harvest Stone, Forest harvests Wood. Every morning linked towns share supplies automatically.",
    },
    why: {
      ru: "Для скорости обучения мы ускорили рост этих городов. В настоящей игре доставляйте Камень в поселения для Логистики (ур. 2 связывает соседей) и Руду с гор для открытия Кузницы — все постройки улучшаются сами на рассвете.",
      en: "To keep the tutorial brisk, we fast-tracked these towns. In a real game, deliver Stone for Logistics (Lv. 2 links adjacent towns) and Ore from mountains to build a Smithy — all facilities upgrade automatically at dawn.",
    },
    target: () => null,
    done: () => false,
  },
  {
    id: "ch4_smithy",
    chapter: 3,
    mode: "action",
    noDialogSkip: true,
    title: (g, ui) =>
      ui.modal === "forge"
        ? hasSelectedForgeItem(g, ui)
          ? {
              ru: "Кузня · Шаг 2: наденьте предмет на героя",
              en: "Smithy · Step 2: equip the item",
            }
          : {
              ru: "Кузня · Шаг 1: выберите Латы в списке",
              en: "Smithy · Step 1: pick Plate armour from the list",
            }
        : {
            ru: "Кузница и снаряжение",
            en: "The Smithy & equipment",
          },
    body: (g, ui) => {
      if (ui.modal === "forge") {
        const sel = selectedForgeItem(g, ui);
        if (sel) {
          return sel.slot === "armour"
            ? {
                ru: "Посмотрите на сравнение характеристик сверху: Латы дают воину огромный запас HP и бонус комплекта (+50% урона с Мечом!). Нажмите подсвеченную кнопку «Надеть», чтобы выдать снаряжение.",
                en: "Check the stat comparison above: Plate gives your Warrior huge HP and the matching set bonus (+50% damage with a Sword!). Click the highlighted «Equip» button.",
              }
            : {
                ru: "Посмотрите на сравнение характеристик сверху: выбранное оружие усиливает базовую атаку героя! Нажмите подсвеченную кнопку «Надеть», чтобы выдать предмет (а позже в кузне можно надеть и Латы для бонуса комплекта +50%).",
                en: "Check the stat comparison above: the selected weapon boosts your hero's base attack! Click the highlighted «Equip» button (you can also equip Plate later for the +50% matching set bonus).",
              };
        }
        return {
          ru: "Перед вами Кузня! Сначала нажмите на подсвеченные Латы (Тир 2) в списке ниже — откроется сравнение характеристик и кнопка «Надеть».",
          en: "Welcome to the Smithy! First click the highlighted Plate armour (Tier 2) in the list below — this opens the stat comparison and the «Equip» button.",
        };
      }
      return {
        ru: "Нажмите «Кузня» в верхней панели! Три лучшие свободные кузницы королевства куют до 1 предмета в день, а надеть вещи можно, когда отряд стоит в своём поселении.",
        en: "Click «Smithy» in the top bar! Your top 3 unbesieged smithies forge up to 1 item daily, and you can equip gear whenever a company is in town.",
      };
    },
    why: {
      ru: "Подходящий доспех резко усиливает урон: Меч + Латы (+50%), Лук + Кожа (+50%), Посох + Роба (+100% урона и +15% меткости)!",
      en: "Matching armour massively boosts damage: Sword + Plate (+50%), Bow + Leather (+50%), Staff + Robe (+100% damage & +15% hit chance)!",
    },
    target: (g, ui) => {
      if (ui.modal === "forge") {
        if (hasSelectedForgeItem(g, ui)) {
          return { selector: '[data-act="ig:equip"], [data-act="ig:ask:equip"]' };
        }
        const plate = starterPlateItem(g);
        return {
          selector: plate
            ? `[data-act="ig:item:${plate.id}"]`
            : '.ig-grid [data-act^="ig:item:"]',
        };
      }
      return { selector: '[data-act="world:forge"]' };
    },
    done: (g) => g.heroes.some((h) => h.weapon?.id || h.armour?.id),
  },
  {
    id: "ch4_complete",
    chapter: 3,
    mode: "finish",
    title: {
      ru: "Вы готовы к самостоятельной экспедиции!",
      en: "You're ready for a real expedition!",
    },
    body: {
      ru: "В настоящем мире 100×100 найдите богатую равнину (×1.8–2.0) рядом с лесом и холмами, обоснуйте первые поселения, наладьте логистику, снарядите героев в Кузне и подготовьтесь отразить 3 волны Пелены.",
      en: "In a full 100×100 world, find rich plains (×1.8–2.0) near hills and forest, found your first settlements, link logistics, equip your heroes in the Smithy, and prepare to repel the 3 waves of the Veil.",
    },
    why: {
      ru: "Если потеряетесь — подсказчик на карте и Полевой справочник (иконка книги вверху) всегда под рукой. Дальше вас ждут Врата исхода, Эпоха Королевств и Изнанка!",
      en: "If you ever get lost, the map compass and Field Guide (book icon at top) are always at hand. Ahead await the Waygate, the Age of Kingdoms, and the Shadow World!",
    },
    target: () => null,
    done: () => false,
  },
];

export function currentStep(g) {
  if (!isTutorial(g)) return null;
  if (!g.tut) g.tut = { step: 0, done: false };
  const idx = Math.max(0, Math.min(STEPS.length - 1, g.tut.step || 0));
  return STEPS[idx];
}

export function tutorialProgress(g) {
  if (!isTutorial(g)) return null;
  const s = currentStep(g);
  return {
    step: g.tut.step || 0,
    total: STEPS.length,
    chapter: s ? s.chapter : 0,
    chapters: CHAPTERS.length,
    done: !!g.tut.done,
  };
}

// Keep the 20x20 scripted tutorial clean and deadlock-free without modifying core mechanics.
export function syncTutorialWorld(g, ui, event = "") {
  if (!isTutorial(g)) return;
  if (!g.tut) g.tut = { step: 0, done: false };
  // Migrate step index cleanly across tutorial updates using stepId or live world milestones
  if (g.tut.stepId) {
    const byId = STEPS.findIndex((s) => s.id === g.tut.stepId);
    if (byId >= 0) g.tut.step = byId;
  } else if (g.tut.step >= 13) {
    if (g.battle) g.tut.step = STEPS.findIndex((s) => s.id === "ch2_b1_marks");
    else if (W.cities(g).length >= 3) g.tut.step = STEPS.findIndex((s) => s.id === "ch4_town_view");
    else if (W.cities(g).length >= 2) g.tut.step = STEPS.findIndex((s) => s.id === "ch3_split_company");
    else if (hasBattleVictory(g)) g.tut.step = STEPS.findIndex((s) => s.id === "ch3_battle_aftermath");
    else if (W.engageableEnemy(g)) g.tut.step = STEPS.findIndex((s) => s.id === "ch2_prepare_fight");
  }
  const s0 = currentStep(g);

  // 1) Before founding Town #1: suppress random wild spawns & keep Veil under (11,10) at 3
  if (s0 && s0.chapter <= 1 && W.cities(g).length === 0) {
    g.enemies = [];
    g.veil[W.idx(11, 10, g)] = 3;
  }

  // 2) Right after founding Town #1 (or while still delivering stone before battle):
  //    keep our scripted strength-3 pack safely at (14,10) so an extra dawn doesn't besiege Town #1.
  if (
    W.cities(g).length === 1 &&
    !hasBattleVictory(g) &&
    ((event === "build" && s0 && s0.chapter <= 1) || (event === "end" && s0 && s0.id === "ch2_deliver"))
  ) {
    g.enemies = [
      {
        id: g.nextEnemy++,
        x: 14,
        y: 10,
        level: 3,
        ai: 2,
        target: 1,
        blood: 0,
        hold: false,
      },
    ];
    W.reveal(g, { x: 14, y: 10 }, 2);
  }

  // 3) During Ch. 3 pre-Town#3 steps, keep tiles around starter triad clear of random blockers
  //    so "near enemy" never deadlocks founding Town #2 or Town #3.
  if (s0 && s0.chapter >= 2 && W.cities(g).length < 3) {
    g.enemies = g.enemies.filter(
      (e) =>
        W.distance(e, { x: 11, y: 9 }) > 2 &&
        W.distance(e, { x: 10, y: 9 }) > 2 &&
        W.distance(e, { x: 11, y: 10 }) > 2,
    );
  }

  // 4) Guarantee Town #3 triggers genuine negative hours if the player split 4-5 heroes
  //    and waited until 32h (where 32 - cost might be >= 0).
  if (
    s0 &&
    (s0.id === "ch3_move_p2_forest" || s0.id === "ch3_trigger_debt") &&
    W.cities(g).length === 2
  ) {
    const sm = smallCompany(g);
    if (sm && sm.x === 10 && sm.y === 9) {
      const cost = W.buildCost(g, sm);
      if (cost > 24 && sm.move >= cost) {
        sm.move = 24;
      }
    }
  }

  // 5) Entering Chapter 4: ensure Town #1 and Town #2 have Logistics >= 2 (so triad links light up)
  //    and Smithy >= 1 + starter items in Forge so player can inspect both cleanly.
  const ensureCh4Ready = () => {
    for (const c of W.cities(g)) {
      if (c.resourseLevel.stones < 2 && ((c.x === 11 && c.y === 10) || (c.x === 11 && c.y === 9))) {
        c.resourseLevel.stones = 2;
        c.resourseNeed.stones = 3 * 100 * c.policy.stones;
      }
    }
    const c1 = town1(g);
    if (c1 && c1.resourseLevel.ore < 1) {
      c1.resourseLevel.ore = 1;
      c1.resourseNeed.ore = 2 * 100 * c1.policy.ore;
    }
    ensureStarterForgeItem(g);
    g.enemies = [];
  };

  // Auto-advance any completed steps (including info steps whose done() already became true, e.g. Quick Battle)
  let guard = 0;
  while (guard++ < 15) {
    const step = currentStep(g);
    if (!step) break;
    if (step.chapter === 3) ensureCh4Ready();
    if (step.mode !== "finish" && step.done && step.done(g, ui)) {
      if (g.tut.step < STEPS.length - 1) {
        g.tut.step++;
        continue;
      }
    }
    break;
  }

  const finalStep = currentStep(g);
  if (finalStep) g.tut.stepId = finalStep.id;
  if (finalStep?.chapter === 3) ensureCh4Ready();
  if (finalStep?.mode === "finish") {
    g.tut.done = true;
  }
}

export function advanceTutorialStep(g, ui) {
  if (!isTutorial(g)) return false;
  if (g.tut.step < STEPS.length - 1) {
    g.tut.step++;
    const next = currentStep(g);
    if (next) g.tut.stepId = next.id;
    syncTutorialWorld(g, ui);
    return true;
  }
  g.tut.done = true;
  return false;
}

export function resolveStepTarget(g, ui) {
  const step = currentStep(g);
  if (!step) return null;
  return step.target ? step.target(g, ui) : null;
}

export function tutorialTileTarget(g, ui) {
  const tgt = resolveStepTarget(g, ui);
  return tgt?.tile || null;
}

// Render the compact top-right/bottom-left chapter bar + chapter selector modal HTML
export function tutorialChaptersDialog(g) {
  const cur = currentStep(g);
  const curCh = cur ? cur.chapter : 0;
  return (
    "<p>" +
    t(
      "Выберите главу, чтобы перейти к ней сразу или пройти заново. Ваш основной поход при этом не затрагивается.",
      "Choose a chapter to jump straight to it or replay it. Your main expedition save is completely unaffected.",
    ) +
    '</p><div class="tut-ch-list">' +
    CHAPTERS.map(
      (ch) =>
        `<button type="button" class="tut-ch-btn${ch.id === curCh ? " is-cur" : ""}" data-act="tut:chapter:${ch.id}">` +
        `<span class="tut-ch-num">${ch.id + 1}</span>` +
        `<span class="tut-ch-text"><b>${esc(ch[lang])}</b>` +
        `<small>${ch.id === curCh ? t("Текущая глава", "Current chapter") : t("Начать с этой главы", "Start this chapter")}</small></span>` +
        icon("chevron", 16) +
        "</button>",
    ).join("") +
    '</div><div class="dialog-actions">' +
    btn("tut:restartChapter", t("Повторить текущую главу", "Restart current chapter"), "undo", "soft") +
    btn("close", t("Закрыть", "Close"), "", "primary") +
    "</div>"
  );
}

export function stepText(field, g, ui, langCode = lang) {
  const val = typeof field === "function" ? field(g, ui) : field;
  if (!val) return "";
  return val[langCode] ?? val.ru ?? val.en ?? "";
}

// Contextual compact banner rendered inside open <dialog id="overlay"> modals
// (since HTML5 showModal() puts <dialog> in the top layer above normal DOM overlays).
export function tutorialDialogBanner(g, ui) {
  if (!isTutorial(g)) return "";
  if (["pause", "tutChapters", "settings", "guide"].includes(ui.modal)) return "";
  const step = currentStep(g);
  if (!step) return "";
  const ch = CHAPTERS[step.chapter];
  const titleTxt = stepText(step.title, g, ui);
  const bodyTxt = stepText(step.body, g, ui);
  const whyTxt = stepText(step.why, g, ui);
  const splitWarn =
    ui.modal === "split" ? blockTransferReason(g, ui.checked) : null;
  return (
    '<div class="tut-dialog-banner">' +
    '<div class="tut-db-head">' +
    `<span class="tut-pill">${esc(ch[lang === "ru" ? "shortRu" : "shortEn"])} · ${g.tut.step + 1}/${STEPS.length}</span>` +
    "</div>" +
    `<b>${esc(titleTxt)}</b>` +
    `<p>${esc(bodyTxt)}</p>` +
    (whyTxt ? `<p class="tut-why">${esc(whyTxt)}</p>` : "") +
    (splitWarn ? `<p class="tut-db-warn" role="alert">⚠ ${esc(splitWarn)}</p>` : "") +
    (step.mode === "info" || step.id === "ch4_smithy"
      ? '<div class="tut-db-actions">' +
        btn(
          "tut:next",
          step.id === "ch4_smithy"
            ? t("Пропустить кузню →", "Skip smithy →")
            : t("Далее →", "Next →"),
          "",
          step.id === "ch4_smithy" ? "soft tiny-btn" : "primary tiny-btn",
        ) +
        "</div>"
      : "") +
    "</div>"
  );
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Build and position the full spotlight + directional arrow + instruction card inside #tutorial-layer
export function paintTutorialOverlay(layer, g, ui, getTileRect, dialogOpen, hasMainSave = false) {
  if (!layer) return;
  // Remove previous inline highlight marks
  document
    .querySelectorAll(".tut-pulse-el, .tut-pulse-dialog")
    .forEach((el) => el.classList.remove("tut-pulse-el", "tut-pulse-dialog"));

  if (!isTutorial(g) || ui.view === "home") {
    layer.innerHTML = "";
    layer.className = "";
    return;
  }

  const step = currentStep(g);
  if (!step) {
    layer.innerHTML = "";
    layer.className = "";
    return;
  }

  // If a modal dialog is open, highlight target inside dialog if present, and hide outer card
  // so it doesn't sit awkwardly behind the top-layer backdrop.
  if (dialogOpen) {
    layer.innerHTML = "";
    layer.className = "";
    const tgt = resolveStepTarget(g, ui);
    if (tgt?.selector) {
      const dlg = document.querySelector("#overlay");
      const el = dlg?.querySelector(tgt.selector);
      if (el) {
        el.classList.add("tut-pulse-el", "tut-pulse-dialog");
        el.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    }
    return;
  }

  const ch = CHAPTERS[step.chapter];
  const tgt = resolveStepTarget(g, ui);

  let targetRect = null;
  let isTile = false;
  if (tgt?.selector) {
    const el = document.querySelector(tgt.selector);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        targetRect = r;
        el.classList.add("tut-pulse-el");
      }
    }
  } else if (tgt?.tile && typeof getTileRect === "function") {
    const r = getTileRect(tgt.tile.x, tgt.tile.y);
    if (r && r.width > 0 && r.height > 0) {
      targetRect = r;
      isTile = true;
    }
  }

  const stepNum = (g.tut.step || 0) + 1;
  const totalSteps = STEPS.length;
  const pct = Math.round((stepNum / totalSteps) * 100);

  const inBattle = !!g.battle;
  const collapsed = !!ui.tutCollapsed && step.mode !== "finish";
  let actionsHtml = "";
  if (step.mode === "info") {
    actionsHtml = btn("tut:next", t("Понятно, далее →", "Got it, next →"), "", "primary tut-btn-main");
  } else if (step.mode === "finish") {
    actionsHtml =
      btn(
        "tut:finishStart",
        hasMainSave
          ? t("Продолжить экспедицию", "Continue expedition")
          : t("Начать новую игру", "Start new game"),
        hasMainSave ? "play" : "swords",
        "primary tut-btn-main",
      ) +
      btn("tut:exitHome", t("На главный экран", "Title screen"), "compass", "soft tut-btn-sub");
  } else if (inBattle && battleActor(g)?.groupId !== 1) {
    actionsHtml = `<span class="tut-wait-hint">${icon("clock", 15)} ${t("Ход противника…", "Enemy's turn…")}</span>`;
  } else {
    actionsHtml = `<span class="tut-wait-hint">${icon("compass", 15)} ${t("Выполните подсвеченное действие", "Perform the highlighted action")}</span>`;
  }

  const barHtml = inBattle
    ? ""
    : '<div class="tut-hud-bar">' +
      `<span class="tut-hud-tag">${icon("book", 14)} ${t("Туториал", "Tutorial")}</span>` +
      `<span class="tut-hud-ch">${esc(ch[lang === "ru" ? "shortRu" : "shortEn"])}</span>` +
      `<span class="tut-hud-step">${stepNum}/${totalSteps}</span>` +
      `<span class="tut-hud-track"><i style="width:${pct}%"></i></span>` +
      `<button type="button" class="tut-hud-btn" data-act="tut:chapters">${t("Главы", "Chapters")}</button>` +
      `<button type="button" class="tut-hud-btn" data-act="tut:restartChapter" title="${esc(t("Начать главу заново", "Restart chapter"))}">${icon("undo", 14)}</button>` +
      `<button type="button" class="tut-hud-btn tut-hud-exit" data-act="tut:exitHome">${t("Выход", "Exit")}</button>` +
      "</div>";

  const spotHtml =
    targetRect && !isTile
      ? `<div class="tut-spot" style="left:${Math.round(targetRect.left - 6)}px;top:${Math.round(targetRect.top - 6)}px;width:${Math.round(targetRect.width + 12)}px;height:${Math.round(targetRect.height + 12)}px"></div>`
      : "";

  const titleTxt = stepText(step.title, g, ui);
  const bodyTxt = stepText(step.body, g, ui);
  const whyTxt = stepText(step.why, g, ui);

  const collapseBtn =
    step.mode !== "finish"
      ? `<button type="button" class="tut-fold-btn" data-act="tut:toggleCollapse" title="${esc(collapsed ? t("Развернуть подсказку", "Expand prompt") : t("Свернуть подсказку", "Collapse prompt"))}">${collapsed ? "+" : "−"}</button>`
      : "";

  const cardHtml =
    `<section class="tut-card${step.mode === "finish" ? " tut-card-finish" : ""}${inBattle ? " tut-card-battle" : ""}${collapsed ? " is-collapsed" : ""}" role="region" aria-label="${esc(t("Подсказка обучения", "Tutorial prompt"))}">` +
    `<div class="tut-card-head"><span class="tut-pill">${esc(ch[lang])}</span><span class="tut-head-right"><span class="tut-step-num">${stepNum} / ${totalSteps}</span>${collapseBtn}</span></div>` +
    `<h3>${esc(titleTxt)}</h3>` +
    (collapsed
      ? ""
      : `<p class="tut-body">${esc(bodyTxt)}</p>` +
        (whyTxt ? `<div class="tut-why"><b>${t("Почему так:", "Why:")}</b> ${esc(whyTxt)}</div>` : "") +
        `<div class="tut-card-actions">${actionsHtml}</div>`) +
    "</section>";

  layer.className = "tut-layer-active" + (inBattle ? " tut-in-battle" : "");
  layer.innerHTML = barHtml + spotHtml + '<svg class="tut-arrow-svg" aria-hidden="true"></svg>' + cardHtml;

  // Position the card smartly so it NEVER covers targetRect and stays inside client viewport!
  const card = layer.querySelector(".tut-card");
  const svg = layer.querySelector(".tut-arrow-svg");
  if (!card) return;

  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = document.documentElement.clientHeight || window.innerHeight;
  const mobile = vw <= 720;
  const cw = card.offsetWidth || Math.min(390, vw - 24);
  const chH = card.offsetHeight || 200;
  const margin = 12;
  const topSafe = mobile ? 92 : 110; // below gamehead + statusbar
  const bottomSafe = inBattle ? 16 : 62; // above bottom tut-hud-bar

  if (inBattle) {
    // Dock cleanly in the open top-left grass above the Leader (never covering turn order or fighters)
    const fx = mobile ? Math.round(clamp((vw - cw) / 2, 8, vw - cw - 8)) : 14;
    const fy = mobile ? 44 : 60;
    card.style.left = fx + "px";
    card.style.top = fy + "px";
    // Still draw the glowing SVG arrow from the battle card to the target (enemy, Alan, Bandage, Wait)!
    if (svg && targetRect) {
      const tcx = targetRect.left + targetRect.width / 2;
      const tcy = targetRect.top + targetRect.height / 2;
      const overlaps =
        fx < targetRect.right + 4 &&
        fx + cw > targetRect.left - 4 &&
        fy < targetRect.bottom + 4 &&
        fy + chH > targetRect.top - 4;
      if (!overlaps) {
        let sx, sy, ex, ey;
        const dx = tcx - (fx + cw / 2);
        const dy = tcy - (fy + chH / 2);
        if (Math.abs(dx) > Math.abs(dy)) {
          sx = dx > 0 ? fx + cw : fx;
          sy = clamp(tcy, fy + 24, fy + chH - 24);
          ex = dx > 0 ? targetRect.left - 8 : targetRect.right + 8;
          ey = tcy;
        } else {
          sx = clamp(tcx, fx + 28, fx + cw - 28);
          sy = dy > 0 ? fy + chH : fy;
          ex = tcx;
          ey = dy > 0 ? targetRect.top - 8 : targetRect.bottom + 8;
        }
        const mx = (sx + ex) / 2;
        const my = (sy + ey) / 2;
        const curveOffset = Math.min(28, Math.hypot(ex - sx, ey - sy) * 0.14);
        const cxp = mx + (Math.abs(dx) > Math.abs(dy) ? 0 : curveOffset * (sx < ex ? -1 : 1));
        const cyp = my + (Math.abs(dx) > Math.abs(dy) ? -curveOffset : 0);
        svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
        svg.innerHTML =
          "<defs>" +
          '<marker id="tut-ah" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="10" markerHeight="10" orient="auto">' +
          '<path d="M1,1 L11,6 L1,11 L3.5,6 Z" fill="#ffe184" stroke="#3c2206" stroke-width="0.9"/>' +
          "</marker>" +
          '<filter id="tut-glow" x="-30%" y="-30%" width="160%" height="160%">' +
          '<feDropShadow dx="0" dy="0" stdDeviation="3.5" flood-color="#ffbe3b" flood-opacity="0.85"/>' +
          "</filter>" +
          "</defs>" +
          `<path class="tut-arrow-path" d="M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cxp.toFixed(1)} ${cyp.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="#ffe184" stroke-width="3.6" stroke-linecap="round" marker-end="url(#tut-ah)" filter="url(#tut-glow)"/>`;
      }
    }
    return;
  }

  if (step.corner === "top-left") {
    card.style.left = (mobile ? 8 : 14) + "px";
    card.style.top = (mobile ? 56 : topSafe) + "px";
    return;
  }

  if (!targetRect || step.mode === "finish") {
    const cx = Math.round((vw - cw) / 2);
    const cy = Math.round(clamp((vh - chH) / 2, topSafe, Math.max(topSafe, vh - chH - bottomSafe)));
    card.style.left = cx + "px";
    card.style.top = cy + "px";
    return;
  }

  const gap = 36;
  const tcx = targetRect.left + targetRect.width / 2;
  const tcy = targetRect.top + targetRect.height / 2;

  // Candidate placements: prefer left of right-sidebar targets so sidebar buttons are never covered!
  const onRightSide = !mobile && tcx > vw * 0.58;
  const order = onRightSide ? ["left", "top", "bottom", "right"] : ["bottom", "left", "right", "top"];
  const bySide = {
    bottom: {
      side: "bottom",
      x: clamp(tcx - cw / 2, margin, vw - cw - margin),
      y: targetRect.bottom + gap,
      ok: targetRect.bottom + gap + chH <= vh - bottomSafe,
    },
    left: {
      side: "left",
      x: targetRect.left - gap - cw,
      y: clamp(tcy - chH / 2, topSafe, vh - chH - bottomSafe),
      ok: targetRect.left - gap - cw >= margin,
    },
    right: {
      side: "right",
      x: targetRect.right + gap,
      y: clamp(tcy - chH / 2, topSafe, vh - chH - bottomSafe),
      ok: targetRect.right + gap + cw <= vw - margin,
    },
    top: {
      side: "top",
      x: clamp(tcx - cw / 2, margin, vw - cw - margin),
      y: targetRect.top - gap - chH,
      ok: targetRect.top - gap - chH >= topSafe,
    },
  };
  const candidates = order.map((k) => bySide[k]);

  // Prefer side placement on desktop if target is near sidebar, bottom/top on mobile
  const chosen =
    (mobile
      ? candidates.find((c) => (c.side === "bottom" || c.side === "top") && c.ok)
      : candidates.find((c) => c.ok)) || {
      side: tcy > vh / 2 ? "top" : "bottom",
      x: clamp(tcx - cw / 2, margin, vw - cw - margin),
      y:
        tcy > vh / 2
          ? clamp(topSafe, margin, vh - chH - bottomSafe)
          : clamp(vh - chH - bottomSafe, topSafe, vh - chH - margin),
    };

  const fx = Math.round(clamp(chosen.x, margin, Math.max(margin, vw - cw - margin)));
  const fy = Math.round(clamp(chosen.y, mobile ? 56 : topSafe, Math.max(margin, vh - chH - bottomSafe)));
  card.style.left = fx + "px";
  card.style.top = fy + "px";

  // Draw glowing curved SVG arrow from the nearest edge of the card to the target edge!
  if (svg) {
    const cardMidX = fx + cw / 2;
    const cardMidY = fy + chH / 2;

    // Overlap check: skip arrow if card somehow overlaps target on tiny screens
    const overlaps =
      fx < targetRect.right + 4 &&
      fx + cw > targetRect.left - 4 &&
      fy < targetRect.bottom + 4 &&
      fy + chH > targetRect.top - 4;

    if (!overlaps) {
      let sx, sy, ex, ey;
      const dx = tcx - cardMidX;
      const dy = tcy - cardMidY;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) {
          sx = fx + cw;
          sy = clamp(tcy, fy + 24, fy + chH - 24);
          ex = targetRect.left - 8;
          ey = tcy;
        } else {
          sx = fx;
          sy = clamp(tcy, fy + 24, fy + chH - 24);
          ex = targetRect.right + 8;
          ey = tcy;
        }
      } else {
        if (dy > 0) {
          sx = clamp(tcx, fx + 28, fx + cw - 28);
          sy = fy + chH;
          ex = tcx;
          ey = targetRect.top - 8;
        } else {
          sx = clamp(tcx, fx + 28, fx + cw - 28);
          sy = fy;
          ex = tcx;
          ey = targetRect.bottom + 8;
        }
      }
      const mx = (sx + ex) / 2;
      const my = (sy + ey) / 2;
      const curveOffset = Math.min(32, Math.hypot(ex - sx, ey - sy) * 0.16);
      const cxp = mx + (Math.abs(dx) > Math.abs(dy) ? 0 : curveOffset * (sx < ex ? -1 : 1));
      const cyp = my + (Math.abs(dx) > Math.abs(dy) ? -curveOffset : 0);

      svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
      svg.innerHTML =
        "<defs>" +
        '<marker id="tut-ah" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="10" markerHeight="10" orient="auto">' +
        '<path d="M1,1 L11,6 L1,11 L3.5,6 Z" fill="#ffe184" stroke="#3c2206" stroke-width="0.9"/>' +
        "</marker>" +
        '<filter id="tut-glow" x="-30%" y="-30%" width="160%" height="160%">' +
        '<feDropShadow dx="0" dy="0" stdDeviation="3.5" flood-color="#ffbe3b" flood-opacity="0.85"/>' +
        "</filter>" +
        "</defs>" +
        `<path class="tut-arrow-path" d="M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cxp.toFixed(1)} ${cyp.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="#ffe184" stroke-width="3.6" stroke-linecap="round" marker-end="url(#tut-ah)" filter="url(#tut-glow)"/>`;
    }
  }
}
