import * as W from "./world.mjs";
import * as H from "./hero.mjs";
import {t, lang, esc, btn, portrait} from "./ui.mjs";

const name = h => esc(H.heroName(h, lang));
const company = (g,h) => esc(W.partyName(g.parties.find(p => p.id === h.partyId), lang));
const range = (low,high) => low === high ? String(low) : low + "–" + high;

function roster(g) {
  const town = W.siteAt(g);
  if (town?.type !== "city") return [];
  return W.garrison(g,town).sort((a,b) =>
    Number(b.partyId === g.selected) - Number(a.partyId === g.selected) ||
    Number(b.fertility > 0) - Number(a.fertility > 0));
}

const matches = (a,b) => a.sex !== b.sex && a.generation === b.generation;
const ready = (a,b) => a.fertility > 0 && b.fertility > 0 && !H.closelyRelated(a,b);
const needsDarkPair = (a,b) => !!(a && b && (!matches(a,b) || H.closelyRelated(a,b)));

const FAMILY_SORTS = ["level", "skills", "fertility", "blood"];
export function cycleFamilySort(ui) {
  const cur = FAMILY_SORTS.indexOf(ui.familySort || "level");
  ui.familySort = FAMILY_SORTS[(cur + 1) % FAMILY_SORTS.length];
}
function sortFamilyList(list, sortKey) {
  return [...list].sort((a, b) => {
    if (sortKey === "skills") {
      return trainingStats(b).total - trainingStats(a).total || b.level - a.level || a.id - b.id;
    }
    if (sortKey === "fertility") {
      return b.fertility - a.fertility || b.level - a.level || a.id - b.id;
    }
    if (sortKey === "blood") {
      return (b.demonBlood || 0) - (a.demonBlood || 0) || b.level - a.level || a.id - b.id;
    }
    return b.level - a.level || trainingStats(b).total - trainingStats(a).total || a.id - b.id;
  });
}
function sortFamilyLabel(sortKey) {
  return {
    level: t("По уровню", "By level"),
    skills: t("По сумме навыков", "By skill sum"),
    fertility: t("По плодовитости", "By fertility"),
    blood: t("По крови демона", "By demon blood"),
  }[sortKey] || t("По уровню", "By level");
}

export function resetChildOpt(ui) {
  ui.childOpt = { sex: 0, ratePoints: {}, talents: {} };
}

export function startFamily(g, ui) {
  ui.familySort = FAMILY_SORTS.includes(ui.familySort) ? ui.familySort : "level";
  ui.darkPair = false;
  const team = sortFamilyList(roster(g), ui.familySort);
  const first = team.find(a => a.fertility && team.some(b => matches(a, b) && ready(a, b))) ||
    team.find(a => team.some(b => matches(a, b))) || team[0];
  ui.parentA = first?.id;
  ui.parentB = null;
  resetChildOpt(ui);
}

export function familyOverridesSummary(g, ui, plan, a = null, b = null) {
  const opt = ui.childOpt || { sex: 0, ratePoints: {}, talents: {} };
  const dc = W.DARK_COSTS;
  let souls = 0;
  let blood = 0;
  let ratePtsUsed = 0;
  const darkPair = !!(ui.darkPair && needsDarkPair(a, b));
  if (darkPair) {
    souls += dc.childDarkPair.souls;
    blood += dc.childDarkPair.blood;
  }
  const overrides = { sex: 0, ratePoints: {}, talents: {} };
  if (opt.sex === 1 || opt.sex === 2) {
    overrides.sex = opt.sex;
    souls += dc.childSex.souls;
    blood += dc.childSex.blood;
  }
  const capacity = plan.rates.reduce((sum, r) => sum + Math.max(0, 10 - r.range[0]), 0);
  const maxBonus = Math.min(plan.points, capacity);
  for (const r of plan.rates) {
    const k = r.key + ":" + r.rate;
    const req = Math.max(0, Math.trunc(opt.ratePoints?.[k] || 0));
    if (!req) continue;
    const room = Math.max(0, 10 - r.range[0]);
    const allow = Math.min(req, room, Math.max(0, maxBonus - ratePtsUsed));
    if (allow > 0) {
      overrides.ratePoints[k] = allow;
      ratePtsUsed += allow;
      souls += allow * dc.childRate.souls;
      blood += allow * dc.childRate.blood;
    }
  }
  for (const row of plan.talents) {
    if (row.choices.length !== 2) continue;
    const same = talentOption(row.choices[0]) === talentOption(row.choices[1]);
    if (same) continue;
    const pick = opt.talents?.[row.slot];
    if (pick === 0 || pick === 1) {
      overrides.talents[row.slot] = pick;
      souls += dc.childTalent.souls;
      blood += dc.childTalent.blood;
    }
  }
  return {
    souls,
    blood: Math.min(100, blood),
    darkPair,
    ratePtsUsed,
    maxBonus,
    overrides,
    anyCustom: !!(overrides.sex || ratePtsUsed || Object.keys(overrides.talents).length),
  };
}

