import {readSlot} from "./saves.mjs";
import { mapJobs } from "./jobs.mjs";
import * as W from "./world.mjs";
import * as B from "./combat.mjs";
import * as H from "./hero.mjs";
import * as Gear from "./gear.mjs";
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
export function orderedArmyParties(g, army) {
  return W.armyParties(g, army);
}
export function reorderRoster(g, sourceKey, targetKey) {
  if (!sourceKey || !targetKey || sourceKey === targetKey) return false;
  const [srcType, srcRaw] = String(sourceKey).split(":");
  const [dstType, dstRaw] = String(targetKey).split(":");
  if (srcType !== dstType) return false;
  const srcId = Number(srcRaw),
    dstId = Number(dstRaw);
  if (srcType === "army") {
    const list = W.playerArmies(g);
    const from = list.findIndex((a) => a.id === srcId);
    const to = list.findIndex((a) => a.id === dstId);
    if (from < 0 || to < 0 || from === to) return false;
    const [moved] = list.splice(from, 1);
    list.splice(to, 0, moved);
    return true;
  }
  if (srcType === "party") {
    if (W.armyOf(g, srcId) || W.armyOf(g, dstId)) return false;
    const order = companyList(g).map((p) => p.id);
    const loose = order.filter((id) => !W.armyOf(g, id));
    const from = loose.indexOf(srcId);
    const to = loose.indexOf(dstId);
    if (from < 0 || to < 0 || from === to) return false;
    loose.splice(from, 1);
    loose.splice(to, 0, srcId);
    let i = 0;
    g.companyOrder = order.map((id) => (W.armyOf(g, id) ? id : loose[i++]));
    return true;
  }
  return false;
}
export function reorderArmyMember(g, armyId, sourceId, targetId) {
  const a = W.armyById(g, armyId);
  if (!a) return false;
  const mem = a.members.slice();
  const from = mem.indexOf(sourceId),
    to = mem.indexOf(targetId);
  if (from < 0 || to < 0 || from === to) return false;
  mem.splice(from, 1);
  mem.splice(to, 0, sourceId);
  a.members = mem;
  if (g.selectedArmy === a.id) g.selected = a.members[0];
  return true;
}
export function reorderCompany(g, sourceId, targetId) {
  const aSrc = W.armyOf(g, sourceId),
    aDst = W.armyOf(g, targetId);
  if (aSrc && aDst && aSrc.id === aDst.id) {
    return reorderArmyMember(g, aSrc.id, sourceId, targetId);
  }
  return reorderRoster(
    g,
    aSrc ? "army:" + aSrc.id : "party:" + sourceId,
    aDst ? "army:" + aDst.id : "party:" + targetId,
  );
}
export function rosterEntries(g) {
  const armies = W.playerArmies(g).map((army) => ({ type: "army", army }));
  const loose = companyList(g)
    .filter((p) => !W.armyOf(g, p.id))
    .map((party) => ({ type: "party", party }));
  return armies.concat(loose);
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
  const hereArmies = cur
    ? W.playerArmies(g).filter((a) => {
        const lead = W.armyParties(g, a)[0];
        return (
          lead &&
          lead.x === cur.x &&
          lead.y === cur.y &&
          (lead.plane ? 1 : 0) === (cur.plane ? 1 : 0)
        );
      })
    : [];
  const hereArmy = hereArmies.length === 1 ? hereArmies[0] : null;
  let headAction = "";
  if (!g.battle && cur) {
    if (active && looseHere.length > 0) {
      headAction = `<button type="button" class="army-head-btn" data-act="armyJoin:${active.id}" title="${t("Присоединить свободные отряды на этой клетке к армии", "Add ungrouped companies on this tile to the army")}">${icon("link", 13)}<span>+${looseHere.length} ${t("в армию", "to army")}</span></button>`;
    } else if (!active && !W.armyOf(g, cur.id) && hereArmies.length > 1) {
      const names = hereArmies.map((a) => W.armyName(a, lang, g)).join(", ");
      headAction = `<button type="button" class="army-head-btn" data-act="armyJoinPick:${cur.id}" title="${esc(t("Выбрать армию на этой клетке: ", "Choose an army on this tile: ") + names)}">${icon("link", 13)}<span>${t("В армию…", "Join army…")}</span></button>`;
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
        const list = orderedArmyParties(g, a);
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
                return `<div class="army-member" data-army-member="${q.id}"><button type="button" data-act="company:${q.id}" aria-pressed="${!active && g.selected === q.id}" title="${t("Выбрать отдельный отряд (герои, груз, штурм города). Перетащите, чтобы изменить порядок внутри армии.", "Select individual company (heroes, cargo, city assault). Drag to reorder inside the army.")}"><b>${esc(W.partyName(q, lang))} · ${t("ур.", "Lv.")} ${level(g, q)}${planeTagFor(g, q)}</b><small class="${qCls}" title="${t("Часы ", "Hours ")}${q.move} · ${t("Усталость ", "Fatigue ")}${q.fatigue} · ${t("Завтра ", "Tomorrow ")}${qNext} ${t("ч", "h")}">${qText}</small><span class="company-hp"><small>${t("Строй", "Line")} ${st.team.length}/5${st.wounds ? " · ✚ " + st.wounds : ""}</small><small>${st.m ? st.n + " / " + st.m + " HP" : "—"}</small></span>${meter(st.n, st.m || 1, st.n / (st.m || 1) < 0.5 ? "red" : "health")}${woundBar(st.members)}</button>${ib("armyLeave:" + q.id, t("Вывести из армии ", "Detach from army ") + W.partyName(q, lang), "cross", "detach-party")}</div>`;
              })
              .join("")}</div>`
          : "";
        return `<div class="army-group${isSelected ? " active" : ""}${open ? " open" : ""}" data-army-row="${a.id}" data-roster-row="army:${a.id}"><div class="army-head"><button type="button" data-act="army:${a.id}" aria-pressed="${isSelected}" title="${t("Армия · поход и групповые бои вместе, со скоростью самого медленного отряда. Перетащите, чтобы изменить порядок в списке.", "Army · marches and enters group battles together at the slowest company’s speed. Drag to reorder in the list.")}"><b>${i < 9 ? i + 1 + " · " : ""}${icon("flag", 13)} ${esc(W.armyName(a, lang, g))} <em class="army-count">×${list.length}</em> · ${t("ур.", "Lv.")} ${totalLv}${planeTag}</b><small class="${hoursClass}" title="${t("Мин. часы ", "Min hours ")}${minMove} · ${t("Макс. усталость ", "Max fatigue ")}${maxFat} · ${t("Завтра ", "Tomorrow ")}${minNext} ${t("ч", "h")}">${hoursText}</small><span class="company-hp"><small>${t("Строй", "Line")} ${lineCount}/${list.length * 5}${wounds ? " · ✚ " + wounds : ""}</small><small>${maxHp ? curHp + " / " + maxHp + " HP" : "—"}</small></span>${meter(curHp, maxHp || 1, curHp / (maxHp || 1) < 0.5 ? "red" : "health")}${woundBar(allHeroes)}</button>${ib("armyToggle:" + a.id, open ? t("Свернуть состав армии", "Collapse army roster") : t("Показать отряды в армии", "Show companies in army"), open ? "down" : "chevron", "army-toggle")}</div>${memberRows}</div>`;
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
      return `<div class="company-entry" data-company-row="${p.id}" data-roster-row="party:${p.id}"><button data-act="company:${p.id}" aria-pressed="${!active && g.selected === p.id}" title="${t("Перетащите, чтобы изменить порядок. Флаг показывает сумму уровней героев с резервом, без снаряжения. Здоровье указано для строя.", "Drag to reorder. The flag sums hero levels including reserves, excluding gear. HP counts the line only.")}"><b>${i < 9 ? i + 1 + " · " : "⚑ "}${esc(W.partyName(p, lang))} · ${t("ур.", "Lv.")} ${level(g, p)}${planeTag}</b><small class="${hoursClass}" title="${t("Часы ", "Hours ")}${p.move} · ${t("Усталость ", "Fatigue ")}${p.fatigue} · ${t("Завтра ", "Tomorrow ")}${pNext} ${t("ч", "h")}">${hoursText}</small><span class="company-hp"><small>${t("Строй", "Line")} ${st.team.length}/5 ${st.wounds ? " · ✚ " + st.wounds : ""}</small><small>${st.m ? st.n + " / " + st.m + " HP" : "—"}</small></span>${meter(st.n, st.m || 1, st.n / (st.m || 1) < 0.5 ? "red" : "health")}${woundBar(st.members)}</button>${ib("partyRename:" + p.id, t("Переименовать отряд ", "Rename company ") + W.partyName(p, lang), "pencil", "rename-party")}</div>`;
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
const forecastKey = (team, selected) => {
  let out = selected + "|";
  for (let i = 0; i < team.length; i++) {
    const h = team[i];
    const w = h.weapon, a = h.armour;
    out +=
      h.id + "," + h.groupId + "," + h.partyPosition + "," + h.level + "," +
      h.str + "," + h.dex + "," + h.mag + "," + h.chr + "," +
      h.health.damage + "," + (h.health.bonusDamage || 0) + ",";
    for (let si = 0; si < H.SKILLS.length; si++) {
      out += (h[H.SKILLS[si]]?.mainStat || 0) + ",";
    }
    out +=
      (w?.equipmentClass || 0) + "," + (w?.level || 0) + "," + (w?.tier || 0) + "," + (w?.id || 0) + "," + (w?.demonEffect || 0) + "," +
      (a?.equipmentClass || 0) + "," + (a?.level || 0) + "," + (a?.tier || 0) + "," + (a?.id || 0) + "," +
      (h.demonBlood || 0) + ";";
    if (h.talentList) {
      for (let ti = 0; ti < h.talentList.length; ti++) {
        const tl = h.talentList[ti];
        if (tl) out += tl.talentType + "." + tl.firstCondition + "." + tl.bonusType + "." + tl.secondCondition + "." + tl.bonusLevel + "/";
      }
    }
    if (w?.bonuses?.length) {
      for (const b of w.bonuses) out += b.key + b.value + ",";
    }
    if (a?.bonuses?.length) {
      for (const b of a.bonuses) out += b.key + b.value + ",";
    }
    out += "|";
  }
  return out + ":";
};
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
        b = B.createBattle(team, enemyLevel, { partyId, rng, kingdomArmy: enemy?.factionId > 0, victories: enemy?.victories || 0, fastSim: true });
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
  const rawMax = Math.floor(Number(maxLevel) || 0);
  if (rawMax <= 0) return 0;
  const cap = Math.min(2000, rawMax);
  const p = g.parties.find((q) => q.id === partyId);
  if (!p) return 0;
  const team = ranks(g, p);
  const invalid = B.validateFormation(team, partyId).error;
  if (invalid) return 0;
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
        fastSim: true,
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
  if (!isSafe100(1, 16)) return 0;
  if (cap <= 1) return 1;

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
  if (!mapJobs.available || cache.has(forecastKey(ranks(g), g.selected) + threatKey(e))) return warning(g,e);
  return '<div class="danger-note" data-threat="' + e.id + '"' + (e.factionId > 0 ? ' data-threat-army="1"' : '') + ' style="--risk:' + colors[4] + '">' +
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
<div class="counsel-actions">${changed ? btn("lineup", t("Автоподбор строя", "Auto-pick lineup"), "people", "tiny-btn") : ""}${btn("openPlanner", t("Умный планировщик", "Smart planner"), "spark", "tiny-btn planner-open-btn")}</div> ${t("Перетащите портреты для обмена.", "Drag portraits to swap.")}</div>`;
}

