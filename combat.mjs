import {
  ATTACK_SKILLS as ATTACK,
  DEFENCE_SKILLS as DEFENSE,
  SKILLS as TRAINABLE,
  levelTalent,
  gainExperience,
  heroName,
  effectiveAttr,
  commandBonus,
  leadershipBonus,
  maxHealth,
  availableHp,
  baseHp,
  woundDebt,
  syncHealth,
  skillUp,
  talentBonus,
} from "./hero.mjs";

const PLAYER = 1;
const ENEMY = 666;
const FIELD_SLOTS = [1, 2, 3, 4];
const ALL_SLOTS = [...FIELD_SLOTS, 5];
const ATTRIBUTE = ["", "str", "dex", "mag"];
import * as Gear from "./gear.mjs";

export const combatTiming = Object.freeze({
  enemy: 3000,
  fastEnemy: 100,
  auto: 2000,
});

// Array index is the permanent portrait and animation ID. Attack types
// follow ATTACK_SKILLS (melee, ranged, magic), eight species each.
export const bestiary = [
  [1, "Ночной волк", "Night wolf"],
  [1, "Древень", "Elder treant"],
  [2, "Горный дракон", "Mountain drake"],
  [3, "Пепельный ворон", "Ash raven"],
  [1, "Болотный тролль", "Mire troll"],
  [2, "Лесной гоблин", "Woodland goblin"],
  [1, "Рогатая пантера", "Horned panther"],
  [3, "Призрачный олень", "Spectral stag"],
  [1, "Шипастый медведь", "Thorn bear"],
  [2, "Гребенчатый ящер", "Crested lizard"],
  [3, "Лунный филин", "Moon owl"],
  [1, "Железный вепрь", "Iron boar"],
  [2, "Багряная кобра", "Crimson cobra"],
  [3, "Сумеречная тень", "Twilight wraith"],
  [2, "Рыжий лис", "Red fox"],
  [1, "Чёрный минотавр", "Black minotaur"],
  [2, "Пятнистая гиена", "Spotted hyena"],
  [3, "Нефритовый змей", "Jade serpent"],
  [1, "Панцирный жук", "Ironclad beetle"],
  [2, "Пещерный крысолов", "Cave ratling"],
  [3, "Огненный муфлон", "Ember ram"],
  [2, "Колючий дикобраз", "Barbed porcupine"],
  [3, "Ледяной голем", "Frost golem"],
  [3, "Мудрый мухомор", "Toadstool sage"],
];

export const kingdomSoldiers = [
  [1, "Пехотинец", "Footman"],
  [1, "Рыцарь-латник", "Plated knight"],
  [2, "Лучник", "Archer"],
  [2, "Королевский арбалетчик", "Royal crossbowman"],
  [3, "Боевой маг", "Battle mage"],
  [3, "Верховный архимаг", "High archmage"],
];

export const bossBestiary = [
  [0, "Страж Врат", "Rift Guardian"],
  [1, "Владыка миазмов", "Miasma Overlord"],
  [2, "Жнец Пелены", "Veil Reaper"],
  [3, "Астральный архидемон", "Astral Archdemon"],
];

const ruleText = {
  fiveFighters: [
    "Поставьте в строй от одного до пяти героев.",
    "Assign one to five fighters to the formation.",
  ],
  woundedLeader: [
    "Поместите тяжелораненого бойца на пятую позицию.",
    "Move a severely wounded fighter to the fifth position.",
  ],
  noFighters: [
    "Все бойцы тяжело ранены. Отряду нужен отдых или замена.",
    "All fighters are severely wounded. Rest or assign replacements.",
  ],
  formationSlots: [
    "Каждому бойцу нужна отдельная позиция от 1 до 5.",
    "Place each fighter in a different position from 1 to 5.",
  ],
  finished: ["Бой завершён.", "The battle is over."],
  monsterTurn: ["Сейчас ход противника.", "It is the enemy’s turn."],
  leaderAttack: [
    "С пятой позиции бойцы командуют и перевязывают раны.",
    "Fighters in the fifth position command and bandage wounds.",
  ],
  notLeader: [
    "Действие доступно только на пятой позиции.",
    "This action requires the fifth position.",
  ],
  fullHealth: [
    "Здоровье уже полностью восстановлено.",
    "Health is already full.",
  ],
  invalidTarget: ["Выберите доступную цель.", "Choose an available target."],
  invalidAction: [
    "Выберите действие для этого бойца.",
    "Choose an action for this fighter.",
  ],
  unfinished: ["Бой ещё продолжается.", "The battle is still in progress."],
  alreadyApplied: [
    "Итоги этого боя уже учтены.",
    "This battle has already been settled.",
  ],
};

export function combatRuleText(code, lang = "ru") {
  return ruleText[code]?.[lang === "en" ? 1 : 0] ?? code;
}

function roll(rng, from, to) {
  return from + Math.min(to - from, Math.floor(rng() * (to - from + 1)));
}

function sample(list, rng) {
  return list[roll(rng, 0, list.length - 1)];
}

function side(units, unit) {
  return units.filter(
    (member) =>
      member.groupId === unit.groupId && member.partyId === unit.partyId,
  );
}

function fightersOf(heroes, partyId) {
  const selected =
    partyId ?? heroes.find((hero) => hero.groupId === PLAYER)?.partyId;
  return heroes.filter(
    (hero) => hero.groupId === PLAYER && hero.partyId === selected,
  );
}

function severelyWounded(unit) {
  return unit.health.damage >= unit.health.mainStat * 100;
}

export function assignFormation(heroes, partyId) {
  const fighters = fightersOf(heroes, partyId);
  const occupied = new Set();
  const unassigned = [];
  for (const fighter of fighters) {
    if (
      ALL_SLOTS.includes(fighter.partyPosition) &&
      !occupied.has(fighter.partyPosition)
    ) {
      occupied.add(fighter.partyPosition);
    } else {
      unassigned.push(fighter);
    }
  }
  const available = ALL_SLOTS.filter((slot) => !occupied.has(slot));
  unassigned.forEach((fighter, index) => {
    fighter.partyPosition = available[index] ?? 0;
  });
  return fighters;
}