export function familySelection(g,ui) {
  const sortKey = FAMILY_SORTS.includes(ui.familySort) ? ui.familySort : "level";
  const team = sortFamilyList(roster(g), sortKey);
  const a = team.find(h => h.id === ui.parentA);
  const rawPartners = !a ? [] : ui.darkPair
    ? team.filter(h => h.id !== a.id)
    : team.filter(h => matches(a,h));
  const partners = sortFamilyList(rawPartners, sortKey);
  return {team, partners, a, b: partners.find(h => h.id === ui.parentB)};
}

export function trainingStats(h) {
  const score = key => h[key].expingPlus + h[key].expingMinus;
  const sum = keys => keys.reduce((n, k) => n + score(k), 0);
  return {
    total: sum(H.SKILLS), main: score(H.ATTACK_SKILLS[h.weapon.equipmentClass]),
    attack: sum(H.ATTACK_SKILLS.slice(1)), defence: sum(H.DEFENCE_SKILLS.slice(1)),
  };
}

export function trainingRanking(g, ui) {
  const sort = ui.trainingSort || "total";
  const headers = [
    ["total", t("Всего", "Total")], ["main", t("Осн. атака", "Main attack")],
    ["attack", t("Все атаки", "All attacks")], ["defence", t("Вся защита", "All defences")],
  ];
  const rows = g.heroes.map(h => ({h, ...trainingStats(h)}))
    .sort((a,b) => b[sort] - a[sort] || b.total - a.total || a.h.id - b.h.id);
  return `<p>${t("Сумма очков за успех и неудачу. Основная атака зависит от оружия. В общий итог входят выносливость и лидерство.",
    "Success and failure points combined. Equipped weapons determine the main attack. Totals include health and leadership.")}</p>
    <div class="k-table-wrap"><table class="k-table training-table"><thead><tr><th>${t("Герой", "Hero")}</th>
    ${headers.map(([key,label]) => '<th>' + btn("sortTraining:" + key, label + (key === sort ? " ↓" : ""), "", key === sort ? "primary" : "soft") + '</th>').join("")}
    </tr></thead><tbody>${rows.map(r => '<tr><td class="col-name"><div class="training-hero">' + portrait(r.h) + '<span><b>' + name(r.h) + '</b><small> · ' + company(g,r.h) + '</small></span></div></td>' +
      headers.map(([key]) => '<td class="num">' + r[key] + '</td>').join("") + '</tr>').join("")}</tbody></table></div>`;
}