// ============================================================================
// Smart Formation Planner (v0.15ha):
//   Tab 1: Best right now (current classes/gear + real combat math + talents)
//   Tab 2: Long-term potential (leader by leadership expingPlus -> expingMinus;
//          fighters strictly by attack expingPlus + expingMinus, zero attr;
//          stage-2 talent synergy with Hit > Damage > HP > Typed Defence)
//   Tab 3: Combat trial (branch-and-bound top-3 distinct permutations by
//          maximum 100%-win enemy strength ceiling)
// ============================================================================

const fitsSlot = (cls, pos) => pos === cls || pos === cls + 1;
const ATK_ATTR = ["", "str", "dex", "mag"];

export function attackGrowth(h, cls) {
  const sk = h?.[H.ATTACK_SKILLS[cls]];
  return sk ? (sk.expingPlus || 0) + (sk.expingMinus || 0) : 0;
}

export function leaderGrowth(h) {
  const sk = h?.leadership;
  return { plus: sk?.expingPlus || 0, minus: sk?.expingMinus || 0 };
}

function collectHeroTalents(hero, allies) {
  const list = [];
  let hit = 0, dmg = 0, hp = 0, def = 0;
  for (let slot = 1; slot <= H.TALENT_SLOTS; slot++) {
    const tl = hero.talentList?.[slot];
    if (!tl?.bonusLevel) continue;
    // talentType 2 ("attacking pos N") does not depend on hero's own position or neighbours
    if (tl.talentType === 2) continue;
    const mockTarget =
      tl.bonusType === 3
        ? { weapon: { equipmentClass: tl.secondCondition || 1 }, partyPosition: tl.firstCondition }
        : null;
    if (!H.compatibleTalent(tl, hero, allies, mockTarget)) continue;
    const amt = H.talentAmount(tl.bonusType, tl.bonusLevel);
    if (tl.bonusType === 2) hit += amt;
    else if (tl.bonusType === 1) dmg += amt;
    else if (tl.bonusType === 4) hp += amt;
    else if (tl.bonusType === 3) def += amt;
    list.push({
      slot,
      talent: tl,
      amount: amt,
      key: `${slot}:${tl.talentType}:${tl.firstCondition}:${tl.bonusType}:${tl.secondCondition}`,
    });
  }
  return { list, hit, dmg, hp, def };
}

