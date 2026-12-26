import {readSlot} from "./saves.mjs";
import { mapJobs } from "./jobs.mjs";
import * as W from "./world.mjs";
import * as B from "./combat.mjs";
import * as H from "./hero.mjs";
import { t, lang, esc, meter, btn, ib, icon } from "./ui.mjs";
const severe = (h) => h.health.damage >= h.health.mainStat * 100;
export const level = (g, p) => W.crew(g, p.id).reduce((a, h) => a + h.level, 0);
export const lineLevel = (g, p) =>
  W.crew(g, p.id)
    .filter((h) => h.groupId === 1 && !severe(h))
    .reduce((a, h) => a + h.level, 0);
const ranks = (g, p = W.party(g)) =>
  W.crew(g, p.id)
    .filter((h) => h.groupId === 1)
    .map((h) => ({ ...h, currentHp: severe(h) ? 0 : 1 }));
function hp(h, team) {
  let max = H.maxHealth(h, team);
  return [H.availableHp(h, max), max];
}
export const healthPair = (g, h) => hp(h, ranks(g));
export function woundBar(heroes, compact = false) {
  const value = heroes.reduce((s, h) => s + H.woundDebt(h), 0);
  if (!value) return "";
  const peak = heroes.reduce(
    (s, h) => s + Math.max(h.battleBase ?? H.baseHp(h), h.health.peakDebt || 0),
    0,
  );
  const tip = t(
    "Ранения · отдых сначала погашает этот минус",
    "Wounds · rest clears this deficit first",
  );
  return `<span class="wound-track" title="${tip}" aria-label="${tip} · −${value} HP"><span class="wound-fill"><i style="width:${Math.min(100, (100 * value) / peak)}%"></i></span><span>${compact ? "" : t("Ранения ", "Wounds ")}−${value}</span></span>`;
}
export function bar(g, h) {
  const [n, m] = healthPair(g, h);
  return `<span class="life" title="HP ${n} / ${m}">${meter(n, m, n / m < 0.45 ? "red" : "health")}<small>${n} / ${m}</small>${woundBar([h], true)}</span>`;
}
// Keep the display order independent of world simulation and enemy targeting.
export function companyList(g) {
  const ordered = new Map(g.parties.map(p=>[p.id,p]));
  const list = [];
  for (const id of Array.isArray(g.companyOrder) ? g.companyOrder : []) {
    if (ordered.has(id)) list.push(ordered.get(id));
    ordered.delete(id);
  }
  return list.concat([...ordered.values()]);
}
export function rosterEntries(g) {
  const list = companyList(g);
  const seenArmies = new Set();
  const entries = [];
  for (const p of list) {
    const a = W.armyOf(g, p.id);
    if (a) {
      if (seenArmies.has(a.id)) continue;
      seenArmies.add(a.id);
      entries.push({ type: "army", army: a });
    } else {
      entries.push({ type: "party", party: p });
    }
  }
  return entries;
}
function companyStats(g, p) {
  const team = ranks(g, p);
  const [n, m] = team.reduce(
    ([a, b], h) => {
      const [c, d] = hp(h, team);
      return [a + c, b + d];
    },
    [0, 0],
  );
  const members = W.crew(g, p.id);
  const wounds = members.filter((h) => h.health.damage).length;
  return { team, n, m, members, wounds };
}
function planeTagFor(g, p) {
  return W.isSouls(g, p)
    ? '<span class="company-souls-badge">' + t("Души", "Souls") + "</span>"
    : W.isShadow(p)
      ? '<span class="company-plane-badge">' + t("Пелена", "Veil") + "</span>"
      : "";
}
export function companies(g, ui = null) {
  const cur = W.party(g);
  const active = W.activeArmy(g);
  const entries = rosterEntries(g);
  const here = cur
    ? g.parties.filter(
        (q) =>
          q.x === cur.x &&
          q.y === cur.y &&
          (q.plane ? 1 : 0) === (cur.plane ? 1 : 0),
      )
    : [];
  const looseHere = here.filter((q) => !W.armyOf(g, q.id));
  const hereArmy = cur
    ? W.playerArmies(g).find((a) => {
        const lead = W.armyParties(g, a)[0];
        return (
          lead &&
          lead.x === cur.x &&
          lead.y === cur.y &&
          (lead.plane ? 1 : 0) === (cur.plane ? 1 : 0)
        );
      })
    : null;
  let headAction = "";
  if (!g.battle && cur) {
    if (active && looseHere.length > 0) {
      headAction = `<button type="button" class="army-head-btn" data-act="armyJoin:${active.id}" title="${t("Присоединить свободные отряды на этой клетке к армии", "Add ungrouped companies on this tile to the army")}">${icon("link", 13)}<span>+${looseHere.length} ${t("в армию", "to army")}</span></button>`;
    } else if (!active && !W.armyOf(g, cur.id) && hereArmy) {
      headAction = `<button type="button" class="army-head-btn" data-act="armyJoinOne:${hereArmy.id}:${cur.id}" title="${t("Присоединить этот отряд к ", "Join ") + esc(W.armyName(hereArmy, lang, g))}">${icon("link", 13)}<span>${t("В армию", "Join army")}</span></button>`;
    } else if (!active && looseHere.length >= 2) {
      headAction = `<button type="button" class="army-head-btn" data-act="armyForm" title="${t("Связать отряды на этой клетке в армию для совместного похода", "Link companies on this tile into an army to march together")}">${icon("link", 13)}<span>${t("В армию", "Form army")} (${looseHere.length})</span></button>`;
    }
  }
  return `<div id="company-choice"><div class="company-title"><span>${t("Отряды", "Companies")} · ${g.parties.length} <small> · 1–9</small></span>${headAction}</div>${entries
    .map((entry, i) => {
      if (entry.type === "army") {
        const a = entry.army;
        const list = W.armyParties(g, a);
        const lead = list[0];
        const isSelected = active?.id === a.id;
        const open = !!(
          ui?.openArmies?.has(a.id) ||
          (!active && a.members.includes(g.selected))
        );
        let curHp = 0,
          maxHp = 0,
          lineCount = 0,
          wounds = 0,
          totalLv = 0;
        const allHeroes = [];
        for (const q of list) {
          const st = companyStats(g, q);
          curHp += st.n;
          maxHp += st.m;
          lineCount += st.team.length;
          wounds += st.wounds;
          totalLv += level(g, q);
          allHeroes.push(...st.members);
        }
        const usable = W.armyUsableHours(g, a),
          minMove = W.armyMoveHours(g, a),
          maxFat = W.armyMaxFatigue(g, a),
          minNext = Math.min(...list.map((q) => W.tomorrowHours(q))),
          hoursText =
            minMove < 0 && maxFat > 23
              ? minMove + " " + t("ч", "h") + " · " + t("уст. ", "fat. ") + maxFat
              : minMove < 0
                ? minMove + " " + t("ч", "h")
                : maxFat > 23
                  ? t("уст. ", "fat. ") + maxFat
                  : minMove + " " + t("ч", "h"),
          hoursClass = W.armyIdle(g, a)
            ? "fresh-turn"
            : minMove < 0 || maxFat > 23
              ? "tired-turn"
              : "",
          planeTag = lead ? planeTagFor(g, lead) : "";
        const memberRows = open
          ? `<div class="army-members"><div class="army-bar">${btn("armyRename:" + a.id, t("Название", "Rename"), "pencil", "army-mini-btn")}${btn("armyDisband:" + a.id, t("Распустить", "Disband"), "cross", "army-mini-btn")}</div>${list
              .map((q) => {
                const st = companyStats(g, q),
                  qNext = W.tomorrowHours(q),
                  qText =
                    q.move < 0 && q.fatigue > 23
                      ? q.move + " " + t("ч", "h") + " · " + t("уст. ", "fat. ") + q.fatigue
                      : q.move < 0
                        ? q.move + " " + t("ч", "h")
                        : q.fatigue > 23
                          ? t("уст. ", "fat. ") + q.fatigue
                          : q.move + " " + t("ч", "h"),
                  qCls = W.idle(g, q)
                    ? "fresh-turn"
                    : q.move < 0 || q.fatigue > 23
                      ? "tired-turn"
                      : "";
                return `<div class="army-member"><button type="button" data-act="company:${q.id}" aria-pressed="${!active && g.selected === q.id}" title="${t("Выбрать отдельный отряд (герои, груз, штурм города)", "Select individual company (heroes, cargo, city assault)")}"><b>${esc(W.partyName(q, lang))} · ${t("ур.", "Lv.")} ${level(g, q)}${planeTagFor(g, q)}</b><small class="${qCls}" title="${t("Часы ", "Hours ")}${q.move} · ${t("Усталость ", "Fatigue ")}${q.fatigue} · ${t("Завтра ", "Tomorrow ")}${qNext} ${t("ч", "h")}">${qText}</small><span class="company-hp"><small>${t("Строй", "Line")} ${st.team.length}/5${st.wounds ? " · ✚ " + st.wounds : ""}</small><small>${st.m ? st.n + " / " + st.m + " HP" : "—"}</small></span>${meter(st.n, st.m || 1, st.n / (st.m || 1) < 0.5 ? "red" : "health")}${woundBar(st.members)}</button>${ib("armyLeave:" + q.id, t("Вывести из армии ", "Detach from army ") + W.partyName(q, lang), "cross", "detach-party")}</div>`;
              })
              .join("")}</div>`
          : "";
        return `<div class="army-group${isSelected ? " active" : ""}${open ? " open" : ""}" data-army-row="${a.id}"><div class="army-head"><button type="button" data-act="army:${a.id}" aria-pressed="${isSelected}" title="${t("Армия · поход и групповые бои вместе, со скоростью самого медленного отряда.", "Army · marches and enters group battles together at the slowest company’s speed.")}"><b>${i < 9 ? i + 1 + " · " : ""}${icon("flag", 13)} ${esc(W.armyName(a, lang, g))} <em class="army-count">×${list.length}</em> · ${t("ур.", "Lv.")} ${totalLv}${planeTag}</b><small class="${hoursClass}" title="${t("Мин. часы ", "Min hours ")}${minMove} · ${t("Макс. усталость ", "Max fatigue ")}${maxFat} · ${t("Завтра ", "Tomorrow ")}${minNext} ${t("ч", "h")}">${hoursText}</small><span class="company-hp"><small>${t("Строй", "Line")} ${lineCount}/${list.length * 5}${wounds ? " · ✚ " + wounds : ""}</small><small>${maxHp ? curHp + " / " + maxHp + " HP" : "—"}</small></span>${meter(curHp, maxHp || 1, curHp / (maxHp || 1) < 0.5 ? "red" : "health")}${woundBar(allHeroes)}</button>${ib("armyToggle:" + a.id, open ? t("Свернуть состав армии", "Collapse army roster") : t("Показать отряды в армии", "Show companies in army"), open ? "down" : "chevron", "army-toggle")}</div>${memberRows}</div>`;
      }
      const p = entry.party;
      const st = companyStats(g, p),
        pNext = W.tomorrowHours(p),
        hoursText =
          p.move < 0 && p.fatigue > 23
            ? p.move + " " + t("ч", "h") + " · " + t("уст. ", "fat. ") + p.fatigue
            : p.move < 0
              ? p.move + " " + t("ч", "h")
              : p.fatigue > 23
                ? t("уст. ", "fat. ") + p.fatigue
                : p.move + " " + t("ч", "h"),
        hoursClass = W.idle(g, p)
          ? "fresh-turn"
          : p.move < 0 || p.fatigue > 23
            ? "tired-turn"
            : "",
        planeTag = planeTagFor(g, p);
      return `<div class="company-entry" data-company-row="${p.id}"><button data-act="company:${p.id}" aria-pressed="${!active && g.selected === p.id}" title="${t("Перетащите, чтобы изменить порядок. Флаг показывает сумму уровней героев с резервом, без снаряжения. Здоровье указано для строя.", "Drag to reorder. The flag sums hero levels including reserves, excluding gear. HP counts the line only.")}"><b>${i < 9 ? i + 1 + " · " : "⚑ "}${esc(W.partyName(p, lang))} · ${t("ур.", "Lv.")} ${level(g, p)}${planeTag}</b><small class="${hoursClass}" title="${t("Часы ", "Hours ")}${p.move} · ${t("Усталость ", "Fatigue ")}${p.fatigue} · ${t("Завтра ", "Tomorrow ")}${pNext} ${t("ч", "h")}">${hoursText}</small><span class="company-hp"><small>${t("Строй", "Line")} ${st.team.length}/5 ${st.wounds ? " · ✚ " + st.wounds : ""}</small><small>${st.m ? st.n + " / " + st.m + " HP" : "—"}</small></span>${meter(st.n, st.m || 1, st.n / (st.m || 1) < 0.5 ? "red" : "health")}${woundBar(st.members)}</button>${ib("partyRename:" + p.id, t("Переименовать отряд ", "Rename company ") + W.partyName(p, lang), "pencil", "rename-party")}</div>`;
    })
    .join("")}</div>`;
}
const cache = new Map();
export const colors = ["#17694e", "#855c09", "#af4724", "#922345", "#526078"];
export const riskName = (i) =>
  [
    t("Высокий шанс победы", "Victory likely"),
    t("Шансы примерно равны", "Even odds"),
    t("Высокий риск поражения", "Defeat likely"),
    t("Победа маловероятна", "Victory unlikely"),
    t("Прогноз недоступен", "No forecast"),
  ][i];