function column(g, list, selected, first, ui) {
  const side = first ? "parentB" : "parentA";
  const sortKey = FAMILY_SORTS.includes(ui.familySort) ? ui.familySort : "level";
  const showSouls = !!(g.magicUnlocked || (g.souls || 0) > 0);
  const dc = W.DARK_COSTS;
  const heading = first ? t("Второй родитель","Second parent") : t("Все герои города","All heroes in town");
  const headAct = first
    ? (showSouls
      ? `<button type="button" class="soft fam-head-btn fam-dark-btn" data-act="familyDarkPair" aria-pressed="${!!ui.darkPair}" title="${esc(t("Снять ограничения пола, родства и поколения (+" + dc.childDarkPair.souls + " Душ, +" + dc.childDarkPair.blood + "% крови)", "Lift sex, kinship, and generation limits (+" + dc.childDarkPair.souls + " Souls, +" + dc.childDarkPair.blood + "% blood)"))}">${t("Использовать души", "Use Souls")}</button>`
      : "")
    : `<button type="button" class="soft fam-head-btn" data-act="familySort" title="${esc(t("Переключить сортировку списков", "Switch list sorting"))}">⇅ ${sortFamilyLabel(sortKey)}</button>`;
  const caption = first
    ? (ui.darkPair
      ? t("Все герои · без ограничений (+" + dc.childDarkPair.souls + " Душ, +" + dc.childDarkPair.blood + "% крови для запрещённых пар)", "All heroes · unrestricted (+" + dc.childDarkPair.souls + " Souls, +" + dc.childDarkPair.blood + "% blood for forbidden pairs)")
      : (first.sex === 1 ? t("Женщины","Women") : t("Мужчины","Men")) + t(" · поколение "," · generation ") + first.generation)
    : t("Выберите первого родителя","Choose the first parent");
  const rows = list.map(h => {
    const kin = first && !ui.darkPair && H.closelyRelated(first,h);
    const ritual = first && ui.darkPair && needsDarkPair(first,h);
    const chosen = selected === h;
    const sex = h.sex === 1 ? t("Мужчина","Male") : t("Женщина","Female");
    const metric = sortKey === "skills"
      ? `<b title="${esc(t("Сумма обучения навыков", "Training sum"))}">${t("нав. ","sk. ")}${trainingStats(h).total}</b>`
      : sortKey === "blood"
        ? `<b class="${(h.demonBlood || 0) > 0 ? "fam-row-blood" : ""}">${t("кровь ","blood ")}${h.demonBlood || 0}%</b>`
        : `<b>${t("ур. ","Lv. ")}${h.level}</b>`;
    return `<button type="button" data-act="${side}:${h.id}" class="parent-row" aria-pressed="${chosen}" ${kin ? "disabled" : ""}>
      ${portrait(h)}
      <strong title="${name(h)} · ${company(g,h)} · ${t("пок. ","gen. ")}${h.generation}"><i aria-label="${sex}">${h.sex === 1 ? "♂" : "♀"}</i> ${name(h)} <small>· ${company(g,h)} · ${t("пок. ","gen. ")}${h.generation}</small></strong>
      ${metric}
      <span class="parent-points ${kin || !h.fertility ? "low" : ""}">${kin ? t("Родство","Related") : (ritual ? `<em class="fam-ritual-tag">${t("Души","Souls")}</em> ` : "") + t("Плодовитость","Fertility") + "<b>"+h.fertility+"</b>"}</span>
    </button>`;
  }).join("");
  return `<section><h3><span class="fam-head-title">${heading}: <b>${list.length}</b></span>${headAct}</h3><p>${caption}</p>
    <div class="parent-list">${rows || '<p>'+t("В городе нет подходящего героя. Выберите другого родителя или приведите ещё один отряд.","No match here. Choose another parent or bring another company to town.")+'</p>'}</div></section>`;
}

function pointsLabel(n,random = false) {
  if (lang === "en") return "+" + n + (random ? " random" : "") + (n === 1 ? " point" : " points");
  const form = n % 100 >= 11 && n % 100 <= 14 ? 2 :
    n % 10 === 1 ? 0 : [2,3,4].includes(n % 10) ? 1 : 2;
  return "+" + n + (random ? [" случайное очко"," случайных очка"," случайных очков"] : [" очко"," очка"," очков"])[form];
}

function trainingTable(rows) {
  return `<table><thead><tr><th>${t("Навык", "Skill")}</th><th>${t("Успех", "Success")}</th><th>${t("Неудача", "Failure")}</th></tr></thead>
    <tbody>${rows.join("")}</tbody></table>`;
}