// Talent priority score: Hit (Tier 1) > Damage (Tier 2) > HP (Tier 3) > Typed Defence (Tier 4)
function heroTalentScore(tInfo, isLeader) {
  if (isLeader) return tInfo.hp * 0.25;
  return tInfo.hit * 4.0 + tInfo.dmg * 1.2 + tInfo.hp * 0.5 + tInfo.def * 0.25;
}

export function evaluateFormationMetrics(entries, { healthy = false, prospectiveArmour = false } = {}) {
  // Shallow 1-level clone (read-only evaluation; avoids expensive structuredClone in inner search loops)
  const clones = entries.map(({ hero, pos, cls }) => {
    const targetCls = cls ?? hero.weapon.equipmentClass;
    let weapon = hero.weapon;
    let armour = hero.armour;
    if (targetCls !== hero.weapon.equipmentClass) {
      weapon = { level: 0, equipmentClass: targetCls };
      armour = { level: 0, equipmentClass: prospectiveArmour ? targetCls : 0 };
    } else if (prospectiveArmour && !hero.armour?.equipmentClass) {
      armour = { ...(hero.armour || { level: 0 }), equipmentClass: targetCls };
    }
    return {
      ...hero,
      groupId: 1,
      partyPosition: pos,
      currentHp: healthy ? 1 : severe(hero) ? 0 : 1,
      weapon,
      armour,
    };
  });

  const leadBonus = H.leadershipBonus(clones);
  const fighters = clones.filter((c) => c.partyPosition < 5 && c.currentHp > 0);
  const avgAtk = fighters.length
    ? fighters.reduce((s, c) => {
        const w = c.weapon.equipmentClass;
        return s + B.effectiveAttr(c, ATK_ATTR[w]) + B.effectiveSkill(c, H.ATTACK_SKILLS[w]);
      }, 0) / fighters.length
    : 10;

  let totalMaxHp = 0;
  let totalEffHp = 0;
  let totalDps = 0;
  let totalTalentScore = 0;
  let preferredCount = 0;
  let totalHit = 0, totalDmg = 0, totalHpPct = 0, totalDef = 0;
  let totalAtkGrowth = 0;
  const perHero = new Map();

  for (let i = 0; i < clones.length; i++) {
    const c = clones[i];
    const orig = entries[i].hero;
    const pos = c.partyPosition;
    const w = c.weapon.equipmentClass;
    const isLeader = pos === 5;
    const preferred = !isLeader && fitsSlot(w, pos);
    if (preferred) preferredCount++;

    const tInfo = collectHeroTalents(c, clones);
    const tScore = heroTalentScore(tInfo, isLeader);
    totalTalentScore += tScore;
    if (!isLeader) {
      totalHit += tInfo.hit;
      totalDmg += tInfo.dmg;
      totalHpPct += tInfo.hp;
      totalDef += tInfo.def;
      totalAtkGrowth += attackGrowth(orig, w);
    }

    const maxHp = H.maxHealth(c, clones);
    const avail = healthy ? maxHp : H.availableHp(c, maxHp);
    totalMaxHp += maxHp;

    // Effective HP includes typed defence (~1/3 uptime against 3 weapon types) and ward/evasion
    const ward = Gear.value(c.armour, "ward");
    const eva = Gear.value(c.weapon, "evasion") + Gear.value(c.armour, "evasion");
    const defFactor = 1 + (tInfo.def / 3 + eva) / 140 + ward / 100;
    const effHp = avail * defFactor;
    totalEffHp += isLeader ? effHp * 0.25 : effHp;

    let dps = 0;
    if (!isLeader && c.currentHp > 0) {
      const base = Gear.stats(c.weapon, "weapon", c).base;
      const attrAtk = B.effectiveAttr(c, ATK_ATTR[w]) + B.effectiveSkill(c, H.ATTACK_SKILLS[w]);
      const dmgBonusPct = 10 * attrAtk + (preferred ? 50 : 0) + leadBonus + tInfo.dmg;
      let dmg = base + Math.trunc((base * dmgBonusPct) / 100);
      if (c.armour.level > 0 && c.armour.equipmentClass === w) {
        dmg = Math.floor(dmg * (w === 3 ? 2 : 1.5));
      }
      const gearDmg = Gear.value(c.weapon, "damage") + Gear.value(c.armour, "fervor");
      dmg = Math.floor((dmg * (100 + gearDmg)) / 100);
      if (Gear.hasDemonEffect(c, 3)) dmg = Math.floor(dmg * 0.7 * 2.4); // AoE flame hits up to 4 targets
      const crit = Gear.value(c.weapon, "crit");
      const accRaw =
        55 +
        5 * (attrAtk - avgAtk) +
        tInfo.hit +
        Gear.value(c.weapon, "accuracy") +
        B.setAccuracy(c) +
        (Gear.hasDemonEffect(c, 3) ? -20 : 0);
      const hitChance =
        accRaw > 90
          ? Math.min(99, 90 + (accRaw - 90) / 5)
          : accRaw < 10
            ? Math.max(1, 10 - (10 - accRaw) / 5)
            : accRaw;
      const speed = B.turnSpeed(c) / 100;
      dps = dmg * (hitChance / 100) * (1 + crit / 100) * speed;
      totalDps += dps;
    }

    perHero.set(orig.id, {
      heroId: orig.id,
      pos,
      cls: w,
      origCls: orig.weapon.equipmentClass,
      origPos: orig.groupId === 1 ? orig.partyPosition : 0,
      preferred,
      maxHp,
      dps: Math.round(dps),
      talents: tInfo,
      talentScore: tScore,
      atkGrowth: isLeader ? 0 : attackGrowth(orig, w),
      leadGrowth: leaderGrowth(orig),
    });
  }

  // Lanchester-grounded combat score: DPS × EffHP^0.75 (naturally values Hit > Damage > HP > TypedDef
  // and automatically scales +50% additive slot damage from +18% early to +4% late!)
  const combatScore = totalDps * Math.pow(Math.max(1, totalEffHp), 0.75);
  return {
    leadBonus,
    totalMaxHp,
    totalDps: Math.round(totalDps),
    preferredCount,
    totalTalentScore,
    totalHit,
    totalDmg,
    totalHpPct,
    totalDef,
    totalAtkGrowth,
    combatScore,
    perHero,
  };
}

