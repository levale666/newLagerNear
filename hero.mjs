import * as Gear from "./gear.mjs";
import { drawPortrait } from "./portraits.mjs";
// Character rules shared by expedition management and tactical combat.
// Object fields keep the names used in the original save model. All data is JSON-safe.
export const ATTRIBUTES = ["str", "dex", "mag", "chr"];
export const ATTACK_SKILLS = [null, "MeleeAtack", "RangeAtack", "MagicAtack"];
export const DEFENCE_SKILLS = [null, "MeleeDef", "RangeDef", "MagicDef"];
export const SKILLS = [
  ...ATTACK_SKILLS.slice(1),
  ...DEFENCE_SKILLS.slice(1),
  "leadership",
  "health",
];
export const TALENT_SLOTS = 20;
export const WEAPONS = [
  ["Без оружия", "Unarmed"],
  ["Меч", "Sword"],
  ["Лук", "Bow"],
  ["Посох", "Staff"],
];
export const ARMOUR = [
  ["Без доспеха", "Unarmoured"],
  ["Латы", "Plate"],
  ["Кожаный доспех", "Leather"],
  ["Роба", "Robe"],
];
export const ROLES = [
  ["", ""],
  ["Воин", "Warrior"],
  ["Лучник", "Archer"],
  ["Маг", "Mage"],
];
export const RARITY_CHANCES = [40, 30, 20, 9, 1];

const text = {
  str: ["Сила", "Strength"],
  dex: ["Ловкость", "Dexterity"],
  mag: ["Магия", "Magic"],
  chr: ["Обаяние", "Charisma"],
  MeleeAtack: ["Ближняя атака", "Melee attack"],
  RangeAtack: ["Дальняя атака", "Ranged attack"],
  MagicAtack: ["Магическая атака", "Magic attack"],
  MeleeDef: ["Защита от меча", "Melee defence"],
  RangeDef: ["Защита от стрел", "Ranged defence"],
  MagicDef: ["Защита от магии", "Magic defence"],
  leadership: ["Лидерство", "Leadership"],
  health: ["Выносливость", "Vitality"],
  selectHero: ["Выберите героя.", "Choose a hero."],
  selectTwo: ["Выберите двух героев.", "Choose two heroes."],
  sameHero: ["Выберите двух разных героев.", "Choose two different heroes."],
  differentParty: [
    "Оба героя должны находиться в одном отряде.",
    "Both heroes must belong to this company.",
  ],
  settlement: ["Нужно находиться в поселении.", "Visit a settlement first."],
  needRest: ["Отряду нужен отдых.", "The company needs to rest."],
  familyTown: ["Оба героя должны быть в этом поселении.", "Both heroes must be in this town."],
  familyHours: [
    "Чтобы завести семью, отряду нужно не меньше 12 часов в запасе.",
    "The company needs at least 12 available hours to start a family.",
  ],
  matchingSex: [
    "Для появления наследника нужны мужчина и женщина.",
    "An heir needs one male and one female parent.",
  ],
  fertility: [
    "Обоим героям нужно по очку плодовитости. Шанс получить очко появляется со 2-го уровня.",
    "Each parent needs one fertility point. They can earn one on gaining a level, starting at level 2.",
  ],
  kin: [
    "Родители, дети, братья и сёстры не могут образовать такую пару.",
    "Parents and children, or siblings, cannot form this pairing.",
  ],
  generations: [
    "Родители должны быть одного поколения.",
    "Both parents must be from the same generation.",
  ],
  noGain: ["Перерождение не даст прироста характеристик.", "Rebirth would not improve any attributes."],
  donorLevel: [
    "Донор должен быть не ниже половины уровня героя.",
    "The donor must be at least half the hero’s level.",
  ],
  talentRank: [
    "Изменить можно талант ранга 2 или выше.",
    "A talent must be rank 2 or higher to reroll.",
  ],
  noTalent: [
    "В этом слоте пока нет таланта.",
    "This slot does not have a talent yet.",
  ],
  noName: [
    "Введите имя и фамилию.",
    "Enter both a given name and a family name.",
  ],
  hireHours: [
    "Для найма нужен запас в 12 часов.",
    "Recruitment needs at least 12 available hours.",
  ],
  people: [
    "Населения поселения недостаточно для найма.",
    "The settlement population is too small to recruit a hero.",
  ],
  losingParty: [
    "Героя больше нет в отряде.",
    "The hero is no longer in the company.",
  ],
};