function parentDetails(h, hint) {
  const rows = H.SKILLS.map(key =>
    `<tr><th scope="row">${H.label(key, lang)}</th><td>${h[key].expingPlus}</td><td>${h[key].expingMinus}</td></tr>`);
  const attrs = H.ATTRIBUTES.map(key =>
    `<span>${H.label(key, lang)}<strong>${h[key]}</strong></span>`).join("");
  return `<div class="heir-sheet heir-columns">
    <section class="heir-training">
      <header><h3>${t("Обучение навыков", "Skill training")}</h3><span>${t("Сумма", "Total")} ${trainingStats(h).total}</span></header>
      ${trainingTable(rows)}
    </section>
    <section><h3>${name(h)}</h3><div class="heir-attrs">${attrs}</div><p role="status">${hint}</p></section>
  </div>`;
}

function training(g, plan, summary, showControls, a, b) {
  const dc = W.DARK_COSTS;
  const soulsAvail = g.souls || 0;
  const remPts = Math.max(0, summary.maxBonus - summary.ratePtsUsed);
  const shortName = (h) => esc((H.heroName(h, lang) || "").split(" ")[0] || H.heroName(h, lang));
  const sumA = a ? trainingStats(a).total : 0;
  const sumB = b ? trainingStats(b).total : 0;
  const maxRatesTotal = plan.rates.length * 10;
  const childMin = Math.min(
    maxRatesTotal,
    plan.rates.reduce((n, r) => n + r.range[0], 0) + plan.points,
  );
  const childMax = Math.min(
    maxRatesTotal,
    plan.rates.reduce((n, r) => n + r.range[1], 0) + plan.points,
  );
  const parentSums = a && b
    ? `<div class="fam-parents-sum"><span>${t("Сумма навыков родителей:", "Parents' skill sum:")}</span><b>${a.sex === 1 ? "♂" : "♀"} ${shortName(a)} <em>${sumA}</em></b><b>${b.sex === 1 ? "♂" : "♀"} ${shortName(b)} <em>${sumB}</em></b><strong class="fam-child-sum" title="${t("Итоговая сумма навыков ребёнка с учётом бонусных очков", "Child's resulting skill sum including bonus points")}">(${range(childMin, childMax)})</strong></div>`
    : "";
  const rows = H.SKILLS.map(key => {
    const cells = plan.rates.filter(r => r.key === key).map(r => {
      const k = r.key + ":" + r.rate;
      const placed = summary.overrides.ratePoints[k] || 0;
      const room = Math.max(0, 10 - r.range[0]);
      const canAdd = showControls && remPts > 0 && placed < room && soulsAvail >= summary.souls + dc.childRate.souls;
      const lo = Math.min(10, r.range[0] + placed);
      const hi = Math.min(10, r.range[1] + placed);
      const rngText = placed > 0
        ? `<span class="fam-range-mod">${range(lo, hi)}</span>`
        : range(...r.range);
      return "<td><span class=\"fam-rate-cell\">" + rngText +
        (showControls && summary.maxBonus > 0
          ? `<span class="fam-mini-step"><button type="button" class="tiny-btn" data-act="childRate:${k}:-1" ${placed <= 0 ? "disabled" : ""}>−</button><b class="${placed > 0 ? "on" : ""}">+${placed}</b><button type="button" class="tiny-btn" data-act="childRate:${k}:1" ${!canAdd ? "disabled" : ""}>+</button></span>`
          : "") +
        "</span></td>";
    }).join("");
    return '<tr><th scope="row">' + H.label(key, lang) + "</th>" + cells + "</tr>";
  });
  return `<section class="heir-training">
    <header><h3>${t("Обучение навыков", "Skill training")}</h3>
      <span>${summary.ratePtsUsed > 0
        ? t("Вручную +", "Manual +") + summary.ratePtsUsed + " · " + pointsLabel(remPts, true)
        : pointsLabel(summary.maxBonus, true)} ${t("(макс. 10)", "(cap 10)")}</span>
    </header>
    ${parentSums}
    ${showControls && summary.maxBonus > 0
      ? `<small class="fam-sub">${t("Каждое вручную вложенное очко: " + dc.childRate.souls + " Душ, +" + dc.childRate.blood + "% крови демонов. Если бросок упирается в потолок 10, «сдача» свободно уходит в другие навыки и не пропадает.", "Each manually placed point: " + dc.childRate.souls + " Souls, +" + dc.childRate.blood + "% demon blood. If a roll hits the cap of 10, leftover points redistribute freely to other skills without loss.")}</small>`
      : ""}
    ${trainingTable(rows)}
  </section>`;
}