function permutations(arr) {
  if (arr.length <= 1) return [arr.slice()];
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    const rest = arr.slice(0, i).concat(arr.slice(i + 1));
    for (const sub of permutations(rest)) out.push([arr[i], ...sub]);
  }
  return out;
}

function combinations(arr, k) {
  if (k === 0) return [[]];
  if (arr.length < k) return [];
  const out = [];
  function rec(start, cur) {
    if (cur.length === k) {
      out.push(cur.slice());
      return;
    }
    for (let i = start; i <= arr.length - (k - cur.length); i++) {
      cur.push(arr[i]);
      rec(i + 1, cur);
      cur.pop();
    }
  }
  rec(0, []);
  return out;
}

function buildDiff(g, entries, metrics, { healthy = false } = {}) {
  const active = W.crew(g).filter((h) => h.groupId === 1).sort((a, b) => a.partyPosition - b.partyPosition);
  const baseEntries = active.map((h) => ({ hero: h, pos: h.partyPosition, cls: h.weapon.equipmentClass }));
  const baseline = baseEntries.length ? evaluateFormationMetrics(baseEntries, { healthy }) : null;

  const slotDetails = entries
    .slice()
    .sort((a, b) => a.pos - b.pos)
    .map(({ hero, pos, cls }) => {
      const m = metrics.perHero.get(hero.id);
      const b = baseline?.perHero.get(hero.id) || null;
      const prevKeys = new Set((b?.talents.list || []).map((x) => x.key));
      const nextKeys = new Set((m?.talents.list || []).map((x) => x.key));
      const gained = (m?.talents.list || []).filter((x) => !prevKeys.has(x.key));
      const lost = (b?.talents.list || []).filter((x) => !nextKeys.has(x.key));
      return {
        heroId: hero.id,
        hero,
        pos,
        targetClass: cls,
        origClass: hero.weapon.equipmentClass,
        origPos: hero.groupId === 1 ? hero.partyPosition : 0,
        classChanged: cls !== hero.weapon.equipmentClass,
        hasGear: !!(hero.weapon?.id || hero.armour?.id || hero.weapon?.level > 0 || hero.armour?.level > 0),
        preferred: m.preferred,
        maxHp: m.maxHp,
        hpDelta: b ? m.maxHp - b.maxHp : 0,
        dps: m.dps,
        talents: m.talents,
        gainedTalents: gained,
        lostTalents: lost,
        atkGrowth: m.atkGrowth,
        leadGrowth: m.leadGrowth,
      };
    });

  const changed =
    slotDetails.length !== active.length ||
    slotDetails.some((s) => s.origPos !== s.pos || s.classChanged);

  return {
    partyId: g.selected,
    slots: slotDetails,
    metrics,
    baseline,
    changed,
    hpDelta: baseline ? metrics.totalMaxHp - baseline.totalMaxHp : 0,
    leadDelta: baseline ? metrics.leadBonus - baseline.leadBonus : metrics.leadBonus,
    dpsDelta: baseline ? metrics.totalDps - baseline.totalDps : metrics.totalDps,
  };
}