export function validateFormation(heroes, partyId) {
  const fighters = fightersOf(heroes, partyId);
  if (!fighters.length || fighters.length > 5)
    return { ok: false, error: "fiveFighters" };
  const ranks = new Set(fighters.map((unit) => unit.partyPosition));
  if (
    ranks.size !== fighters.length ||
    !fighters.every((h) => ALL_SLOTS.includes(h.partyPosition))
  )
    return { ok: false, error: "formationSlots" };
  if (fighters.every(severelyWounded))
    return { ok: false, error: "noFighters" };
  return { ok: true };
}

export function swapFormation(heroes, firstSlot, secondSlot, partyId) {
  if (
    !ALL_SLOTS.includes(firstSlot) ||
    !ALL_SLOTS.includes(secondSlot) ||
    firstSlot === secondSlot
  ) {
    return { ok: false, error: "formationSlots" };
  }
  const fighters = fightersOf(heroes, partyId);
  const first = fighters.find((unit) => unit.partyPosition === firstSlot);
  const second = fighters.find((unit) => unit.partyPosition === secondSlot);
  if (!first && !second) return { ok: false, error: "formationSlots" };
  if (first) first.partyPosition = secondSlot;
  if (second) second.partyPosition = firstSlot;
  return { ok: true };
}

function skill(value, rng) {
  return {
    mainStat: value,
    currentExp: 0,
    expingPlus: roll(rng, 1, 10),
    expingMinus: roll(rng, 1, 10),
    damage: 0,
  };
}

export function monsterLevels(strength) {
  return {
    globalLevel: Math.floor(strength / 10),
    smallLevel: (strength % 10) + 1,
  };
}

export function createMonsterPack(
  strength,
  enemyPartyId = -1,
  rng = Math.random,
  kingdomArmy = false,
  { boss = false, shadowBoss = false, fighters = [], victories = 0 } = {},
) {
  const { globalLevel, smallLevel } = monsterLevels(strength);
  const available = [[], [], [], []];
  bestiary.forEach(([type], id) => available[type].push(id));
  const count = kingdomArmy ? 8 + victories : ALL_SLOTS.length;
  const poolUnits = Array.from({ length: count }, (_, index) => {
    const partyPosition = index + 1;
    // Draw at the original point in the RNG stream to keep combat stats intact.
    const appearance = rng();
    const monster = {
      id: -partyPosition,
      partyId: enemyPartyId,
      groupId: ENEMY,
      partyPosition,
      surname: "",
      sex: roll(rng, 1, 2),
      level: globalLevel,
      fertility: 0,
      currentExp: 0,
      str: roll(rng, 1, 6),
      dex: roll(rng, 1, 6),
      mag: roll(rng, 1, 6),
      chr: roll(rng, 1, 6) + roll(rng, 1, 6) + roll(rng, 1, 6),
      talentList: Array(21).fill(null),
      weapon: { level: globalLevel, equipmentClass: 1 },
      armour: { level: Math.floor(globalLevel / 2), equipmentClass: 0 },
      maxHp: 1,
      currentHp: 1,
    };
    for (const key of [...ATTACK.slice(1), ...DEFENSE.slice(1)])
      monster[key] = skill(roll(rng, 1, 5), rng);
    monster.health = skill(roll(rng, 1, 6) + globalLevel, rng);
    monster.leadership = skill(
      globalLevel + roll(rng, 0, 5) + roll(rng, 0, smallLevel),
      rng,
    );
    for (let step = 0; step < strength; step++) {
      const key = sample(MONSTER_STATS, rng);
      if (key === "health") monster.health.mainStat++;
      else monster[key]++;
    }
    for (let level = 1; level <= globalLevel; level++)
      levelTalent(monster, level, rng);
    const specialty = (type) =>
      monster[ATTRIBUTE[type]] + monster[ATTACK[type]].mainStat;
    for (const type of [2, 3]) {
      if (specialty(type) > specialty(monster.weapon.equipmentClass))
        monster.weapon.equipmentClass = type;
    }
    if (kingdomArmy) monster.armour.equipmentClass = monster.weapon.equipmentClass;
    else if (monster.armour.level > 0)
      monster.armour.equipmentClass = roll(rng, 1, 3);
    if (kingdomArmy) {
      const cls = monster.weapon.equipmentClass; // 1=melee, 2=ranged, 3=magic
      const elite = strength >= 45 ? appearance < 0.72 : strength >= 20 ? appearance < 0.35 : false;
      const portrait = (cls - 1) * 2 + (elite ? 1 : 0);
      const [, nameRu, nameEn] = kingdomSoldiers[portrait];
      Object.assign(monster, { portrait, nameRu, nameEn, name: nameRu, kingdomUnit: true });
      return monster;
    }
    const pool = available[monster.weapon.equipmentClass];
    const [portrait] = pool.splice(roll(() => appearance, 0, pool.length - 1), 1);
    const [, nameRu, nameEn] = bestiary[portrait];
    Object.assign(monster, { portrait, nameRu, nameEn, name: nameRu });
    if ((boss || shadowBoss) && partyPosition === 1) {
      const bp = shadowBoss ? 1 + (Math.abs(Math.trunc(enemyPartyId || 0)) % 3) : 0;
      const [, bRu, bEn] = bossBestiary[bp];
      Object.assign(monster, { bossPortrait: bp, nameRu: bRu, nameEn: bEn, name: bRu });
    }
    return monster;
  });
  return kingdomArmy ? selectRoyalLine(poolUnits, fighters) : poolUnits;
}

// Weapon 1 counters 2, 2 counters 3, 3 counters 1. Keep natural specialties.
// Try all class arrangements (at most 3^4), preferring counters, then good slots.
function selectRoyalLine(pool, fighters) {
  const demand = [0, 0, 0, 0];
  for (const h of fighters) {
    if (h.partyPosition === 5 || severelyWounded(h)) continue;
    demand[(h.weapon.equipmentClass + 1) % 3 + 1]++;
  }
  const quality = h => {
    const type = h.weapon.equipmentClass;
    return h[ATTRIBUTE[type]] + h[ATTACK[type]].mainStat + h.health.mainStat;
  };
  const byClass = [[], [], [], []];
  for (const h of pool) byClass[h.weapon.equipmentClass].push(h);
  for (const list of byClass) list.sort((a,b) => quality(b) - quality(a));
  let best, score;
  const line = [], used = [0, 0, 0, 0];
  function place(slot, counters, fit, power) {
    if (slot === 5) {
      if (!best || counters > score.counters ||
          (counters === score.counters && (fit > score.fit ||
            (fit === score.fit && power > score.power)))) {
        best = [...line];
        score = { counters, fit, power };
      }
      return;
    }
    for (let type = 1; type <= 3; type++) {
      const h = byClass[type][used[type]];
      if (!h) continue;
      used[type]++;
      line.push(h);
      place(slot + 1, counters + Number(used[type] <= demand[type]),
        fit - Math.max(0, type - slot, slot - type - 1), power + quality(h));
      line.pop();
      used[type]--;
    }
  }
  place(1, 0, 0, 0);
  const remaining = pool.filter(h => !best.includes(h));
  best.push(remaining.sort((a,b) => commandBonus(b) - commandBonus(a))[0]);
  best.forEach((h, i) => { h.partyPosition = i + 1; h.id = -h.partyPosition; });
  return best;
}