export function randomTalents() {
  const ranks = H.RARITY_CHANCES.map((chance,i) => (i+1)+" · "+chance+"%").join("　");
  const groups = Array.from({length:6}, (_,i) => {
    const talentType = i + 1;
    const label = (firstCondition,bonusType,secondCondition=0) =>
      H.talentText({talentType,firstCondition,bonusType,secondCondition,bonusLevel:1},lang).split(" · ");
    const conditions = Array.from({length:talentType <= 2 ? 4 : 3}, (_,n) => label(n+1,1)[0]);
    const effects = (talentType === 2 ? [[1],[2]] : [[1],[2],[3,1],[3,2],[3,3],[4]])
      .map(args => label(1,...args)[1]);
    return '<li><strong>'+conditions.map(esc).join(" / ")+'</strong><br>'+effects.map(esc).join(" · ")+'</li>';
  });
  return `<details><summary>${t("Какие таланты могут выпасть?","What can a random talent grant?")}</summary>
    <p>${t("Для каждой пустой ячейки игра выбирает одно условие и один бонус из той же группы. Здесь показан эффект за один ранг.",
      "For each empty slot, one condition and one effect are drawn from the same group. Values below are per rank.")}</p>
    <ul>${groups.join("")}</ul>
    <p>${t("Шанс по рангам","Chance by rank")}<br>${ranks}</p></details>`;
}

function talentOption(talent) {
  const {talentType, firstCondition:n, secondCondition, bonusType, bonusLevel:rank} = talent;
  const weapon = H.weaponName(n,lang).toLowerCase();
  const armour = t(["","латах","коже","робе"],["","plate","leather","robes"])[n];
  const condition = t(
    ["","Позиция "+n,"Атака по поз. "+n,"У соседа "+weapon,"Сосед в "+armour,"Оружие — "+weapon,"В "+armour],
    ["","Position "+n,"Target in pos. "+n,"Ally with "+weapon,"Ally in "+armour,"With "+weapon,"In "+armour]
  )[talentType];
  const against = t(["атак","меча","лука","магии"],["attacks","melee","ranged","magic"])[secondCondition || 0];
  const effect = t(["","урон","попадание","защ. от "+against,"здоровье"],
    ["","damage","hit chance","def. vs "+against,"health"])[bonusType];
  const pct = level => "+" + H.talentAmount(bonusType,level) + "%";
  const gain = rank < 5 ? " → " + pct(rank + 1) : t(" (макс.)"," (max)");
  return esc(condition)+" · "+esc(effect)+' <b>'+pct(rank)+gain+'</b>';
}