export function planSmartNow(g, { useReserve = false, allowOffSlot = false } = {}) {
  const roster = W.crew(g);
  const pool = useReserve ? roster : roster.filter((h) => h.groupId === 1);
  if (!pool.length) return null;
  const count = Math.min(5, pool.length);
  const hasLeaderSlot = count === 5;
  const fighterSlots = hasLeaderSlot ? 4 : count;

  const maxPreferredFor = (fighters) => {
    let bestP = 0;
    for (const ord of permutations(fighters)) {
      let c = 0;
      for (let i = 0; i < ord.length; i++) if (fitsSlot(ord[i].weapon.equipmentClass, i + 1)) c++;
      if (c > bestP) bestP = c;
      if (bestP === fighters.length) break;
    }
    return bestP;
  };

  const isBetter = (cand, best) => {
    if (!best) return true;
    if (Math.abs(cand.m.combatScore - best.m.combatScore) > 1e-6) {
      return cand.m.combatScore > best.m.combatScore;
    }
    if (cand.m.preferredCount !== best.m.preferredCount) {
      return cand.m.preferredCount > best.m.preferredCount;
    }
    return cand.kept > best.kept;
  };

  const evalTeamGroup = (fighters, leader) => {
    const reqPref = allowOffSlot ? 0 : maxPreferredFor(fighters);
    for (const ord of permutations(fighters)) {
      if (!allowOffSlot) {
        let pc = 0;
        for (let i = 0; i < ord.length; i++) if (fitsSlot(ord[i].weapon.equipmentClass, i + 1)) pc++;
        if (pc < reqPref) continue;
      }
      const entries = ord.map((h, i) => ({ hero: h, pos: i + 1, cls: h.weapon.equipmentClass }));
      if (leader) entries.push({ hero: leader, pos: 5, cls: leader.weapon.equipmentClass });
      const m = evaluateFormationMetrics(entries, { healthy: false });
      const kept = entries.filter((e) => e.hero.groupId === 1 && e.hero.partyPosition === e.pos).length;
      const cand = { entries, m, kept };
      if (isBetter(cand, best)) best = cand;
    }
  };

  let best = null;
  if (pool.length <= 5) {
    if (hasLeaderSlot) {
      for (const leader of pool) {
        evalTeamGroup(pool.filter((h) => h.id !== leader.id), leader);
      }
    } else {
      evalTeamGroup(pool, null);
    }
  } else {
    // Shortlist leaders & fighters to stay <20ms even for 30+ heroes
    const leaderPool = pool
      .slice()
      .sort((a, b) => Number(severe(a)) - Number(severe(b)) || H.commandBonus(b) - H.commandBonus(a) || b.level - a.level)
      .slice(0, 2);
    const soloPower = (h) => {
      if (severe(h)) return -1e6;
      const w = h.weapon.equipmentClass;
      const base = Gear.stats(h.weapon, "weapon", h).base;
      const attrAtk = B.effectiveAttr(h, ATK_ATTR[w]) + B.effectiveSkill(h, H.ATTACK_SKILLS[w]);
      const setM = h.armour.level > 0 && h.armour.equipmentClass === w ? (w === 3 ? 2 : 1.5) : 1;
      const dmg = base * (1 + (10 * attrAtk) / 100) * setM * (B.turnSpeed(h) / 100);
      const hp = H.availableHp(h, H.maxHealth(h, [h]));
      return dmg * Math.pow(Math.max(1, hp), 0.65);
    };
    const fighterSet = new Set();
    const sortedFighters = pool.slice().sort((a, b) => soloPower(b) - soloPower(a));
    for (const h of sortedFighters.slice(0, 6)) fighterSet.add(h);
    for (const cls of [1, 2, 3]) {
      for (const h of sortedFighters.filter((x) => x.weapon.equipmentClass === cls).slice(0, 2)) {
        if (fighterSet.size < 8) fighterSet.add(h);
      }
    }
    const fighterPool = [...fighterSet];
    for (const leader of leaderPool) {
      const rest = fighterPool.filter((h) => h.id !== leader.id);
      for (const group of combinations(rest, fighterSlots)) {
        evalTeamGroup(group, leader);
      }
    }
  }
  if (!best) return null;
  return {
    mode: "now",
    useReserve,
    allowOffSlot,
    ...buildDiff(g, best.entries, best.m, { healthy: false }),
  };
}