const ATB_THRESHOLD = 1000;
const ROUND_CLOCK = 10;
const QUEUE_LENGTH = 10;

export { effectiveAttr };

export function effectiveSkill(unit, key) {
  let val = unit?.[key]?.mainStat || 0;
  const isAtk = ATTACK.includes(key);
  const isDef = DEFENSE.includes(key);
  if (Gear.hasDemonEffect(unit, 8)) {
    if (isDef) val += 20;
    else if (isAtk) val = Math.max(1, val - 10);
  }
  if (Gear.hasDemonEffect(unit, 9)) {
    if (isAtk) val *= 2;
    else if (isDef) val = 1;
  }
  return val;
}

export function initiative(unit) {
  const weapon = unit.weapon.equipmentClass;
  return unit.level + effectiveSkill(unit, ATTACK[weapon]) + effectiveAttr(unit, ATTRIBUTE[weapon]) * 2 +
    Gear.stats(unit.weapon, "weapon", unit).initiative + Gear.stats(unit.armour, "armour", unit).initiative;
}

// Smooth, strictly monotonic speed curve for continuous turn order.
// Heavy plate (negative initiative) slows down to a soft floor (~35) instead of stalling;
// high-tier monsters keep scaling progressively without exploding into extreme turn loops.
function turnSpeedFromRaw(raw) {
  if (raw >= 0) return Math.round(60 + (140 * raw) / (raw + 130));
  return Math.round(35 + (25 * 50) / (50 - raw));
}

export function turnSpeed(unit) {
  return turnSpeedFromRaw(initiative(unit));
}

function syncUnitSpeed(battle, unit) {
  const raw = initiative(unit);
  battle.initiative[unit.id] = raw;
  battle.speed[unit.id] = turnSpeedFromRaw(raw);
}

function compareReady(a, b) {
  return (
    b.speed - a.speed ||
    b.raw - a.raw ||
    (a.groupId === PLAYER ? 0 : 1) - (b.groupId === PLAYER ? 0 : 1) ||
    a.id - b.id
  );
}

function syncSpeeds(battle) {
  battle.initiative = {};
  battle.speed = {};
  for (const unit of battle.units) syncUnitSpeed(battle, unit);
}

function nextTurnDt(entries) {
  let best = null;
  let minDt = Infinity;
  for (const e of entries) {
    const dt = e.gauge >= ATB_THRESHOLD ? 0 : (ATB_THRESHOLD - e.gauge) / e.speed;
    if (
      dt < minDt - 1e-9 ||
      (Math.abs(dt - minDt) <= 1e-9 && (!best || compareReady(e, best) < 0))
    ) {
      minDt = dt;
      best = e;
    }
  }
  return { best, minDt };
}

function buildQueue(battle, activeId, count = QUEUE_LENGTH) {
  const living = battle.units.filter((unit) => unit.currentHp > 0);
  if (!living.length) return [];
  const entries = living.map((unit) => ({
    id: unit.id,
    groupId: unit.groupId,
    raw: battle.initiative[unit.id] ?? initiative(unit),
    speed: battle.speed[unit.id] ?? turnSpeed(unit),
    gauge: unit.id === activeId ? 0 : (battle.gauge[unit.id] ?? 0),
  }));
  const queue = activeId != null && living.some((u) => u.id === activeId) ? [activeId] : [];
  while (queue.length < count) {
    const { best, minDt } = nextTurnDt(entries);
    if (!best) break;
    if (minDt > 0) {
      for (const e of entries) e.gauge += e.speed * minDt;
    }
    best.gauge = Math.max(0, best.gauge - ATB_THRESHOLD);
    queue.push(best.id);
  }
  return queue;
}

function ensureAtb(battle) {
  if (battle.gauge && battle.speed && typeof battle.clock === "number") return;
  syncSpeeds(battle);
  battle.gauge = {};
  battle.clock = (battle.completedRounds || 0) * ROUND_CLOCK;
  const remaining = (battle.order || []).slice(battle.cursor || 0);
  const living = battle.units.filter((u) => u.currentHp > 0);
  for (const u of living) {
    const idx = remaining.indexOf(u.id);
    if (idx === 0) battle.gauge[u.id] = ATB_THRESHOLD;
    else if (idx > 0) battle.gauge[u.id] = Math.max(0, ATB_THRESHOLD - idx * 75);
    else battle.gauge[u.id] = 0;
  }
  const activeId = remaining.find((id) => living.some((u) => u.id === id)) ?? living[0]?.id;
  if (activeId != null) {
    battle.order = buildQueue(battle, activeId);
    battle.cursor = 0;
  }
}

function initAtb(battle, rng) {
  syncSpeeds(battle);
  battle.gauge = {};
  battle.clock = 0;
  const living = battle.units.filter((unit) => unit.currentHp > 0);
  for (const unit of living) {
    // Small opening stagger so equal-speed units don't always act in fixed ID order.
    battle.gauge[unit.id] = roll(rng, 0, 120);
  }
  stepAtb(battle);
}