function talentRows(g, plan, summary, showControls) {
  const dc = W.DARK_COSTS;
  const soulsAvail = g.souls || 0;
  const inherited = plan.talents.filter(row => row.choices.length);
  const rows = inherited.map(({ slot, level, choices }) => {
    const labels = choices.map(talentOption);
    const unique = [...new Set(labels)];
    if (showControls && choices.length === 2 && unique.length === 2) {
      const picked = summary.overrides.talents[slot];
      const canPay = picked !== undefined || soulsAvail >= summary.souls + dc.childTalent.souls;
      return `<tr><th scope="row">${t("Ур. ", "Lv. ")}${level}</th><td>
        <div class="fam-tal-pick">
          <button type="button" class="fam-tal-opt" data-act="childTalent:${slot}:-1" aria-pressed="${picked === undefined}">${t("Случайно (0)", "Random (0)")}</button>
          <button type="button" class="fam-tal-opt" data-act="childTalent:${slot}:0" aria-pressed="${picked === 0}" ${!canPay && picked !== 0 ? "disabled" : ""}>${labels[0]}</button>
          <button type="button" class="fam-tal-opt" data-act="childTalent:${slot}:1" aria-pressed="${picked === 1}" ${!canPay && picked !== 1 ? "disabled" : ""}>${labels[1]}</button>
        </div></td></tr>`;
    }
    return '<tr><th scope="row">' + t("Ур. ", "Lv. ") + level + "</th><td>" +
      unique.join(" <em>" + t("или", "or") + "</em> ") + "</td></tr>";
  }).join("");
  const firstEmpty = plan.talents.find(row => !row.choices.length);
  let next = "";
  if (!rows) next = t("Нет наследуемых талантов. Случайные — на ур. 1, 5 и далее каждые 5 уровней.",
    "No inherited talents. Random talents at levels 1, 5 and every 5 levels after that.");
  else if (firstEmpty) next = firstEmpty.level < inherited.at(-1).level
    ? t("На остальных уровнях талантов — случайный выбор.", "Other talent slots roll randomly.")
    : t("Дальше — случайные таланты каждые 5 ур.", "Then a random talent every 5 levels.");
  return `<section class="heir-talents">
    <h3>${t("Наследуемые таланты", "Inherited talents")}</h3>
    ${rows ? "<p>" + t("Действуют с ур. 0. На указанном уровне получают +1 ранг.", "Active from level 0. Gain one rank at the listed level.") +
      (showControls ? " " + t("Выбор конкретного таланта: " + dc.childTalent.souls + " Душ, +" + dc.childTalent.blood + "% крови.", "Fixing a talent: " + dc.childTalent.souls + " Souls, +" + dc.childTalent.blood + "% blood.") : "") +
      "</p><table><tbody>" + rows + "</tbody></table>" : ""}
    ${next ? "<p>" + next + "</p>" : ""}
  </section>`;
}

