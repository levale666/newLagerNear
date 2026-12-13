import { forecast } from "./combat.mjs";
import { lang, t } from "./ui.mjs";

// Estimate the attempts to down a target under a mix of opposing attacks.
// Misses leave the same HP. Move their term to the left to solve the average
// for each successive HP value from the already known smaller values.
function attempts(hp, attacks) {
  // Bound work for late campaigns by grouping very large health pools into
  // at most 32768 steps. Fractional damage interpolates adjacent steps.
  if (hp > 32768) {
    const scale = hp / 32768;
    attacks = attacks.map(f => ({ chance: f.chance, damage: f.damage / scale }));
    hp = 32768;
  }
  const cost = new Float64Array(hp + 1);
  const effective = attacks.reduce(
    (sum, f) => sum + f.chance * Math.min(1, f.damage), 0,
  );
  for (let n = 1; n <= hp; n++) {
    let total = 100 * attacks.length;
    for (const f of attacks) {
      if (n <= f.damage) continue;
      const next = n - f.damage, low = Math.floor(next), weight = next - low;
      total += f.chance * ((1 - weight) * cost[low] + weight * cost[low + 1]);
    }
    cost[n] = total / effective;
  }
  return cost[hp];
}

// A living front-line fighter attacks once per round. Initiative determines
// order, not frequency. Use the rolled order to break equal damage scores.
export function battleMarks(battle) {
  if (battle.marks) return battle.marks;
  const marks = {};
  const front = battle.units
    .filter(u => u.currentHp > 0 && u.partyPosition >= 1 && u.partyPosition <= 4)
    .sort((a, b) => battle.order.indexOf(a.id) - battle.order.indexOf(b.id))
    .map(unit => ({ unit, damage: 0, incoming: [] }));
  const heroes = front.filter(f => f.unit.groupId === 1);
  const enemies = front.filter(f => f.unit.groupId === 666);
  if (!heroes.length || !enemies.length) return marks;

  function weigh(attacker, defender) {
    const hit = forecast(battle, attacker.unit, defender.unit);
    attacker.damage += Math.min(defender.unit.currentHp, hit.damage) * hit.chance / 100;
    defender.incoming.push(hit);
  }
  for (const hero of heroes) {
    for (const enemy of enemies) {
      weigh(hero, enemy);
      weigh(enemy, hero);
    }
  }
  for (const f of front) {
    f.damage /= f.incoming.length;
    f.endurance = attempts(f.unit.currentHp, f.incoming);
  }
  function tag(fighter, key, value) {
    marks[key] = { id: fighter.unit.id, value };
  }
  for (const team of [heroes, enemies]) {
    const strongest = team.reduce((a, b) => a.damage >= b.damage ? a : b);
    const tough = team.reduce((a, b) => a.endurance >= b.endurance ? a : b);
    tag(strongest, team === heroes ? "blade" : "skull", strongest.damage);
    tag(tough, team === heroes ? "guard" : "wall", tough.endurance);
    if (team === enemies) {
      const weak = team.reduce((a, b) => a.endurance <= b.endurance ? a : b);
      if (weak.endurance < tough.endurance) tag(weak, "fragile", weak.endurance);
    }
  }
  // Keep the snapshot in the save even when targets die or the leader moves.
  // An older battle with no snapshot uses its first visible formation.
  battle.marks = marks;
  return marks;
}

const shield = '<path fill="#79e8fa" d="M12 1 21 5v6c0 5-3.7 9.6-9 12-5.3-2.4-9-7-9-12V5Z"/><path fill="#166080" d="M12 4 6 6.7v4.4c0 3.4 2.8 6.9 6 8.7Z"/><path fill="#e6ffff" d="m12 1 9 4v2l-9-4-9 4V5Z"/>';
const symbols = {
  blade: '<path fill="#def4f6" d="M7 13 17 3l6-2-2 6-10 10Z"/><path fill="#ea4345" d="m8 14 8-8-1 3 8-8-2 6-10 10Z"/><path stroke="#ffd08a" stroke-width="2.4" stroke-linecap="round" d="m5 11 8 8m-4-4-6 6"/><path fill="#ff5051" d="M18 12c0 2 3 4.6 3 6.2a3 3 0 1 1-6 0c0-1.6 3-4.2 3-6.2Z"/>',
  skull: '<path fill="#ff6866" d="M12 1.5C6.6 1.5 2.5 5 2.5 10v4L7 17v4.5h2.5v-3H11v3h2v-3h1.5v3H17V17l4.5-3v-4c0-5-4.1-8.5-9.5-8.5Z"/><path fill="#420d1b" d="M5 9q5 1 5.7 2.3Q10 15 6.3 13 5 12 5 9Zm14 0q-5 1-5.7 2.3Q14 15 17.7 13 19 12 19 9Zm-7 4 1.7 3h-3.4Z"/>',
  guard: shield,
  wall: shield,
  fragile: '<path fill="#ffb45f" d="M11 1 2 5v5c0 5 2 8 6 11l4-8-5-2Zm4 1 7 3v5c0 5-3 10-11 13l6-12-6-2Z"/><path fill="#fff1c4" d="M11 1 2 5v2l8-3ZM15 2l7 3v2l-8-3Z"/>',
};

export function unitMarks(battle, unit, details = false) {
  const marks = battleMarks(battle);
  const labels = {
    blade: t("Наибольший урон в отряде", "Highest damage in the company"),
    skull: t("Самый опасный противник", "Most dangerous enemy"),
    guard: t("Самый стойкий герой", "Toughest hero"),
    wall: t("Самый стойкий противник", "Toughest enemy"),
    fragile: t("Самый уязвимый противник", "Most vulnerable enemy"),
  };
  const parts = [];
  for (const [key, svg] of Object.entries(symbols)) {
    const mark = marks[key];
    if (mark?.id !== unit.id || !Number.isFinite(mark.value)) continue;
    const value = mark.value.toLocaleString(lang, { maximumFractionDigits: 1 });
    const hint = labels[key] + " · " + (key === "blade" || key === "skull"
      ? t("средний урон за ход ", "average damage per turn ") + value
      : t("атак до поражения ≈ ", "attacks to defeat ≈ ") + value);
    const symbol = `<span class="combat-seal seal-${key}" role="img" aria-label="${hint}" title="${hint}"><svg viewBox="0 0 24 24" aria-hidden="true">${svg}</svg></span>`;
    parts.push(details ? `<div>${symbol}<span>${hint}</span></div>` : symbol);
  }
  if (!parts.length) return "";
  if (!details) return `<span class="combat-seals">${parts.join("")}</span>`;
  return `<div class="combat-seal-notes">${parts.join("")}<small>${t(
    "Прогноз для бойцов на позициях 1–4. Учтены здоровье, шанс попадания и урон по каждой цели. При смене строя метки сохраняются.",
    "Estimate for fighters in slots 1–4 based on HP, hit chance and damage against each target. Marks stay with fighters when positions change.",
  )}</small></div>`;
}