function stepAtb(battle) {
  if (!battle.speed || !battle.initiative) syncSpeeds(battle);
  const units = battle.units;
  const speedMap = battle.speed;
  const initMap = battle.initiative;
  const gaugeMap = battle.gauge;
  for (let guard = 0; guard < 24; guard++) {
    let best = null;
    let bestSpeed = 0;
    let bestRaw = 0;
    let minDt = Infinity;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (u.currentHp <= 0) continue;
      const sp = speedMap[u.id];
      const raw = initMap[u.id];
      const gVal = gaugeMap[u.id] ?? 0;
      const dt = gVal >= ATB_THRESHOLD ? 0 : (ATB_THRESHOLD - gVal) / sp;
      if (
        dt < minDt - 1e-9 ||
        (Math.abs(dt - minDt) <= 1e-9 &&
          (!best ||
            sp > bestSpeed ||
            (sp === bestSpeed &&
              (raw > bestRaw ||
                (raw === bestRaw &&
                  ((u.groupId === PLAYER ? 0 : 1) - (best.groupId === PLAYER ? 0 : 1) ||
                    u.id - best.id) < 0)))))
      ) {
        minDt = dt;
        best = u;
        bestSpeed = sp;
        bestRaw = raw;
      }
    }
    if (!best) {
      battle.order = [];
      battle.cursor = 0;
      return;
    }
    if (minDt > 0) {
      battle.clock += minDt;
      for (let i = 0; i < units.length; i++) {
        const u = units[i];
        if (u.currentHp <= 0) continue;
        gaugeMap[u.id] = (gaugeMap[u.id] ?? 0) + speedMap[u.id] * minDt;
      }
    }
    gaugeMap[best.id] = ATB_THRESHOLD;
    battle.completedRounds = Math.floor(battle.clock / ROUND_CLOCK);
    battle.round = battle.completedRounds + 1;
    if (best.stun > 0) {
      best.stun--;
      addEvent(battle, "stunned", best, null, best.stun);
      gaugeMap[best.id] = Math.max(0, gaugeMap[best.id] - ATB_THRESHOLD);
      continue;
    }
    battle.order = battle.fastSim ? [best.id] : buildQueue(battle, best.id);
    battle.cursor = 0;
    return;
  }
}

const MONSTER_STATS = ["str", "dex", "mag", "health"];

function cloneFighterFast(h) {
  const c = {
    ...h,
    weapon: h.weapon ? { ...h.weapon } : h.weapon,
    armour: h.armour ? { ...h.armour } : h.armour,
  };
  for (const key of TRAINABLE) c[key] = { ...h[key] };
  return c;
}

function addEvent(battle, code, actor, target, value) {
  if (battle.fastSim) return;
  battle.sequence++;
  battle.log.push({
    sequence: battle.sequence,
    round: battle.round,
    code,
    actor: actor?.id,
    target: target?.id,
    value,
  });
  if (battle.log.length > 100) battle.log.shift();
}

export function createBattle(
  heroes,
  monsterLevel,
  { enemyPartyId = -1, partyId, rng = Math.random, kingdomArmy = false, victories = 0, enemyFactionId = 0, boss = false, shadowBoss = false, fastSim = false } = {},
) {
  const baseFighters = fightersOf(heroes, partyId);
  const fighters = fastSim ? baseFighters.map(cloneFighterFast) : structuredClone(baseFighters);
  assignFormation(fighters, partyId);
  const validation = validateFormation(fighters, partyId);
  if (!validation.ok)
    return {
      status: "invalid",
      error: validation.error,
      units: fighters,
      log: [],
    };
  const strength = Math.max(0, Math.trunc(monsterLevel));
  const monsters = createMonsterPack(strength, enemyPartyId, rng, kingdomArmy, { boss, shadowBoss, fighters, victories });
  const battle = {
    units: [...fighters, ...monsters],
    round: 1,
    completedRounds: 0,
    order: [],
    cursor: 0,
    monsterLevel: strength,
    enemyPartyId,
    enemyArmy: !!kingdomArmy,
    enemyFactionId: enemyFactionId || 0,
    soulsEarned: 0,
    partyId: fighters[0].partyId,
    status: "active",
    log: [],
    sequence: 0,
    fastSim: !!fastSim,
    formation: fighters.map((unit) => [unit.id, unit.partyPosition]),
  };
  // The rear cannot be targeted and cannot attack. Move a healthy leader into a fallen or empty front slot for this battle.
  const leader = fighters.find(
    (h) => h.partyPosition === 5 && !severelyWounded(h),
  );
  if (leader) {
    const fallen = fighters.filter(
      (h) => h.partyPosition < 5 && severelyWounded(h),
    );
    if (fallen.length) {
      const w = leader.weapon.equipmentClass;
      const target =
        fallen.find((h) => h.partyPosition === w || h.partyPosition === w + 1) ||
        fallen[0];
      exchange(leader, target);
    } else if (!fighters.some((h) => h.partyPosition < 5 && !severelyWounded(h))) {
      leader.partyPosition = 1;
    }
  }
  // Seed both sides' availability before calculating leadership and adjacent equipment bonuses.
  for (const unit of battle.units)
    unit.currentHp = unit.maxHp = severelyWounded(unit) ? 0 : 1;
  for (const unit of battle.units)
    unit.maxHp = maxHealth(unit, side(battle.units, unit));
  for (const unit of battle.units) {
    unit.battleBase = baseHp(unit);
    unit.currentHp = availableHp(unit, unit.maxHp);
    unit.bonusLeft = Math.max(
      0,
      unit.currentHp - Math.max(0, unit.battleBase - unit.health.damage),
    );
  }
  initAtb(battle, rng);
  addEvent(battle, "start");
  return battle;
}

function getUnit(battle, unitOrId) {
  return typeof unitOrId === "object" && unitOrId !== null
    ? unitOrId
    : battle.units.find((unit) => unit.id === unitOrId);
}

export function currentUnit(battle) {
  return battle?.status === "active"
    ? getUnit(battle, battle.order[battle.cursor])
    : null;
}

function damageBonus(unit, allies) {
  const type = unit.weapon.equipmentClass;
  const slot = unit.partyPosition;
  const idealPosition = slot === type || slot === type + 1;
  return (
    10 * (effectiveSkill(unit, ATTACK[type]) + effectiveAttr(unit, ATTRIBUTE[type])) +
    (idealPosition ? 50 : 0) +
    leadershipBonus(allies)
  );
}

export function setAccuracy(unit) {
  return unit.armour.level > 0 &&
    unit.armour.equipmentClass === 3 &&
    unit.weapon.equipmentClass === 3
    ? 15
    : 0;
}

function damageWithSet(unit, base, bonus) {
  const damage = base + Math.trunc((base * bonus) / 100);
  if (unit.armour.level > 0 && unit.armour.equipmentClass === unit.weapon.equipmentClass)
    return Math.floor(damage * (unit.armour.equipmentClass === 3 ? 2 : 1.5));
  return damage;
}

