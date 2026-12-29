import {
  t,
  lang,
  esc,
  btn,
  ib,
  icon,
  options,
  portrait,
  meter,
  labelLine,
} from "./ui.mjs";
import {unitMarks} from "./battle-marks.mjs";
import * as T from "./tactics.mjs";
import * as H from "./hero.mjs";
import * as W from "./world.mjs";
import { loadout } from "./forge.mjs";
import * as B from "./combat.mjs";
import {
  role,
  hr,
} from "./views.mjs";
const nm = (h) => esc(H.heroName(h, lang));
const roleIcon = (h) =>
  ["shield", "sword", "bow", "wand"][h.weapon.equipmentClass] || "shield";
export const chosenHero = (g, ui) =>
  W.crew(g).find((h) => h.id === ui.heroId) || W.crew(g)[0];
const profiles = [[],[1],[1,2],[2,3],[3]];
function profile(pos) {
  return pos===5 ? t("Лидер","Leader") : profiles[pos].map(n=>n===3?t("Магия","Magic"):H.weaponName(n,lang)).join(" / ");
}
function talentState(g, h, a) {
  const live = h.groupId === 1 && h.health.damage < H.baseHp(h);
  if (!live) {
    return {
      state: "off",
      hint: t("Неактивен (герой не в боевом строю)", "Inactive (hero not in active line)"),
    };
  }
  if (a.talentType === 2) {
    return {
      state: "cond",
      hint: t(
        "Условный в бою · срабатывает при атаке по позиции " + a.firstCondition,
        "Combat condition · triggers when attacking position " + a.firstCondition,
      ),
    };
  }
  const team = W.crew(g).map((q) => ({
    ...q,
    currentHp: q.health.damage < H.baseHp(q) ? 1 : 0,
  }));
  const match = H.compatibleTalent({ ...a, secondCondition: 0 }, h, team, null);
  return match
    ? {
        state: "on",
        hint: t("Постоянно активен в этом строю", "Always active in this formation"),
      }
    : {
        state: "off",
        hint: t(
          "Неактивен (не выполнено условие строя или снаряжения)",
          "Inactive (formation or gear condition not met)",
        ),
      };
}
function talentLamp(st) {
  const cls = st.state === "on" ? "on" : st.state === "cond" ? "conditional" : "";
  return (
    '<i class="talent-lamp ' +
    cls +
    '" title="' +
    esc(st.hint) +
    '" aria-label="' +
    esc(st.hint) +
    '"></i>'
  );
}
export function formationSlots(g, ui) {
  const team = W.crew(g);
  return (
    '<div class="formation">' +
    [4, 0, 1, 2, 3]
      .map((i) => {
        const h = team.find(
          (h) => h.groupId === 1 && h.partyPosition === i + 1,
        );
        const good = h && i<4 && profiles[i+1].includes(h.weapon.equipmentClass);
        const wrong = h && i<4 && !good;
        const hint = profile(i+1) + (good ? t(" · Родная позиция даёт +50% базового урона"," · Preferred slot adds 50% base damage") : "");
        return (
          '<button title="'+hint+'" class="fighter ' + (wrong ? "off-role " : good ? "on-role " : "") +
          (h && chosenHero(g, ui)?.id === h.id ? "chosen" : "") +
          '" data-act="' +
          (h ? "hero:" + h.id : "openRoster") +
          '" data-slot="' +
          (i + 1) +
          '" data-hero="' +
          (h?.id || "") +
          '"><strong>' +
          (i === 4
            ? t("⚑ Лидер", "⚑ Leader")
            : (i+1)+" · "+ profiles[i+1].map(w=>icon(["","sword","bow","wand"][w],16)).join("") +
              (good ? '<i class="role-dot"></i>' : "")) +
          '</strong><div class="fighter-art">' +
          (h ? portrait(h) : icon("plus", 30)) +
          '<span class="slot-num">' +
          (h ? t("ур. ", "Lv. ") + h.level : "—") +
          "</span>" +
          (h
            ? '<span class="role-icon">' + icon(roleIcon(h), 18) + "</span>"
            : "") +
          "</div><b>" +
          esc(h ? H.heroName(h, lang).split(" ")[0] : t("Свободно", "Empty")) +
          "</b><small>" +
          (i === 4
            ? t("Командир", "Leader")
            : h
              ? wrong ? t("⚠ Поз. ","⚠ Slot ") + h.weapon.equipmentClass + "–" + (h.weapon.equipmentClass+1) : role(h)
              : t("В строй", "Assign")) +
          "</small>" +
          (h ? T.bar(g, h) : "") +
          "</button>"
        );
      })
      .join("") +
    "</div>" +
    T.counsel(g)
  );
}
export function heroesView(g, ui) {
  const p = W.party(g),
    team = W.crew(g),
    h = chosenHero(g, ui),
    en = W.enemyAt(g);
  const slotOrder = (q) => (q.partyPosition === 5 ? 0 : q.partyPosition);
  return (
    '<div class="heroes-backdrop"><div class="heroes-scrim" data-act="closeHeroes" aria-hidden="true"></div>' +
    '<section class="heroes-window view-heroes" role="dialog" aria-label="' +
    t("Герои отряда", "Company heroes") +
    '"><div class="dialog-head"><h2>' +
    esc(W.partyName(p, lang)) +
    t(" · ур. ", " · Lv. ") +
    T.level(g, p) +
    '</h2><div class="heroes-head-actions">' +
    (en
      ? btn("prepare", t("К бою", "Prepare for battle"), "swords", "primary")
      : "") +
    ib("closeHeroes", t("Закрыть", "Close"), "cross") +
    '</div></div><div class="heroes-body"><section class="panel"><div class="section-title"><h2>' +
    t("Боевой строй", "Battle formation") +
    '</h2><span class="quiet">' +
    team.filter((q) => q.groupId === 1).length +
    " / 5</span></div>" +
    (W.isTournamentLockedParty(g, p.id)
      ? '<p class="tr-lock-banner">🏆 ' +
        t(
          "Отряд участвует в Королевском турнире: состав активной пятёрки зафиксирован до вылета или финала (порядок 1–5, классы и снаряжение менять можно).",
          "This company is in the Royal Tournament: active lineup is locked until eliminated or finished (slot order 1–5, classes, and gear may still change).",
        ) +
        "</p>"
      : "") +
    formationSlots(g, ui) +
    '</section><div class="roster-grid"><section class="panel"><div class="section-title"><h2>' +
    t("Состав", "Roster") +
    '</h2><span class="quiet">' +
    team.length +
    '</span></div><div class="roster-list">' +
    [1, 0]
      .map((group) => {
        const list = team.filter((q) => Number(q.groupId === 1) === group);
        if (!list.length) return "";
        if (group) list.sort((a, b) => slotOrder(a) - slotOrder(b));
        const rows = list
          .map(
            (q) =>
              '<button data-act="hero:' +
              q.id +
              '" data-hero="' +
              q.id +
              '" data-slot="' +
              (q.groupId === 1 ? q.partyPosition : 0) +
              '" class="roster-row ' +
              (q === h ? "selected" : "") +
              '">' +
              portrait(q) +
              "<span><b>" +
              nm(q) +
              "</b><small>" +
              role(q) +
              " · " +
              t("ур. ", "Lv. ") +
              q.level +
              "</small>" +
              T.bar(g, q) +
              "</span><i>" +
              (q.groupId === 1
                ? q.partyPosition === 5
                  ? t("⚑ Лидер", "⚑ Leader")
                  : "#" + q.partyPosition
                : t("Резерв", "Reserve")) +
              "</i></button>",
          )
          .join("");
        return group
          ? rows
          : '<details class="reserve-list" ' +
              (ui.reserveOpen || h?.groupId !== 1 ? "open" : "") +
              "><summary>" +
              t("Резерв", "Reserve") +
              " · " +
              list.length +
              "</summary><p>" +
              t(
                "Идут со всеми, помогают собирать и нести груз. Перетащите героя в строй для замены.",
                "They travel together, gather and carry supplies. Drag a hero into the formation to swap.",
              ) +
              "</p>" +
              rows +
              "</details>";
      })
      .join("") +
    "</div></section>" +
    heroDetail(g, h, ui) +
    "</div></div></section></div>"
  );
}
function learning(skill) {
  const rate = (skill.expingPlus+skill.expingMinus)/2;
  const hint = t("Средний опыт за попытку при равных шансах успеха и неудачи","Average XP per attempt at equal odds") + " · "+rate;
  return rate < 6 ? "" : '<span class="learning" title="'+hint+'">'+(rate>=8?"▲▲":"▲")+'</span>';
}
function heroDetail(g, h, ui) {
  if (!h) return "";
  const [health, hp] = T.healthPair(g, h);
  const severe = h.health.damage >= H.baseHp(h);
  const sections = ui?.heroSections || {};
  const openAttr = (key, fallback = false) =>
    (sections[key] ?? fallback) ? " open" : "";
  const talentCount = h.talentList.filter(Boolean).length;
  const talentRows = h.talentList
    .map((a, i) => {
      if (!a) return "";
      const unlockLv = i === 1 ? 1 : (i - 1) * 5;
      const st = talentState(g, h, a);
      const canReroll = a.bonusLevel >= 2;
      const tip = canReroll
        ? t(
            "Сотрёт старый талант, сгенерировав новый, но на 1 тир ниже",
            "Erases the old talent and rolls a new one, 1 tier lower",
          )
        : t(
            "Для сброса нужен тир 2 или выше",
            "Requires tier 2 or higher to reroll",
          );
      return (
        '<tr class="t-' +
        st.state +
        '">' +
        '<td class="t-lv">' +
        unlockLv +
        "</td>" +
        '<td class="t-desc" title="' +
        esc(st.hint) +
        '">' +
        talentLamp(st) +
        esc(H.talentText(a, lang)) +
        "</td>" +
        '<td class="t-tier-cell"><span class="t-tier' +
        (a.bonusLevel >= 5 ? " t-max" : "") +
        '">(' +
        t("т", "T") +
        a.bonusLevel +
        ")</span></td>" +
        '<td class="t-act">' +
        btn(
          "askReroll:" + i,
          t("Сменить", "Reroll"),
          "undo",
          "tiny-btn",
          (canReroll ? "" : "disabled ") + 'title="' + esc(tip) + '"',
        ) +
        "</td></tr>"
      );
    })
    .filter(Boolean)
    .join("");
  const talents = talentRows
    ? '<div class="talent-table-wrap"><table class="talent-table"><thead><tr>' +
      '<th class="t-lv">' +
      t("Ур.", "Lv.") +
      "</th><th>" +
      t("Талант", "Talent") +
      '</th><th class="t-tier-cell">' +
      t("Тир", "Tier") +
      '</th><th class="t-act">' +
      t("Сброс", "Reset") +
      "</th></tr></thead><tbody>" +
      talentRows +
      "</tbody></table></div>"
    : "";
  const fam = H.relatives(h, g.heroes);
  const list = (a) => (a.length ? a.map(nm).join(", ") : "—");
  return (
    '<section class="panel hero-detail"><div class="hero-heading">' +
    portrait(h) +
    '<div><span class="eyebrow">' +
    role(h) +
    " · " +
    t("ур. ", "Lv. ") +
    h.level +
    "</span><h2>" +
    nm(h) +
    "</h2><p>" +
    t("Поколение ", "Generation ") +
    h.generation +
    ((h.demonBlood || 0) > 0
      ? ' · <span class="mh-badge' +
        ((h.demonBlood || 0) >= 100 ? " full" : "") +
        '">' +
        ((h.demonBlood || 0) >= 100
          ? t("Монстро-человек (100%)", "Monster-Human (100%)")
          : t("Кровь демонов ", "Demon blood ") + h.demonBlood + "%") +
        "</span>"
      : "") +
    "</p></div>" +
    ib("rename", t("Переименовать героя", "Rename hero"), "pencil", "hero-rename-btn") +
    '</div><div class="char-meter">' +
    labelLine(t("Здоровье", "Health"), health + " / " + hp) +
    meter(health, hp, "health") +
    T.woundBar([h]) +
    "</div>" +
    (severe
      ? '<p class="reason">' +
        t(
          "Отдых сначала снимает красную шкалу ранений, затем возвращает здоровье и бонусные HP.",
          "Rest clears red wounds first, then restores health and bonus HP.",
        ) +
        "</p>"
      : "") +
    '<div class="char-meter">' +
    labelLine(t("Опыт", "Experience"), h.currentExp + " / " + H.xpForLevel(h)) +
    meter(h.currentExp, H.xpForLevel(h)) +
    '</div><div class="attribs">' +
    T.attributes(h) +
    "</div>" +
    '<details data-section="gear"' + openAttr("gear", true) + "><summary>" +
    t("Снаряжение", "Equipment") +
    "</summary>" +
    loadout(g,h) +
    "</details>" +
    '<details data-section="skills"' + openAttr("skills", false) + "><summary>" +
    t("Боевые навыки и прокачка", "Combat skills & growth") +
    " (" +
    H.SKILLS.reduce((n, k) => n + (h[k]?.expingPlus || 0) + (h[k]?.expingMinus || 0), 0) +
    ")" +
    "</summary>" +
    H.SKILLS.map(
      (k) =>
        '<div class="skill-line"><div>' +
        H.label(k, lang) +
        learning(h[k]) +
        " <b>" +
        h[k].mainStat +
        "</b></div>" +
        meter(h[k].currentExp, H.xpForSkill(h[k])) +
        "<small>" +
        h[k].currentExp +
        "/" +
        H.xpForSkill(h[k]) +
        " XP · " +
        t("успех", "success") +
        " +" +
        h[k].expingPlus +
        " / " +
        t("неудача", "failure") +
        " +" +
        h[k].expingMinus +
        "</small></div>",
    ).join("") +
    btn("passiveRank", t("Рейтинг обучения", "Training ranking"), "star", "soft full") +
    "</details>" +
    '<details data-section="talent" data-topic="talent"' + openAttr("talent", false) + "><summary>" +
    t("Пассивные таланты", "Passive talents") +
    (talentCount ? " · " + talentCount : "") +
    "</summary>" +
    (talents ||
      "<p>" +
        t(
          "Первый талант откроется на первом уровне.",
          "The first talent unlocks at level one.",
        ) +
        "</p>") +
    "</details>" +
    '<details data-section="family" data-topic="family"' + openAttr("family", false) + "><summary>" +
    t("Родословная и перерождение", "Lineage and rebirth") +
    "</summary>" +
    labelLine(t("Родители", "Parents"), list(fam.parents)) +
    labelLine(t("Дети", "Children"), list(fam.children)) +
    labelLine(t("Братья и сёстры", "Siblings"), list(fam.siblings)) +
    labelLine(t("Плодовитость", "Fertility"), h.fertility) +
    "</details>" +
    btn("rebirth", t("Прогноз перерождения", "Rebirth preview"), "spark", "soft full") +
    "</section>"
  );
}
const selectField = (title, key, rows, v) =>
  '<label class="form-field">' +
  title +
  '<select data-change="' +
  key +
  '">' +
  options(rows, v) +
  "</select></label>";