const forecastKey = (team, selected) => JSON.stringify([selected, team]) + ":";
function remember(key, result) {
  if (cache.size >= 300) cache.delete(cache.keys().next().value);
  cache.set(key, result);
  return result;
}
const threatKey = e => e.factionId > 0 ? e.level + "/army/" + (e.victories || 0) : e.level;
export function estimateParty(g, partyId, enemyLevel, enemy = null) {
  const p = g.parties.find((q) => q.id === partyId);
  if (!p) return { n: 4, wins: 0, pending: 0, invalid: "empty" };
  const team = ranks(g, p),
    key = forecastKey(team, partyId) + threatKey({ ...enemy, level: enemyLevel });
  if (cache.has(key)) return cache.get(key);
  let wins = 0,
    pending = 0;
  const invalid = B.validateFormation(team, partyId).error;
  if (!invalid && enemyLevel > 0 && enemyLevel <= 2000) {
    for (let i = 0; i < 10; i++) {
      let state = { seed: 17533 + 1107 * i },
        rng = () => W.random(state),
        b = B.createBattle(team, enemyLevel, { partyId, rng, kingdomArmy: enemy?.factionId > 0, victories: enemy?.victories || 0 });
      for (let j = 0; j < 180 && b.status === "active"; j++)
        B.takeAction(b, "auto", null, rng);
      if (b.status === "victory") wins++;
      if (b.status === "active") pending++;
    }
  }
  const rank = (n) => (n >= 8 ? 0 : n >= 5 ? 1 : n >= 2 ? 2 : 3);
  // Unfinished fights are neither wins nor losses. Show a category only if stable.
  const n =
    invalid || enemyLevel <= 0 || enemyLevel > 2000 || rank(wins) !== rank(wins + pending)
      ? 4
      : rank(wins);
  return remember(key, { n, wins, pending, invalid });
}
export function findSafeGroupSlice(g, partyId, maxLevel, enemy = null) {
  const cap = Math.min(2000, Math.max(1, Math.floor(Number(maxLevel) || 1)));
  const p = g.parties.find((q) => q.id === partyId);
  if (!p) return 1;
  const team = ranks(g, p);
  const invalid = B.validateFormation(team, partyId).error;
  if (invalid) return 1;
  const kingdomArmy = !!(enemy?.factionId > 0);
  const victories = enemy?.victories || 0;

  // Test if company wins 100% across `trials` independent auto-battles.
  // First 10 seeds match estimateParty() so the UI forecast badge is guaranteed to show 100%.
  const trialCache = new Map();
  const isSafe100 = (level, trials) => {
    const prev = trialCache.get(level);
    if (prev) {
      if (!prev.ok) return false;
      if (prev.tested >= trials) return true;
    }
    const start = prev ? prev.tested : 0;
    for (let i = start; i < trials; i++) {
      const seed = i < 10 ? 17533 + 1107 * i : 49157 + 2713 * (i - 10);
      const state = { seed };
      const rng = () => W.random(state);
      const b = B.createBattle(team, level, {
        partyId,
        rng,
        kingdomArmy,
        victories,
      });
      for (let j = 0; j < 180 && b.status === "active"; j++) {
        B.takeAction(b, "auto", null, rng);
      }
      if (b.status !== "victory") {
        trialCache.set(level, { ok: false, tested: i + 1 });
        return false;
      }
    }
    trialCache.set(level, { ok: true, tested: trials });
    return true;
  };

  // Fast path: check full cap with high confidence (40 trials)
  if (isSafe100(cap, 40)) return cap;
  if (cap <= 1 || !isSafe100(1, 16)) return 1;

  // Binary search for upper 100% boundary (8 trials far, 16 trials near boundary, then 40-trial edge verification)
  let lo = 1,
    hi = cap - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const trials = hi - lo <= 12 ? 16 : 8;
    if (isSafe100(mid, trials)) lo = mid;
    else hi = mid - 1;
  }

  // Strict edge verification (40 trials): step back if any hidden failure appears near the cliff
  let cand = lo;
  let backedOff = false;
  for (let tries = 0; tries < 28 && cand > 1; tries++) {
    if (isSafe100(cand, 40)) {
      // If we stepped back by >1, nudge up by +1 to recover exact edge
      if (backedOff) {
        while (cand < lo && isSafe100(cand + 1, 40)) cand++;
      }
      return cand;
    }
    backedOff = true;
    const step = cand > 100 ? Math.max(1, Math.floor(cand * 0.02)) : 1;
    cand = Math.max(1, cand - step);
  }
  return isSafe100(cand, 40) ? cand : 1;
}
export function estimate(g, e) {
  return estimateParty(g, g.selected, e.level, e);
}
// One forecast per distinct strength. A formation change creates a new
// reader, so returning estimates never recolour a different company.
export function mapForecasts(g, ready) {
  const selected = g.selected, heroes = structuredClone(ranks(g));
  const team = { selected, heroes, parties: [{ id: selected }] }, prefix = forecastKey(heroes, selected);
  const found = new Map(), pending = new Map();
  let busy = false, stopped = false;
  async function process() {
    if (stopped) return;
    const levels = [...pending.keys()].slice(0, 6);
    const results = await mapJobs.run("forecast", () => ({ message: { team, enemies: levels.map(key => pending.get(key)) } }));
    if (stopped || selected !== g.selected || results === undefined) return;
    for (const [i, level] of levels.entries()) {
      const result = results ? remember(prefix + level, results[i]) : estimate(team, pending.get(level));
      found.set(level, result);
      pending.delete(level);
    }
    ready();
    busy = pending.size > 0;
    if (busy) queueMicrotask(process);
  }
  return {
    selected,
    stop() { stopped = true; },
    get(e) {
      const level = threatKey(e);
      const known = found.get(level) || cache.get(prefix + level);
      if (known) return known;
      if (!mapJobs.available) return estimate(team, e);
      pending.set(level, { level: e.level, factionId: e.factionId, victories: e.victories });
      if (!busy) {
        busy = true;
        queueMicrotask(process);
      }
    },
  };
}
export function mapWarning(g, e) {
  if (e.factionId > 0 || !mapJobs.available || cache.has(forecastKey(ranks(g), g.selected) + threatKey(e))) return warning(g,e);
  return '<div class="danger-note" data-threat="' + e.id + '" style="--risk:' + colors[4] + '">' +
    t("Рассчитываем прогноз боя…", "Calculating battle forecast…") + '</div>';
}
export const risk = (g,e) => estimate(g,e).n;
export function estimateText(g,e) {
  const {invalid, pending, wins} = estimate(g,e);
  if (invalid) return B.combatRuleText(invalid, lang);
  if (e.level > 2000) return t("Сила выше 2000. Пробные бои отключены.", "Strength over 2000. Simulation disabled.");
  return t("Побед в 10 автобоях — ", "Wins in 10 auto battles — ") + wins +
    (pending ? t(" · Не завершено за 180 ходов — ", " · Unresolved after 180 actions — ") + pending : "");
}
export function warning(g, e) {
  if (!e) return "";
  let n = risk(g, e),
    lv = B.monsterLevels(e.level).globalLevel;
  return `<div class="danger-note" style="--risk:${colors[n]}"><b>${t("Автобой","Auto battle")} · ${riskName(n)}</b> · ${esc(W.partyName(W.party(g), lang))}
<p>${estimateText(g,e)}</p>
${n >= 2 && n < 4 ? `<p>${t("Риск плена. При поражении враг останется на клетке. Вызовите помощь или загрузите предыдущий день.", "Capture risk. On defeat the enemy holds the tile. Send help or reload the previous day.")}</p>` : ""}
<p>${e.blood ? t("Страж врат · ", "Rift guardian · ") : ""}${t("Сила врага", "Enemy strength")} ${e.level} · ${e.factionId > 0 ? t("5 бойцов ур.", "5 soldiers Lv.") : t("5 монстров ур.", "5 monsters Lv.")} ${lv}</p>
<details><summary>${t("Откуда берётся прогноз", "How the forecast works")}</summary><p>${t("В пробных автобоях участвует только боевой строй. Уровень вещей и их бонусы учитываются с поправкой на ступень каждого героя. Даже при силе 0 у врага пять монстров с базовыми навыками. Каждые 10 единиц силы повышают уровень монстров и оружия, каждые 20 — уровень брони. Каждый монстр получает дополнительные очки по силе отряда", "Only your active formation takes part in the simulations. Item levels and bonuses scale to each hero’s step. Even at strength 0, five monsters have base skills. Every 10 strength adds a monster and weapon level, every 20 adds an armour level. Extra points per monster equal pack strength")} (${e.level}). ${t("Они случайно распределяются между силой, ловкостью, магией и здоровьем. В начале боя случайно выбираются пять видов монстров.", "They roll into strength, dexterity, magic or health. Five monster types are chosen at random when battle starts.")}</p></details></div>`;
}
const name = (h) => esc(H.heroName(h, lang).split(" ")[0]);
export function plan(g) {
  let team = W.crew(g).filter((h) => h.groupId === 1);
  if (team.length !== 5) return [];
  let best = [],
    value = -Infinity;
  function choose(order, rest, score) {
    let pos = order.length + 1;
    if (!rest.length) {
      if (score > value) {
        best = order;
        value = score;
      }
      return;
    }
    for (let h of rest) {
      let w = h.weapon.equipmentClass;
      let points =
        pos === 5
          ? H.commandBonus(h)
          : pos === w || pos === w + 1
            ? 50
            : 0;
      choose(
        [...order, h],
        rest.filter((q) => q !== h),
        score + points + (h.partyPosition === pos ? 0.05 : 0),
      );
    }
  }
  choose([], team, 0);
  return best;
}
export function counsel(g) {
  let active = W.crew(g).filter((h) => h.groupId === 1),
    team = plan(g),
    lead = team[4];
  if (!lead) return "";
  const slot5 = active.find((h) => h.partyPosition === 5);
  let current = H.commandBonus(slot5),
    bonus = H.commandBonus(lead);
  const fits = (h,n) => n===h.weapon.equipmentClass || n===h.weapon.equipmentClass+1;
  const fixed = team.find((h,i)=>!fits(h,h.partyPosition) && fits(h,i+1) && h.partyPosition!==5);
  const ready = active.filter((h)=>h.partyPosition < 5 && fits(h,h.partyPosition)).length;
  const changed = team.some((h,i)=>h.partyPosition!==i+1);
  const leadWounded = slot5 && severe(slot5)
    ? t(" (ранен — вернётся после отдыха)", " (wounded — returns after rest)")
    : "";
  const reason = fixed
    ? name(fixed)+" · "+H.weaponName(fixed.weapon.equipmentClass,lang)+" ("+fixed.partyPosition+" → "+(team.indexOf(fixed)+1)+")"
    : bonus>current ? name(lead)+t(" усилит командование · +"," improves leadership · +")+current+"% → +"+bonus+"%"
    : changed ? name(lead)+t(" займёт место лидера"," takes command")
    : t("Строй оптимален по позициям и лидерству","Best fit for slots and leadership");
  return `<div class="counsel">${t("Лидер", "Leader")} · +${current}%${leadWounded} ${t("к здоровью на старте и базовому урону. Бонус = 2 × (обаяние + лидерство).", "starting HP and base damage. Bonus = 2 × (charisma + leadership).")}
${t("+50% от базы за позицию. Меч 1–2, лук 2–3, магия 3–4.", "+50% of base damage in preferred slots. Blade 1–2, bow 2–3, magic 3–4.")}
<p>${reason} · <b>${t("На своих местах","Preferred slots")} ${ready}/4</b></p>
${changed ? btn("lineup", t("Применить строй", "Apply formation"), "people", "tiny-btn") : ""} ${t("Перетащите портреты для обмена.", "Drag portraits to swap.")}</div>`;
}
export function attributes(h) {
  let scores = [1, 2, 3].map((n) => H.weaponRating(h, n)),
    best = 1 + scores.indexOf(Math.max(...scores));
  return (
    H.ATTRIBUTES.map((k, i) => {
      let hint =
        i === 3
          ? t(
              "Усиливает командование на месте лидера.",
              "Strengthens command in slot five.",
            )
          : H.weaponName(i + 1, lang) +
            t(
              " · урон, инициатива и защита от этого типа.",
              " · damage, initiative and defence against this type.",
            );
      return `<div class="stat ${(h.partyPosition === 5 ? 3 : h.weapon.equipmentClass - 1) === i ? "core" : ""}" tabindex="0" aria-label="${hint}"><small>${H.label(k, lang)}</small><b>${h[k]}</b><em>${hint}</em></div>`;
    }).join("") +
    `</div><div class="counsel">${t("Атака по параметру и навыку", "Attribute + attack skill")} · ${scores.map((s, i) => H.weaponName(i + 1, lang) + " " + s).join(" · ")}. ${t("Лучший профиль", "Best fit")} — ${H.weaponName(best, lang)}. ${t("Смените снаряжение в Кузне в своём поселении на поверхности. Уровень ускоряет ход. Таланты на 1, 5, 10, 15…", "Change gear in the Smithy in one of your towns on the surface. Levels improve initiative. Talents at 1, 5, 10, 15…")}`
  );
}