export function baseDamage(unit, allies) {
  const base = Gear.stats(unit.weapon, "weapon", unit).base;
  const pct = Gear.value(unit.weapon, "damage") + Gear.value(unit.armour, "fervor");
  return Math.floor((damageWithSet(unit, base, damageBonus(unit, allies)) * (100 + pct)) / 100);
}

export function forecast(battle, attackerOrId, targetOrId) {
  const attacker = getUnit(battle, attackerOrId);
  const target = getUnit(battle, targetOrId);
  if (!attacker || !target) return { chance: 0, damage: 0, crit: 0, expected: 0 };
  const allies = side(battle.units, attacker);
  const defenders = side(battle.units, target);
  const weapon = attacker.weapon.equipmentClass;
  const counter = target.weapon.equipmentClass === (weapon % 3) + 1;
  const base = Gear.stats(attacker.weapon, "weapon", attacker).base;
  const bonus =
    damageBonus(attacker, allies) +
    (counter ? 50 : 0) +
    talentBonus(attacker, 1, allies, target);
  const dmgPct = Gear.value(attacker.weapon, "damage") + Gear.value(attacker.armour, "fervor");
  const ward = Gear.value(target.armour, "ward");
  const flame = Gear.hasDemonEffect(attacker, 3);
  let rawDamage = Math.floor((damageWithSet(attacker, base, bonus) * (100 + dmgPct)) / 100);
  if (flame) rawDamage = Math.floor(rawDamage * 0.7);
  const damage = Math.max(1, Math.floor((rawDamage * (100 - ward)) / 100));
  const crit = Gear.value(attacker.weapon, "crit");
  const attack =
    effectiveAttr(attacker, ATTRIBUTE[weapon]) + effectiveSkill(attacker, ATTACK[weapon]);
  const defense = effectiveAttr(target, ATTRIBUTE[weapon]) + effectiveSkill(target, DEFENSE[weapon]);
  let chance =
    50 +
    5 * (attack - defense) +
    (counter ? 25 : 0) +
    (flame ? -20 : 0) +
    talentBonus(attacker, 2, allies, target) -
    talentBonus(target, 3, defenders, attacker) +
    Gear.value(attacker.weapon, "accuracy") +
    setAccuracy(attacker) -
    Gear.value(target.weapon, "evasion") -
    Gear.value(target.armour, "evasion");
  if (chance > 90) chance = Math.min(99, 90 + Math.trunc((chance - 90) / 5));
  if (chance < 10) chance = Math.max(1, 10 - Math.trunc((10 - chance) / 5));
  const expected = Math.round((chance * damage * (100 + crit)) / 10000);
  return { chance, damage, crit, counter, expected, aoe: flame };
}

export function allowedTargets(battle, action) {
  const actor = currentUnit(battle);
  if (!actor) return [];
  if (action === "attack" && actor.partyPosition !== 5) {
    return battle.units.filter(
      (unit) =>
        unit.groupId !== actor.groupId &&
        unit.partyPosition < 5 &&
        unit.currentHp > 0,
    );
  }
  if (action === "swap" && actor.partyPosition === 5) {
    return side(battle.units, actor).filter(
      (unit) => unit.id !== actor.id && unit.currentHp > 0,
    );
  }
  if (
    action === "bandage" &&
    actor.partyPosition === 5 &&
    actor.currentHp < actor.maxHp
  )
    return [actor];
  return [];
}

function exchange(first, second) {
  [first.partyPosition, second.partyPosition] = [
    second.partyPosition,
    first.partyPosition,
  ];
}

// Only HP actually spent count. The killing blow cannot create overkill debt.
export function takeDamage(target, damage) {
  const applied = Math.min(target.currentHp, Math.max(0, damage));
  const absorbed = Math.min(applied, target.bonusLeft);
  target.bonusLeft -= absorbed;
  target.currentHp -= applied;
  target.health.bonusDamage = (target.health.bonusDamage || 0) + absorbed;
  target.health.damage += applied - absorbed;
  const debt = woundDebt(target);
  if (debt)
    target.health.peakDebt = Math.max(target.health.peakDebt || 0, debt);
}
function healLifesteal(unit, amount) {
  const gain = Math.min(Math.max(0, unit.maxHp - unit.currentHp), Math.max(0, amount));
  if (gain <= 0) return 0;
  unit.currentHp += gain;
  const baseHeal = Math.min(unit.health.damage || 0, gain);
  unit.health.damage -= baseHeal;
  const bonusHeal = gain - baseHeal;
  if (bonusHeal > 0) {
    unit.bonusLeft = (unit.bonusLeft || 0) + bonusHeal;
    unit.health.bonusDamage = Math.max(0, (unit.health.bonusDamage || 0) - bonusHeal);
  }
  return gain;
}

function strikeOne(battle, actor, target, rng) {
  const { chance, damage, crit } = forecast(battle, actor, target);
  const hit = roll(rng, 1, 100) <= chance;
  const isCrit = hit && crit > 0 && roll(rng, 1, 100) <= crit;
  const dealt = isCrit ? damage * 2 : damage;
  const type = actor.weapon.equipmentClass;
  const atkSkill = actor[ATTACK[type]];
  const prevAtkStat = atkSkill.mainStat;
  skillUp(atkSkill, hit);
  if (atkSkill.mainStat !== prevAtkStat && battle.speed) syncUnitSpeed(battle, actor);
  skillUp(target[DEFENSE[type]], !hit);
  skillUp(target.health, !hit);
  addEvent(
    battle,
    !hit ? "miss" : isCrit ? "crit" : "hit",
    actor,
    target,
    hit ? dealt : undefined,
  );
  if (!hit) return;
  const prevHp = target.currentHp;
  takeDamage(target, dealt);
  const applied = Math.max(0, prevHp - target.currentHp);
  if (applied > 0 && Gear.hasDemonEffect(actor, 1)) {
    const healed = healLifesteal(actor, Math.round(applied * 0.25));
    if (healed > 0) addEvent(battle, "vampirism", actor, target, healed);
  }
  if (applied > 0 && battle.enemyArmy && !battle.tournament && actor.groupId === PLAYER) {
    const siphon = Gear.soulSiphonValue(actor);
    if (siphon > 0) {
      const mult = Gear.hasDemonEffect(actor, 5) ? 2 : 1;
      battle.soulsEarned = (battle.soulsEarned || 0) + (applied / 100) * (siphon / 100) * mult;
    }
  }
  if (target.currentHp > 0) {
    if (Gear.hasDemonEffect(actor, 2)) {
      target.stun = 2;
      addEvent(battle, "paralyze", actor, target, 2);
    }
    return;
  }
  addEvent(battle, "down", target);
  if (battle.tournament) {
    actor.currentExp += actor.groupId === PLAYER ? battle.rightStrength : battle.leftStrength;
  } else if (actor.groupId === PLAYER) {
    actor.currentExp += battle.monsterLevel;
  }
  const leader = side(battle.units, target).find(
    (unit) => unit.partyPosition === 5 && unit.currentHp > 0,
  );
  if (leader) {
    skillUp(leader.leadership, false);
    exchange(leader, target);
    addEvent(battle, "reinforce", leader, target, leader.partyPosition);
  }
}