const hopt = (heroes) => heroes.map((h) => [h.id, H.heroName(h, lang)]);
export function splitDialog(g, ui) {
  const p = W.party(g),
    team = W.crew(g),
    other = g.parties.filter((q) => q !== p && !W.distance(q, p));
  const target = other.find((q) => q.id === ui.transferId),
    existing = target ? W.crew(g, target.id) : [];
  const moving = team.filter((h) => ui.checked.includes(h.id)),
    staying = team.filter((h) => !ui.checked.includes(h.id));
  const name = target
    ? esc(W.partyName(target, lang))
    : t("Новый отряд", "New company");
  const row = (h, selected, locked = false) =>
    `<label class="split-row ${selected ? "moving" : locked ? "existing" : ""}">${portrait(h)}<span>${nm(h)}<small>${positionName(h)} · ${role(h)} · ${t("ур. ", "Lv. ")}${h.level}</small></span>${locked ? icon("check") : `<input type="checkbox" data-transfer-hero="${h.id}" ${selected ? "checked" : ""}>`}</label>`;
  const disabled = !moving.length || (!target && !staying.length);
  return `<div class="split-targets">${[null, ...other].map((q) => btn("dest:" + (q?.id || 0), q ? esc(W.partyName(q, lang)) : t("Новый отряд", "New company"), q ? "flag" : "plus", q === target || (!q && !target) ? "primary" : "soft")).join("")}</div>
 <div class="split-actions">${btn("fillParty", t("Автоподбор", "Auto-fill"), "people", "tiny-btn")}${btn("clearParty", t("Снять выбор", "Clear selection"), "", "tiny-btn")}${target ? btn("allParty", t("Перевести всех", "Move all"), "", "tiny-btn") : ""}</div>
 <div class="split-columns"><section><h3>${esc(W.partyName(p, lang))}</h3><b>${t("Останутся", "Staying")} · ${staying.length}</b>${staying.map((h) => row(h, false)).join("")}</section>
 <section><h3>${name}</h3><b>${t("Перейдут", "Moving")} · ${moving.length}</b>${moving.map((h) => row(h, true)).join("")}
 ${existing.length ? "<b>" + t("Уже в отряде", "Already there") + " · " + existing.length + "</b>" + existing.map((h) => row(h, false, true)).join("") : ""}</section></div>
 <div class="transfer-summary"><span>${!target && !staying.length ? t("Оставьте хотя бы одного героя.", "Leave at least one hero behind.") : t("Груз делится пропорционально числу героев.", "Supplies are split in proportion to company size.")}</span>
 ${btn("transfer", (target ? t("Перевести", "Transfer") : t("Создать отряд", "Create company")) + " · " + moving.length, "split", "primary", disabled ? "disabled" : "")}</div>`;
}
function positionName(h) {
  return h.groupId !== 1
    ? t("Резерв", "Reserve")
    : h.partyPosition === 5
      ? t("Лидер · 5", "Leader · 5")
      : t("В строю · ", "Front · ") + h.partyPosition;
}
function talentPreview(h) {
  const maxRank = (h?.demonBlood || 0) >= 100 ? 6 : 5;
  const rows = h.talentList.map((a,i)=>{
    if (!a) return "";
    const level = i===1 ? 1 : (i-1)*5;
    const rank = a.bonusLevel;
    const step = [1,4].includes(a.bonusType) ? 10 : 5;
    const gain = rank >= maxRank
      ? t("Ранг " + rank + " · максимум", "Rank " + rank + " · maximum")
      : t("Ур. ","Lv. ")+level+" · +"+(step*rank)+"% → +"+(step*(rank+1))+"% ("+t("ранг ","rank ")+rank+" → "+(rank+1)+")";
    return "<li>"+esc(H.talentText(a,lang))+"<br><b>"+gain+"</b></li>";
  }).filter(Boolean);
  return rows.length
    ? '<details class="talent-preview rb-talents"><summary>' +
        t("Таланты при повторной прокачке", "Talents when levelling again") +
        " · " + rows.length +
        "</summary><ul>" + rows.join("") + "</ul></details>"
    : "";
}
const attrSum = (h) => H.ATTRIBUTES.reduce((s, k) => s + h[k], 0);
export function rebirthDialog(g, ui) {
  const h = chosenHero(g, ui),
    parties = new Map(g.parties.map((p) => [p.id, p])),
    points = H.rebirthGain(h),
    p = W.party(g),
    city = p && !W.isShadow(p) ? W.siteAt(g, p) : null,
    inTown = !!(city && city.type === "city" && !(city.factionId > 0) && !W.blockingEnemy(g, p)),
    canDo = W.canRebirth(g, h),
    roster = g.heroes.filter((q) => q.groupId !== 666),
    readyCount = roster.filter((q) => q.level >= 10).length,
    hSum = attrSum(h),
    hParty = parties.get(h.partyId),
    alloc = ui.rbAlloc || { str: 0, dex: 0, mag: 0, chr: 0 },
    manualPts = H.ATTRIBUTES.reduce((s, k) => s + Math.max(0, Math.trunc(alloc[k] || 0)), 0),
    soulsCost = manualPts * W.DARK_COSTS.rebirthStat.souls,
    bloodAdd = manualPts * W.DARK_COSTS.rebirthStat.blood,
    curBlood = h.demonBlood || 0,
    nextBlood = Math.min(100, curBlood + bloodAdd),
    willBecomeMH = curBlood < 100 && nextBlood >= 100,
    souls = g.souls || 0,
    canAffordSouls = souls >= soulsCost;

  const survivorCard =
    '<div class="rb-card rb-survivor" style="margin-bottom:12px"><span class="rb-tag">' +
    t("Перерождение героя", "Hero rebirth") +
    '</span><div class="rb-card-head">' +
    portrait(h) +
    "<div><b>" +
    nm(h) +
    "</b><small>" +
    role(h) +
    " · " +
    esc(W.partyName(hParty, lang)) +
    "</small></div></div>" +
    labelLine(t("Уровень", "Level"), h.level + " → 0") +
    labelLine(
      t("Сумма статов", "Attribute total"),
      points > 0 ? hSum + " → " + (hSum + points) + " (+" + points + ")" : hSum + " (+0)",
    ) +
    (curBlood > 0 || bloodAdd > 0
      ? labelLine(
          t("Кровь демонов", "Demon blood"),
          bloodAdd > 0
            ? curBlood + "% → " + nextBlood + "%"
            : curBlood + "%",
        )
      : "") +
    "</div>";

  const statusNote = !points
    ? '<p class="rb-note">' +
      t("Нет прироста. Первый бонус открывается на 10-м уровне.", "No gain yet. First bonus unlocks at level 10.") +
      "</p>"
    : !inTown
      ? '<p class="rb-note">' +
        t("Перерождение доступно только в своём свободном поселении на поверхности.", "Rebirth is only available in your own uncontested town on the surface.") +
        "</p>"
      : "";

  const actionRow =
    '<div class="rb-actions">' +
    (canDo
      ? btn(
          "confirmRebirth",
          t("Переродить · ур. " + h.level + " → 0 (+" + points + ")", "Rebirth · Lv. " + h.level + " → 0 (+" + points + ")"),
          "spark",
          "primary full",
          canAffordSouls ? "" : "disabled",
        )
      : '<button type="button" class="soft full" disabled>' +
        icon("spark") +
        (!points
          ? t("Нужен 10-й уровень или выше", "Requires level 10 or higher")
          : t("Войдите в своё свободное поселение", "Enter one of your uncontested towns")) +
        "</button>") +
    "</div>";

  const soulAllocPanel =
    points > 0 && (g.magicUnlocked || souls > 0 || manualPts > 0)
      ? '<section class="rb-soul-box"><div class="rb-soul-head"><div><b>' +
        t("Выбор характеристик за Души", "Choose attributes with Souls") +
        "</b><small>" +
        t(
          "По умолчанию очки идут случайно (0 Душ, 0% крови). Каждое ручное +1 стоит " +
            W.DARK_COSTS.rebirthStat.souls +
            " Душ и добавляет +" +
            W.DARK_COSTS.rebirthStat.blood +
            "% крови демонов.",
          "By default points roll randomly (0 Souls, 0% blood). Each manual +1 costs " +
            W.DARK_COSTS.rebirthStat.souls +
            " Souls and adds +" +
            W.DARK_COSTS.rebirthStat.blood +
            "% demon blood.",
        ) +
        '</small></div><span class="rb-soul-cur">' +
        t("Души: ", "Souls: ") +
        "<b>" +
        souls +
        "</b></span></div>" +
        '<div class="rb-soul-grid">' +
        H.ATTRIBUTES.map((k) => {
          const v = Math.max(0, Math.trunc(alloc[k] || 0));
          const canPlus = manualPts < points && souls >= (manualPts + 1) * W.DARK_COSTS.rebirthStat.souls;
          return (
            '<div class="rb-soul-stat"><span>' +
            H.label(k, lang) +
            " <b>" +
            h[k] +
            (v > 0 ? " → " + (h[k] + v) : "") +
            '</b></span><div class="rb-stepper">' +
            '<button type="button" class="tiny-btn" data-act="rbStat:' +
            k +
            ':-1"' +
            (v <= 0 ? " disabled" : "") +
            ">−</button><b>+" +
            v +
            '</b><button type="button" class="tiny-btn" data-act="rbStat:' +
            k +
            ':1"' +
            (!canPlus ? " disabled" : "") +
            ">+</button></div></div>"
          );
        }).join("") +
        '</div><div class="rb-soul-foot"><span>' +
        t("Вручную: ", "Manual: ") +
        "<b>" +
        manualPts +
        "/" +
        points +
        "</b> · " +
        t("Случайно: ", "Random: ") +
        "<b>" +
        Math.max(0, points - manualPts) +
        "</b> · " +
        t("Цена: ", "Cost: ") +
        "<b>" +
        soulsCost +
        " " +
        t("Душ", "Souls") +
        "</b> · " +
        t("Кровь: ", "Blood: ") +
        "<b>" +
        curBlood +
        "% → " +
        nextBlood +
        "%</b>" +
        (willBecomeMH
          ? ' <em class="rb-mh-warn">' +
            t("⚠ Станет Монстро-человеком (+10% недоверия, таланты до т6!)", "⚠ Becomes Monster-Human (+10% distrust, T6 talents!)") +
            "</em>"
          : "") +
        "</span>" +
        (manualPts > 0 ? btn("rbStatReset", t("Сбросить", "Reset"), "undo", "tiny-btn") : "") +
        "</div></section>"
      : "";

  return (
    '<div class="rebirth-workshop-bar"><div><b>' +
    t("Рейтинг экспедиции по статам", "Expedition stat rating") +
    "</b><small>" +
    t("Готовы к перерождению (ур. 10+): ", "Ready for rebirth (Lv. 10+): ") +
    readyCount +
    " / " +
    roster.length +
    "</small></div>" +
    btn("rebirthWorkshop", t("Мастерская перерождения", "Rebirth workshop"), "star", "soft") +
    "</div>" +
    survivorCard +
    statusNote +
    '<p class="rb-rule">' +
    t(
      "За каждые 10 уровней +1 характеристика (без потолка 18). Навыки и таланты сохраняются, а при повторной прокачке растут тиры талантов.",
      "Every 10 levels grant +1 attribute (no 18 cap). Skills and talents stay, and talent tiers grow when levelling again.",
    ) +
    "</p>" +
    soulAllocPanel +
    talentPreview(h) +
    actionRow
  );
}
export function rebirthWorkshopDialog(g, ui) {
  const readyOnly = !!ui.workshopReadyOnly;
  const current = chosenHero(g, ui);
  const parties = new Map(g.parties.map((p) => [p.id, p]));
  const statLabels = [
    ["str", t("Сил", "STR")],
    ["dex", t("Лов", "DEX")],
    ["mag", t("Маг", "MAG")],
    ["chr", t("Оба", "CHR")],
  ];
  const entries = g.heroes
    .filter((h) => h.groupId !== 666 && parties.has(h.partyId))
    .map((h) => {
      const sum = H.ATTRIBUTES.reduce((s, k) => s + h[k], 0);
      const tier = h.level >= 30 ? 3 : h.level >= 20 ? 2 : h.level >= 10 ? 1 : 0;
      return {
        h,
        sum,
        tier,
        gain: H.rebirthGain(h),
        party: parties.get(h.partyId),
      };
    })
    .sort((a, b) => b.sum - a.sum || b.h.level - a.h.level || a.h.id - b.h.id);
  const visible = readyOnly ? entries.filter((e) => e.h.level >= 10) : entries;
  const rows = visible
    .map((e, i) => {
      const { h, sum, tier, gain, party } = e;
      const lvlBadge =
        t("ур. ", "Lv. ") +
        h.level +
        (h.level >= 10
          ? gain > 0
            ? " · +" + gain
            : " · " + t("макс.", "max")
          : "");
      const statsHtml = statLabels
        .map(
          ([k, lbl]) =>
            '<span class="rw-stat' +
            (h[k] >= 18 ? " rw-max" : "") +
            '"><i>' +
            lbl +
            "</i><b>" +
            h[k] +
            "</b></span>",
        )
        .join("");
      const meta =
        esc(W.partyName(party, lang)) +
        " · " +
        role(h) +
        " · " +
        t("Пок. ", "Gen. ") +
        h.generation +
        (h.groupId === 0 ? " · " + t("Резерв", "Reserve") : "");
      return (
        '<button type="button" class="rw-row rw-tier-' +
        tier +
        (current && current.id === h.id ? " is-current" : "") +
        '" data-act="workshopPick:' +
        h.id +
        '"><span class="rw-rank">#' +
        (i + 1) +
        "</span>" +
        portrait(h) +
        '<span class="rw-who"><strong class="rw-name">' +
        (tier === 3 ? '<span class="rw-crest" aria-hidden="true">✦</span>' : "") +
        nm(h) +
        '</strong><small class="rw-meta">' +
        meta +
        '</small></span><span class="rw-stats">' +
        statsHtml +
        '</span><span class="rw-score"><b class="rw-sum" title="' +
        t("Сумма характеристик", "Attribute total") +
        '">' +
        sum +
        '</b><span class="rw-lvl">' +
        lvlBadge +
        "</span></span></button>"
      );
    })
    .join("");
  return (
    '<div class="rw-toolbar">' +
    '<label class="rw-filter"><input type="checkbox" data-change="workshopReadyOnly"' +
    (readyOnly ? " checked" : "") +
    "><span>" +
    t("Только 10+ уровень (готовые)", "Level 10+ only (ready)") +
    "</span></label>" +
    '<div class="rw-tools-right">' +
    '<span class="rw-count">' +
    t("Показано: ", "Shown: ") +
    visible.length +
    " / " +
    entries.length +
    "</span>" +
    btn("rebirth", t("К перерождению", "Back to rebirth"), "undo", "tiny-btn") +
    "</div></div>" +
    '<div class="rw-legend" aria-hidden="true">' +
    '<span class="rw-chip rw-tier-0">' + t("0–9 · рано", "0–9 · early") + "</span>" +
    '<span class="rw-chip rw-tier-1">' + t("10+ · готов", "10+ · ready") + "</span>" +
    '<span class="rw-chip rw-tier-2">' + t("20+ · золото", "20+ · gold") + "</span>" +
    '<span class="rw-chip rw-tier-3">' + t("✦ 30+ · астрал", "✦ 30+ · astral") + "</span>" +
    '<small class="rw-hint">' +
    t("Нажмите на героя, чтобы открыть его отряд и профиль.", "Click a hero to open their company and profile.") +
    "</small></div>" +
    (rows
      ? '<div class="rw-list">' + rows + "</div>"
      : '<p class="rw-empty">' +
        t(
          "Пока нет героев 10-го уровня и выше.",
          "No heroes of level 10 or higher yet.",
        ) +
        "</p>")
  );
}
export function dummyDialog(g, ui) {
  const h = chosenHero(g, ui),
    v = ui.dummy || { weapon: 1, armor: 0, position: 1 };
  const report = B.dummyReport(
      h,
      W.crew(g).filter((q) => q.groupId === 1),
      v,
    ),
    m = report.selected;
  return (
    selectField(
      t("Испытуемый герой", "Attacking hero"),
      "heroId",
      hopt(W.crew(g)),
      h.id,
    ) +
    '<div class="field-row wrap">' +
    selectField(
      t("Оружие цели", "Target weapon"),
      "dummy-weapon",
      [1, 2, 3].map((n) => [n, H.weaponName(n, lang)]),
      v.weapon,
    ) +
    selectField(
      t("Броня цели", "Target armour"),
      "dummy-armor",
      [0, 1, 2, 3].map((n) => [n, H.armourName(n, lang)]),
      v.armor,
    ) +
    selectField(
      t("Позиция цели", "Target slot"),
      "dummy-position",
      [1, 2, 3, 4].map((n) => [n, n]),
      v.position,
    ) +
    "</div>" +
    '<div class="attribs"><div><small>' +
    t("Попадание", "Hit chance") +
    "</small><b>" +
    m.chance +
    "%</b></div><div><small>" +
    t("Урон", "Damage") +
    "</small><b>" +
    m.damage +
    "</b></div><div><small>DPS</small><b>" +
    m.dps +
    "</b></div><div><small>" +
    t("Ожид. атак", "Expected attacks") +
    "</small><b>" +
    m.turns +
    '</b></div></div><p class="quiet">' +
    t(
      "DPS рассчитан для одного удара в секунду. Показан потенциальный урон героя. Для атаки в бою он должен занять одну из первых четырёх позиций. Ожидаемое число атак учитывает промахи и последний удар.",
      "DPS assumes one strike per second and shows the hero’s potential damage. To attack in battle, the hero must occupy one of the first four slots. Expected attacks include misses and the final hit.",
    ) +
    "</p><details><summary>" +
    t("Сравнить позиции и снаряжение", "Compare positions and equipment") +
    "</summary>" +
    [
      ...report.positions.map((r) => [
        t("Позиция ", "Position ") + r.position,
        r,
      ]),
      ...report.weapons.map((r) => [H.weaponName(r.weapon, lang), r]),
      ...report.armor.map((r) => [H.armourName(r.armor, lang), r]),
    ]
      .map(([name, r]) =>
        labelLine(
          name,
          r.chance +
            "% · " +
            r.expected +
            " " +
            t("ожид. урон", "expected damage"),
        ),
      )
      .join("") +
    "</details>"
  );
}
export function groupForecastBadge(g, partyId, slice) {
  if (!slice || slice <= 0)
    return '<span class="gb-chance gb-risk-4">—</span>';
  const est = T.estimateParty(g, partyId, slice, g.groupBattle?.isArmy ? g.armies.find(a => a.id === g.groupBattle.enemyId) : null);
  if (est.invalid)
    return (
      '<span class="gb-chance gb-risk-4" title="' +
      esc(B.combatRuleText(est.invalid, lang)) +
      '">' +
      t("Нет строя", "No line") +
      "</span>"
    );
  const pct = est.wins * 10;
  const label =
    est.n === 4
      ? t("Нет прогноза", "No forecast")
      : pct + "% · " + [t("Победа", "Win"), t("Равно", "Even"), t("Риск", "Risky"), t("Тяжело", "Hard")][est.n];
  return (
    '<span class="gb-chance gb-risk-' +
    est.n +
    '" style="--risk:' +
    T.colors[est.n] +
    '">' +
    label +
    "</span>"
  );
}
export function groupActionCell(g, m, next) {
  if (!m) return "";
  if (m.status === "won") {
    return (
      '<span class="gb-status gb-status-won">' +
      t("Бой закончен · Победа", "Fight done · Victory") +
      "</span>"
    );
  }
  if (m.status === "lost") {
    return (
      '<span class="gb-status gb-status-lost">' +
      t("Поражение", "Defeat") +
      "</span>"
    );
  }
  if (m.slice > 0) {
    return next && next.partyId === m.partyId
      ? btn("groupFight:" + m.partyId, t("В бой", "Battle"), "swords", "primary")
      : '<span class="gb-status gb-status-wait">' +
          t("Ждёт очереди", "Waiting turn") +
          "</span>";
  }
  return (
    '<span class="gb-status gb-status-wait">' +
    t("В резерве", "Standby") +
    "</span>"
  );
}
export function groupBattleDialog(g) {
  const gb = g.groupBattle;
  if (!gb) return "";
  const enemy = gb.isArmy
    ? (g.armies || []).find((q) => q.id === gb.enemyId)
    : g.enemies.find((q) => q.id === gb.enemyId);
  const next = W.nextGroupFighter(g, gb);
  const pending = gb.members.filter((m) => m.status === "pending");
  const canSlide = !gb.finishedDefeat && pending.length >= 2;
  const maxFor = () => Math.max(1, gb.remaining);
  const rows = gb.members
    .map((m) => {
      const p = g.parties.find((q) => q.id === m.partyId);
      if (!p) return "";
      const team = W.crew(g, p.id);
      const liveLine = team.filter(
        (h) => h.groupId === 1 && h.health.damage < h.health.mainStat * 100,
      ).length;
      const power =
        m.status === "pending" ? W.partyLineLevel(g, p) : (m.lineLevel ?? 0);
      const isNext = !!(next && next.partyId === m.partyId);
      let chanceHtml = '<span class="gb-chance gb-risk-4">—</span>';
      let sliderHtml = '<span class="gb-muted">—</span>';
      const actHtml = groupActionCell(g, m, next);
      if (m.status === "won") {
        chanceHtml =
          '<span class="gb-chance gb-won">' +
          t("Победа", "Victory") +
          "</span>";
        sliderHtml =
          '<span class="gb-defeated-slice">−' + m.defeatedSlice + "</span>";
      } else if (m.status === "lost") {
        chanceHtml =
          '<span class="gb-chance gb-lost">' +
          t("Поражение", "Defeat") +
          "</span>";
        sliderHtml = '<span class="gb-muted">—</span>';
      } else {
        chanceHtml =
          m.slice > 0
            ? groupForecastBadge(g, p.id, m.slice)
            : '<span class="gb-chance gb-risk-4">—</span>';
        sliderHtml = canSlide
          ? '<div class="gb-slider-wrap"><input type="range" class="gb-slider" min="0" max="' +
            maxFor() +
            '" step="1" value="' +
            m.slice +
            '" data-gb-slider="' +
            p.id +
            '"><output data-gb-val="' +
            p.id +
            '">' +
            m.slice +
            "</output></div>"
          : '<div class="gb-slider-fixed"><output data-gb-val="' +
            p.id +
            '">' +
            m.slice +
            "</output></div>";
      }
      return (
        '<div class="gb-row' +
        (isNext ? " is-next" : "") +
        (m.status !== "pending" ? " is-" + m.status : "") +
        '" data-gb-row="' +
        p.id +
        '">' +
        '<div class="gb-col-name"><b>' +
        esc(W.partyName(p, lang)) +
        "</b><small>" +
        t("Строй ", "Line ") +
        liveLine +
        "/5" +
        "</small></div>" +
        '<div class="gb-col-power">' +
        t("ур. ", "Lv. ") +
        power +
        "</div>" +
        '<div class="gb-col-chance" data-gb-forecast="' +
        p.id +
        '">' +
        chanceHtml +
        "</div>" +
        '<div class="gb-col-slider">' +
        sliderHtml +
        "</div>" +
        '<div class="gb-col-act">' +
        actHtml +
        "</div></div>"
      );
    })
    .join("");
  return (
    '<div class="gb-summary">' +
    '<div class="gb-stat"><span>' +
    t("Осталось врагов", "Remaining enemy strength") +
    "</span><b>" +
    (enemy?.blood ? t("Страж · ", "Guardian · ") : "") +
    gb.remaining +
    "</b></div>" +
    '<div class="gb-stat"><span>' +
    t("Участвует отрядов", "Companies in battle") +
    "</span><b>" +
    gb.members.length +
    "</b></div>" +
    '<div class="gb-stat"><span>' +
    t("Порядок боя", "Fight order") +
    "</span><b>" +
    t("Снизу вверх (от слабого)", "Bottom-up (weakest first)") +
    "</b></div>" +
    (canSlide
      ? '<div class="gb-autobalance">' +
        '<button type="button" class="soft gb-ab-btn" data-act="gbAutoBalance:top" title="' +
        esc(
          t(
            "Подобрать максимум 100% побед, начиная с самой сильной армии сверху",
            "Find max 100%-win shares starting from the strongest company at the top",
          ),
        ) +
        '">↓ ' +
        t("Автобаланс сверху", "Auto-balance top") +
        "</button>" +
        '<button type="button" class="soft gb-ab-btn" data-act="gbAutoBalance:bottom" title="' +
        esc(
          t(
            "Подобрать максимум 100% побед, начиная с самой слабой армии снизу",
            "Find max 100%-win shares starting from the weakest company at the bottom",
          ),
        ) +
        '">↑ ' +
        t("Автобаланс снизу", "Auto-balance bottom") +
        "</button>" +
        "</div>"
      : "") +
    "</div>" +
    (canSlide
      ? '<div class="gb-progress" data-gb-progress hidden><div class="gb-progress-head"><span data-gb-progress-text></span><b data-gb-progress-pct>0%</b></div><div class="gb-progress-track"><div class="gb-progress-fill" data-gb-progress-fill style="width:0%"></div></div></div>'
      : "") +
    (gb.rollbackNote
      ? '<div class="gb-notice">' + esc(gb.rollbackNote[lang]) + "</div>"
      : "") +
    (gb.finishedDefeat
      ? '<div class="gb-notice gb-notice-loss">' +
        t(
          "Все участвующие отряды потерпели поражение. Остаток врага: ",
          "All participating companies were defeated. Remaining enemy strength: ",
        ) +
        gb.remaining +
        ".</div>"
      : "") +
    '<div class="gb-table">' +
    '<div class="gb-head">' +
    "<span>" +
    t("Отряд", "Company") +
    "</span><span>" +
    t("Сила", "Strength") +
    "</span><span>" +
    t("Прогноз", "Forecast") +
    "</span><span>" +
    t("Доля врагов", "Enemy share") +
    "</span><span>" +
    t("Схватка", "Action") +
    "</span></div>" +
    rows +
    "</div>" +
    '<p class="gb-foot">' +
    (gb.finishedDefeat
      ? t(
          "Закройте окно, чтобы вернуться на карту.",
          "Close this window to return to the map.",
        )
      : t(
          "Отряды выстроены от сильного к слабому; в бой всегда вступает нижний активный отряд. Победы отдельных долей предварительные, пока не повержена вся стая. Можно закрыть окно и подвести на клетку подмогу на любом этапе.",
          "Companies are ordered strongest to weakest; the lowest active company always fights next. Individual slice victories are provisional until the whole pack falls. You can close this window and bring reinforcements onto the tile at any stage.",
        )) +
    "</p>" +
    (gb.finishedDefeat
      ? '<div class="dialog-actions">' +
        btn("close", t("Закрыть", "Close"), "check", "primary") +
        "</div>"
      : "")
  );
}
export function prepareDialog(g, ui) {
  const rawEnemy = W.engageableEnemy(g),
    gb =
      g.groupBattle &&
      rawEnemy &&
      g.groupBattle.enemyId === rawEnemy.id &&
      !!g.groupBattle.isArmy === !!(rawEnemy.factionId > 0) &&
      g.groupBattle.activePartyId === g.selected &&
      g.groupBattle.activeSlice > 0
        ? g.groupBattle
        : null,
    e = gb ? { ...rawEnemy, level: gb.activeSlice } : rawEnemy,
    v = B.validateFormation(g.heroes, g.selected),
    est = e ? T.estimate(g, e) : null,
    safe = !!(v.ok && e && est && !est.invalid && !est.pending && est.wins === 10 && e.level <= 2000);
  return (
    (gb
      ? '<div class="gb-prep-banner">' +
        t("Групповая битва · цель отряда: сила ", "Group assault · company target: strength ") +
        "<b>" +
        e.level +
        "</b> " +
        t("из ", "of ") +
        gb.remaining +
        "</div>"
      : "") +
    "<p>" +
    t(
      "Места 1–4 атакуют, пятое командует. Можно сражаться неполным строем. Если остался один лидер, он выйдет вперёд.",
      "Slots 1–4 attack, slot 5 commands. Smaller groups can fight. A lone leader moves to the front.",
    ) +
    "</p>" +
    formationSlots(g, ui) +
    T.warning(g, e) +
    (v.ok
      ? ""
      : '<p class="reason">' + B.combatRuleText(v.error, lang) + "</p>") +
    '<div class="dialog-actions">' +
    btn(
      "launchBattle",
      t("Вступить в бой", "Enter battle"),
      "swords",
      "primary",
      v.ok && e ? "" : "disabled",
    ) +
    btn(
      "quickBattle",
      t("Быстрый бой", "Quick battle"),
      "play",
      safe ? "primary quick-safe" : "soft",
      v.ok && e ? "" : "disabled",
    ) +
    btn("nav:heroes", t("Изменить строй", "Edit formation"), "people", "soft") +
    (gb
      ? btn(
          "groupBack",
          t("К групповой битве", "Back to group assault"),
          "undo",
          "soft",
        )
      : "") +
    "</div>"
  );
}
export function unitDetails(g, id) {
  const battle = g.battle;
  const unit = battle?.units.find((member) => member.id === id);
  if (!unit) return "";
  const actor = B.currentUnit(battle);
  const prediction =
    actor &&
    B.allowedTargets(battle, "attack").some((target) => target.id === unit.id)
      ? B.forecast(battle, actor, unit)
      : null;
  const talents = unit.talentList.filter(Boolean);
  return (
    '<div class="hero-heading">' +
    portrait(unit) +
    '<div><span class="eyebrow">' +
    role(unit) +
    " · " +
    t("Позиция ", "Position ") +
    unit.partyPosition +
    "</span><h3>" +
    nm(unit) +
    "</h3></div></div>" +
    unitMarks(battle,unit,true) +
    labelLine(t("Здоровье", "Health"), unit.currentHp + " / " + unit.maxHp) +
    T.woundBar([unit]) +
    (unit.temporaryHp
      ? labelLine(
          t("Временные HP от перевязок", "Temporary HP from bandages"),
          unit.temporaryHp,
        )
      : "") +
    loadout(g,unit,true) +
    labelLine(
      t("Скорость хода", "Turn speed"),
      (battle.speed?.[unit.id] ?? B.turnSpeed(unit)) +
        " (" +
        t("иниц. ", "init. ") +
        (battle.initiative?.[unit.id] ?? B.initiative(unit)) +
        ")",
    ) +
    (unit.partyPosition === 5
      ? '<p class="reason">' +
        t(
          "Командир может менять позицию и перевязывать раны. Временные HP исчезнут после боя.",
          "Leaders can swap positions and bandage wounds. Temporary HP expire after combat.",
        ) +
        "</p>"
      : "") +
    (prediction
      ? labelLine(
          t("Попадание активного бойца", "Active fighter hit chance"),
          prediction.chance + "%",
        ) +
        labelLine(t("Урон при попадании", "Damage on hit"), prediction.damage)
      : "") +
    '<div class="attribs">' +
    H.ATTRIBUTES.map(
      (key) =>
        "<div><small>" +
        H.label(key, lang) +
        "</small><b>" +
        unit[key] +
        "</b></div>",
    ).join("") +
    "</div>" +
    H.SKILLS.map((key) =>
      labelLine(H.label(key, lang), unit[key].mainStat),
    ).join("") +
    '<h3 class="detail-title">' +
    t("Таланты", "Talents") +
    "</h3>" +
    (talents.length
      ? talents
          .map((talent) => "<p>" + esc(H.talentText(talent, lang)) + "</p>")
          .join("")
      : "<p>" + t("Пока нет талантов.", "No talents yet.") + "</p>")
  );
}
export function battleView(g, ui) {
  const b = g.battle,
    tour = !!b.tournament,
    actor = B.currentUnit(b),
    turn = !tour && actor?.groupId === 1,
    over = b.status !== "active";
  const targets =
    !tour && actor
      ? B.allowedTargets(b, actor.partyPosition === 5 ? "swap" : "attack")
      : [];
  const tut = tour
    ? null
    : (() => {
    const lt = g.leaderTut;
    if (over || !turn || ui.auto || !lt || lt.done || actor?.partyPosition !== 5) return null;
    const woundedAlly = b.units
      .filter((u) => u.groupId === 1 && u.partyPosition < 5 && u.currentHp > 0 && u.currentHp < u.maxHp)
      .sort((a, c) => a.currentHp / a.maxHp - c.currentHp / c.maxHp)[0];
    if (!lt.seenBandage && actor.currentHp < actor.maxHp && B.allowedTargets(b, "bandage").length) {
      return {
        highlight: "bandage",
        title: t("Перевязка (позиция 5)", "Bandage (slot 5)"),
        text: t(
          "Нажмите «Перевязка». Она восстанавливает временные HP только на время этого боя — после битвы реальные раны останутся и потребуют отдыха на рассвете. Когда реальные HP кончатся, здоровье может уйти в красный минус, но боец продолжит сражаться, пока вы поддерживаете его перевязкой.",
          "Press Bandage. It grants temporary HP for this battle only — real wounds remain after combat and require dawn recovery. Once real HP run out, health can drop into red wounds, yet the fighter stays in battle as long as bandages keep them standing.",
        ),
      };
    }
    if (!lt.seenSwap && woundedAlly) {
      return {
        highlight: "unit:" + woundedAlly.id,
        title: t("Замена раненого бойца", "Swap with a wounded ally"),
        text: t(
          "На поле есть раненый боец (" +
            nm(woundedAlly).split(" ")[0] +
            "). Нажмите на подсвеченного союзника, чтобы поменять его местами с Лидером и увести на 5-ю позицию для перевязки. Учтите: смена места может временно отключить таланты, зависящие от номера позиции или соседа рядом.",
          nm(woundedAlly).split(" ")[0] +
            " is wounded. Click the highlighted ally to swap places with the Leader and move them to slot 5 for bandaging. Note: changing slots can temporarily disable talents tied to a specific position or adjacent allies.",
        ),
      };
    }
    if (!lt.seenWait && !woundedAlly) {
      const cmd = H.commandBonus(actor);
      return {
        highlight: "wait",
        title: t("Позиция 5 — Лидер", "Slot 5 — Leader"),
        text: t(
          "Лидер не атакует сам: он усиливает весь строй на +" +
            cmd +
            "% к стартовому здоровью и базовому урону и подменяет раненых бойцов. Пока все союзники с полным здоровьем, лучше остаться на позиции — нажмите «Пропуск».",
          "The Leader does not attack directly: they boost the whole formation by +" +
            cmd +
            "% starting HP and base damage and swap in for wounded fighters. While everyone is at full HP, stay put — press Wait.",
        ),
      };
    }
    return null;
  })();
  const upcoming = b.order
    .slice(b.cursor)
    .map((id) => b.units.find((q) => q.id === id))
    .filter((q) => q && q.currentHp > 0);
  const order = over
    ? ""
    : '<div class="initiative-order"><span>' +
      t("Порядок ходов", "Turn order") +
      "</span>" +
      upcoming
        .map(
          (q, i) =>
            '<span class="initiative-unit ' +
            (q.groupId === 666 ? "enemy" : "") +
            (i === 0 ? " is-now" : "") +
            '" title="' +
            nm(q) +
            " · " +
            t("Скорость ", "Speed ") +
            (b.speed?.[q.id] ?? B.turnSpeed(q)) +
            " (" +
            t("иниц. ", "init. ") +
            (b.initiative?.[q.id] ?? B.initiative(q)) +
            ')">' +
            portrait(q) +
            "<small>" +
            q.partyPosition +
            "</small></span>",
        )
        .join("") +
      "</div>";
  function line(side) {
    return (
      '<div class="battle-line ' +
      (side === 1 ? "west" : "east") +
      '">' +
      b.units
        .filter((q) => q.groupId === side && q.currentHp > 0)
        .sort((a, b) => a.partyPosition - b.partyPosition)
        .map((q) => {
          const isHeroSprite = side === 1 || tour;
          const legal = turn && targets.some((o) => o.id === q.id),
            f = legal && q.groupId === 666 ? B.forecast(b, actor, q) : null;
          return (
            '<article style="--slot:' +
            q.partyPosition +
            '" class="combat-card rank-' +
            q.partyPosition +
            (actor?.id === q.id ? " playing" : "") +
            (tut?.highlight === "unit:" + q.id ? " tut-highlight" : "") +
            '"><button type="button" class="combatant ' +
            (actor?.id === q.id ? "acting " : "") +
            (legal ? "targetable" : "") +
            '" data-act="battleTarget:' +
            q.id +
            '" ' +
            (!legal ? "disabled" : "") +
            '><div class="card-picture">' +
            '<span class="sprite' +
            (isHeroSprite
              ? ""
              : side === 666 && q.kingdomUnit
                ? " kingdom-soldiers"
                : side === 666 && q.portrait >= 8
                  ? q.portrait < 16
                    ? " beasts-a"
                    : " beasts-b"
                  : "") +
            '" style="--row:' +
            (isHeroSprite
              ? q.weapon.equipmentClass -
                1 +
                ((q.weapon.equipmentClass === 1) === (q.sex === 2) ? 11 : 0)
              : q.kingdomUnit
                ? q.portrait
                : q.portrait < 8
                  ? q.portrait + 3
                  : q.portrait % 8) +
            '"></span></div><div class="field-tag">' +
            unitMarks(b,q) +
            '<span class="battle-weapon" title="' + H.weaponName(q.weapon.equipmentClass,lang) + '">' + icon(roleIcon(q),15) + '</span><b>' +
            (q.partyPosition === 5 ? "⚑ " : "") +
            (isHeroSprite ? nm(q).split(" ")[0] : nm(q)) +
            "</b> " +
            '<small class="hp-value">' +
            q.currentHp +
            " / " +
            q.maxHp +
            "</small>" +
            meter(q.currentHp, q.maxHp, side === 1 ? "health" : "red") +
            (q.partyPosition === 5 && side === 1 && !tour
              ? '<small class="leader-slot-tag" title="' +
                esc(t("Текущий бонус урона строя с 5-й позиции", "Live formation damage bonus from slot 5")) +
                '">⚑ +' + H.commandBonus(q) + "% " + t("урон", "dmg") + "</small>"
              : "") +
            (isHeroSprite ? T.woundBar([q], true) : "") +
            (f
              ? '<small class="gold-text' + (f.counter ? " edge-hit" : "") + '" title="' +
                t("Шанс попадания · средний урон с учётом промахов", "Hit chance · average damage including misses") +
                (f.counter ? t(" · преимущество оружия", " · weapon advantage") : "") + '">' +
                (f.counter ? "▲ " : "") + f.chance + "% · " + t("ср. урон ", "avg dmg ") + f.expected +
                "</small>"
              : "") +
            '</div></button><div class="unit-summary">' +
            ib(
              "inspectUnit:" + q.id,
              t("Сведения о бойце ", "Inspect fighter ") + H.heroName(q, lang),
              "info",
              "tiny-icon",
            ) +
            "</div></article>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  const paceMenu =
    '<div class="pace">' +
    btn(
      "speed",
      "×" + ui.speed + " ▴",
      "clock",
      "tiny-btn",
      'aria-expanded="' + !!ui.rates + '"',
    ) +
    (ui.rates
      ? "<div>" +
        [1, 2, 4]
          .map((n) =>
            btn(
              "rate:" + n,
              "×" + n,
              "",
              ui.speed === n ? "primary" : "soft",
            ),
          )
          .join("") +
        "</div>"
      : "") +
    "</div>";
  const groundTile = W.tile(
    g,
    tour ? W.capitalCity(g) || W.party(g) : W.party(g),
  );
  let controlsInner = "";
  if (over) {
    controlsInner =
      "<h2>" +
      (tour
        ? b.status === "draw"
          ? t("Ничья", "Draw")
          : esc((b.status === "victory" ? b.leftName : b.rightName)[lang]) +
            " — " +
            t("победа", "wins")
        : b.status === "victory"
          ? t("Победа", "Victory")
          : t("Поражение", "Defeat")) +
      "</h2>";
  } else if (tour) {
    const leftAlive = b.units.filter((u) => u.groupId === 1 && u.currentHp > 0).length;
    const rightAlive = b.units.filter((u) => u.groupId === 666 && u.currentHp > 0).length;
    const canForce = b.round >= 10;
    const forceOutcome =
      leftAlive > rightAlive
        ? t("победит «", "winner: \"") + esc(b.leftName[lang]) + t("»", '"')
        : rightAlive > leftAlive
          ? t("победит «", "winner: \"") + esc(b.rightName[lang]) + t("»", '"')
          : t("будет объявлена ничья (оба отряда пройдут дальше)", "declared a draw (both companies advance)");
    controlsInner =
      '<div class="turn-title"><span class="eyebrow">' +
      esc((actor?.groupId === 1 ? b.leftName : b.rightName)?.[lang] || "") +
      (ui.tourPaused ? " · " + t("Пауза", "Paused") : "") +
      "</span><b>" +
      (actor ? nm(actor) : "") +
      '</b></div><div class="battle-buttons">' +
      btn(
        "tourPause",
        ui.tourPaused ? t("Продолжить", "Resume") : t("Пауза", "Pause"),
        ui.tourPaused ? "play" : "clock",
        ui.tourPaused ? "primary" : "soft",
      ) +
      paceMenu +
      btn(
        "tourForceAsk",
        t("Завершить бой", "Force finish"),
        "flag",
        "soft",
        canForce
          ? ""
          : 'disabled title="' +
            esc(t("Доступно с 10-го раунда", "Available from Round 10")) +
            '"',
      ) +
      "</div>" +
      (ui.tourForceConfirm && canForce
        ? '<div class="tr-force-confirm"><span>' +
          t(
            "Принудительно завершить матч на раунде " +
              b.round +
              "? Живых: " +
              leftAlive +
              " против " +
              rightAlive +
              " — " +
              forceOutcome +
              ". Накопленные раны и усталость сохранятся.",
            "Force-finish this match on Round " +
              b.round +
              "? Alive: " +
              leftAlive +
              " vs " +
              rightAlive +
              " — " +
              forceOutcome +
              ". Accumulated wounds and fatigue remain.",
          ) +
          '</span><div class="tr-force-btns">' +
          btn("tourForceConfirm", t("Да, завершить", "Yes, finish"), "check", "danger") +
          btn("tourForceCancel", t("Отмена", "Cancel"), "cross", "soft") +
          "</div></div>"
        : "");
  } else {
    controlsInner =
      '<div class="turn-title"><span class="eyebrow">' +
      (turn ? t("Ваш ход", "Your turn") : t("Ход противника", "Enemy turn")) +
      "</span><b>" +
      nm(actor) +
      '</b></div><div class="battle-buttons">' +
      btn(
        "combat:wait",
        t("Пропуск", "Wait"),
        "clock",
        "soft" + (tut?.highlight === "wait" ? " tut-highlight" : ""),
        turn ? "" : "disabled",
      ) +
      btn(
        "combat:bandage",
        t("Перевязка", "Bandage"),
        "heart",
        "soft" + (tut?.highlight === "bandage" ? " tut-highlight" : ""),
        turn && B.allowedTargets(b, "bandage").length ? "" : "disabled",
      ) +
      btn(
        "auto",
        ui.auto
          ? t("Остановить авто", "Stop auto")
          : t("Автобой", "Auto battle"),
        "swords",
        ui.auto ? "primary" : "soft",
      ) +
      paceMenu +
      "</div>";
  }
  return (
    '<main class="battle-wrap' +
    (tour ? " is-tournament" : "") +
    '" style="--ground:url(assets/field-' +
    groundTile +
    '.webp)"><div class="round-line">' +
    btn("pause", t("Меню", "Menu"), "book", "tiny-btn") +
    "<b>" +
    (tour ? t("Турнир · Раунд ", "Tournament · Round ") : t("Раунд ", "Round ")) +
    b.round +
    "</b>" +
    order +
    "<b>" +
    (tour
      ? "🏆 " + esc(b.leftName[lang]) + " vs " + esc(b.rightName[lang])
      : "⚔ " + b.monsterLevel) +
    '</b></div><section class="arena">' +
    (tour
      ? '<div class="tr-arena-banners"><span class="tr-side-tag is-west">' +
        esc(b.leftName[lang]) +
        '</span><span class="tr-side-tag is-east">' +
        esc(b.rightName[lang]) +
        "</span></div>"
      : "") +
    line(1) +
    line(666) +
    (() => {
      if (tour) {
        return (
          '<div class="battle-wounds">' +
          T.woundBar(b.units.filter((q) => q.groupId === 1)) +
          "</div>" +
          '<div class="battle-wounds-east">' +
          T.woundBar(b.units.filter((q) => q.groupId === 666)) +
          "</div>"
        );
      }
      const allies = b.units.filter((q) => q.groupId === 1);
      const origLeaderId = b.formation?.find(([, pos]) => pos === 5)?.[0];
      const origLeader = origLeaderId != null ? allies.find((u) => u.id === origLeaderId) : null;
      const startBonus = origLeader ? H.commandBonus(origLeader) : 0;
      const curLeader = allies.find((u) => u.partyPosition === 5 && u.currentHp > 0) || null;
      const liveBonus = curLeader ? H.commandBonus(curLeader) : 0;
      const changed = startBonus > 0 && curLeader?.id !== origLeaderId;
      const lost = startBonus > 0 && liveBonus === 0;
      const auraState = lost ? "is-lost" : changed ? "is-shifted" : "is-active";
      const auraTip = t(
        "Бонус Лидера (позиция 5): стартовый бонус HP выдаётся в начале боя и сохраняется всегда. Бонус урона строя пересчитывается по тому, кто сейчас жив на 5-й позиции (при падении падает до 0%).",
        "Leader aura (slot 5): starting HP bonus is granted at battle start and always kept. Formation damage bonus recalculates dynamically from whoever is alive in slot 5 (drops to 0% if vacant/fallen).",
      );
      const auraHtml =
        startBonus > 0 || liveBonus > 0
          ? '<div class="leader-aura-badge ' +
            auraState +
            '" title="' +
            esc(auraTip) +
            '">' +
            '<div class="la-row"><span class="la-flag">⚑</span><b>' +
            (lost
              ? t("Нет Лидера на поз. 5", "Slot 5 Leader lost")
              : changed
                ? t("Поз. 5: ", "Slot 5: ") + esc(nm(curLeader).split(" ")[0])
                : t("Лидер: ", "Leader: ") + esc(nm(curLeader).split(" ")[0])) +
            "</b></div>" +
            '<div class="la-stats">' +
            '<span class="la-dmg">' +
            t("Урон строя ", "Squad dmg ") +
            "<b>+" +
            liveBonus +
            "%</b>" +
            (changed || lost ? " <em>(" + t("было ", "was ") + "+" + startBonus + "%)</em>" : "") +
            "</span>" +
            '<span class="la-hp">' +
            t("Стартовое HP ", "Start HP ") +
            "<b>+" +
            startBonus +
            "%</b>" +
            (changed || lost ? " ✓" : "") +
            "</span></div></div>"
          : "";
      const woundsHtml = T.woundBar(allies);
      return (
        '<div class="battle-west-hud">' +
        auraHtml +
        (woundsHtml ? '<div class="battle-wounds-inline">' + woundsHtml + "</div>" : "") +
        "</div>"
      );
    })() +
    "</section>" +
    (tut
      ? '<div class="battle-tut"><div><b>' +
        tut.title +
        "</b><p>" +
        tut.text +
        "</p></div>" +
        btn("dismissLeaderTut", t("Понятно", "Got it"), "check", "tiny-btn") +
        "</div>"
      : "") +
    '<div class="battle-controls">' +
    controlsInner +
    "</div>" +
    '<details class="combat-log"><summary>' +
    icon("journal", 16) +
    " " +
    esc(B.formatBattleEvent(b, b.log.at(-1), lang)) +
    "</summary><div>" +
    b.log
      .slice(-12)
      .reverse()
      .map((e) => "<p>" + esc(B.formatBattleEvent(b, e, lang)) + "</p>")
      .join("") +
    "</div></details></main>"
  );
}

function experienceTrack(start, end) {
  return `<span class="meter xp-track"><i style="width:${start}%"></i><i style="width:${Math.max(0, end - start)}%"></i></span>`;
}
export function battleReport(g, r) {
  const won = r.status === "victory";
  const cards = r.fighters
    .map((old) => {
      const hero = g.heroes.find((h) => h.id === old.id);
      const [hp, max] = T.healthPair(g, hero);
      const lost = Math.max(0, (old.hp ?? hp) - hp);
      const gained = hero.currentExp - old.xp +
        50 * (hero.level - old.level) * (hero.level + old.level + 1);
      const prev = Math.min(100, (100 * old.xp) / old.limit);
      const end = Math.min(100, (100 * hero.currentExp) / H.xpForLevel(hero));
      const up = hero.level > old.level;
      const gains = r.skillUps
        .filter((s) => s.id === old.id)
        .map((s) => H.label(s.key, lang) + " +" + (s.to - s.from));
      const talents = Math.floor(hero.level / 5) - Math.floor(old.level / 5) + Number(up && old.level === 0);
      if (talents) gains.unshift(t("Таланты · улучшений ", "Talent advances ") + talents);
      return `<article class="result-hero">${portrait(hero)}
 <div><div class="result-name"><b>${nm(hero)}</b><span class="${up ? "gain" : ""}">${t("ур. ", "Lv. ")}${up ? old.level + " → " : ""}${hero.level}</span></div>
 <div class="result-metrics"><div>HP ${hp} / ${max}${lost ? ' <strong class="hp-lost">−' + lost + '</strong>' : ""}<span class="meter hp-change"><i style="width:${100 * hp / max}%"></i><i style="width:${100 * Math.min(max - hp, lost) / max}%"></i></span>${T.woundBar([hero], true)}</div>
 <div>${t("Опыт", "XP")} ${hero.currentExp} / ${H.xpForLevel(hero)} <strong>+${gained}</strong>${up ? experienceTrack(prev, 100) + experienceTrack(0, end) : experienceTrack(prev, end)}</div></div>
 ${gains.length ? '<small class="gain">↑ ' + gains.join(" · ") + "</small>" : ""}</div></article>`;
    })
    .join("");
  return `<div class="result-totals"><b>${t("Золото", "Gold")} +${r.gold}</b>${r.bounty ? '<b class="gain">' + t("Приказ", "Order") + " +" + r.bounty + "</b>" : ""}${r.souls ? '<b class="souls-gain">' + t("Души", "Souls") + " +" + r.souls + "</b>" : ""}${r.bloodObtained || (r.bloodObtained === undefined && r.blood) ? "<b>" + t("Кровь монстров получена", "Monster blood obtained") + "</b>" : ""}<span>−${hr(r.hours)} · ${t("Усталость", "Fatigue")} +${r.fatigue}</span></div>
<div class="result-team">${cards}</div>
${won ? "<p>" + t("Здоровье после боя без временных HP перевязок. Отдых сначала снимает красные ранения.", "Health after temporary bandages expire. Rest clears red wounds first.") + "</p>" : T.rescue(g)}
${W.captured(g) ? "" : btn("close", t("Продолжить поход", "Continue expedition"), "flag", "primary")}`;
}

function fmtSigned(n) {
  if (!n) return "0";
  return (n > 0 ? "+" : "−") + Math.abs(n).toLocaleString();
}

function plannerTalentChips(slot, mode) {
  const activeChips = (slot.talents?.list || []).map((x) => {
    const isNew = (slot.gainedTalents || []).some((g) => g.key === x.key);
    const kind =
      x.talent.bonusType === 2
        ? "hit"
        : x.talent.bonusType === 1
          ? "dmg"
          : x.talent.bonusType === 4
            ? "hp"
            : "def";
    return `<span class="pl-chip is-${kind}${isNew ? " is-new" : ""}">${isNew ? "★ " : ""}${esc(H.talentText(x.talent, lang))}</span>`;
  });
  const lostChips =
    mode === "now"
      ? (slot.lostTalents || []).map(
          (x) =>
            `<span class="pl-chip is-lost">⚠ ${t("потеряет", "loses")}: ${esc(H.talentText(x.talent, lang))}</span>`,
        )
      : [];
  const all = [...activeChips, ...lostChips];
  if (!all.length) {
    return `<span class="pl-muted">${t("Активных позиционных/соседних талантов нет", "No active slot/adjacency talents")}</span>`;
  }
  return all.join("");
}

function plannerSlotRow(s, mode) {
  const h = s.hero;
  const isLeader = s.pos === 5;
  const clsIcon = icon(["", "sword", "bow", "wand"][s.targetClass] || "sword", 14);
  const origRole = H.roleName(s.origClass, lang);
  const newRole = H.roleName(s.targetClass, lang);
  const posMove =
    s.origPos === 0
      ? `<span class="pl-tag is-reserve">${t("из резерва", "from reserve")} → ${isLeader ? t("Лидер", "Leader") : t("поз. ", "slot ") + s.pos}</span>`
      : s.origPos !== s.pos
        ? `<span class="pl-tag is-move">${s.origPos === 5 ? t("Лидер", "Leader") : t("поз. ", "slot ") + s.origPos} → ${isLeader ? t("Лидер", "Leader") : t("поз. ", "slot ") + s.pos}</span>`
        : `<span class="pl-tag is-same">${t("на месте", "unchanged")}</span>`;

  let roleMeta = "";
  if (mode === "potential") {
    if (isLeader) {
      roleMeta = `<span class="pl-metric">${t("Лидерство рост", "Leadership growth")}: <b>+${s.leadGrowth.plus}</b> / −${s.leadGrowth.minus}</span>`;
    } else {
      const sk = h[H.ATTACK_SKILLS[s.targetClass]];
      const pVal = sk?.expingPlus || 0;
      const mVal = sk?.expingMinus || 0;
      const classBadge = s.classChanged
        ? `<span class="pl-tag is-reclass">${esc(origRole)} → <b>${esc(newRole)}</b>${s.hasGear ? " · " + t("снимет вещи", "unequips gear") : ""}</span>`
        : `<span class="pl-role-pill">${clsIcon} ${esc(newRole)}</span>`;
      roleMeta = `${classBadge}<span class="pl-metric">${t("Рост атаки", "Attack growth")}: <b>${pVal + mVal}</b> (${pVal}/${mVal})</span>`;
    }
  } else {
    const slotFit = isLeader
      ? `<span class="pl-metric">${t("Командование", "Command")}: <b>+${H.commandBonus(h)}%</b></span>`
      : s.preferred
        ? `<span class="pl-role-pill is-fit">${clsIcon} ${esc(newRole)} · +50%</span>`
        : `<span class="pl-role-pill is-off">${clsIcon} ${esc(newRole)} · ${t("не свой слот", "off-slot")}</span>`;
    const hpNote =
      s.hpDelta
        ? `<span class="pl-metric ${s.hpDelta > 0 ? "is-up" : "is-down"}">HP ${fmtSigned(s.hpDelta)}</span>`
        : `<span class="pl-metric">HP ${s.maxHp.toLocaleString()}</span>`;
    roleMeta = `${slotFit}${hpNote}`;
  }

  const slotLabel = isLeader
    ? `<span class="pl-pos is-lead">⚑ 5</span>`
    : `<span class="pl-pos${s.preferred ? " is-fit" : " is-off"}">${s.pos}</span>`;

  return `<article class="pl-row${s.classChanged ? " is-reclass" : ""}">
    ${slotLabel}
    <div class="pl-hero-cell">${portrait(h)}<div><b>${nm(h)}</b><small>${t("ур. ", "Lv. ")}${h.level} · ${posMove}</small></div></div>
    <div class="pl-detail-cell">
      <div class="pl-meta-line">${roleMeta}</div>
      <div class="pl-talents">${plannerTalentChips(s, mode)}</div>
    </div>
  </article>`;
}

export function plannerDialog(g, ui) {
  const p = W.party(g);
  const roster = W.crew(g);
  const activeCount = roster.filter((h) => h.groupId === 1).length;
  const reserveCount = roster.length - activeCount;
  const st = (ui.planner ??= {
    tab: "now",
    useReserve: false,
    allowOffSlot: false,
    trials: 10,
    combat: null,
    combatPick: 0,
    running: false,
  });
  if (reserveCount <= 0) st.useReserve = false;

  const tabs = [
    ["now", t("1. Прямо сейчас", "1. Right now")],
    ["potential", t("2. Потенциал", "2. Potential")],
    ["combat", t("3. Боевой подбор", "3. Combat trial")],
  ];

  const tabBar = `<div class="pl-tabs" role="tablist">${tabs
    .map(
      ([id, label]) =>
        `<button type="button" role="tab" aria-selected="${st.tab === id}" class="pl-tab${st.tab === id ? " active" : ""}" data-act="plannerTab:${id}"${st.running ? " disabled" : ""}>${label}</button>`,
    )
    .join("")}</div>`;

  let controls = "";
  let body = "";
  let canConfirm = false;
  let confirmLabel = t("Подтвердить и применить", "Confirm & apply");
  let confirmNote = "";

  if (st.tab === "now" || st.tab === "potential") {
    const planRes =
      st.tab === "now"
        ? T.planSmartNow(g, { useReserve: st.useReserve, allowOffSlot: st.allowOffSlot })
        : T.planSmartPotential(g, { useReserve: st.useReserve, allowOffSlot: st.allowOffSlot });

    const scopeHtml =
      reserveCount > 0
        ? `<div class="pl-scope">
            <button type="button" class="tiny-btn${!st.useReserve ? " primary" : ""}" data-act="plannerScope:0">${t("Текущий строй", "Active line")} (${activeCount})</button>
            <button type="button" class="tiny-btn${st.useReserve ? " primary" : ""}" data-act="plannerScope:1">${t("С резервом", "With reserve")} (${roster.length})</button>
          </div>`
        : "";

    controls = `<div class="pl-controls">
      ${scopeHtml}
      <label class="pl-check">
        <input type="checkbox" data-change="plannerOffSlot"${st.allowOffSlot ? " checked" : ""} />
        <span>${t("Разрешить выбор не своей позиции", "Allow off-role positions")}</span>
      </label>
    </div>`;

    if (!planRes) {
      body = `<p class="pl-empty">${t("В отряде нет героев для расчёта строя.", "No heroes available for formation planning.")}</p>`;
    } else {
      const m = planRes.metrics;
      const b = planRes.baseline;
      const summaryItems =
        st.tab === "now"
          ? [
              [
                t("Лидерство", "Leadership"),
                `${b ? "+" + b.leadBonus + "% → " : ""}<b>+${m.leadBonus}%</b>`,
              ],
              [
                t("Макс. здоровье", "Max HP"),
                `<b>${m.totalMaxHp.toLocaleString()}</b>${planRes.hpDelta ? ` <small class="${planRes.hpDelta > 0 ? "is-up" : "is-down"}">(${fmtSigned(planRes.hpDelta)})</small>` : ""}`,
              ],
              [
                t("Профильные места", "Preferred slots"),
                `<b>${m.preferredCount} / ${Math.min(4, planRes.slots.filter((s) => s.pos < 5).length)}</b>`,
              ],
              [
                t("Таланты строя", "Active talents"),
                `<b>${t("поп.", "hit")} +${m.totalHit}% · ${t("урон", "dmg")} +${m.totalDmg}% · HP +${m.totalHpPct}%</b>`,
              ],
            ]
          : [
              [
                t("Лидер (рост)", "Leader (growth)"),
                planRes.slots.find((s) => s.pos === 5)
                  ? `<b>+${planRes.slots.find((s) => s.pos === 5).leadGrowth.plus}</b> / −${planRes.slots.find((s) => s.pos === 5).leadGrowth.minus}`
                  : "—",
              ],
              [
                t("Сумма роста атаки (4 бойца)", "Attack growth sum (4 fighters)"),
                `${b ? b.totalAtkGrowth + " → " : ""}<b>${m.totalAtkGrowth}</b>`,
              ],
              [
                t("Профильные места", "Preferred slots"),
                `<b>${m.preferredCount} / ${Math.min(4, planRes.slots.filter((s) => s.pos < 5).length)}</b>`,
              ],
              [
                t("Таланты строя", "Active talents"),
                `<b>${t("поп.", "hit")} +${m.totalHit}% · ${t("урон", "dmg")} +${m.totalDmg}% · HP +${m.totalHpPct}%</b>`,
              ],
            ];

      const summary = `<div class="pl-summary">${summaryItems
        .map(([k, v]) => `<div><small>${k}</small><span>${v}</span></div>`)
        .join("")}</div>`;

      const explain =
        st.tab === "now"
          ? `<p class="pl-hint">${t(
              "Оптимизирует текущую боевую силу без смены классов и снаряжения: учитывает лидерство, урон, точность, здоровье и все активные таланты (включая соседство слота 4 с лидером в слоте 5).",
              "Optimizes immediate combat power without changing classes or gear: accounts for leadership, damage, accuracy, HP, and all active talents (including slot 4 adjacency with the leader in slot 5).",
            )}</p>`
          : `<p class="pl-hint">${t(
              "Долгосрочный потенциал без привязки к текущим статам: лидер выбирается строго по удачному росту лидерства (при равенстве — по неудачному), бойцы — по сумме удачного и неудачного роста атаки. Затем позиции подбираются под таланты (попадание → урон → здоровье → защита).",
              "Long-term potential independent of current stats: leader is chosen strictly by successful leadership growth (tie-break: failed growth), fighters by total attack growth (hit + miss). Positions are then tuned for talents (hit → damage → HP → defence).",
            )}</p>`;

      let warnHtml = "";
      if (st.tab === "potential" && planRes.gearStrippedHeroes.length > 0) {
        const names = planRes.gearStrippedHeroes
          .map((s) => `${nm(s.hero)} (${H.roleName(s.origClass, lang)} → ${H.roleName(s.targetClass, lang)})`)
          .join(", ");
        const line1 = `<p class="pl-warn-line">⚠ ${t(
          "ВНИМАНИЕ: смена класса снимет текущее оружие и доспех у следующих героев и переключит их на пустые слоты (снятые вещи отправятся на Склад, новое снаряжение нужно надеть вручную): ",
          "WARNING: changing class will unequip current weapon and armour from these heroes, leaving empty gear slots (removed items move to Storage; new gear is not equipped automatically): ",
        )}<b>${names}</b>.</p>`;
        let line2 = "";
        if (planRes.noForgeInWorld) {
          line2 = `<p class="pl-warn-line is-critical">⛔ ${t(
            "КУЗНЯ НЕДОСТУПНА: в этом мире ещё нет городов с кузницей — герои останутся без снаряжения до постройки кузни!",
            "FORGE UNAVAILABLE: there are no towns with a smithy in this world yet — these heroes will stay unarmed until a smithy is built!",
          )}</p>`;
        } else if (planRes.notInTown) {
          line2 = `<p class="pl-warn-line is-critical">⛔ ${t(
            "КУЗНЯ СЕЙЧАС НЕДОСТУПНА: отряд находится вне своего поселения на поверхности — надеть новое снаряжение со Склада можно только вернувшись в город!",
            "FORGE CURRENTLY UNAVAILABLE: the company is outside your surface settlements — you can only equip replacement gear from Storage after returning to a town!",
          )}</p>`;
        }
        warnHtml = `<div class="pl-warn-box">${line1}${line2}</div>`;
      }

      const rows = `<div class="pl-slots">${planRes.slots.map((s) => plannerSlotRow(s, st.tab)).join("")}</div>`;
      body = explain + summary + warnHtml + rows;

      const blockedByBattle = st.tab === "potential" && planRes.equipmentLocked && planRes.slots.some((s) => s.classChanged);
      canConfirm = planRes.changed && !blockedByBattle;
      if (blockedByBattle) {
        confirmNote = t("Смена класса недоступна во время активного боя.", "Class changes are locked during an active battle.");
      } else if (!planRes.changed) {
        confirmNote = t("Текущий строй уже совпадает с этим вариантом.", "Current formation already matches this recommendation.");
      }
    }
  } else {
    // Tab 3: Combat Trial
    const c = st.combat;
    const totalPerms = activeCount >= 2 ? [1, 1, 2, 6, 24, 120][activeCount] || 120 : 0;
    const sliderHtml = `<div class="pl-combat-bar">
      <div class="pl-slider-wrap">
        <label for="pl-trials-range">${t("Прогонов на уровень", "Trials per level")}: <b data-pl-trials-out>${st.trials}</b></label>
        <input id="pl-trials-range" type="range" min="5" max="25" step="1" value="${st.trials}" data-planner-trials${st.running ? " disabled" : ""} />
        <small>${t(
          "Больше прогонов — точнее потолок 100%-побед, но дольше расчёт (перебираются все " + totalPerms + " расстановок текущего строя, включая любые позиции и лидера).",
          "More trials give a tighter 100%-win ceiling at a longer runtime (tests all " + totalPerms + " permutations of the active line across all slots & leaders).",
        )}</small>
      </div>
      <div class="pl-combat-btns">
        ${
          st.running
            ? btn("plannerCombatStop", t("Остановить", "Stop"), "cross", "soft")
            : btn(
                "plannerCombatRun",
                c ? t("Пересчитать", "Recalculate") : t("Провести расчёт", "Run calculation"),
                "swords",
                "primary",
                activeCount < 2 ? "disabled" : "",
              )
        }
      </div>
    </div>`;

    const progressHtml = `<div class="pl-progress" data-pl-progress${st.running ? "" : " hidden"}>
      <div class="pl-progress-head">
        <span data-pl-progress-text>${t("Перебор расстановок…", "Testing formations…")}</span>
        <b data-pl-progress-pct>0%</b>
      </div>
      <div class="pl-progress-bar"><i data-pl-progress-fill style="width:0%"></i></div>
    </div>`;

    let resultsHtml = "";
    if (activeCount < 2) {
      resultsHtml = `<div class="pl-empty-box">${t("Для боевого подбора нужно минимум 2 героя в боевом строю.", "At least 2 active fighters are required for combat trials.")}</div>`;
    } else if (!c && !st.running) {
      resultsHtml = `<div class="pl-empty-box">
        <b>${t("Боевой подбор по реальному потолку побед", "Combat trial by real 100%-win ceiling")}</b>
        <p>${t(
          "Алгоритм берёт текущие классы и снаряжение вашего строя, перебирает все возможные перестановки позиций и лидера без ограничений, и находит Топ-3 разных строя с самым высоким уровнем побеждённого противника.",
          "Uses your current line's classes and gear, searches all possible slot and leader permutations without slot restrictions, and finds the Top 3 distinct formations with the highest 100%-win enemy strength.",
        )}</p>
        <p class="pl-muted">${t(
          "Настройте число прогонов ползунком выше и нажмите «Провести расчёт». Расчёт идёт для здорового строя.",
          "Adjust trial count with the slider above and press Run calculation. Simulated at full health.",
        )}</p>
      </div>`;
    } else if (c && c.top3.length > 0) {
      const shortPos = (pos) => (pos === 5 ? t("Лид.", "Lead") : String(pos));
      const renderMiniSlots = (slots, showMoves) =>
        slots
          .map((s) => {
            const clsIcon = icon(["", "sword", "bow", "wand"][s.targetClass] || "sword", 13);
            const moved = showMoves && s.origPos !== s.pos;
            const moveTag = moved
              ? `<span class="pl-move-arrow" title="${esc(
                  t(
                    "Смена позиции без смены класса: поз. " + shortPos(s.origPos) + " → поз. " + shortPos(s.pos),
                    "Position swap only (class unchanged): slot " + shortPos(s.origPos) + " → slot " + shortPos(s.pos),
                  ),
                )}">⇄ ${shortPos(s.origPos)}→${shortPos(s.pos)}</span>`
              : "";
            return `<div class="pl-mini-slot${s.pos === 5 ? " is-lead" : s.preferred ? " is-fit" : " is-off"}${moved ? " is-moved" : ""}">
              <span class="pl-mini-pos">${s.pos === 5 ? "⚑ 5" : s.pos}</span>
              ${portrait(s.hero)}
              <div><b>${esc(H.heroName(s.hero, lang).split(" ")[0])}</b><small>${clsIcon} ${esc(H.roleName(s.targetClass, lang))}</small>${moveTag}</div>
            </div>`;
          })
          .join("");

      const hasCurrentInTop = c.top3.some((e) => e.isCurrent);
      const baseNote = `<div class="pl-combat-base">
        <span>${
          c.currentEntry
            ? `${t("Текущий строй", "Current formation")}: <b>${t("победил ур. ", "beat Lv. ")}${c.currentCeiling}</b>${c.currentCeiling < 2000 ? ` <small>(${t("проиграл ур. ", "lost at Lv. ")}${c.currentCeiling + 1})</small>` : ""}`
            : t("Без смены классов — подбираются только перестановки позиций (⇄)", "Classes unchanged — position swaps only (⇄)")
        }</span>
        <span>${t("Проверено расстановок", "Formations tested")}: <b>${c.tested} / ${c.total}</b> · ${t("прогонов", "trials")}: <b>${c.trials}</b></span>
      </div>`;

      const cards = c.top3
        .map((entry, idx) => {
          const picked = st.combatPick === idx;
          const movedCount = entry.slots.filter((s) => s.origPos !== s.pos).length;
          const delta = c.currentEntry ? entry.ceiling - c.currentCeiling : null;
          const deltaTxt =
            delta == null
              ? ""
              : delta > 0
                ? `<span class="pl-delta is-up">+${delta}</span>`
                : delta < 0
                  ? `<span class="pl-delta is-down">${delta}</span>`
                  : `<span class="pl-delta">${t("как сейчас", "same")}</span>`;
          const swapNote = entry.isCurrent
            ? `<span class="pl-move-pill is-same">${t("без перестановок", "no swaps")}</span>`
            : `<span class="pl-move-pill" title="${esc(
                t("Классы и снаряжение не меняются — только смена позиций", "Classes and gear stay the same — position swaps only"),
              )}">⇄ ${t("только позиции", "positions only")} (${movedCount})</span>`;
          return `<div class="pl-top-card${picked ? " selected" : ""}" data-act="plannerPick:${idx}" role="button" tabindex="0">
            <div class="pl-top-head">
              <div class="pl-top-rank">
                <span class="pl-rank-badge">#${idx + 1}</span>
                <b>${t("Топ ", "Top ")}${idx + 1}${entry.isCurrent ? " · " + t("текущий строй", "current") : ""}</b>
                ${swapNote}
              </div>
              <div class="pl-top-ceil">
                <strong>${t("Победил врага ур. ", "Beat enemy Lv. ")}${entry.ceiling}</strong>
                ${entry.failedAt ? `<small>${t("проиграл ур. ", "lost at Lv. ")}${entry.failedAt} (${entry.nextWins}/${entry.trials})</small>` : ""}
                ${deltaTxt}
              </div>
            </div>
            <div class="pl-mini-line">${renderMiniSlots(entry.slots, !entry.isCurrent)}</div>
            <div class="pl-top-foot">
              <span>${t("Лидерство", "Leadership")} +${entry.metrics.leadBonus}%</span>
              <span>HP ${entry.metrics.totalMaxHp.toLocaleString()}</span>
              <span>${t("Проф. слотов", "Preferred")} ${entry.preferredCount}/${Math.min(4, entry.slots.filter((x) => x.pos < 5).length)}</span>
              <span>${t("Таланты", "Talents")}: ${t("поп.", "hit")} +${entry.metrics.totalHit}%, ${t("урон", "dmg")} +${entry.metrics.totalDmg}%, HP +${entry.metrics.totalHpPct}%</span>
            </div>
          </div>`;
        })
        .join("");

      const currentRefCard =
        !hasCurrentInTop && c.currentEntry
          ? `<div class="pl-current-card">
              <div class="pl-top-head">
                <div class="pl-top-rank">
                  <span class="pl-rank-badge is-current">${t("Текущий", "Current")}</span>
                  <b>${t("Текущий строй (не вошёл в Топ-3)", "Current formation (outside Top 3)")}</b>
                </div>
                <div class="pl-top-ceil">
                  <strong>${t("Победитель врага ур. ", "Defeats enemy Lv. ")}${c.currentEntry.ceiling}</strong>
                  ${c.currentEntry.failedAt ? `<small>${t("проиграл ур. ", "lost at Lv. ")}${c.currentEntry.failedAt} (${c.currentEntry.nextWins}/${c.currentEntry.trials})</small>` : ""}
                </div>
              </div>
              <div class="pl-mini-line">${renderMiniSlots(c.currentEntry.slots, false)}</div>
              <div class="pl-top-foot">
                <span>${t("Лидерство", "Leadership")} +${c.currentEntry.metrics.leadBonus}%</span>
                <span>HP ${c.currentEntry.metrics.totalMaxHp.toLocaleString()}</span>
                <span>${t("Проф. слотов", "Preferred")} ${c.currentEntry.preferredCount}/${Math.min(4, c.currentEntry.slots.filter((x) => x.pos < 5).length)}</span>
                <span>${t("Таланты", "Talents")}: ${t("поп.", "hit")} +${c.currentEntry.metrics.totalHit}%, ${t("урон", "dmg")} +${c.currentEntry.metrics.totalDmg}%, HP +${c.currentEntry.metrics.totalHpPct}%</span>
              </div>
            </div>`
          : "";

      resultsHtml = baseNote + `<div class="pl-top-list">${cards}${currentRefCard}</div>`;

      const pickedEntry = c.top3[st.combatPick];
      canConfirm = !st.running && !!pickedEntry && !pickedEntry.isCurrent;
      if (pickedEntry?.isCurrent) {
        confirmNote = t("Выбранный вариант совпадает с текущим строем.", "Selected top option matches your current formation.");
      }
    }

    body = sliderHtml + progressHtml + resultsHtml;
  }

  return `<div class="planner-modal">
    <div class="pl-company-head"><b>${esc(W.partyName(p, lang))}</b><small>${t("В строю", "Active")} ${activeCount}/5${reserveCount ? " · " + t("В резерве", "Reserve") + " " + reserveCount : ""}</small></div>
    ${tabBar}
    ${controls}
    <div class="pl-body">${body}</div>
    <div class="pl-footer">
      <span class="pl-foot-note">${confirmNote}</span>
      <div class="pl-foot-actions">
        ${btn("close", t("Закрыть", "Close"), "cross", "soft")}
        ${btn("plannerApply", confirmLabel, "check", "primary", canConfirm && !st.running ? "" : "disabled")}
      </div>
    </div>
  </div>`;
}

// ============================================================================
// Royal Tournament Dialog & Two-Sided Battle Report (v0.15ia)
// ============================================================================

function tournamentCompanyLevel(g, partyId) {
  const line = W.crew(g, partyId).filter((h) => h.groupId === 1);
  return line.reduce((s, h) => s + (h.level || 0), 0);
}

function renderTournamentHallOfFame(g) {
  const hist = g.tournamentHistory || [];
  if (!hist.length) return "";
  const rows = hist
    .slice(0, 12)
    .map(
      (e) =>
        `<div class="tr-hof-row">
          <span class="tr-hof-id">#${e.id}</span>
          <div class="tr-hof-main">
            <b>🏆 ${esc(e.championName?.[lang] || "—")}</b>
            <small>${t("Финалист", "Runner-up")}: ${esc(e.runnerUpName?.[lang] || "—")} · ${e.participants} ${t("отр.", "co.")} · ${e.rounds} ${t("раунд.", "rds")}</small>
          </div>
          <span class="tr-hof-meta">${t("Мир #", "World #")}${e.world || 1} · ${t("день ", "day ")}${e.finishedDay}</span>
        </div>`,
    )
    .join("");
  return `<section class="tr-hof">
    <h4>🏆 ${t("Летопись турниров", "Tournament Hall of Fame")}</h4>
    <div class="tr-hof-list">${rows}</div>
  </section>`;
}

export function tournamentDialog(g, ui) {
  W.ensureTournamentState(g);
  const cap = W.capitalCity(g);
  const tr = g.tournament;
  const champParty = g.championPartyId
    ? g.parties.find((p) => p.id === g.championPartyId)
    : null;
  const lastChamp = g.tournamentHistory?.[0] || null;
  const champLabel = champParty
    ? W.partyName(champParty, lang)
    : lastChamp?.championName?.[lang] || null;

  const topStrip = `<div class="tr-head-strip">
    <div>
      <small>${t("Столица", "Capital")}</small>
      <b>${cap ? esc(W.siteName(cap, lang)) + " (" + cap.x + ", " + cap.y + ")" : t("Не назначена", "None")}</b>
    </div>
    <div>
      <small>${t("Отряды похода", "Expedition companies")}</small>
      <b>${g.parties.length}</b>
    </div>
    <div>
      <small>${t("Действующий чемпион", "Reigning Champion")}</small>
      <b>${champLabel ? "🏆 " + esc(champLabel) : "—"}</b>
    </div>
  </div>`;

  if (!tr) {
    const canStart = !!cap && g.parties.length >= 2 && !g.battle;
    const partyCards = g.parties
      .map((p) => {
        const line = W.crew(g, p.id).filter((h) => h.groupId === 1);
        const lv = line.reduce((s, h) => s + (h.level || 0), 0);
        const isChamp = p.id === g.championPartyId;
        const inCap = cap && !p.plane && W.distance(p, cap) === 0;
        const wounded = line.some((h) => (h.health?.damage || 0) > 0 || (h.health?.bonusDamage || 0) > 0);
        return `<div class="tr-roster-chip${isChamp ? " is-champ" : ""}">
          <b>${isChamp ? "🏆 " : ""}${esc(W.partyName(p, lang))}</b>
          <small>${t("Строй", "Line")} ${line.length}/5 · ${t("ур. ", "Lv. ")}${lv} · ${
            inCap ? t("в Столице", "in Capital") : t("в пути", "away")
          }${wounded ? " · " + t("ранен", "injured") : ""}</small>
        </div>`;
      })
      .join("");
    const blocker = !cap
      ? `<p class="reason">${esc(W.refusal("tournamentNoCapital")[lang])}</p>`
      : g.parties.length < 2
        ? `<p class="reason">${esc(W.refusal("tournamentMinParties")[lang])}</p>`
        : "";
    return `<div class="tr-modal">
      ${topStrip}
      <section class="tr-rules-box">
        <p>${t(
          "Все текущие отряды похода попадут в случайную сетку на выбывание. Состав активных пятёрок зафиксируется до вылета отряда или финала (порядок 1–5, классы и снаряжение менять можно).",
          "All current expedition companies enter a random single-elimination bracket. Active 5-hero lineups lock until a company is eliminated or the tournament ends (slot order 1–5, classes, and gear may still change).",
        )}</p>
        <p class="tr-muted">${t(
          "Для каждого матча оба отряда должны находиться в Столице, иметь 100% здоровья ведущей пятёрки и не менее 24 часов. Бои идут в режиме наблюдения без золота, Душ, крови и исцеления Каннибала — с реальными ранами, усталостью, опытом и пассивками.",
          "For each match, both companies must be in the Capital with 100% active-line HP and at least 24 hours. Matches run in pure spectator mode with no gold, Souls, blood, or Cannibal heal — real wounds, fatigue, XP, and skill-ups apply.",
        )}</p>
      </section>
      <div class="tr-roster-grid">${partyCards}</div>
      ${blocker}
      <div class="tr-start-bar">
        ${btn("tourStart", t("Начать Королевский турнир", "Start Royal Tournament"), "swords", "primary", canStart ? "" : "disabled")}
        ${btn("close", t("Закрыть", "Close"), "cross", "soft")}
      </div>
      ${renderTournamentHallOfFame(g)}
    </div>`;
  }

  // Active tournament bracket
  const roundsMap = new Map();
  for (const m of tr.matches) {
    if (!roundsMap.has(m.round)) roundsMap.set(m.round, []);
    roundsMap.get(m.round).push(m);
  }
  const roundNums = [...roundsMap.keys()].sort((a, b) => b - a);

  const renderMatch = (m) => {
    const aChamp = m.aId === g.championPartyId ? "🏆 " : "";
    const bChamp = m.bId === g.championPartyId ? "🏆 " : "";
    const aName = esc(m.aName?.[lang] || "#" + m.aId);
    const bName = m.bName ? esc(m.bName[lang]) : "";
    if (m.outcome === "bye") {
      return `<div class="tr-match is-bye">
        <span class="tr-badge is-bye">→</span>
        <div class="tr-match-names">
          <b>${aChamp}${aName}</b>
          <small>${t("Автоматический проход в следующий раунд (нечётное число участников)", "Advances automatically with a bye (odd number of entrants)")}</small>
        </div>
      </div>`;
    }
    if (m.status === "done") {
      const isDraw = m.outcome === "draw";
      const aWin = m.outcome === "a";
      const bWin = m.outcome === "b";
      return `<div class="tr-match is-done${isDraw ? " is-draw" : ""}">
        <span class="tr-badge ${isDraw ? "is-draw" : "is-done"}">${isDraw ? "🤝" : "✓"}</span>
        <div class="tr-match-names">
          <div class="tr-pair">
            <b class="${aWin ? "is-winner" : isDraw ? "is-draw-side" : "is-loser"}">${aChamp}${aName}</b>
            <span class="tr-vs">vs</span>
            <b class="${bWin ? "is-winner" : isDraw ? "is-draw-side" : "is-loser"}">${bChamp}${bName}</b>
          </div>
          <small>${
            isDraw
              ? t("Ничья · оба отряда прошли в следующий раунд", "Draw · both companies advanced to the next round")
              : t("Победитель", "Winner") + ": " + (aWin ? aName : bName)
          }${m.hours ? " · " + hr(m.hours) : ""}</small>
        </div>
      </div>`;
    }
    const st = W.tournamentMatchStatus(g, m.id);
    const ready = !!st?.ready;
    const diagOpen = ui.tourDiagId === m.id;
    const aLv = tournamentCompanyLevel(g, m.aId);
    const bLv = tournamentCompanyLevel(g, m.bId);
    const diagHtml =
      diagOpen && !ready
        ? `<div class="tr-diag-box">
            ${
              st.a.issues.length
                ? `<div class="tr-diag-side"><b>${aName}:</b><ul>${st.a.issues
                    .map((i) => "<li>" + esc(i[lang]) + "</li>")
                    .join("")}</ul></div>`
                : `<div class="tr-diag-side is-ok"><b>${aName}:</b> ${t("готов к бою ✓", "ready to fight ✓")}</div>`
            }
            ${
              st.b.issues.length
                ? `<div class="tr-diag-side"><b>${bName}:</b><ul>${st.b.issues
                    .map((i) => "<li>" + esc(i[lang]) + "</li>")
                    .join("")}</ul></div>`
                : `<div class="tr-diag-side is-ok"><b>${bName}:</b> ${t("готов к бою ✓", "ready to fight ✓")}</div>`
            }
          </div>`
        : "";
    return `<div class="tr-match is-pending${ready ? " is-ready" : " is-blocked"}">
      <div class="tr-match-row">
        ${
          ready
            ? `<span class="tr-ready-ok" title="${esc(t("Оба отряда готовы к бою", "Both companies are ready"))}">✓</span>`
            : `<button type="button" class="tr-ready-no" data-act="tourDiag:${m.id}" aria-expanded="${diagOpen}" title="${esc(t("Нажмите, чтобы узнать причины неготовности", "Click to view readiness issues"))}">✕</button>`
        }
        <div class="tr-match-names">
          <div class="tr-pair">
            <b>${aChamp}${aName} <small class="tr-lv">(${t("ур. ", "Lv. ")}${aLv})</small></b>
            <span class="tr-vs">vs</span>
            <b>${bChamp}${bName} <small class="tr-lv">(${t("ур. ", "Lv. ")}${bLv})</small></b>
          </div>
          <small>${
            ready
              ? t("Оба отряда в Столице, восстановлены и готовы", "Both companies are in the Capital, healed, and ready")
              : t("Не готовы к матчу — нажмите на красный крестик, чтобы увидеть причины", "Not ready — click the red cross to inspect issues")
          }</small>
        </div>
        <div class="tr-match-actions">
          ${btn("tourFast:" + m.id, t("Быстрый бой", "Fast battle"), "swords", "primary", ready ? "" : "disabled")}
          ${btn("tourWatch:" + m.id, t("Смотреть", "Watch"), "eye", "soft", ready ? "" : "disabled")}
        </div>
      </div>
      ${diagHtml}
    </div>`;
  };

  const roundsHtml = roundNums
    .map((rNum) => {
      const list = roundsMap.get(rNum) || [];
      const isCur = rNum === tr.round;
      const pendingCnt = list.filter((m) => m.status === "pending").length;
      const isFinalRound = isCur && tr.activeIds.length === 2;
      const heading = isFinalRound
        ? t("Финал · Раунд ", "Final · Round ") + rNum
        : t("Раунд ", "Round ") + rNum;
      return `<section class="tr-round${isCur ? " is-current" : " is-past"}">
        <div class="tr-round-head">
          <h4>${heading}</h4>
          <small>${
            isCur
              ? pendingCnt > 0
                ? t("Осталось матчей: ", "Matches left: ") + pendingCnt
                : t("Раунд завершён", "Round complete")
              : t("Завершён", "Completed")
          }</small>
        </div>
        <div class="tr-match-list">${list.map(renderMatch).join("")}</div>
      </section>`;
    })
    .join("");

  return `<div class="tr-modal">
    ${topStrip}
    <div class="tr-active-bar">
      <b>🏆 ${t("Королевский турнир #", "Royal Tournament #")}${tr.id}</b>
      <span>${t("Раунд ", "Round ")}${tr.round} · ${t("в сетке ", "remaining ")}${tr.activeIds.length} / ${tr.participants}</span>
      <small>${t("День старта: ", "Started day: ")}${tr.startedDay}</small>
    </div>
    ${roundsHtml}
    <div class="tr-start-bar">
      ${btn("close", t("К карте", "Close"), "cross", "soft")}
    </div>
    ${renderTournamentHallOfFame(g)}
  </div>`;
}

export function tournamentBattleReport(g, r) {
  const renderSide = (side, isDraw) => {
    const cards = (side.fighters || [])
      .map((old) => {
        const hero = g.heroes.find((h) => h.id === old.id);
        if (!hero) return "";
        const [hp, max] = T.healthPair(g, hero);
        const lost = Math.max(0, (old.hp ?? hp) - hp);
        const gained =
          hero.currentExp -
          old.xp +
          50 * (hero.level - old.level) * (hero.level + old.level + 1);
        const prev = Math.min(100, (100 * old.xp) / old.limit);
        const end = Math.min(100, (100 * hero.currentExp) / H.xpForLevel(hero));
        const up = hero.level > old.level;
        const gains = (side.skillUps || [])
          .filter((s) => s.id === old.id)
          .map((s) => H.label(s.key, lang) + " +" + (s.to - s.from));
        const talents =
          Math.floor(hero.level / 5) -
          Math.floor(old.level / 5) +
          Number(up && old.level === 0);
        if (talents)
          gains.unshift(t("Таланты · улучшений ", "Talent advances ") + talents);
        return `<article class="result-hero">${portrait(hero)}
          <div><div class="result-name"><b>${nm(hero)}</b><span class="${up ? "gain" : ""}">${t("ур. ", "Lv. ")}${up ? old.level + " → " : ""}${hero.level}</span></div>
          <div class="result-metrics"><div>HP ${hp} / ${max}${lost ? ' <strong class="hp-lost">−' + lost + "</strong>" : ""}<span class="meter hp-change"><i style="width:${(100 * hp) / max}%"></i><i style="width:${(100 * Math.min(max - hp, lost)) / max}%"></i></span>${T.woundBar([hero], true)}</div>
          <div>${t("Опыт", "XP")} ${hero.currentExp} / ${H.xpForLevel(hero)} <strong>+${gained}</strong>${up ? experienceTrack(prev, 100) + experienceTrack(0, end) : experienceTrack(prev, end)}</div></div>
          ${gains.length ? '<small class="gain">↑ ' + gains.join(" · ") + "</small>" : ""}</div></article>`;
      })
      .join("");
    const badge = isDraw
      ? `<span class="tr-side-badge is-draw">${t("Ничья · проходит дальше", "Draw · advances")}</span>`
      : side.won
        ? r.champion
          ? `<span class="tr-side-badge is-win">🏆 ${t("Чемпион", "Champion")}</span>`
          : `<span class="tr-side-badge is-win">${t("Победа · проходит дальше", "Victory · advances")}</span>`
        : `<span class="tr-side-badge is-loss">${t("Поражение · выбыл из сетки", "Defeat · eliminated")}</span>`;
    return `<section class="tr-report-col${side.won ? " is-win" : isDraw ? " is-draw" : " is-loss"}">
      <div class="tr-report-col-head">
        <div>
          <b>${esc(side.name?.[lang] || "—")}</b>
          <small>${t("Часы: ", "Hours: ")}${side.moveAfter} ${t("ч", "h")} · ${t("Усталость: ", "Fatigue: ")}${side.fatigueAfter}</small>
        </div>
        ${badge}
      </div>
      <div class="result-team">${cards}</div>
    </section>`;
  };

  const isDraw = r.status === "draw";
  const champBanner = r.champion
    ? `<div class="tr-champ-banner">
        <h3>🏆 ${t("Чемпион Королевского турнира #", "Champion of Royal Tournament #")}${r.champion.id}: ${esc(r.champion.championName?.[lang] || "—")}</h3>
        <p>${t("Финалист: ", "Runner-up: ")}${esc(r.champion.runnerUpName?.[lang] || "—")} · ${r.champion.participants} ${t("участников", "entrants")} · ${r.champion.rounds} ${t("раунд.", "rounds")}</p>
      </div>`
    : r.roundAdvanced
      ? `<div class="tr-advance-banner">${t("Все матчи раунда завершены — сформирована сетка следующего раунда!", "All round matches finished — next round bracket is ready!")}</div>`
      : "";

  return `<div class="tr-report">
    ${champBanner}
    <div class="result-totals">
      <b>${
        isDraw
          ? t("Ничья — оба отряда проходят дальше", "Draw — both companies advance")
          : t("Победитель", "Winner") +
            ": " +
            esc((r.left.won ? r.left.name : r.right.name)?.[lang] || "—")
      }</b>
      ${r.forcedFinish ? "<span>" + t("Завершено принудительно", "Force-finished") + "</span>" : ""}
      <span>−${hr(r.hours)} · ${t("Усталость", "Fatigue")} +${r.fatigue}</span>
    </div>
    <div class="tr-report-grid">
      ${renderSide(r.left, isDraw)}
      ${renderSide(r.right, isDraw)}
    </div>
    <p class="tr-muted">${t(
      "В турнирных боях отключены золото, Души, кровь монстров и исцеление Каннибала. Все раны, опыт, навыки и долг часов сохраняются у обоих отрядов.",
      "Gold, Souls, monster blood, and Cannibal healing are disabled in tournament matches. Real wounds, XP, skills, and time debt remain for both companies.",
    )}</p>
    <div class="tr-start-bar">
      ${btn("close", t("Вернуться к турниру", "Return to tournament"), "swords", "primary")}
    </div>
  </div>`;
}