export function rescue(g) {
  const all = W.captured(g);
  if (all) {
    const prev = readSlot("previous");
    const rescueCity = W.cities(g).find((c) => !W.canRemoteRecruit(g, c.id));
    return '<div class="rescue"><b>' + t("Пелена победила. Все отряды захвачены.", "The Veil wins. All companies are captured.") +
      '</b><div class="file-actions">' +
      (rescueCity
        ? btn(
            "inspectCity:" + rescueCity.id,
            t("Нанять рекрута в ", "Recruit in ") + W.siteName(rescueCity, lang),
            "people",
            "primary",
          )
        : "") +
      (prev && !W.captured(prev) ?
        btn("rewind", t("Вернуться к дню ", "Return to day ") + prev.day,"undo", rescueCity ? "soft" : "primary") :
        t("Копии до поражения нет.", "No earlier checkpoint available.")) +
      btn("reset",t("Начать заново","Restart"),"flag","soft") + "</div></div>";
  }
  const others = g.parties.some((p) => !W.enemyAt(g, p));
  return (
    '<div class="rescue"><b>' +
    t("Как освободить отряд", "How to free the company") +
    "</b><p>" +
    t(
      "Победите врага на этой клетке. Если есть здоровый резерв, замените раненых и снова вступите в бой. Или подведите другой отряд, нажмите на клетку пленных и выберите «Перейти».",
      "Defeat the enemy on this tile. Replace the wounded with healthy reserves and fight again, or bring another company next to the prisoners, click their tile and choose Move.",
    ) +
    "</p>" +
    (others
        ? t(
            "Другой выход — отправить свободный отряд к Вратам исхода через «Пелену». Перейдут все, включая пленных. Города останутся здесь.",
            "A free company can seek the waygate in The Veil. All companies cross, including prisoners. Towns stay behind.",
          )
        : t(
            "Сначала нужен свободный отряд. Разделение на занятой врагом клетке не поможет.",
            "You need a free company first. Splitting on an enemy tile leaves both trapped.",
          )) +
    "<details><summary>" +
    t("Как отправить разведчика", "Send a solo scout") +
    "</summary><p>" +
    t(
      "Выберите свободный отряд из двух или более героев. Откройте «Герои» → «Разделить или объединить» → «Снять выбор». Отметьте одного героя и нажмите «Создать отряд». Откройте «Пелену» и найдите Врата. Одиночка может сражаться, но сильно рискует.",
      "Select a free company of at least two. Open Heroes → Split or merge → Clear selection. Tick one hero and choose Create company. Seek the waygate in The Veil. A lone scout can fight, but at great risk.",
    ) +
    "</p></details></div>"
  );
}