const translated = (pair, lang) => pair?.[lang === "en" ? 1 : 0] ?? "";
export const label = (key, lang = "ru") => translated(text[key], lang) || key;
export const weaponName = (type, lang = "ru") =>
  translated(WEAPONS[type], lang);
export const armourName = (type, lang = "ru") => translated(ARMOUR[type], lang);
export const roleName = (type, lang = "ru") => translated(ROLES[type], lang);

const syllables =
  "эль та рэ тор да рон ти ди ри ни ки фа тин кан кар тар сар ши мо ма кор кон кос аль иль оль уль ка то са тер ли ас тас кас".split(
    " ",
  );
const trans = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ё: "yo",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "shch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
};

export function transliterate(value = "") {
  return String(value).replace(/[А-ЯЁа-яё]/gu, (letter) => {
    const lower = letter.toLowerCase();
    const latin = trans[lower];
    return letter === lower
      ? latin
      : latin.charAt(0).toUpperCase() + latin.slice(1);
  });
}

export function heroName(hero, lang = "ru") {
  if (!hero) return "";
  const override = lang === "en" ? hero.nameEn : hero.nameRu;
  if (override) return override;
  const full = [hero.name, hero.surname].filter(Boolean).join(" ");
  return lang === "en" ? transliterate(full) : full;
}