function strike(battle, actor, target, rng) {
  if (Gear.hasDemonEffect(actor, 3)) {
    const others = battle.units.filter(
      (u) => u.groupId !== actor.groupId && u.partyPosition < 5 && u.currentHp > 0 && u.id !== target.id,
    );
    const list = [target, ...others];
    for (const enemy of list) {
      if (enemy.currentHp > 0) strikeOne(battle, actor, enemy, rng);
    }
    return;
  }
  strikeOne(battle, actor, target, rng);
}

function advance(battle, actorId) {
  ensureAtb(battle);
  if (actorId != null && battle.gauge[actorId] != null) {
    battle.gauge[actorId] = Math.max(0, battle.gauge[actorId] - ATB_THRESHOLD);
  }
  const living = battle.units.filter((unit) => unit.currentHp > 0);
  if (!living.some((unit) => unit.groupId === ENEMY)) {
    battle.status = "victory";
    const winners = living.filter((unit) => unit.groupId === PLAYER);
    if (winners.length === 5)
      skillUp(
        winners.find((unit) => unit.partyPosition === 5).leadership,
        true,
      );
  } else if (!living.some((unit) => unit.groupId === PLAYER)) {
    battle.status = "defeat";
    if (battle.tournament) {
      const winners = living.filter((unit) => unit.groupId === ENEMY);
      if (winners.length === 5) {
        const winLead = winners.find((unit) => unit.partyPosition === 5);
        if (winLead) skillUp(winLead.leadership, true);
      }
    }
  }
  if (battle.status !== "active") {
    battle.completedRounds = Math.floor(battle.clock / ROUND_CLOCK);
    battle.round = battle.completedRounds + 1;
    addEvent(battle, battle.status);
  } else {
    stepAtb(battle);
  }
}

function automaticMove(battle, actor, rng) {
  if (actor.partyPosition !== 5) {
    const targets = allowedTargets(battle, "attack");
    if (targets.length)
      return { action: "attack", targetId: sample(targets, rng).id };
    return { action: "wait" };
  }
  if (battle.tournament || actor.groupId === ENEMY || actor.currentHp === actor.maxHp) {
    const injured = allowedTargets(battle, "swap").filter(
      (unit) => unit.currentHp < unit.maxHp && unit.currentHp < actor.currentHp,
    );
    injured.sort((first, second) => first.currentHp - second.currentHp);
    if (injured.length) return { action: "swap", targetId: injured[0].id };
  }
  return { action: actor.currentHp < actor.maxHp ? "bandage" : "wait" };
}

export function takeAction(battle, action, targetId = null, rng = Math.random) {
  const actor = currentUnit(battle);
  if (!actor) return { ok: false, error: "finished" };
  if (action === "auto") {
    ({ action, targetId } = automaticMove(battle, actor, rng));
  } else if (actor.groupId === ENEMY) {
    return { ok: false, error: "monsterTurn" };
  }
  if (action === "attack" || action === "swap") {
    if (action === "attack" && actor.partyPosition === 5)
      return { ok: false, error: "leaderAttack" };
    if (action === "swap" && actor.partyPosition !== 5)
      return { ok: false, error: "notLeader" };
    const target = allowedTargets(battle, action).find(
      (unit) => unit.id === targetId,
    );
    if (!target) return { ok: false, error: "invalidTarget" };
    if (action === "attack") strike(battle, actor, target, rng);
    else {
      skillUp(actor.leadership, true);
      exchange(actor, target);
      addEvent(battle, "swap", actor, target);
    }
  } else if (action === "bandage") {
    if (actor.partyPosition !== 5) return { ok: false, error: "notLeader" };
    if (actor.currentHp >= actor.maxHp)
      return { ok: false, error: "fullHealth" };
    const restored = Math.min(
      actor.maxHp - actor.currentHp,
      Math.trunc(actor.maxHp / 5),
    );
    actor.currentHp += restored;
    actor.temporaryHp = (actor.temporaryHp || 0) + restored;
    skillUp(actor.health, true);
    addEvent(battle, "bandage", actor, null, restored);
  } else if (action === "wait") {
    addEvent(battle, "wait", actor);
  } else {
    return { ok: false, error: "invalidAction" };
  }
  advance(battle, actor.id);
  return { ok: true, status: battle.status };
}