const LEGAL_SLOT_TEMPLATES = {
  1: [[1]],
  2: [[1, 1], [1, 2]],
  3: [[1, 1, 2], [1, 1, 3], [1, 2, 2], [1, 2, 3]],
  4: [[1, 1, 2, 3], [1, 1, 3, 3], [1, 2, 2, 3], [1, 2, 3, 3]],
};

export function planSmartPotential(g, { useReserve = false, allowOffSlot = false } = {}) {
  const roster = W.crew(g);
  const pool = useReserve ? roster : roster.filter((h) => h.groupId === 1);
  if (!pool.length) return null;
  const count = Math.min(5, pool.length);
  const hasLeaderSlot = count === 5;
  const fighterSlots = hasLeaderSlot ? 4 : count;

  // Step 1: Pick leader strictly by leadership.expingPlus, tie-break by leadership.expingMinus.
  // If multiple heroes tie on BOTH plus & minus, keep the one with weaker max attack growth as leader
  // so stronger attackers stay available for frontline slots 1-4.
  const maxAtkG = (h) => Math.max(attackGrowth(h, 1), attackGrowth(h, 2), attackGrowth(h, 3));
  let leader = null;
  let rest = pool;
  if (hasLeaderSlot) {
    const sortedLeaders = pool.slice().sort((a, b) => {
      const la = leaderGrowth(a), lb = leaderGrowth(b);
      if (lb.plus !== la.plus) return lb.plus - la.plus;
      if (lb.minus !== la.minus) return lb.minus - la.minus;
      const ma = maxAtkG(a), mb = maxAtkG(b);
      if (ma !== mb) return ma - mb;
      const aLead = a.groupId === 1 && a.partyPosition === 5 ? 1 : 0;
      const bLead = b.groupId === 1 && b.partyPosition === 5 ? 1 : 0;
      return bLead - aLead || a.id - b.id;
    });
    leader = sortedLeaders[0];
    rest = pool.filter((h) => h.id !== leader.id);
  }

  // Step 2 & 3: Assign 4 fighters + classes strictly by attack (expingPlus + expingMinus), ZERO attr!
  // Then Stage 2 optimizes slot positions for talents (Hit > Damage > HP > TypedDef), including Leader slot 5 adjacency.
  const evalAssignment = (entries) => {
    const m = evaluateFormationMetrics(entries, { healthy: true, prospectiveArmour: true });
    const classChanges = entries.filter((e) => e.pos < 5 && e.cls !== e.hero.weapon.equipmentClass).length;
    const kept = entries.filter((e) => e.hero.groupId === 1 && e.hero.partyPosition === e.pos).length;
    // When allowOffSlot is checked, +50% additive slot damage is worth 50*1.2 = 60 talent points;
    // an off-slot swap wins whenever its extra talents strictly exceed 60 points.
    const stage2Score = allowOffSlot
      ? m.preferredCount * 60 + m.totalTalentScore
      : m.totalTalentScore;
    return { entries, m, growth: m.totalAtkGrowth, stage2Score, classChanges, kept };
  };

  const isBetterPot = (cand, best) => {
    if (!best) return true;
    if (cand.growth !== best.growth) return cand.growth > best.growth;
    if (Math.abs(cand.stage2Score - best.stage2Score) > 1e-6) {
      return cand.stage2Score > best.stage2Score;
    }
    if (cand.m.preferredCount !== best.m.preferredCount) {
      return cand.m.preferredCount > best.m.preferredCount;
    }
    if (cand.classChanges !== best.classChanges) {
      return cand.classChanges < best.classChanges;
    }
    return cand.kept > best.kept;
  };

  let best = null;
  const leaderEntry = leader ? [{ hero: leader, pos: 5, cls: leader.weapon.equipmentClass }] : [];

  if (!allowOffSlot) {
    // Check all legal preferred-slot templates so we never stack 4 archers without slots!
    const templates = LEGAL_SLOT_TEMPLATES[fighterSlots] || [];
    // Shortlist per class (top 6 by attackGrowth, tie-breaking by self-talent density & current class)
    const selfTalentWeight = (h) =>
      (h.talentList || []).reduce((s, tl) => {
        if (!tl?.bonusLevel) return s;
        const w = tl.bonusType === 2 ? 4 : tl.bonusType === 1 ? 1.2 : tl.bonusType === 4 ? 0.5 : 0.25;
        return s + H.talentAmount(tl.bonusType, tl.bonusLevel) * w;
      }, 0);
    const byClass = [null, 1, 2, 3].map((cls) =>
      cls
        ? rest
            .slice()
            .sort(
              (a, b) =>
                attackGrowth(b, cls) - attackGrowth(a, cls) ||
                selfTalentWeight(b) - selfTalentWeight(a) ||
                Number(b.weapon.equipmentClass === cls) - Number(a.weapon.equipmentClass === cls) ||
                a.id - b.id,
            )
            .slice(0, Math.min(rest.length, 6))
        : [],
    );

    let maxGrowthFound = -1;
    for (const tpl of templates) {
      // Exact branch-and-bound assignment of `fighterSlots` distinct heroes to `tpl`
      const maxPerPos = tpl.map((cls) => (byClass[cls][0] ? attackGrowth(byClass[cls][0], cls) : 0));
      const suffixMax = Array(fighterSlots + 1).fill(0);
      for (let i = fighterSlots - 1; i >= 0; i--) suffixMax[i] = suffixMax[i + 1] + maxPerPos[i];

      const chosen = [];
      const used = new Set();
      const dfs = (slotIdx, curSum) => {
        if (curSum + suffixMax[slotIdx] < maxGrowthFound) return;
        if (slotIdx === fighterSlots) {
          if (curSum < maxGrowthFound) return;
          maxGrowthFound = curSum;
          const entries = [
            ...chosen.map((c, idx) => ({ hero: c.hero, pos: idx + 1, cls: c.cls })),
            ...leaderEntry,
          ];
          const cand = evalAssignment(entries);
          if (isBetterPot(cand, best)) best = cand;
          return;
        }
        const cls = tpl[slotIdx];
        for (const h of byClass[cls]) {
          if (used.has(h.id)) continue;
          used.add(h.id);
          chosen.push({ hero: h, cls });
          dfs(slotIdx + 1, curSum + attackGrowth(h, cls));
          chosen.pop();
          used.delete(h.id);
        }
      };
      dfs(0, 0);
    }
  } else {
    // allowOffSlot = true: each fighter may take any class (maximizing atkGrowth) and sit in any slot 1..4
    const selfTalentWeight = (h) =>
      (h.talentList || []).reduce((s, tl) => {
        if (!tl?.bonusLevel) return s;
        const w = tl.bonusType === 2 ? 4 : tl.bonusType === 1 ? 1.2 : tl.bonusType === 4 ? 0.5 : 0.25;
        return s + H.talentAmount(tl.bonusType, tl.bonusLevel) * w;
      }, 0);
    const ranked = rest
      .slice()
      .sort((a, b) => maxAtkG(b) - maxAtkG(a) || selfTalentWeight(b) - selfTalentWeight(a) || a.id - b.id);
    const topPool = ranked.slice(0, Math.min(ranked.length, 9));
    let maxGrowthFound = -1;
    for (const group of combinations(topPool, fighterSlots)) {
      const gSum = group.reduce((s, h) => s + maxAtkG(h), 0);
      if (gSum < maxGrowthFound) continue;
      maxGrowthFound = gSum;
      // For each hero in group, allow all classes achieving their max attack growth
      const classChoices = group.map((h) => {
        const mx = maxAtkG(h);
        return [1, 2, 3].filter((c) => attackGrowth(h, c) === mx);
      });
      const classCombos = [];
      const genC = (idx, cur) => {
        if (idx === group.length) {
          classCombos.push(cur.slice());
          return;
        }
        for (const c of classChoices[idx]) {
          cur.push(c);
          genC(idx + 1, cur);
          cur.pop();
        }
      };
      genC(0, []);
      for (const cc of classCombos) {
        const pairs = group.map((h, i) => ({ hero: h, cls: cc[i] }));
        for (const ord of permutations(pairs)) {
          const entries = [
            ...ord.map((x, idx) => ({ hero: x.hero, pos: idx + 1, cls: x.cls })),
            ...leaderEntry,
          ];
          const cand = evalAssignment(entries);
          if (isBetterPot(cand, best)) best = cand;
        }
      }
    }
  }

  if (!best) return null;
  const diff = buildDiff(g, best.entries, best.m, { healthy: true });
  const gearStrippedHeroes = diff.slots.filter((s) => s.classChanged && s.hasGear);
  const noForgeInWorld = !Gear.maximum(g);
  const notInTown = !Gear.inTown(g);
  const equipmentLocked = Gear.equipmentLocked(g, g.selected);
  return {
    mode: "potential",
    useReserve,
    allowOffSlot,
    ...diff,
    gearStrippedHeroes,
    noForgeInWorld,
    notInTown,
    equipmentLocked,
  };
}

