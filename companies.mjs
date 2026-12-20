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
    others = W.rebirthCandidates(g, h).sort(
      (a, b) => a.level - b.level || attrSum(a) - attrSum(b) || a.id - b.id,
    ),
    donor = others.find((v) => v.id === ui.donor) || null,
    points = H.rebirthGain(h),
    minLevel = H.rebirthMinDonorLevel(h),
    inTown = W.siteAt(g)?.type === "city" && !W.enemyAt(g),
    roster = g.heroes.filter((q) => q.groupId !== 666),
    readyCount = roster.filter((q) => q.level >= 10).length,
    hSum = attrSum(h),
    hParty = parties.get(h.partyId),
    confirming = !!(ui.rebirthConfirm && donor && points > 0),
    alloc = ui.rbAlloc || { str: 0, dex: 0, mag: 0, chr: 0 },
    manualPts = H.ATTRIBUTES.reduce((s, k) => s + Math.max(0, Math.trunc(alloc[k] || 0)), 0),
    soulsCost = manualPts * W.DARK_COSTS.rebirthStat.souls,
    bloodAdd = manualPts * W.DARK_COSTS.rebirthStat.blood,
    curBlood = h.demonBlood || 0,
    nextBlood = Math.min(100, curBlood + bloodAdd),
    willBecomeMH = curBlood < 100 && nextBlood >= 100,
    souls = g.souls || 0,
    canAffordSouls = souls >= soulsCost;
  const donorPartyName = (d) =>
    d.partyId === h.partyId
      ? t("ваш отряд", "your company")
      : W.partyName(parties.get(d.partyId), lang);
  const cost =
    donor && W.crew(g, donor.partyId).length === 1
      ? t(
          "Груз, кровь, долг времени и усталость отряда донора перейдут к вам.",
          "You inherit the donor company’s cargo, blood, time debt and fatigue.",
        )
      : "";
  const survivorCard =
    '<div class="rb-card rb-survivor"><span class="rb-tag">' +
    t("Перерождается · останется", "Reborn · stays") +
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
    labelLine(
      t("Нужен донор", "Donor required"),
      t("от ур. " + minLevel + " (½ ур.)", "Lv. " + minLevel + "+ (½ Lv.)"),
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
  const donorCard = (d) =>
    '<div class="rb-card rb-sacrifice"><span class="rb-tag">' +
    t("Будет уничтожен навсегда", "Destroyed permanently") +
    '</span><div class="rb-card-head">' +
    portrait(d) +
    "<div><b>" +
    nm(d) +
    "</b><small>" +
    role(d) +
    " · " +
    esc(donorPartyName(d)) +
    "</small></div></div>" +
    labelLine(t("Уровень", "Level"), t("ур. ", "Lv. ") + d.level) +
    labelLine(t("Сумма статов", "Attribute total"), attrSum(d)) +
    labelLine(
      t("Судьба", "Fate"),
      t("Покинет экспедицию навсегда", "Leaves permanently"),
    ) +
    "</div>";

  if (confirming) {
    const notes = [
      donor.weapon.id || donor.armour.id
        ? t("Снаряжение донора перейдёт в хранилище.", "The donor’s gear will be moved to storage.")
        : "",
      manualPts > 0
        ? t(
            "Вручную распределено +" +
              manualPts +
              " за " +
              soulsCost +
              " Душ (кровь демонов +" +
              bloodAdd +
              "% → " +
              nextBlood +
              "%" +
              (willBecomeMH ? ", станет Монстро-человеком, недоверие +10%" : "") +
              ").",
            "Manually allocated +" +
              manualPts +
              " for " +
              soulsCost +
              " Souls (demon blood +" +
              bloodAdd +
              "% → " +
              nextBlood +
              "%" +
              (willBecomeMH ? ", becomes Monster-Human, distrust +10%" : "") +
              ").",
          )
        : "",
      cost,
    ]
      .filter(Boolean)
      .join(" ");
    return (
      '<div class="rb-confirm-banner">' +
      icon("skull", 24) +
      "<div><b>" +
      t("Подтвердите уничтожение героя", "Confirm permanent hero destruction") +
      "</b><p>" +
      t(
        nm(donor) + " будет безвозвратно удалён, чтобы переродить " + nm(h) + ".",
        nm(donor) + " will be permanently deleted to rebirth " + nm(h) + ".",
      ) +
      "</p></div></div>" +
      '<div class="rb-pair">' +
      survivorCard +
      donorCard(donor) +
      "</div>" +
      (notes ? '<p class="rb-note">' + notes + "</p>" : "") +
      '<div class="rb-confirm-actions">' +
      btn("cancelRebirth", t("Отмена", "Cancel"), "undo", "soft") +
      btn(
        "confirmRebirth",
        t("Уничтожить " + H.heroName(donor, lang) + " и переродить", "Destroy " + H.heroName(donor, lang) + " & rebirth"),
        "skull",
        "rb-destroy-btn",
      ) +
      "</div>"
    );
  }

  let rightCard = "";
  if (!points) {
    rightCard =
      '<div class="rb-card rb-empty-donor"><span class="rb-tag">' +
      t("Перерождение недоступно", "Rebirth unavailable") +
      "</span><p>" +
      t("Нет прироста. Первый бонус открывается на 10-м уровне.", "No gain yet. First bonus unlocks at level 10.") +
      "</p></div>";
  } else if (!others.length) {
    rightCard =
      '<div class="rb-card rb-empty-donor"><span class="rb-tag">' +
      t("Нет донора", "No donor available") +
      "</span><p>" +
      (!inTown
        ? t("Перерождение доступно только в свободном поселении.", "Rebirth requires an uncontested town.")
        : t(
            "В этом поселении нет донора от ур. " + minLevel + " (½ уровня героя).",
            "No donor of Lv. " + minLevel + "+ (half the hero’s level) in this town.",
          )) +
      "</p></div>";
  } else if (!donor) {
    rightCard =
      '<div class="rb-card rb-empty-donor"><span class="rb-tag">' +
      t("Жертва · не выбрана", "Sacrifice · none selected") +
      "</span><p>" +
      t(
        "Выберите героя-донора из списка ниже. Никто не будет удалён без вашего выбора и подтверждения.",
        "Pick a donor hero from the list below. Nobody is deleted until you pick one and confirm.",
      ) +
      "</p></div>";
  } else {
    rightCard = donorCard(donor);
  }

  const donorPicker =
    points > 0 && others.length
      ? '<div class="rb-picker"><div class="rb-picker-head"><b>' +
        t("Кого принести в жертву (донор от ур. " + minLevel + ")", "Choose hero to sacrifice (donor Lv. " + minLevel + "+)") +
        "</b><small>" +
        t("Сначала менее прокачанные · кликните для выбора", "Lowest level first · click to select") +
        '</small></div><div class="rb-donor-list">' +
        others
          .map((d) => {
            const active = donor && donor.id === d.id;
            return (
              '<button type="button" class="rb-donor-row" data-act="pickDonor:' +
              d.id +
              '" aria-pressed="' +
              active +
              '">' +
              portrait(d) +
              '<span class="rb-donor-who"><strong>' +
              nm(d) +
              "</strong><small>" +
              role(d) +
              " · " +
              esc(donorPartyName(d)) +
              " · " +
              t("Пок. ", "Gen. ") +
              d.generation +
              '</small></span><span class="rb-donor-meta"><b>' +
              t("ур. ", "Lv. ") +
              d.level +
              "</b><small>" +
              t("Статы ", "Stats ") +
              attrSum(d) +
              "</small></span>" +
              (active ? '<span class="rb-picked-pill">' + t("Жертва", "Sacrifice") + "</span>" : "") +
              "</button>"
            );
          })
          .join("") +
        "</div></div>" +
        '<div class="rb-actions">' +
        (donor
          ? btn(
              "askRebirth",
              t("Переродить (в жертву: " + H.heroName(donor, lang) + ")…", "Rebirth (sacrifice: " + H.heroName(donor, lang) + ")…"),
              "spark",
              "rb-step-btn",
              canAffordSouls ? "" : "disabled",
            )
          : '<button type="button" class="soft full" disabled>' +
            icon("spark") +
            t("Сначала выберите героя-донора выше", "Select a donor hero above first") +
            "</button>") +
        "</div>"
      : "";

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
    '</div><div class="rb-pair">' +
    survivorCard +
    rightCard +
    '</div><p class="rb-rule">' +
    t(
      "За каждые 10 уровней +1 характеристика (без потолка 18). Навыки и таланты сохраняются, а при повторной прокачке растут тиры талантов.",
      "Every 10 levels grant +1 attribute (no 18 cap). Skills and talents stay, and talent tiers grow when levelling again.",
    ) +
    "</p>" +
    soulAllocPanel +
    talentPreview(h) +
    donorPicker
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
export function groupBattleDialog(g) {
  const gb = g.groupBattle;
  if (!gb) return "";
  const enemy = gb.isArmy
    ? (g.armies || []).find((q) => q.id === gb.enemyId)
    : g.enemies.find((q) => q.id === gb.enemyId);
  const next = W.nextGroupFighter(g, gb);
  const activePending = gb.members.filter(
    (m) => m.status === "pending" && m.slice > 0,
  );
  const canSlide = !gb.finishedDefeat && activePending.length >= 2;
  const maxFor = () => Math.max(1, gb.remaining - (activePending.length - 1));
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
      let actHtml = "";
      if (m.status === "won") {
        chanceHtml =
          '<span class="gb-chance gb-won">' +
          t("Победа", "Victory") +
          "</span>";
        sliderHtml =
          '<span class="gb-defeated-slice">−' + m.defeatedSlice + "</span>";
        actHtml =
          '<span class="gb-status gb-status-won">' +
          t("Бой закончен · Победа", "Fight done · Victory") +
          "</span>";
      } else if (m.status === "lost") {
        chanceHtml =
          '<span class="gb-chance gb-lost">' +
          t("Поражение", "Defeat") +
          "</span>";
        sliderHtml = '<span class="gb-muted">—</span>';
        actHtml =
          '<span class="gb-status gb-status-lost">' +
          t("Поражение", "Defeat") +
          "</span>";
      } else if (m.slice > 0) {
        chanceHtml = groupForecastBadge(g, p.id, m.slice);
        sliderHtml = canSlide
          ? '<div class="gb-slider-wrap"><input type="range" class="gb-slider" min="1" max="' +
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
        actHtml = isNext
          ? btn(
              "groupFight:" + p.id,
              t("В бой", "Battle"),
              "swords",
              "primary",
            )
          : '<span class="gb-status gb-status-wait">' +
            t("Ждёт очереди", "Waiting turn") +
            "</span>";
      } else {
        actHtml =
          '<span class="gb-status gb-status-wait">' +
          t("В резерве", "Standby") +
          "</span>";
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
    "</b></div></div>" +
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
          "Отряды выстроены от сильного к слабому; в бой всегда вступает нижний активный отряд. Можно закрыть окно и подвести на клетку подмогу на любом этапе.",
          "Companies are ordered strongest to weakest; the lowest active company always fights next. You can close this window and bring reinforcements onto the tile at any stage.",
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
  const rawEnemy = W.blockingEnemy(g),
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
    actor = B.currentUnit(b),
    turn = actor?.groupId === 1,
    over = b.status !== "active";
  const targets = actor
    ? B.allowedTargets(b, actor.partyPosition === 5 ? "swap" : "attack")
    : [];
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
          const legal = turn && targets.some((o) => o.id === q.id),
            f = legal && q.groupId === 666 ? B.forecast(b, actor, q) : null;
          return (
            '<article style="--slot:' +
            q.partyPosition +
            '" class="combat-card rank-' +
            q.partyPosition +
            (actor?.id === q.id ? " playing" : "") +
            '"><button type="button" class="combatant ' +
            (actor?.id === q.id ? "acting " : "") +
            (legal ? "targetable" : "") +
            '" data-act="battleTarget:' +
            q.id +
            '" ' +
            (!legal ? "disabled" : "") +
            '><div class="card-picture">' +
            '<span class="sprite' +
            (side === 666 && q.kingdomUnit
              ? " kingdom-soldiers"
              : side === 666 && q.portrait >= 8
                ? q.portrait < 16
                  ? " beasts-a"
                  : " beasts-b"
                : "") +
            '" style="--row:' +
            (side === 1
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
            (side === 1 ? nm(q).split(" ")[0] : nm(q).split(" ").at(-1)) +
            "</b> " +
            '<small class="hp-value">' +
            q.currentHp +
            " / " +
            q.maxHp +
            "</small>" +
            meter(q.currentHp, q.maxHp, side === 1 ? "health" : "red") +
            (side === 1 ? T.woundBar([q], true) : "") +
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
  return (
    '<main class="battle-wrap" style="--ground:url(assets/field-' +
    W.tile(g, W.party(g)) +
    '.webp)"><div class="round-line">' +
    btn("pause", t("Меню", "Menu"), "book", "tiny-btn") +
    "<b>" +
    t("Раунд ", "Round ") +
    b.round +
    "</b>" +
    order +
    "<b>⚔ " +
    b.monsterLevel +
    '</b></div><section class="arena">' +
    line(1) +
    line(666) +
    '<div class="battle-wounds">' +
    T.woundBar(b.units.filter((q) => q.groupId === 1)) +
    "</div></section>" +
    '<div class="battle-controls">' +
    (over
      ? "<h2>" +
        (b.status === "victory"
          ? t("Победа", "Victory")
          : t("Поражение", "Defeat")) +
        "</h2>"
      : '<div class="turn-title"><span class="eyebrow">' +
        (turn ? t("Ваш ход", "Your turn") : t("Ход противника", "Enemy turn")) +
        "</span><b>" +
        nm(actor) +
        '</b></div><div class="battle-buttons">' +
        btn(
          "combat:wait",
          t("Пропуск", "Wait"),
          "clock",
          "soft",
          turn ? "" : "disabled",
        ) +
        btn(
          "combat:bandage",
          t("Перевязка", "Bandage"),
          "heart",
          "soft",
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
        "</div>" +
        "</div>") +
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