export function applyBattleResult(
  battle,
  originalHeroes,
  { portalStage = 0, rng = Math.random } = {},
) {
  if (battle.settled) return { ok: false, error: "alreadyApplied" };
  if (battle.status !== "victory" && battle.status !== "defeat")
    return { ok: false, error: "unfinished" };
  const won = battle.status === "victory";
  const enemiesAlive = battle.units.filter(
    (unit) => unit.groupId === ENEMY && unit.currentHp > 0,
  ).length;
  const hours = Math.max(1, battle.completedRounds);
  const result = {
    ok: true,
    status: battle.status,
    hours,
    fatigue: hours * 2,
    gold: won ? (Math.floor((battle.monsterLevel + 1) / 10) + 1) * 5 : 0,
    souls: won && battle.enemyArmy ? Math.floor(battle.soulsEarned || 0) : 0,
    blood: won && portalStage === 1 ? battle.monsterLevel : 0,
    experience: won ? Math.max(2, battle.monsterLevel * 5) : 0,
    enemyRemaining: won
      ? null
      : Math.floor((battle.monsterLevel * enemiesAlive) / 5),
    levelUps: [],
    skillUps: [],
  };
  const startRanks = new Map(battle.formation);
  for (const fighter of battle.units.filter(
    (unit) => unit.groupId === PLAYER,
  )) {
    const hero = originalHeroes.find(
      (unit) => unit.id === fighter.id && unit.partyId === fighter.partyId,
    );
    if (!hero) continue;
    for (const key of TRAINABLE) {
      if (fighter[key].mainStat > hero[key].mainStat)
        result.skillUps.push({
          id: hero.id,
          key,
          from: hero[key].mainStat,
          to: fighter[key].mainStat,
        });
      hero[key] = { ...fighter[key] };
    }
    hero.currentExp = fighter.currentExp;
    // Preserve zero and negative real HP even when vitality grew during this battle.
    if (fighter.health.damage >= fighter.battleBase)
      hero.health.damage = baseHp(hero) + woundDebt(fighter);
    if (won && battle.enemyArmy && Gear.hasDemonEffect(hero, 4)) {
      hero.health.damage = 0;
      hero.health.bonusDamage = 0;
      hero.health.peakDebt = 0;
    }
    hero.partyPosition = startRanks.get(hero.id) ?? fighter.partyPosition;
    const previous = hero.level;
    if (won)
      gainExperience(hero, fighter.currentHp > 0 ? result.experience : 0, rng);
    if (hero.level > previous)
      result.levelUps.push({ id: hero.id, from: previous, to: hero.level });
  }
  syncHealth(originalHeroes.filter((h) => h.partyId === battle.partyId));
  battle.settled = true;
  return result;
}

export function formatBattleEvent(battle, event, lang = "ru") {
  const a = getUnit(battle, event.actor);
  const b = getUnit(battle, event.target);
  const actor = a ? heroName(a, lang) : "";
  const target = b ? heroName(b, lang) : "";
  const n = event.value;
  const messages = {
    start: ["Бой начался.", "Battle started."],
    hit: [
      `${actor} наносит ${n} урона. Цель — ${target}.`,
      `${actor} hits ${target} for ${n} damage.`,
    ],
    crit: [
      `${actor} наносит критический удар на ${n} урона! Цель — ${target}.`,
      `${actor} lands a critical hit on ${target} for ${n} damage!`,
    ],
    miss: [
      `${actor} промахивается. Цель — ${target}.`,
      `${actor} misses ${target}.`,
    ],
    down: [`${actor} теряет боеспособность.`, `${actor} falls.`],
    reinforce: [
      `${actor} занимает позицию ${n}.`,
      `${actor} steps into position ${n}.`,
    ],
    swap: [
      `${actor} и ${target} меняются местами.`,
      `${actor} swaps positions with ${target}.`,
    ],
    bandage: [
      `${actor} перевязывает раны и восстанавливает ${n} здоровья.`,
      `${actor} applies a bandage and recovers ${n} health.`,
    ],
    vampirism: [
      `${actor} вытягивает ${n} здоровья (Вампиризм).`,
      `${actor} drains ${n} health (Vampirism).`,
    ],
    paralyze: [
      `${target} парализован на ${n} ход(а)!`,
      `${target} is paralyzed for ${n} turns!`,
    ],
    stunned: [
      `${actor} парализован и пропускает ход.`,
      `${actor} is paralyzed and skips the turn.`,
    ],
    wait: [`${actor} пропускает ход.`, `${actor} waits.`],
    victory: ["Ваш отряд одержал победу.", "Your party won."],
    defeat: ["Ваш отряд потерпел поражение.", "Your party was defeated."],
    draw: ["Бой завершён вничью.", "The match ended in a draw."],
  };
  return messages[event.code]?.[lang === "en" ? 1 : 0] ?? "";
}

export function createTournamentBattle(
  leftHeroes,
  rightHeroes,
  {
    leftPartyId,
    rightPartyId,
    leftName,
    rightName,
    leftStrength = 1,
    rightStrength = 1,
    matchId = 0,
    rng = Math.random,
  } = {},
) {
  const prepSide = (src, gid, pid, negIds) => {
    const fighters = structuredClone(
      src.filter((h) => h.groupId === PLAYER && h.partyId === pid),
    );
    assignFormation(fighters, pid);
    const val = validateFormation(fighters, pid);
    if (!val.ok) return { error: val.error, fighters };
    const formation = fighters.map((u) => [u.id, u.partyPosition]);
    for (const u of fighters) {
      u.origId = u.id;
      if (negIds) u.id = -u.id;
      u.groupId = gid;
      u.partyId = pid;
      u.tournamentHero = true;
    }
    return { ok: true, fighters, formation };
  };
  const left = prepSide(leftHeroes, PLAYER, leftPartyId, false);
  if (left.error) return { status: "invalid", error: left.error, units: left.fighters, log: [] };
  const right = prepSide(rightHeroes, ENEMY, rightPartyId, true);
  if (right.error) return { status: "invalid", error: right.error, units: right.fighters, log: [] };

  const battle = {
    tournament: true,
    matchId,
    leftPartyId,
    rightPartyId,
    leftName: leftName ? { ...leftName } : { ru: "Отряд A", en: "Company A" },
    rightName: rightName ? { ...rightName } : { ru: "Отряд B", en: "Company B" },
    leftStrength: Math.max(1, Math.trunc(leftStrength || 1)),
    rightStrength: Math.max(1, Math.trunc(rightStrength || 1)),
    monsterLevel: Math.max(1, Math.trunc(rightStrength || 1)),
    partyId: leftPartyId,
    enemyPartyId: rightPartyId,
    enemyArmy: false,
    enemyFactionId: 0,
    soulsEarned: 0,
    units: [...left.fighters, ...right.fighters],
    round: 1,
    completedRounds: 0,
    order: [],
    cursor: 0,
    status: "active",
    log: [],
    sequence: 0,
    formation: left.formation,
    rightFormation: right.formation,
  };
  for (const list of [left.fighters, right.fighters]) {
    const leader = list.find((h) => h.partyPosition === 5 && !severelyWounded(h));
    if (leader) {
      const fallen = list.filter((h) => h.partyPosition < 5 && severelyWounded(h));
      if (fallen.length) {
        const w = leader.weapon.equipmentClass;
        const target =
          fallen.find((h) => h.partyPosition === w || h.partyPosition === w + 1) || fallen[0];
        exchange(leader, target);
      } else if (!list.some((h) => h.partyPosition < 5 && !severelyWounded(h))) {
        leader.partyPosition = 1;
      }
    }
  }
  for (const unit of battle.units) unit.currentHp = unit.maxHp = severelyWounded(unit) ? 0 : 1;
  for (const unit of battle.units) unit.maxHp = maxHealth(unit, side(battle.units, unit));
  for (const unit of battle.units) {
    unit.battleBase = baseHp(unit);
    unit.currentHp = availableHp(unit, unit.maxHp);
    unit.bonusLeft = Math.max(
      0,
      unit.currentHp - Math.max(0, unit.battleBase - unit.health.damage),
    );
  }
  initAtb(battle, rng);
  addEvent(battle, "start");
  return battle;
}