function heir(g, a, b, ui) {
  const plan = H.inheritance(a, b);
  const summary = familyOverridesSummary(g, ui, plan, a, b);
  const reason = H.familyStatus(a, b, W.party(g), W.siteAt(g), g.parties, summary.darkPair);
  const surname = esc(H.heroName({ name: "", surname: a.surname }, lang));
  const attrs = plan.attributes.map(({ key, range: bounds }) =>
    "<span>" + H.label(key, lang) + "<strong>" + range(...bounds) + "</strong></span>").join("");
  const [baseMin, baseMax] = plan.demonBlood || [0, 0];
  const hasParentBlood = baseMax > 0;
  const finalMin = Math.min(100, baseMin + summary.blood);
  const finalMax = Math.min(100, baseMax + summary.blood);
  const showControls = !!(g.magicUnlocked || (g.souls || 0) > 0 || hasParentBlood);
  const soulsAvail = g.souls || 0;
  const enoughSouls = soulsAvail >= summary.souls;
  const dc = W.DARK_COSTS;
  const sexMark = summary.overrides.sex === 1 ? "♂" : summary.overrides.sex === 2 ? "♀" : "?";
  const unknown = summary.overrides.sex === 1 ? t("Мужчина", "Male") : summary.overrides.sex === 2 ? t("Женщина", "Female") : t("Пол неизвестен", "Sex unknown");
  const canPaySex = summary.overrides.sex > 0 || soulsAvail >= summary.souls + dc.childSex.souls;
  const bloodText = !hasParentBlood
    ? `<b class="${summary.blood >= 100 ? "mh-full" : ""}">${summary.blood}%</b>`
    : `<b class="${finalMax >= 100 ? "mh-full" : ""}">${summary.blood}%</b> <small class="fam-blood-base">(+ ${t("база", "base")} ${range(baseMin, baseMax)}%${summary.blood > 0 ? " → " + range(finalMin, finalMax) + "%" : ""})</small>`;
  const soulBar = showControls
    ? `<div class="fam-soul-bar">
        <div class="fam-sex-group">
          <span>${t("Пол наследника:", "Heir sex:")}</span>
          <button type="button" class="tiny-btn" data-act="childSex:0" aria-pressed="${summary.overrides.sex === 0}">${t("Случайно (0)", "Random (0)")}</button>
          <button type="button" class="tiny-btn" data-act="childSex:1" aria-pressed="${summary.overrides.sex === 1}" ${!canPaySex && summary.overrides.sex !== 1 ? "disabled" : ""}>♂ ${t("Мужчина", "Male")} (${dc.childSex.souls})</button>
          <button type="button" class="tiny-btn" data-act="childSex:2" aria-pressed="${summary.overrides.sex === 2}" ${!canPaySex && summary.overrides.sex !== 2 ? "disabled" : ""}>♀ ${t("Женщина", "Female")} (${dc.childSex.souls})</button>
        </div>
        <div class="fam-soul-totals">
          <span>${t("Души:", "Souls:")} <b class="${enoughSouls ? "" : "low"}">${summary.souls} / ${soulsAvail}</b></span>
          <span>${t("Кровь демонов ребёнка:", "Child demon blood:")} ${bloodText}</span>
          ${summary.anyCustom ? btn("childReset", t("Сбросить выбор", "Reset"), "undo", "tiny-btn") : ""}
        </div>
      </div>`
    : "";
  return `<article class="heir-sheet">
    <div class="heir-summary">
      <span class="heir-unknown" role="img" title="${unknown}" aria-label="${unknown}">${sexMark}</span>
      <div class="heir-id"><h3>${t("Наследник", "Heir")} · ${surname}</h3>
        <p>${company(g, a)} · ${t("пок. ", "gen. ")}${Math.max(a.generation, b.generation) + 1} · ${t("ур. 0", "Lv. 0")}</p></div>
      <div class="heir-stats">
        <div class="heir-attrs">${attrs}</div>
        <div class="heir-cost"><b>${t("К обучению", "Training bonus")} ${pointsLabel(summary.maxBonus)}</b> · ${t("12 ч без усталости, −1 к плодовитости у каждого", "12 h, no fatigue, −1 fertility each")}</div>
      </div>
      ${btn("makeChild", t("Завести наследника", "Welcome an heir"), "family", "primary", reason || !enoughSouls ? "disabled" : "")}
    </div>
    ${soulBar}
    ${reason ? '<p class="low">' + H.label(reason, lang) + "</p>" : ""}
    <div class="heir-columns">${training(g, plan, summary, showControls, a, b)}${talentRows(g, plan, summary, showControls)}</div>
  </article>`;
}

export function familyDialog(g, ui) {
  const { team, partners, a, b } = familySelection(g, ui);
  const ranking = btn("passiveRank", t("Рейтинг обучения", "Training ranking"), "star", "soft full family-rank");
  if (!a) return "<p>" + H.label("familyTown", lang) + "</p>" + ranking;
  const available = b || (ui.darkPair
    ? a.fertility > 0 && partners.some(h => h.fertility > 0)
    : team.some(x => x.fertility && team.some(y => matches(x, y) && ready(x, y))));
  const hint = !available ? t("В городе пока нет подходящей пары. Нужны мужчина и женщина одного поколения без близкого родства, у обоих хотя бы по 1 очку плодовитости.",
    "No eligible pair in town yet. Choose an unrelated man and woman of the same generation with at least 1 fertility each.")
    : !a.fertility ? H.label("fertility", lang)
    : !(ui.darkPair ? partners.some(h => h.fertility > 0) : partners.some(h => ready(a, h)))
      ? t("Для этого героя нет доступной пары. Выберите другого первого родителя.", "No eligible match for this hero. Choose another first parent.")
    : t("Выберите второго родителя, чтобы увидеть прогноз наследника.", "Choose the second parent to preview the heir.");
  return `<div class="family-room">
    <div class="parent-columns">${column(g, team, a, null, ui)}${column(g, partners, b, a, ui)}</div>
    <div class="family-result">${b ? heir(g, a, b, ui) : parentDetails(a, hint)}</div>
    ${ranking}
  </div>`;
}