// Algorithm 3: Combat Trial — incremental Branch-and-Bound Top-3 ceiling search over all k! permutations
export function createCombatSearch(g, { trials = 10 } = {}) {
  const pid = g.selected;
  const active = W.crew(g)
    .filter((h) => h.groupId === 1)
    .sort((a, b) => a.partyPosition - b.partyPosition);
  const cleanTrials = Math.max(5, Math.min(30, Math.trunc(Number(trials) || 10)));
  if (active.length < 2) {
    return {
      total: 0,
      index: 0,
      done: true,
      trials: cleanTrials,
      currentCeiling: 0,
      currentEntry: null,
      top3: [],
      ensureCurrent() { return null; },
      step() {
        return { done: true, index: 0, total: 0, currentCeiling: 0, currentEntry: null, top3: [] };
      },
    };
  }

  const keyOf = (ord) => ord.map((h) => h.id).join(",");
  const currentKey = keyOf(active);
  const allPerms = permutations(active);
  const seen = new Set();
  const queue = [];
  const pushUnique = (ord, skipCurrent = true) => {
    if (!ord || ord.length !== active.length) return;
    const k = keyOf(ord);
    if (seen.has(k) || (skipCurrent && k === currentKey)) return;
    seen.add(k);
    queue.push(ord);
  };

  // Seed best non-current heuristics first so branch-and-bound cutoff rises immediately,
  // then evaluate the current formation at the end if not already placed.
  const smartNow = planSmartNow(g, { useReserve: false, allowOffSlot: false });
  if (smartNow?.slots) pushUnique(smartNow.slots.map((s) => s.hero));
  const smartOff = planSmartNow(g, { useReserve: false, allowOffSlot: true });
  if (smartOff?.slots) pushUnique(smartOff.slots.map((s) => s.hero));
  const legacyPlan = plan(g);
  if (legacyPlan?.length === active.length) pushUnique(legacyPlan);
  for (const ord of allPerms) pushUnique(ord);
  pushUnique(active, false);

  const makeHealthyTeam = (ord) =>
    ord.map((h, i) => {
      const c = {
        ...h,
        groupId: 1,
        partyPosition: i + 1,
        weapon: h.weapon ? { ...h.weapon } : h.weapon,
        armour: h.armour ? { ...h.armour } : h.armour,
        health: { ...h.health, damage: 0, bonusDamage: 0 },
      };
      delete c.health.peakDebt;
      return c;
    });

  const runTrials = (team, lvl, k, stopOnFail = true) => {
    let wins = 0;
    for (let i = 0; i < k; i++) {
      const seed = i < 10 ? 17533 + 1107 * i : 49157 + 2713 * (i - 10);
      const state = { seed };
      const rng = () => W.random(state);
      const b = B.createBattle(team, lvl, { partyId: pid, rng, fastSim: true });
      for (let j = 0; j < 180 && b.status === "active"; j++) {
        B.takeAction(b, "auto", null, rng);
      }
      if (b.status === "victory") wins++;
      else if (stopOnFail) return { ok: false, wins };
    }
    return { ok: wins === k, wins };
  };

  const findCeiling = (ord, minAllowed) => {
    const team = makeHealthyTeam(ord);
    const probeLo = Math.max(1, minAllowed);
    if (!runTrials(team, probeLo, cleanTrials, true).ok) {
      return minAllowed <= 1 ? { ceiling: 0, nextWins: runTrials(team, 1, cleanTrials, false).wins } : null;
    }
    let lo = probeLo;
    let step = Math.max(8, Math.round(lo * 0.15));
    let hi = Math.min(2000, lo + step);
    const fastK = Math.min(cleanTrials, 4);
    while (hi < 2000 && runTrials(team, hi, fastK, true).ok) {
      lo = hi;
      step *= 2;
      hi = Math.min(2000, lo + step);
    }
    if (hi === 2000 && runTrials(team, 2000, cleanTrials, true).ok) {
      return { ceiling: 2000, nextWins: cleanTrials };
    }
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      const k = hi - lo <= 6 ? cleanTrials : fastK;
      if (runTrials(team, mid, k, true).ok) lo = mid;
      else hi = mid - 1;
    }
    while (lo >= probeLo && !runTrials(team, lo, cleanTrials, true).ok) lo--;
    if (lo < probeLo) return null;
    const nextWins = lo < 2000 ? runTrials(team, lo + 1, cleanTrials, false).wins : cleanTrials;
    return { ceiling: lo, nextWins };
  };

  let index = 0;
  let currentCeiling = 0;
  let currentEntry = null;
  const top3 = [];

  const buildEntry = (ord, res) => {
    const entries = ord.map((h, i) => ({ hero: h, pos: i + 1, cls: h.weapon.equipmentClass }));
    const metrics = evaluateFormationMetrics(entries, { healthy: true });
    const k = keyOf(ord);
    return {
      key: k,
      isCurrent: k === currentKey,
      ceiling: res.ceiling,
      failedAt: res.ceiling < 2000 ? res.ceiling + 1 : null,
      nextWins: res.nextWins,
      trials: cleanTrials,
      preferredCount: metrics.preferredCount,
      metrics,
      slots: entries.map(({ hero, pos, cls }) => {
        const hm = metrics.perHero.get(hero.id);
        return {
          heroId: hero.id,
          hero,
          pos,
          targetClass: cls,
          origPos: hero.partyPosition,
          preferred: hm.preferred,
          talents: hm.talents,
          maxHp: hm.maxHp,
        };
      }),
    };
  };

  const insertTop = (entry) => {
    top3.push(entry);
    top3.sort(
      (a, b) =>
        b.ceiling - a.ceiling ||
        b.nextWins - a.nextWins ||
        b.preferredCount - a.preferredCount ||
        Number(b.isCurrent) - Number(a.isCurrent),
    );
    if (top3.length > 3) top3.length = 3;
  };

  const evaluateCurrent = () => {
    if (currentEntry) return currentEntry;
    const res = findCeiling(active, 1) || { ceiling: 0, nextWins: 0 };
    currentEntry = buildEntry(active, res);
    currentCeiling = currentEntry.ceiling;
    if (!top3.some((e) => e.isCurrent)) insertTop(currentEntry);
    return currentEntry;
  };

  return {
    partyId: pid,
    total: queue.length,
    trials: cleanTrials,
    get index() { return index; },
    get done() { return index >= queue.length; },
    get currentCeiling() { return currentCeiling; },
    get currentEntry() { return currentEntry; },
    get top3() { return top3; },
    ensureCurrent: evaluateCurrent,
    step() {
      if (index >= queue.length) {
        return { done: true, index, total: queue.length, currentCeiling, currentEntry, top3 };
      }
      const ord = queue[index];
      const isCur = keyOf(ord) === currentKey;
      if (isCur) {
        evaluateCurrent();
      } else {
        const minAllowed = top3.length < 3 ? 1 : top3[2].ceiling;
        const res = findCeiling(ord, minAllowed);
        if (res) insertTop(buildEntry(ord, res));
      }
      index++;
      return { done: index >= queue.length, index, total: queue.length, currentCeiling, currentEntry, top3 };
    },
  };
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