export function forceFinishTournamentBattle(battle) {
  if (!battle?.tournament || battle.status !== "active") {
    return { ok: false, error: "finished" };
  }
  if ((battle.round || 1) < 10) {
    return { ok: false, error: "tooEarly" };
  }
  const leftAlive = battle.units.filter((u) => u.groupId === PLAYER && u.currentHp > 0).length;
  const rightAlive = battle.units.filter((u) => u.groupId === ENEMY && u.currentHp > 0).length;
  battle.status = leftAlive > rightAlive ? "victory" : rightAlive > leftAlive ? "defeat" : "draw";
  battle.forcedFinish = true;
  battle.completedRounds = Math.max(1, Math.floor((battle.clock || 0) / ROUND_CLOCK));
  battle.round = battle.completedRounds + 1;
  addEvent(battle, battle.status);
  return { ok: true, status: battle.status, leftAlive, rightAlive };
}

export function applyTournamentBattleResult(battle, originalHeroes, { rng = Math.random } = {}) {
  if (!battle?.tournament) return { ok: false, error: "invalidAction" };
  if (battle.settled) return { ok: false, error: "alreadyApplied" };
  if (!["victory", "defeat", "draw"].includes(battle.status)) {
    return { ok: false, error: "unfinished" };
  }
  const hours = Math.max(1, battle.completedRounds);
  const fatigue = hours * 2;
  const settleSide = (gid, pid, formationPairs, won, oppStrength) => {
    const startRanks = new Map(formationPairs || []);
    const xpBonus = won ? Math.max(2, oppStrength * 5) : 0;
    const levelUps = [];
    const skillUps = [];
    let alive = 0;
    for (const fighter of battle.units.filter((u) => u.groupId === gid)) {
      const realId = fighter.origId ?? Math.abs(fighter.id);
      const hero = originalHeroes.find((u) => u.id === realId && u.partyId === pid);
      if (!hero) continue;
      if (fighter.currentHp > 0) alive++;
      for (const key of TRAINABLE) {
        if (fighter[key].mainStat > hero[key].mainStat) {
          skillUps.push({
            id: hero.id,
            key,
            from: hero[key].mainStat,
            to: fighter[key].mainStat,
          });
        }
        hero[key] = { ...fighter[key] };
      }
      hero.currentExp = fighter.currentExp;
      if (fighter.health.damage >= fighter.battleBase) {
        hero.health.damage = baseHp(hero) + woundDebt(fighter);
      }
      // Strictly NO Cannibal heal, NO souls, NO gold, NO blood in tournament!
      hero.partyPosition = startRanks.get(hero.id) ?? fighter.partyPosition;
      const previous = hero.level;
      if (won && fighter.currentHp > 0) gainExperience(hero, xpBonus, rng);
      if (hero.level > previous) {
        levelUps.push({ id: hero.id, from: previous, to: hero.level });
      }
    }
    syncHealth(originalHeroes.filter((h) => h.partyId === pid));
    return { partyId: pid, won, xpBonus, levelUps, skillUps, alive };
  };

  const left = settleSide(
    PLAYER,
    battle.leftPartyId,
    battle.formation,
    battle.status === "victory",
    battle.rightStrength,
  );
  const right = settleSide(
    ENEMY,
    battle.rightPartyId,
    battle.rightFormation,
    battle.status === "defeat",
    battle.leftStrength,
  );
  battle.settled = true;
  return {
    ok: true,
    tournament: true,
    status: battle.status,
    forcedFinish: !!battle.forcedFinish,
    hours,
    fatigue,
    gold: 0,
    souls: 0,
    blood: 0,
    left,
    right,
  };
}

export function dummyReport(
  hero,
  allies,
  {
    weapon = 1,
    armor = 0,
    position = 1,
    armorLevel = 1,
    secondsPerAttack = 1,
  } = {},
) {
  const dummy = {
    id: -100,
    nameRu: "Тренировочное чучело",
    nameEn: "Training dummy",
    partyId: -1,
    groupId: 600,
    str: 10,
    dex: 10,
    mag: 10,
    chr: 10,
    level: 0,
    partyPosition: position,
    currentHp: 1000,
    maxHp: 1000,
    talentList: [],
    weapon: { level: 0, equipmentClass: weapon },
    armour: { level: armor ? armorLevel : 0, equipmentClass: armor },
  };
  for (const key of TRAINABLE)
    dummy[key] = { mainStat: key === "health" ? 10 : 5, damage: 0 };
  // The C# training target has no leader of its own. The attacking hero keeps the bonuses of their selected formation.
  const units = allies.some((ally) => ally.id === hero.id)
    ? [...allies, dummy]
    : [...allies, hero, dummy];
  function measure(targetPosition, targetWeapon, targetArmor) {
    const target = {
      ...dummy,
      partyPosition: targetPosition,
      weapon: { level: 0, equipmentClass: targetWeapon },
      armour: {
        level: targetArmor ? armorLevel : 0,
        equipmentClass: targetArmor,
      },
    };
    target.maxHp = maxHealth(target, [target]);
    target.currentHp = target.maxHp;
    const result = forecast({ units }, hero, target);
    const expected = result.expected;
    return {
      ...result,
      position: targetPosition,
      weapon: targetWeapon,
      armor: targetArmor,
      maxHp: target.maxHp,
      dps: Math.round(expected / Math.max(0.01, secondsPerAttack)),
      turns: Math.ceil(target.maxHp / Math.max(1, expected)),
    };
  }
  return {
    selected: measure(position, weapon, armor),
    positions: FIELD_SLOTS.map((slot) => measure(slot, weapon, armor)),
    weapons: [1, 2, 3].map((type) => measure(position, type, armor)),
    armor: [0, 1, 2, 3].map((type) => measure(position, weapon, type)),
  };
}