function integer(min, max, rng) {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick(array, rng) {
  return array[integer(0, array.length - 1, rng)];
}

// No RNG here. The preview and the actual rolls use the same bounds and talent pools.
export function inheritance(first, second) {
  const bounds = (a,b) => [Math.min(a,b), Math.max(a,b)];
  const attributes = ATTRIBUTES.map(key => ({key, range: bounds(first[key],second[key])}));
  const rates = SKILLS.flatMap(key => ["expingPlus","expingMinus"].map(rate => ({
    key, rate, range: bounds(first[key][rate],second[key][rate]),
  })));
  const points = Math.floor((first.level + second.level) / 5);
  const limit = Math.max(first.level, second.level);
  const talents = Array.from({length:TALENT_SLOTS}, (_,i) => {
    const slot = i + 1;
    const choices = slot > limit ? [] :
      [first.talentList[slot], second.talentList[slot]].filter(t => t?.bonusLevel);
    return {slot, level: i ? i * 5 : 1, choices};
  });
  const demonBlood = bounds(first.demonBlood || 0, second.demonBlood || 0);
  return {attributes, rates, points, talents, demonBlood};
}

export function dice(count, sides, rng = Math.random) {
  let sum = 0;
  for (let i = 0; i < count; i++) sum += integer(1, sides, rng);
  return sum;
}

export function generateName(sex, rng = Math.random) {
  const count = integer(2, 3, rng);
  let name = "";
  for (let i = 0; i < count; i++) name += pick(syllables, rng);
  if (sex === 2 && /[цкнгшщзхфвпрлджчсмтб]$/u.test(name)) {
    name += pick(["и", "а", "ена", "ела"], rng);
  }
  return name[0].toUpperCase() + name.slice(1);
}

function makeSkill(stat, rng) {
  return {
    mainStat: stat,
    expingPlus: integer(1, 10, rng),
    expingMinus: integer(1, 10, rng),
    currentExp: 0,
    damage: 0,
  };
}

export function weaponRating(hero, type) {
  return hero[ATTRIBUTES[type - 1]] + hero[ATTACK_SKILLS[type]].mainStat;
}
function preferredWeapon(hero, rng = Math.random) {
  const scores = [1, 2, 3].map((type) => ({ type, score: weaponRating(hero, type) }));
  const top = Math.max(...scores.map((s) => s.score));
  const tied = scores.filter((s) => s.score === top);
  return pick(tied, rng).type;
}

// level is the number of d5 rolled for each learned skill, not the character's XP level.
export function createHero(options = {}, rng = Math.random) {
  const {
    id = 1,
    partyId = 1,
    level = 1,
    groupId = 0,
    partyPosition = 0,
  } = options;
  const sex = options.sex ?? integer(1, 2, rng);
  const hero = {
    id,
    partyId,
    groupId,
    partyPosition,
    recomendedPosition: 0,
    sex,
    name: options.name ?? generateName(sex, rng),
    surname: options.surname ?? generateName(sex, rng),
    portrait: drawPortrait(sex, rng, options.campaign, partyId, options.portrait),
    old: integer(16, 40, rng),
    level: 0,
    currentExp: 0,
    currentHp: 0,
    maxHp: 0,
    hpLost: 0,
    fertility: 0,
    generation: 0,
    parent1: 0,
    parent2: 0,
    demonBlood: Math.max(0, Math.min(100, Math.trunc(options.demonBlood || 0))),
    monsterHuman: (options.demonBlood || 0) >= 100,
    weapon: { equipmentClass: 0, level: 0 },
    armour: { equipmentClass: 0, level: 0 },
    talentList: Array(TALENT_SLOTS + 1).fill(null),
  };
  for (const key of ATTRIBUTES) hero[key] = dice(3, 6, rng);
  for (const key of SKILLS)
    hero[key] = makeSkill(
      key === "health" ? dice(3, 6, rng) : dice(level, 5, rng),
      rng,
    );
  hero.weapon.equipmentClass = preferredWeapon(hero, rng);
  hero.maxHp = hero.currentHp = hero.health.mainStat * 100;
  return hero;
}

export function renameHero(hero, name, surname) {
  if (!hero) return { ok: false, reason: "selectHero" };
  if (!name?.trim() || !surname?.trim()) return { ok: false, reason: "noName" };
  hero.name = name.trim();
  hero.surname = surname.trim();
  delete hero.nameEn;
  delete hero.nameRu;
  return { ok: true };
}

export const xpForLevel = (hero) => (hero.level + 1) * 100;
export const xpForSkill = (skill) => (skill.mainStat + 1) * 10;

export function skillUp(skill, success) {
  skill.currentExp += success ? skill.expingPlus : skill.expingMinus;
  const needed = xpForSkill(skill);
  if (skill.currentExp >= needed) {
    skill.currentExp -= needed;
    skill.mainStat++;
  }
  return skill;
}

export function talentSlot(level) {
  return 1 + ((Math.max(1, level) - 1) % TALENT_SLOTS);
}

export function addTalent(hero, level, reroll = false, rng = Math.random) {
  const slot = talentSlot(level);
  const existing = hero.talentList[slot];
  const maxRank = (hero?.demonBlood || 0) >= 100 ? 6 : 5;
  if (!reroll && existing?.bonusLevel) {
    if (existing.bonusLevel < maxRank) existing.bonusLevel++;
    return existing;
  }
  const talentType = integer(1, 6, rng);
  const firstCondition = integer(1, talentType <= 2 ? 4 : 3, rng);
  const bonusType = integer(1, talentType === 2 ? 2 : 4, rng);
  const secondCondition = bonusType === 3 ? integer(1, 3, rng) : 0;
  const rarityRoll = integer(1, 100, rng);
  const bonusLevel =
    1 + [40, 70, 90, 99].filter((limit) => rarityRoll > limit).length;
  const talent = {
    talentType,
    firstCondition,
    bonusType,
    secondCondition,
    bonusLevel,
  };
  hero.talentList[slot] = talent;
  return talent;
}

export function levelTalent(hero, level, rng) {
  if (level === 1 || level % 5 === 0)
    return addTalent(hero, 1 + Math.floor(level / 5), false, rng);
}

export function gainExperience(hero, amount, rng = Math.random) {
  hero.currentExp += Math.max(0, Math.trunc(amount));
  const start = hero.level;
  while (hero.currentExp >= xpForLevel(hero)) {
    hero.currentExp -= xpForLevel(hero);
    hero.level++;
    if (hero.fertility < Math.floor(hero.level / 2) && integer(0, 2, rng) === 0)
      hero.fertility++;
    levelTalent(hero, hero.level, rng);
  }
  return hero.level - start;
}

export function rerollTalent(hero, slot, rng = Math.random) {
  const old = hero?.talentList?.[slot];
  if (!old) return { ok: false, reason: "noTalent" };
  if (old.bonusLevel < 2) return { ok: false, reason: "talentRank" };
  const talent = addTalent(hero, slot, true, rng);
  talent.bonusLevel = old.bonusLevel - 1;
  return { ok: true, talent };
}

export const talentAmount = (bonusType, rank) =>
  rank * ([1, 4].includes(bonusType) ? 10 : 5);

export function talentText(talent, lang = "ru") {
  if (!talent?.bonusLevel) return "";
  const {
    talentType: type,
    firstCondition: condition,
    bonusType: bonus,
    bonusLevel: rank,
    secondCondition: defence,
  } = talent;
  const ru = lang !== "en";
  const arms = weaponName(condition, lang).toLowerCase();
  const armour = armourName(condition, lang).toLowerCase();
  const conditions = ru
    ? [
        null,
        `В позиции ${condition}`,
        `Атака по позиции ${condition}`,
        `Оружие у соседа — ${arms}`,
        `Доспех у соседа — ${armour}`,
        `Своё оружие — ${arms}`,
        `Свой доспех — ${armour}`,
      ]
    : [
        null,
        `In position ${condition}`,
        `Attacking position ${condition}`,
        `Adjacent ally with ${arms}`,
        `Adjacent ally wearing ${armour}`,
        `Wielding ${arms}`,
        `Wearing ${armour}`,
      ];
  const amount = talentAmount(bonus, rank);
  const defenceType =
    (ru
      ? ["любого типа", "меча", "лука", "магии"]
      : ["all attacks", "melee", "ranged", "magic"])[defence] ?? "";
  const effects = ru
    ? [
        null,
        "к урону",
        "к попаданию",
        `к защите от ${defenceType}`,
        "к здоровью",
      ]
    : [
        null,
        "damage",
        "hit chance",
        `defence against ${defenceType}`,
        "max health",
      ];
  return `${conditions[type]} · +${amount}% ${effects[bonus]}`;
}

export function compatibleTalent(talent, hero, allies, target) {
  const n = talent.firstCondition;
  if (
    talent.bonusType === 3 &&
    talent.secondCondition &&
    (!target || target.weapon.equipmentClass !== talent.secondCondition)
  )
    return false;
  switch (talent.talentType) {
    case 1:
      return hero.partyPosition === n;
    case 2:
      return target?.partyPosition === n;
    case 3:
    case 4: {
      const equipment = talent.talentType === 3 ? "weapon" : "armour";
      return allies.some(
        (ally) =>
          ally.groupId === hero.groupId &&
          ally.partyId === hero.partyId &&
          ally.partyPosition > 0 &&
          ally.currentHp > 0 &&
          Math.abs(ally.partyPosition - hero.partyPosition) === 1 &&
          ally[equipment].equipmentClass === n,
      );
    }
    case 5:
      return hero.weapon.equipmentClass === n;
    case 6:
      return hero.armour.equipmentClass === n;
    default:
      return false;
  }
}

export function talentBonus(hero, bonusType, allies = [], target = null) {
  let bonus = 0;
  for (const talent of hero.talentList || []) {
    if (
      talent?.bonusType === bonusType &&
      compatibleTalent(talent, hero, allies, target)
    ) {
      bonus +=
        talent.bonusLevel * (bonusType === 1 || bonusType === 4 ? 10 : 5);
    }
  }
  return bonus;
}

export function effectiveAttr(unit, key) {
  let val = unit?.[key] || 0;
  if (Gear.hasDemonEffect(unit, 7)) {
    if (key === "str" || key === "dex" || key === "mag") val += 5;
    else if (key === "chr") val = Math.max(1, val - 10);
  }
  return val;
}

export const commandBonus = leader =>
  leader ? 2 * (effectiveAttr(leader, "chr") + leader.leadership.mainStat) : 0;

export function leadershipBonus(allies = []) {
  const leader = allies.find(
    (ally) =>
      ally.partyPosition === 5 && ally.currentHp > 0 && ally.groupId !== 0,
  );
  return commandBonus(leader);
}

export function maxHealth(hero, partyHeroes = []) {
  const base = hero.health.mainStat * 100 + Gear.stats(hero.armour, "armour", hero).base;
  const activeAllies = partyHeroes.filter(
    (ally) => ally.partyId === hero.partyId && ally.groupId === hero.groupId,
  );
  const bonus =
    talentBonus(hero, 4, activeAllies) + leadershipBonus(activeAllies) + Gear.value(hero.armour, "health");
  return base + Math.floor((base * bonus) / 100);
}

// Missing base HP can exceed vitality only when temporary bandages sustain a fighter.
// Lost bonus HP are separate so a change of leadership or armour cannot cause wounds.
export const baseHp = (h) => 100 * h.health.mainStat;
export const woundDebt = (h) =>
  Math.max(0, h.health.damage - (h.battleBase ?? baseHp(h)));
export const missingHp = (h) => h.health.damage + (h.health.bonusDamage || 0);
export function availableHp(h, max) {
  const base = baseHp(h);
  if (h.health.damage >= base) return 0;
  return (
    base -
    h.health.damage +
    Math.max(0, max - base - (h.health.bonusDamage || 0))
  );
}
export function syncHealth(team) {
  for (const h of team) h.currentHp = Number(h.health.damage < baseHp(h));
  for (const h of team) {
    h.maxHp = maxHealth(h, team);
    h.currentHp = availableHp(h, h.maxHp);
  }
}
export function healWounds(h, points) {
  const stat = h.health;
  const healed = Math.min(points, stat.damage);
  stat.damage -= healed;
  stat.bonusDamage = Math.max(0, (stat.bonusDamage || 0) - (points - healed));
  if (!woundDebt(h)) delete stat.peakDebt;
}
function rankSum(hero) {
  return hero.talentList.reduce((sum, t) => sum + (t?.bonusLevel || 0), 0);
}

export function heroCost(hero) {
  return (
    ATTRIBUTES.reduce((n, k) => n + hero[k], 0) +
    SKILLS.reduce((n, k) => n + hero[k].mainStat, 0) +
    Gear.effective(hero.weapon,hero) +
    Gear.effective(hero.armour,hero) +
    hero.level +
    rankSum(hero)
  );
}

export function heroPower(hero) {
  const type = hero.weapon.equipmentClass;
  return (
    hero[ATTRIBUTES[type - 1]] +
    hero[ATTACK_SKILLS[type]].mainStat +
    hero.MeleeDef.mainStat +
    hero.RangeDef.mainStat +
    hero.MagicDef.mainStat +
    Gear.effective(hero.weapon,hero) +
    Gear.effective(hero.armour,hero) +
    hero.health.mainStat +
    rankSum(hero) +
    hero.level
  );
}

export function closelyRelated(first, second) {
  const a = [first.parent1, first.parent2].filter(Boolean);
  const b = [second.parent1, second.parent2].filter(Boolean);
  return (
    a.includes(second.id) ||
    b.includes(first.id) ||
    a.some((id) => b.includes(id))
  );
}

function atSettlement(party, settlement) {
  if (
    !party ||
    party.plane ||
    !settlement ||
    (settlement.objectType != null && settlement.objectType !== 1)
  )
    return false;
  return (
    (settlement.x == null || party.x == null || party.x === settlement.x) &&
    (settlement.y == null || party.y == null || party.y === settlement.y)
  );
}

export function familyStatus(first, second, party, settlement, parties = [party], allowDarkPair = false) {
  if (!atSettlement(party, settlement)) return "settlement";
  if (party.move < 12) return "familyHours";
  if (!first || !second) return "selectTwo";
  if (first.id === second.id) return "sameHero";
  const present = hero => parties.some(p => p.id === hero.partyId && atSettlement(p, settlement));
  if (!present(first) || !present(second)) return "familyTown";
  if (!allowDarkPair) {
    if (first.sex === second.sex) return "matchingSex";
    if (closelyRelated(first, second)) return "kin";
    if (first.generation !== second.generation) return "generations";
  }
  if (first.fertility < 1 || second.fertility < 1) return "fertility";
  return null;
}

// A point is drawn uniformly from the uncapped traits. Drawing from the original
// table and retrying capped traits has the same distribution, but can loop on capped stats.
function distribute(points, candidates, cap, rng) {
  const pool = candidates.filter(([object, key]) => object[key] < cap);
  for (let i = 0; i < points && pool.length; i++) {
    const index = integer(0, pool.length - 1, rng);
    const [object, key] = pool[index];
    if (++object[key] >= cap) pool.splice(index, 1);
  }
}

export function makeChild(first, second, options = {}, rng = Math.random) {
  const { id, party, settlement, portrait, overrides = null, allowDarkPair = false } = options;
  const reason = familyStatus(first, second, party, settlement, options.parties, allowDarkPair);
  if (reason) return { ok: false, reason };
  const chosenSex =
    overrides?.sex === 1 || overrides?.sex === 2 ? overrides.sex : undefined;
  const plan = inheritance(first, second);
  const inheritedBlood = plan.demonBlood[1] > 0 ? integer(...plan.demonBlood, rng) : 0;
  const hero = createHero(
    {
      id,
      partyId: first.partyId,
      groupId: 0,
      level: 0,
      sex: chosenSex,
      portrait,
      demonBlood: Math.min(100, inheritedBlood + (options.demonBlood || 0)),
      campaign: options.campaign ?? { heroes: [first, second] },
      surname: first.surname,
    },
    rng,
  );
  hero.parent1 = first.id;
  hero.parent2 = second.id;
  hero.generation = Math.max(first.generation, second.generation) + 1;
  // Names remain available after a parent travels to another world or undergoes rebirth.
  hero.parentNames = [first, second].map((parent) => ({
    id: parent.id,
    name: parent.name,
    surname: parent.surname,
  }));
  for (const { key, range } of plan.attributes) hero[key] = integer(...range, rng);
  const rates = plan.rates.map(({ key, rate, range }) => {
    hero[key][rate] = integer(...range, rng);
    return [hero[key], rate];
  });
  let manualRatePts = 0;
  if (overrides?.ratePoints && typeof overrides.ratePoints === "object") {
    for (const { key, rate } of plan.rates) {
      const k = key + ":" + rate;
      const req = Math.max(0, Math.trunc(overrides.ratePoints[k] || 0));
      if (!req) continue;
      const budget = Math.max(0, plan.points - manualRatePts);
      const room = Math.max(0, 10 - hero[key][rate]);
      const add = Math.min(req, budget, room);
      if (add > 0) {
        hero[key][rate] += add;
        manualRatePts += add;
      }
    }
  }
  distribute(Math.max(0, plan.points - manualRatePts), rates, 10, rng);
  for (const { slot, choices } of plan.talents) {
    if (!choices.length) continue;
    const pickIdx = overrides?.talents?.[slot];
    if (choices.length === 2 && (pickIdx === 0 || pickIdx === 1)) {
      hero.talentList[slot] = { ...choices[pickIdx] };
    } else {
      hero.talentList[slot] = { ...pick(choices, rng) };
    }
  }
  hero.weapon.equipmentClass = preferredWeapon(hero, rng);
  hero.maxHp = hero.currentHp = maxHealth(hero);
  party.move -= 12;
  party.acted = true;
  first.fertility--;
  second.fertility--;
  return { ok: true, hero, inheritedBlood };
}

export function relatives(hero, heroes) {
  if (!hero) return { parents: [], children: [], siblings: [] };
  const parents = [hero.parent1, hero.parent2]
    .filter(Boolean)
    .map(
      (id) =>
        heroes.find((h) => h.id === id) ||
        hero.parentNames?.find((h) => h.id === id) || { id, name: `#${id}` },
    );
  const children = heroes.filter(
    (other) => other.parent1 === hero.id || other.parent2 === hero.id,
  );
  const parentIds = parents.map((parent) => parent.id);
  const siblings = heroes.filter(
    (other) =>
      other.id !== hero.id &&
      (parentIds.includes(other.parent1) || parentIds.includes(other.parent2)),
  );
  return { parents, children, siblings };
}

export function rebirthMinDonorLevel(h) {
  return Math.max(5, Math.floor((h?.level || 0) / 2));
}

export function rebirthGain(h) {
  return Math.floor((h?.level || 0) / 10);
}

export function reincarnate(
  survivor,
  donor,
  heroes,
  rng = Math.random,
  manualAlloc = null,
) {
  if (!survivor || !donor) return { ok: false, reason: "selectTwo" };
  if (survivor.id === donor.id) return { ok: false, reason: "sameHero" };
  const index = heroes.findIndex((hero) => hero.id === donor.id);
  if (index < 0 || !heroes.some((hero) => hero.id === survivor.id))
    return { ok: false, reason: "losingParty" };
  const gain = rebirthGain(survivor);
  if (!gain) return { ok: false, reason: "noGain" };
  if (donor.level < rebirthMinDonorLevel(survivor))
    return { ok: false, reason: "donorLevel" };
  const initial = ATTRIBUTES.map((key) => survivor[key]);
  let manualPoints = 0;
  if (manualAlloc && typeof manualAlloc === "object") {
    for (const key of ATTRIBUTES) {
      const add = Math.max(0, Math.trunc(manualAlloc[key] || 0));
      const allowed = Math.min(add, Math.max(0, gain - manualPoints));
      if (allowed > 0) {
        survivor[key] += allowed;
        manualPoints += allowed;
      }
    }
  }
  const randomLeft = Math.max(0, gain - manualPoints);
  if (randomLeft > 0) {
    distribute(
      randomLeft,
      ATTRIBUTES.map((key) => [survivor, key]),
      Infinity,
      rng,
    );
  }
  survivor.currentExp = 0;
  survivor.level = 0;
  heroes.splice(index, 1);
  const bonuses = Object.fromEntries(
    ATTRIBUTES.map((key, i) => [key, survivor[key] - initial[i]]),
  );
  return { ok: true, bonuses, manualPoints };
}

export function recruitmentCost(allPlayerHeroes, partyId) {
  const all = allPlayerHeroes.filter((hero) => hero.groupId !== 666);
  const company = all.filter((hero) => hero.partyId === partyId);
  const sumOfLevels = company.reduce((sum, hero) => sum + hero.level, 0);
  return {
    people: Math.max(
      1,
      Math.floor((10 * all.length) / Math.max(1, sumOfLevels)),
    ),
    hours: Math.floor((10 * all.length) / Math.max(1, company.length)),
  };
}

export function recruitHero(
  heroes,
  party,
  settlement,
  options = {},
  rng = Math.random,
) {
  const { people, hours } = recruitmentCost(heroes, party?.id);
  let reason = null;
  if (!atSettlement(party, settlement)) reason = "settlement";
  else if (party.move < 12) reason = "hireHours";
  else if (party.fatigue > 20) reason = "needRest";
  else if ((settlement.humans ?? settlement.population ?? 0) < people)
    reason = "people";
  if (reason) return { ok: false, reason, people, hours };
  if (settlement.humans !== undefined)
    settlement.humans = Math.max(0, settlement.humans - people);
  else if (settlement.population !== undefined)
    settlement.population = Math.max(0, settlement.population - people);
  const hero = createHero({
    ...options, partyId: party.id, level: 1, campaign: options.campaign ?? { heroes },
  }, rng);
  heroes.push(hero);
  party.move -= hours;
  party.fatigue += hours;
  return { ok: true, hero, people, hours };
}
