import * as I from "./gear.mjs";
import * as W from "./world.mjs";
import * as H from "./hero.mjs";
import * as B from "./combat.mjs";
import { companyList, level as companyLevel } from "./tactics.mjs";
import { t, lang, esc, btn, icon, portrait } from "./ui.mjs";

const lv = n => t("ур. ", "Lv. ") + n;
const tierMark = n => (n === 1 ? "T1" : n === 5 ? t("Все", "All") : "≤T" + n);
const title = k => (k > 3 ? H.armourName(k - 3, lang) : H.weaponName(k, lang));
const slotName = s => (s === "weapon" ? t("Оружие", "Weapons") : t("Броня", "Armour"));
const tier = (n, i = null) => {
  if (n === 6) {
    if (i?.demonic) return t("Демонический", "Demonic");
    if (i?.sacred) return t("Священный", "Sacred");
    return t("Мифический", "Mythic");
  }
  return t(
    ["", "Белый", "Зелёный", "Синий", "Фиолетовый", "Легендарный"],
    ["", "Common", "Uncommon", "Rare", "Epic", "Legendary"],
  )[n];
};
const plus = n => (n > 0 ? "+" + n : String(n));
const gold = n => icon("coins", 16) + " " + n;
const name = h => esc(H.heroName(h, lang));
const chip = (action, text, active = false, disabled = false, cls = "") =>
  `<button class="ig-chip${cls ? " " + cls : ""}" data-act="ig:${action}" aria-pressed="${active}" ${disabled ? "disabled" : ""}>${text}</button>`;
const button = (action, label, ic = "", enabled = true, cls = "soft") =>
  btn("ig:" + action, label, ic, cls, enabled ? "" : "disabled");
const options = (action, list, current, label) =>
  list.map(n => chip(action + ":" + n, label(n), current === n)).join("");

function art(k, i = null) {
  const prefix = i?.demonic ? "gear-demon" : i?.sacred ? "gear-sacred" : "gear";
  return '<img class="ig-art ig-art-img" src="assets/' + prefix + "-" + k + '.webp" alt="" draggable="false">';
}

function bonusLabel(b) {
  const labels = {
    damage: [t("Урон", "Damage"), "+"],
    accuracy: [t("Меткость", "Accuracy"), "+"],
    crit: [t("Шанс крита", "Crit chance"), "+"],
    init: [t("Инициатива", "Initiative"), "+"],
    evasion: [t("Уклонение", "Evasion"), "+"],
    health: [t("Здоровье", "Health"), "+"],
    ward: [t("Поглощение урона", "Damage absorb"), "+"],
    lightness: [t("Вес брони", "Armour weight"), "−"],
    fervor: [t("Урон", "Damage"), "+"],
    soulSiphon: [t("Высасывание жизни", "Life siphon"), ""],
  };
  const [label, sign] = labels[b.key] || [b.key, "+"];
  return label + " " + sign + b.value + "%";
}

function lock(i) {
  return chip("lock:" + i.id, icon("lock", 16) + (i.locked ? t("Снять замок", "Unlock") : t("Защитить", "Lock")), i.locked);
}

const viewKey = "wayfarers.expedition.forgeView";
const moveTiersKey = "wayfarers.expedition.forgeMoveTiers";
const VIEW_MODES = ["full", "compact", "icons"];
const MOVE_TIERS = [1, 2, 3, 4, 5];
function readViewMode() {
  try {
    const v = localStorage.getItem(viewKey);
    return VIEW_MODES.includes(v) ? v : "full";
  } catch {
    return "full";
  }
}
function saveViewMode(v) {
  try {
    localStorage.setItem(viewKey, v);
  } catch {}
}
function readMoveTiers() {
  try {
    const raw = JSON.parse(localStorage.getItem(moveTiersKey) || "null");
    if (Array.isArray(raw)) {
      const valid = raw.map(Number).filter(n => MOVE_TIERS.includes(n));
      return new Set(valid);
    }
  } catch {}
  return new Set(MOVE_TIERS);
}
function saveMoveTiers(set) {
  try {
    localStorage.setItem(moveTiersKey, JSON.stringify([...set].sort((a, b) => a - b)));
  } catch {}
}
function itemTip(i) {
  const k = i.equipmentClass + (i.slot === "armour" ? 3 : 0);
  const label = i.equipmentClass ? title(k) : t("Без доспеха", "Unarmoured");
  const head = label + (i.tier ? " · " + t("Тир ", "Tier ") + i.tier + " (" + tier(i.tier, i) + ")" : "");
  const mods = I.sortedBonuses(i).map(({ b }) => bonusLabel(b));
  const eff = i.demonEffect ? I.demonEffectInfo(i.demonEffect) : null;
  if (eff) mods.push((eff.curse ? "☠ " : "✦ ") + (lang === "ru" ? eff.ru + ": " + eff.descRu : eff.en + ": " + eff.descEn));
  return esc([head, ...mods].join("\n"));
}
function card(i, h = null, slot = i.slot, detail = false, isBest = false) {
  const k = i.equipmentClass + (slot === "armour" ? 3 : 0);
  const label = i.equipmentClass ? title(k) : t("Без доспеха", "Unarmoured");
  const tb = i.tier ? I.tierBonus[i.tier] : 0;
  const pct = i.tier ? I.percents[i.tier] : 0;
  const relief = i.tier ? I.tierRelief[i.tier] : 0;
  const traits = i.tier
    ? [
        t("Сила +", "Power +") + tb,
        pct ? t("База +", "Base +") + pct + "%" : "",
        relief ? t("Вес −", "Weight −") + relief + "%" : "",
      ].filter(Boolean).join(" · ")
    : "";
  const v = h ? I.stats(i, slot, h) : null;
  const eff = i.demonEffect ? I.demonEffectInfo(i.demonEffect) : null;
  const variantCls = i.demonic ? " is-demonic" : i.sacred ? " is-sacred" : "";
  const titleMarks = isBest || i.locked
    ? `<span class="ig-title-marks">${isBest ? '<span class="ig-best-star" aria-hidden="true">★</span>' : ""}${i.locked ? icon("lock", 17) : ""}</span>`
    : "";
  return `<span class="ig-card tier-${i.tier || 0}${variantCls}">
    <span class="ig-title">${i.equipmentClass ? art(k, i) : icon("shield", 28)}
      <span class="ig-title-text"><strong>${label}</strong>
      <small>${i.tier ? t("Тир ", "Tier ") + i.tier + " · " + tier(i.tier, i) : t("Без предмета", "Empty slot")}</small></span>
      ${titleMarks}</span>
    ${i.tier ? `<span class="ig-tier-pill" aria-hidden="true">T${i.tier}</span>` : ""}
    ${traits ? `<span class="ig-base">${traits}</span>` : ""}
    ${v && (i.tier || i.level)
      ? `<small class="ig-hero-val">${slot === "weapon" ? t("На герое: база ", "On hero: base ") : t("На герое: HP ", "On hero: HP ")}<b>${v.base}</b> · ${t("Иниц. ", "Init. ")}<b>${plus(v.initiative)}</b>${detail ? " (" + t("вес ", "wt ") + v.weight + (v.initGain ? ", +" + v.initGain : "") + ")" : ""}</small>`
      : ""}
    ${I.sortedBonuses(i, slot).map(({ b }) => '<span class="ig-mod' + (b.key === "soulSiphon" ? " ig-mod-siphon" : "") + '">' + bonusLabel(b) + "</span>").join("")}
    ${eff ? `<span class="ig-demon-eff${eff.curse ? " is-curse" : ""}"><b>${eff.curse ? "☠ " : "✦ "}${esc(lang === "ru" ? eff.ru : eff.en)}</b><small>${esc(lang === "ru" ? eff.descRu : eff.descEn)}</small></span>` : ""}
  </span>`;
}

export function loadout(g, h) {
  return '<div class="ig-slots">' + I.slots.map(s => card(h[s], h, s, true)).join("") + "</div>";
}

const tabNames = () => ({
  pile: t("Кузня", "Smithy"),
  store: t("Хранилище", "Storage"),
  work: t("Мастерская", "Workshop"),
  sell: t("Распродажа", "Mass sell"),
  demon: t("Демоническая кузня", "Demonic Forge"),
  sacred: t("Святая кузня", "Holy Forge"),
});
const selectedHero = (g, u) => I.inTown(g) && (W.crew(g).find(h => h.id === u.hero) || W.crew(g)[0]);
function find(g, id) {
  if (!id) return;
  const stored = g.forge.pile.find(i => i.id === id) || g.forge.store.find(i => i.id === id);
  if (stored) return stored;
  for (const h of g.heroes)
    for (const slot of I.slots)
      if (h[slot].id === id) return h[slot];
}

function filtered(g, u, h) {
  if ((u.tab === "work" && u.workMode === "reforge") || u.tab === "demon" || u.tab === "sacred" || u.tab === "sell") return [];
  const wornIds = new Set(h ? I.slots.map(s => h[s]?.id).filter(Boolean) : []);
  const list = u.tab === "work"
    ? [...g.forge.pile, ...g.forge.store, ...(h ? I.slots.map(s => h[s]).filter(i => i.id) : [])]
    : g.forge[u.tab];
  const fit = u.kind === "fit" && h && !(u.tab === "store" && u.recycle);
  const cls = fit ? h.weapon.equipmentClass : 0;
  const cmp = u.tab === "store" || u.tab === "work" ? I.orderByStats : I.order;
  return list
    .filter(i => (u.tab !== "work" || I.craftable(i)) &&
      (fit
        ? i.equipmentClass === cls
        : (!u.kind || u.kind === "fit" || i.slot === u.kind || I.type(i) === Number(u.kind))))
    .sort((a, b) => (u.tab === "work" ? Number(wornIds.has(b.id)) - Number(wornIds.has(a.id)) : 0) || cmp(a, b));
}

function bestItemIds(list) {
  const groups = new Map();
  for (const q of list) {
    if (!q || q.tier < 2) continue;
    const key = `${q.tier}-${I.type(q)}-${q.sacred ? "s" : q.demonic ? "d" : "n"}`;
    let grp = groups.get(key);
    if (!grp) {
      grp = { count: 0, best: q };
      groups.set(key, grp);
    }
    grp.count++;
    if (I.compareStats(q, grp.best) < 0) grp.best = q;
  }
  const ids = new Set();
  for (const grp of groups.values()) {
    if (grp.count >= 2 && grp.best) ids.add(grp.best.id);
  }
  return ids;
}

function reforgeGroups(g, kindFilter = "") {
  const map = new Map();
  for (const q of [...g.forge.pile, ...g.forge.store]) {
    if (q.locked || q.tier < 1 || q.tier >= 5) continue;
    if (kindFilter && kindFilter !== "fit" && q.slot !== kindFilter && I.type(q) !== Number(kindFilter)) continue;
    const key = `${q.slot}-${q.tier}`;
    if (!map.has(key)) map.set(key, { key, slot: q.slot, tier: q.tier, items: [] });
    map.get(key).items.push(q);
  }
  return [...map.values()]
    .filter(gr => gr.items.length >= 3)
    .sort((a, b) => b.tier - a.tier || (a.slot === "weapon" ? -1 : 1));
}

function reforgePicksFor(u, group) {
  if (!group) return [];
  const validIds = new Set(group.items.map(q => q.id));
  const keep = (u.reforgeGroup === group.key && Array.isArray(u.reforgePicks))
    ? u.reforgePicks.filter(id => validIds.has(id))
    : [];
  if (u.reforgeGroup !== group.key || !Array.isArray(u.reforgePicks)) {
    const auto = group.items.slice(0, 3).map(q => q.id);
    u.reforgeGroup = group.key;
    u.reforgePicks = auto;
    return auto;
  }
  u.reforgePicks = keep;
  return keep;
}

function activeReforgeGroup(groups, u) {
  return groups.find(gr => gr.key === u.reforgeGroup) || groups[groups.length - 1] || null;
}

export function openForge(g, ui, hero) {
  const h = W.crew(g).find(x => x.id === hero) || W.crew(g).find(x => x.groupId === 1 && x.partyPosition !== 5) || W.crew(g)[0];
  ui.inventory = { tab: hero || !I.maximum(g) ? "store" : "pile", workMode: "reforge", view: readViewMode(), moveTiers: readMoveTiers(), moveOpen: false, hero: h.id, kind: "", selected: 0, picks: [] };
}

function reset(u, selected = 0) {
  Object.assign(u, { selected, donor: 0, picks: [], effectPick: 0, confirm: "", bestMerged: null });
}

const heroClass = h => H.roleName(h.weapon.equipmentClass, lang);
const wrongArmour = (weapon, armour) => armour.level > 0 && armour.equipmentClass !== weapon.equipmentClass;

function roster(g, u, h) {
  if (!h) return '<p class="ig-note">' + t("Для смены снаряжения войдите в своё поселение.", "Enter one of your own towns to change equipment.") + "</p>";
  const list = W.crew(g).sort((a, b) => b.groupId - a.groupId || a.partyPosition - b.partyPosition);
  const faces = list.map(q => {
    const up = I.hasUpgrade(g, q);
    return `<button data-act="ig:hero:${q.id}" aria-pressed="${q === h}" title="${name(q)} · ${heroClass(q)} · ${lv(q.level)}${up ? " · " + t("Есть вещь выше тиром", "Higher-tier gear available") : ""}"><span>${portrait(q)}${up ? '<i class="ig-up" aria-hidden="true">▲</i>' : ""}<small>${q.groupId === 1 ? q.partyPosition === 5 ? "⚑" : q.partyPosition : t("Р", "R")}</small></span>${heroClass(q)}</button>`;
  }).join("");
  return `<div class="ig-roster"><div class="ig-faces">${faces}</div>
    <span><b>${name(h)}</b> · ${lv(h.level)}<br><strong>${heroClass(h)}</strong></span>
    <div class="ig-worn">${I.slots.filter(s => !(u.tab === "work" && u.workMode === "merge") || I.craftable(h[s])).map(s => {
      const i = h[s], k = i.equipmentClass + (s === "weapon" ? 0 : 3);
      return chip(
        "slot:" + s,
        (i.equipmentClass ? art(k, i) : icon("shield")) +
        (i.equipmentClass ? title(k) + (i.tier ? " · T" + i.tier : "") : t("Без брони", "No armour")) +
        (s === "armour" && wrongArmour(h.weapon, i) ? '<b class="ig-mismatch">' + t("Нет комплекта", "No set bonus") + "</b>" : ""),
        u.selected === i.id && !!i.id,
        false,
        "ig-worn-chip tier-" + (i.tier || 0) + (i.demonic ? " is-demonic" : i.sacred ? " is-sacred" : ""),
      );
    }).join("")}</div></div>`;
}

function production(g, u) {
  const f = g.forge;
  const st = I.forgeStatus(g);
  const due = n => (n === 1 ? t("Завтра", "Tomorrow") : t("Через " + n + " дн.", "In " + n + " days"));
  const pace = st.power <= 0
    ? t("Все кузницы в осаде", "All smithies besieged")
    : st.daily >= 100
      ? t("1 предмет в день · Завтра", "1 item daily · Tomorrow")
      : due(st.days) + " (" + Math.round(st.work) + "/100, +" + Math.round(st.daily) + t("/д", "/d") + ")";
  const autoTier = f.autoTier || 0;
  const rulesText = autoTier ? tierMark(autoTier) : t("выкл.", "off");
  const doomed = f.pile.filter(i => I.matches(f, i));
  const gain = doomed.reduce((n, i) => n + I.salvage(i), 0);
  const topIds = new Set(st.top.map(x => x.c.id));
  const odds = st.display
    .map((p, idx) => (p > 0 ? `<span class="ig-odd tier-${idx + 1}">T${idx + 1} ${p}%</span>` : ""))
    .filter(Boolean)
    .join("");
  const floorText = st.floor > 0
    ? t(" · Бросок пассивок ≥ ", " · Stat roll ≥ ") + Math.round(st.floor * 100) + "%"
    : "";
  const nextText = st.next
    ? t(" · След. порог: ", " · Next step: ") + st.next.power
    : t(" · Макс. ступень", " · Max tier");

  return `<div class="ig-production">
    <div class="ig-bar">
      <b class="ig-power-label">${t("Мощь кузниц (Топ-3): ", "Kingdom forge (Top-3): ")}<span>${st.power}</span>${st.potential > st.power ? `<small class="ig-siege-note"> / ${st.potential}</small>` : ""}</b>
      ${chip("progress", pace + " ▾", u.progress)}
      ${chip("rules", t("Автоутилизация · ", "Auto-recycle · ") + rulesText + " ▾", u.rules)}
    </div>
    <div class="ig-limits">
      <div class="ig-odds">${odds}<small>${floorText}${nextText}</small></div>
      <div class="ig-line" role="group" aria-label="${t("Уведомления о предметах", "Item alerts")}">
        <small>${t("Уведомления", "Alerts")}</small>
        ${options("notifyTier", I.alertTiers, f.notifyTier ?? 3, n => (n ? t("от Т" + n, "T" + n + "+") : t("Выкл.", "Off")))}
      </div>
    </div>
    ${u.progress ? `<div class="ig-progress-wrap">
      <small>${t("В зачёт качества идут 3 лучшие свободные кузницы королевства (отмечены ★). Максимум 1 предмет в день, весь дальнейший рост кузниц повышает редкость и минимальный бросок пассивок.", "The 3 strongest unbesieged smithies (marked ★) drive kingdom quality. Production caps at 1 item/day; all extra smithy levels boost rarity and minimum stat rolls.")}</small>
      <div class="ig-progress">${st.list.map(({ c, level, blocked }) => {
        const inTop = topIds.has(c.id);
        return `<button type="button" class="ig-town-card${inTop ? " ig-top-town" : ""}" data-act="showCity:${c.id}" title="${t("Показать поселение на карте", "Show settlement on the map")}">
          <b class="ig-town-name">${inTop ? "★ " : ""}${esc(W.siteName(c, lang))}</b>
          <span class="ig-smithy-line">${t("Кузница ", "Smithy ")}${level}</span>
          <small>${blocked ? t("В осаде · не участвует", "Under siege · inactive") : inTop ? t("Входит в Топ-3 королевства", "Counts in kingdom Top-3") : t("Вне Топ-3", "Outside Top-3")}</small>
        </button>`;
      }).join("")}</div></div>` : ""}
    ${u.rules ? `<div class="ig-rules">
      <div class="ig-line">${t("Утилизировать автоматически", "Auto-recycle")}${[0, 1, 2, 3, 4].map(n =>
        chip("autoTier:" + n, n === 0 ? t("Выкл.", "Off") : n === 1 ? "T1" : "≤T" + n, autoTier === n)).join("")}</div>
      <div class="ig-line"><small>${t("Действует на новые вещи в кузне без замка.", "Applies to new unlocked items forged in the smithy.")}</small>
      ${button(u.confirm === "bulk" ? "bulk" : "ask:bulk", (u.confirm === "bulk" ? t("Утилизировать", "Recycle") : t("Применить", "Apply")) + " · " + doomed.length + " · " + gold(gain), "", !!doomed.length, u.confirm === "bulk" ? "danger" : "soft")}
      ${u.confirm === "bulk" ? button("cancel", t("Отмена", "Cancel")) : ""}</div></div>` : ""}
  </div>`;
}

function compare(g, h, i) {
  const others = W.crew(g).filter(q => q !== h && q.groupId === h.groupId);
  const measure = q => [B.baseDamage(q, [q, ...others]), H.maxHealth(q, [q, ...others]), B.initiative(q)];
  const next = { ...h, [i.slot]: i };
  const before = measure(h), after = measure(next);
  const labels = [t("Урон", "Damage"), "HP", t("Инициатива", "Initiative")];
  const changes = before.map((v, n) => [labels[n], after[n] - v, ""]);
  const accDiff = (I.value(next.weapon, "accuracy") + B.setAccuracy(next)) - (I.value(h.weapon, "accuracy") + B.setAccuracy(h));
  if (accDiff) changes.push([t("Меткость", "Accuracy"), accDiff, "%"]);
  const critDiff = I.value(next.weapon, "crit") - I.value(h.weapon, "crit");
  if (critDiff) changes.push([t("Крит", "Crit"), critDiff, "%"]);
  const evaDiff = (I.value(next.weapon, "evasion") + I.value(next.armour, "evasion")) - (I.value(h.weapon, "evasion") + I.value(h.armour, "evasion"));
  if (evaDiff) changes.push([t("Уклонение", "Evasion"), evaDiff, "%"]);
  const wardDiff = I.value(next.armour, "ward") - I.value(h.armour, "ward");
  if (wardDiff) changes.push([t("Поглощение урона", "Damage absorb"), wardDiff, "%"]);
  return "<b>" + t("Изменения у героя", "Hero stat changes") + '</b><div class="ig-deltas">' + changes.map(([label, d, unit, tone]) =>
    '<span class="' + (tone || (d > 0 ? "gain" : d < 0 ? "loss" : "")) + '">' + label + " <b>" + plus(d) + (unit || "") + "</b></span>").join("") + "</div>";
}

const needsConfirmation = (h, i) => h && i && i.equipmentClass !== h.weapon.equipmentClass;
function equipWarning(h, i) {
  const weapon = i.slot === "weapon" ? i : h.weapon, armour = i.slot === "armour" ? i : h.armour;
  const role = H.roleName(weapon.equipmentClass, lang);
  const setText = weapon.equipmentClass === 3
    ? t(" → +100% к урону, +15% к меткости", " → +100% damage, +15% accuracy")
    : t(" → +50% к урону", " → +50% damage");
  const change = i.slot === "weapon" ? t("Смена класса", "Class change") + " · " + heroClass(h) + " → " + role : "";
  const mismatch = wrongArmour(weapon, armour)
    ? t("Доспех другого класса. Бонус комплекта не действует.", "Armour mismatch. No set bonus.") + "<br>" + role + " + " + H.armourName(weapon.equipmentClass, lang) + setText
    : "";
  return '<div class="ig-warning" role="status">' + [change, mismatch].filter(Boolean).join("<br>") + "</div>";
}

function selection(g, u, h, i) {
  const worn = I.owner(g, i), pile = g.forge.pile.includes(i);
  const locked = I.equipmentLocked(g, (worn || h)?.partyId);
  const compared = h && !worn;
  const deleting = u.confirm === "delete", warn = compared && needsConfirmation(h, i);
  const switching = warn && u.confirm === "equip";
  const confirmLabel = i.slot === "weapon" ? t("Сменить класс и надеть", "Change class and equip") : t("Надеть без бонуса комплекта", "Equip without set bonus");
  return `<div class="ig-inspect">
    <div class="ig-compare">
    ${compared ? "<div><small>" + t("Сейчас на герое", "Equipped") + "</small>" + card(h[i.slot], h, i.slot, true) + "</div>" : ""}
    <div><small>${worn ? t("Надето", "Equipped") : t("Выбрано", "Selected")}</small>${card(i, h, i.slot, true)}</div>
    <div class="ig-controls">${compared ? compare(g, h, i) : ""}
      ${locked ? '<div class="ig-warning">' + t("Сменить снаряжение можно после завершения боя.", "Finish the battle before changing equipment.") + '</div>' : warn ? equipWarning(h, i) : ""}
      <div class="ig-line">
      ${switching ? button("cancel", t("Отмена", "Cancel")) + button("equip", confirmLabel, "check", !locked, "primary") :
        deleting ? button("delete", t("Подтвердить удаление", "Confirm removal") + " · " + gold(I.salvage(i)), "", !i.locked, "danger") + button("cancel", t("Отмена", "Cancel")) :
        (worn ? button("off", t("Снять", "Unequip"), "bag", !locked) : h ? button(warn ? "ask:equip" : "equip", t("Надеть", "Equip"), "check", !locked, "primary") : "") +
        (pile ? button("store", I.storeFull(g) ? t("Хранилище полно (400)", "Storage full (400)") : t("В хранилище", "Store"), "bag", !I.storeFull(g)) : "") +
        (I.craftable(i) && I.maximum(g) ? button("craft", t("Слияние статов", "Merge stats"), "hammer") : "") + lock(i) +
        (worn ? "" : button("ask:delete", t("Удалить", "Delete") + " · " + gold(I.salvage(i)), "", !i.locked, "danger"))}
      </div></div></div></div>`;
}

function bestMergePreview(g, i, plan) {
  const count = plan.donors.length;
  const k = I.type(i);
  const donorRows = plan.donors.map(q => {
    const origin = g.forge.store.includes(q) ? t("Хранилище", "Storage") : t("Кузня", "Smithy");
    const takes = new Set(plan.donorTakes.get(q.id) || []);
    const mods = I.sortedBonuses(q).map(({ b }) => {
      const taken = takes.has(b.key);
      return `<span class="ig-best-donor-mod${taken ? " is-taken" : ""}">${taken ? "✓ " : ""}${bonusLabel(b)}</span>`;
    }).join("");
    return `<div class="ig-best-donor">
      <div class="ig-best-donor-head">${art(k, q)}<span><b>${title(k)} · T${q.tier}</b><small>${origin}</small></span></div>
      <div class="ig-best-donor-mods">${mods}</div>
    </div>`;
  }).join("");
  const resultRows = plan.changes.map(c => {
    if (c.added) {
      return `<span class="ig-best-stat is-new">${bonusLabel({ key: c.key, value: c.value })} <b>${t("новое", "new")}</b></span>`;
    }
    if (c.upgraded) {
      return `<span class="ig-best-stat is-up">${bonusLabel({ key: c.key, value: c.value })} <b>+${c.value - c.oldValue}%</b> <small>(${t("было ", "was ")}${c.oldValue}%)</small></span>`;
    }
    return `<span class="ig-best-stat is-keep">${bonusLabel({ key: c.key, value: c.value })}</span>`;
  }).join("");
  const droppedNote = plan.dropped.length
    ? `<small class="ig-best-dropped">${t("Заменяются: ", "Replaced: ")}${plan.dropped.map(bonusLabel).join(" · ")}</small>`
    : "";
  return `<div class="ig-best-preview" role="region" aria-label="${esc(t("Сделать лучший предмет", "Make best item"))}">
    <div class="ig-best-preview-head">
      <b>★ ${t("Сделать лучший предмет", "Make best item")}</b>
      <span>${t("Будет слито доноров: ", "Donors to consume: ")}<b>${count}</b> · ${t("Бесплатно", "Free")}</span>
    </div>
    <small>${t(
      "Доноры ниже исчезнут навсегда, а выбранный предмет получит лучшие доступные статы по приоритету. Заблокированные и надетые вещи не затрагиваются.",
      "The donors below will be permanently consumed, and the selected item will receive the best available stats by priority. Locked and equipped items are never touched.",
    )}</small>
    <div class="ig-best-section">
      <small>${t("Итоговые статы предмета", "Resulting item stats")}</small>
      <div class="ig-best-stats">${resultRows}</div>
      ${droppedNote}
    </div>
    <div class="ig-best-section">
      <small>${t("Поглощаемые доноры (" + count + ")", "Donors to consume (" + count + ")")}</small>
      <div class="ig-best-donors">${donorRows}</div>
    </div>
    <div class="ig-line">
      ${button("bestMerge", t("Подтвердить слияние (×", "Confirm merge (×") + count + ")", "hammer", true, "primary")}
      ${button("cancel", t("Отмена", "Cancel"))}
    </div>
  </div>`;
}

function mergePanel(g, u, i) {
  const wearer = I.owner(g, i);
  const candidates = [...g.forge.pile, ...g.forge.store]
    .filter(d => I.compatible(i, d))
    .sort(I.orderByStats);
  const d = candidates.find(q => q.id === u.donor);
  const picks = d ? [...i.bonuses, ...d.bonuses] : [];
  const hasSiphonPick = !i.demonic || u.picks.some(x => picks[x]?.key === "soulSiphon");
  const canConfirmMerge = u.picks.length === i.tier - 1 && hasSiphonPick;
  const effA = i.demonEffect ? I.demonEffectInfo(i.demonEffect) : null;
  const effB = d?.demonEffect ? I.demonEffectInfo(d.demonEffect) : null;
  const plan = !i.demonic ? I.bestMergePlan(g, i) : null;
  const confirmingBest = u.confirm === "bestMerge" && !!plan?.ok;
  const bestDone = u.bestMerged && u.bestMerged.id === i.id ? u.bestMerged : null;
  const bestHeaderBtn = !i.demonic && candidates.length
    ? (plan?.ok
        ? button(
            confirmingBest ? "cancel" : "ask:bestMerge",
            "★ " + t("Сделать лучший предмет", "Make best item") + " (×" + plan.donors.length + ")",
            "",
            true,
            confirmingBest ? "soft" : "primary ig-best-btn",
          )
        : plan?.reason === "alreadyBest"
          ? `<span class="ig-best-status">★ ${t("Уже лучший среди доступных", "Already best available")}</span>`
          : "")
    : "";
  return `<div class="ig-work">
    <div>${card(i, wearer, i.slot, true)}
      <div class="ig-line">${lock(i)}${button("back", t("Другой предмет", "Change item"))}</div>
      <small>${wearer
        ? t("Предмет останется на герое — выберите донора справа, чтобы перенести нужные свойства.", "Stays equipped on the hero — pick a donor on the right to transfer desired bonuses.")
        : t("Выберите донора того же вида и тира справа, чтобы оставить нужные свойства и выжечь лишние.", "Pick a donor of the same type and tier on the right to keep the bonuses you want.")}</small>
    </div><div><div class="ig-merge-head"><h3>${t("Слияние статов (2 → 1)", "Stat merge (2 → 1)")}</h3>${bestHeaderBtn}</div>
    ${bestDone ? `<div class="ig-best-done">★ ${t("Готово! Слито доноров: ", "Done! Merged donors: ")}<b>${bestDone.count}</b> — ${t("предмет получил лучшие доступные статы.", "the item now has the best available stats.")}</div>` : ""}
    ${confirmingBest ? bestMergePreview(g, i, plan) : ""}
    ${!candidates.length
      ? t("Нет донора. Нужен незаблокированный предмет того же вида и тира в кузне или хранилище.",
        "No donor. Unlock an item of the same type and tier in the smithy or storage.")
      : confirmingBest ? "" : `<small>${t("Донор исчезнет. Доноры отсортированы по приоритету статов.", "The donor will be consumed. Donors are sorted by stat priority.")}</small>
        <div class="ig-donors">${candidates.map((q, idx) => itemButton(g, q, d === q, true, "donor", idx === 0 && candidates.length >= 2)).join("")}</div>
        ${d ? `<h4>${t("Оставить свойства", "Keep bonuses")} · ${u.picks.length}/${i.tier - 1}</h4>
          ${i.demonic ? `<div class="ig-demon-merge-note">${t(
            "«Высасывание жизни» обязательно (нельзя удалить — только усилить).",
            "Life Siphon is mandatory (cannot be removed, only upgraded).",
          )}</div>` : ""}
          <div class="ig-choices">${[i, d].map((q, n) => "<div><small>" + (n ? t("Донор", "Donor") : t("Основа", "Base item")) + "</small>" +
            I.sortedBonuses(q).map(({ b, idx: j }) => {
              const k = n * i.bonuses.length + j;
              return chip("pick:" + k, bonusLabel(b), u.picks.includes(k),
                u.picks.length >= i.tier - 1 && !u.picks.some(x => picks[x].key === b.key));
            }).join("") + "</div>").join("")}</div>
          ${i.demonic && i.slot === "weapon" && effA && effB
            ? (effA.id === effB.id
                ? `<div class="ig-demon-merge-note">${t("Уникальное свойство: ", "Unique effect: ")}<b>${(effA.curse ? "☠ " : "✦ ") + esc(lang === "ru" ? effA.ru : effA.en)}</b></div>`
                : `<h4>${t("Уникальное свойство (выберите 1)", "Unique effect (choose 1)")}</h4>
                  <div class="ig-effect-choices">${[effA, effB].map((eff, n) => {
                    const active = (u.effectPick || 0) === n;
                    const tag = n === 0 ? t("Основа", "Base") : t("Донор", "Donor");
                    const title = (eff.curse ? "☠ " : "✦ ") + esc(lang === "ru" ? eff.ru : eff.en);
                    const desc = esc(lang === "ru" ? eff.descRu : eff.descEn);
                    return `<button type="button" class="ig-chip ig-eff-chip${eff.curse ? " is-curse" : ""}" data-act="ig:pickEffect:${n}" aria-pressed="${active}"><span><small>${tag}</small><b>${title}</b><em>${desc}</em></span></button>`;
                  }).join("")}</div>`)
            : ""}
          <div class="ig-line">${button(u.confirm === "merge" ? "merge" : "ask:merge",
            u.confirm === "merge" ? t("Подтвердить слияние", "Confirm merge") : t("Объединить · Бесплатно", "Merge · Free"), "hammer", canConfirmMerge, "primary")}
            ${u.confirm === "merge" ? button("cancel", t("Отмена", "Cancel")) : ""}</div>` : ""}`}
    </div></div>`;
}

function demonicForgePanel(g, u) {
  const cost = W.DARK_COSTS.demonicForge;
  const ess = g.darkEssence || 0;
  const p = W.party(g);
  const inShadow = W.isShadow(p);
  const blocked = !inShadow && !!W.blockingEnemy(g, p);
  const lockedBattle = W.unfinishedBattle(g);
  const c = W.demonicForgeCity(g);
  const inOwnCity = !!c, pop = c?.humans || 0;
  const storeIsFull = I.storeFull(g);
  const canForge = !lockedBattle && inOwnCity && I.maximum(g) > 0 && !storeIsFull && ess >= cost.essence && pop >= cost.humans + 1;
  const created = u.demonForged ? find(g, u.demonForged) : null;
  const resultBox = created
    ? `<div class="ig-inspect ig-forged ig-demon-result">
        <div class="ig-forged-head"><b>${t("Выковано в Демонической кузне · добавлено в Хранилище", "Forged in Demonic Forge · added to Storage")}</b>
          <div class="ig-line">${lock(created)}${button("openStore:" + created.id, t("Открыть в Хранилище", "Open in Storage"), "bag")}</div></div>
        ${card(created, null, created.slot, true)}</div>`
    : "";
  const why = lockedBattle
    ? t("Завершите текущий бой перед ковкой.", "Finish the active battle before forging.")
    : inShadow
      ? t("В Изнанке нельзя пользоваться городскими кузницами.", "Cannot use surface town smithies from the Shadow World.")
      : blocked
        ? t("На клетке города враг — завершите столкновение.", "An enemy occupies this town — resolve the encounter first.")
        : !inOwnCity
          ? t("Выбранный отряд должен находиться в своём поселении.", "The selected company must be in one of your towns.")
          : !I.maximum(g)
            ? t("В экспедиции должна быть хотя бы одна кузница.", "You need at least one smithy.")
            : storeIsFull
              ? t("Хранилище переполнено (" + g.forge.store.length + "/" + I.storeLimit + ") — освободите место во вкладке «Распродажа», чтобы выкованный предмет не пропал.", "Storage is full (" + g.forge.store.length + "/" + I.storeLimit + ") — free space in the Mass Sell tab before forging.")
              : ess < cost.essence
              ? t("Недостаточно Тёмной Эссенции (" + ess + "/" + cost.essence + ").", "Not enough Dark Essence (" + ess + "/" + cost.essence + ").")
              : pop < cost.humans + 1
                ? t("В этом городе мало жителей (" + pop + ", нужно от " + (cost.humans + 1) + ").", "Not enough residents here (" + pop + ", need at least " + (cost.humans + 1) + ").")
                : "";
  return `${resultBox}
    <div class="ig-demon-panel">
      <div class="ig-demon-banner" role="img" aria-label="${esc(t("Демоническая кузня", "Demonic Forge"))}">
        <h3>${t("Демоническая кузня · Тир 6", "Demonic Forge · Tier 6")}</h3>
        <div class="ig-demon-stats">
          <span><small>${t("Тёмная Эссенция", "Dark Essence")}</small><b>${ess}</b></span>
          <span><small>${inOwnCity ? esc(W.siteName(c, lang)) : t("Город", "City")}</small><b>${inOwnCity ? pop + t(" жит.", " pop") : "—"}</b></span>
          <span><small>${t("Недоверие", "Distrust")}</small><b>${(g.reputation || 0) > 0 ? "+" + g.reputation : (g.reputation || 0)}%</b></span>
        </div>
      </div>
      <div class="ig-demon-head">
        <div>
          <small>${t(
            "Ковка вплавляет Тёмную Эссенцию и жертву жителей в снаряжение 6-го тира. У оружия и доспехов один стат заменяется обязательным «Высасыванием жизни» (добыча Душ с армий королевств). Демоническое оружие также получает 1 из 9 уникальных свойств (даров или проклятий).",
            "Infuses Dark Essence and sacrificed residents into Tier 6 gear. One affix on both weapons and armour becomes mandatory Life Siphon (harvests Souls from kingdom armies). Demonic weapons also roll 1 of 9 unique effects (boons or curses).",
          )}</small>
        </div>
      </div>
      <div class="ig-demon-footer">
        <div class="ig-demon-cost">
          <span>${t("Цена: ", "Cost: ")}<b>${cost.essence} ${t("Эссенции", "Essence")}</b> · <b>${cost.humans} ${t("жителей", "residents")}</b> · <b>+${cost.rep}% ${t("недоверия", "distrust")}</b></span>
          ${why ? `<small class="ig-demon-why">${why}</small>` : ""}
        </div>
        ${button("forgeDemon", t("Случайный предмет T6", "Random T6 item"), "hammer", canForge, "primary ig-demon-btn")}
      </div>
    </div>`;
}

function holyForgePanel(g, u) {
  const st = W.canHolyForge(g);
  const sanctity = Math.max(0, -(g.reputation || 0));
  const autoOn = !!g.forge?.autoSacred;
  const created = u.sacredForged ? find(g, u.sacredForged) : null;
  const resultBox = created
    ? `<div class="ig-inspect ig-forged ig-sacred-result">
        <div class="ig-forged-head"><b>${t("Выковано в Святой кузне · добавлено в Хранилище", "Forged in the Holy Forge · added to Storage")}</b>
          <div class="ig-line">${lock(created)}${button("openStore:" + created.id, t("Открыть в Хранилище", "Open in Storage"), "bag")}</div></div>
        ${card(created, null, created.slot, true)}</div>`
    : "";
  const why = st.inBattle
    ? t("Завершите текущий бой перед ковкой.", "Finish the active battle before forging.")
    : !st.unlocked
      ? t("Святая кузня доступна только при Святой репутации (выше 0%).", "The Holy Forge is only available with Sanctity standing (above 0%).")
      : st.usedToday
        ? t("Сегодня Священный предмет уже выкован — следующий будет доступен завтра.", "A Sacred item was already forged today — available again tomorrow.")
        : st.storeFull
          ? t("Хранилище переполнено (" + g.forge.store.length + "/" + I.storeLimit + ") — освободите место во вкладке «Распродажа».", "Storage is full (" + g.forge.store.length + "/" + I.storeLimit + ") — free space in Mass Sell.")
          : st.lowGold
            ? t("Недостаточно золота (" + (g.gold || 0).toLocaleString(lang) + " / " + st.cost.toLocaleString(lang) + ").", "Not enough gold (" + (g.gold || 0).toLocaleString(lang) + " / " + st.cost.toLocaleString(lang) + ").")
            : "";
  return `${resultBox}
    <div class="ig-sacred-panel">
      <div class="ig-sacred-banner" role="img" aria-label="${esc(t("Святая кузня", "Holy Forge"))}">
        <h3>${t("Святая кузня · Тир 6", "Holy Forge · Tier 6")}</h3>
        <div class="ig-sacred-stats">
          <span><small>${t("Святость", "Sanctity")}</small><b>${sanctity}%</b></span>
          <span><small>${t("Хранилище", "Storage")}</small><b>${g.forge.store.length}/${I.storeLimit}</b></span>
          <span><small>${t("Лимит дня", "Daily limit")}</small><b>${st.usedToday ? t("Выковано ✓", "Forged ✓") : t("Доступно", "Ready")}</b></span>
        </div>
      </div>
      <div class="ig-sacred-head">
        <div>
          <small>${t(
            "Доступна при любой положительной Святости (выше 0%). Раз в день вы можете выковать за 10 000 золота полностью случайный Священный предмет 6-го тира со всеми 5 свойствами — он сразу поступает в Хранилище.",
            "Available at any positive Sanctity (above 0%). Once per day you may forge a completely random Sacred Tier 6 item with all 5 stats for 10,000 gold — sent straight to Storage.",
          )}</small>
        </div>
      </div>
      <div class="ig-sacred-auto">
        <button type="button" class="ig-chip ig-sacred-check" data-act="ig:toggleAutoSacred" aria-pressed="${autoOn}" ${!autoOn && (st.storeFull || !st.unlocked) ? "disabled" : ""}>
          <span class="ig-check-box" aria-hidden="true">${autoOn ? "✓" : ""}</span>
          <span>${t("Автопокупка (1 предмет каждое утро)", "Auto-buy (1 item every dawn)")}</span>
        </button>
        <small>${t(
          "Каждое утро списывает 10 000 золота и кладёт случайную Священную вещь Т6 в Хранилище. При переполнении Хранилища или потере Святости галочка снимается автоматически.",
          "Spends 10,000 gold each dawn to send a random Sacred T6 item to Storage. Automatically unchecks if Storage fills up or Sanctity is lost.",
        )}</small>
      </div>
      <div class="ig-sacred-footer">
        <div class="ig-sacred-cost">
          <span>${t("Цена: ", "Cost: ")}<b>${st.cost.toLocaleString(lang)} ${t("золота", "gold")}</b> · <b>${t("1 предмет в день", "1 item / day")}</b></span>
          ${why ? `<small class="ig-sacred-why">${why}</small>` : ""}
        </div>
        ${button("forgeSacred", t("Случайная Священная вещь T6", "Random Sacred T6 item"), "star", st.ok, "primary ig-sacred-btn")}
      </div>
    </div>`;
}

function itemButton(g, i, on, source, action = "item", isBest = false) {
  const isWorn = source && !g.forge.store.includes(i) && !g.forge.pile.includes(i);
  const origin = source ? (g.forge.store.includes(i) ? t("Хранилище", "Storage") : g.forge.pile.includes(i) ? t("Кузня", "Smithy") : t("Надето", "Equipped")) : "";
  return `<button class="ig-item${isWorn ? " ig-is-worn" : ""}${isBest ? " ig-is-best" : ""}" aria-pressed="${on}" data-act="ig:${action}:${i.id}" title="${itemTip(i)}${isBest ? "\n★ " + t("Лучший в своей группе по приоритету статов", "Best in group by stat priority") : ""}${isWorn ? "\n" + t("Надето на герое (останется надетым)", "Equipped on hero (stays equipped)") : ""}">${origin ? '<small class="ig-origin">' + origin + "</small>" : ""}${card(i, source ? I.owner(g, i) : null, i.slot, false, isBest)}</button>`;
}

function storageBatch(list, rule) {
  const candidates = list.filter(i => !i.locked && rule.tier > 0 && i.tier <= rule.tier);
  const items = candidates.filter(i => !rule.keep.has(i.id));
  return { candidates, items, gain: items.reduce((sum, i) => sum + I.salvage(i), 0) };
}

function storageRulesHtml(u, items, gain) {
  const rule = u.recycle;
  const confirming = u.confirm === "storeBulk";
  return `<div class="ig-rules">
    <div class="ig-line">${t("Отметить тиры", "Mark tiers")}${[0, 1, 2, 3, 4, 5].map(n =>
      chip("storeTier:" + n, n === 0 ? t("Выкл.", "Off") : n === 5 ? t("Все (≤T5)", "All (≤T5)") : n === 1 ? "T1" : "≤T" + n, rule.tier === n)).join("")}</div>
    <div class="ig-line">
      ${confirming ? button("cancel", t("Отмена", "Cancel")) : ""}
      ${button(confirming ? "storeBulk" : "ask:storeBulk", (confirming ? t("Подтвердить утилизацию", "Confirm recycling") : t("Утилизировать", "Recycle")) + " · " + items.length + " · " + gold(gain), "", !!items.length, confirming ? "danger" : "soft")}
      <small>${confirming ? t("Выбранные вещи исчезнут навсегда.", "Selected items will be permanently removed.") :
        t("Нажмите на предмет ниже, чтобы оставить его. Вещи с замком не затрагиваются.", "Click an item below to keep it. Locked items are never touched.")}</small>
    </div>
  </div>`;
}

function storagePanel(u, list) {
  const rule = u.recycle, { candidates, items, gain } = storageBatch(list, rule);
  return `${storageRulesHtml(u, items, gain)}
  <div class="ig-grid ig-view-${u.view || "full"}">${candidates.map(i => {
    const on = !rule.keep.has(i.id);
    return `<button class="ig-item ig-batch" aria-pressed="${on}" data-act="ig:keep:${i.id}" title="${itemTip(i)}">
      <b>${on ? t("✓ В утиль", "✓ Recycle") : t("Останется", "Keeping")}</b>${card(i)}</button>`;
  }).join("")}</div>
  ${candidates.length ? "" : '<p class="ig-empty">' + (rule.tier ? t("Нет вещей без замка по этому фильтру.", "No unlocked items match this filter.") : t("Выберите тир выше, чтобы отметить вещи на утилизацию.", "Choose a tier above to mark items for recycling.")) + "</p>"}`;
}

function reforgeBoxHtml(current, picks, u) {
  const nextTier = current.tier + 1;
  const batches = Math.floor(current.items.length / 3);
  const chosenItems = picks.map(id => current.items.find(q => q.id === id)).filter(Boolean);
  const sameKind = chosenItems.length === 3 && chosenItems.every(q => q.equipmentClass === chosenItems[0].equipmentClass);
  const outcomeHint = chosenItems.length === 3
    ? (sameKind
        ? t("Гарантированно: ", "Guaranteed: ") + title(I.type(chosenItems[0])) + " · T" + nextTier
        : t("Случайный вид из выбранных трёх · T", "Random type from the 3 chosen · T") + nextTier)
    : t("Выберите ровно 3 предмета ниже (выбрано ", "Choose exactly 3 items below (selected ") + picks.length + "/3).";
  const needConfirm = current.tier >= 4;
  const confirmingOne = needConfirm && u.confirm === "reforge";
  const confirmingAll = needConfirm && u.confirm === "reforgeAll";
  return `<div class="ig-rules ig-reforge-box">
    <div class="ig-line">
      <b>3 × ${slotName(current.slot)} · T${current.tier} (${tier(current.tier)}) → 1 × T${nextTier} (${tier(nextTier)})</b>
    </div>
    <div class="ig-line">
      ${confirmingOne || confirmingAll ? button("cancel", t("Отмена", "Cancel")) : ""}
      ${!confirmingAll
        ? button(needConfirm && !confirmingOne ? "ask:reforge" : "reforge",
            (confirmingOne ? t("Подтвердить объединение", "Confirm promotion") : t("Повысить тир", "Promote tier")) + " · " + t("Бесплатно", "Free"),
            "hammer", picks.length === 3, confirmingOne ? "danger" : "primary")
        : ""}
      ${!confirmingOne && batches >= 1
        ? button(needConfirm && !confirmingAll ? "ask:reforgeAll" : "reforgeAll",
            confirmingAll
              ? t("Подтвердить все в категории (×", "Confirm all in category (×") + batches + ")"
              : t("Повысить тир для всех в категории (×", "Promote all in category (×") + batches + ")",
            "hammer", batches >= 1, confirmingAll ? "danger" : "soft")
        : ""}
      <small>${outcomeHint}</small>
    </div>
  </div>`;
}

function reforgePanel(g, u) {
  const groups = reforgeGroups(g, u.kind);
  const current = activeReforgeGroup(groups, u);
  const picks = reforgePicksFor(u, current);
  const created = u.forged ? find(g, u.forged) : null;
  const batch = u.forgedBatch;
  const resultBox = batch
    ? `<div class="ig-inspect ig-forged">
        <div class="ig-forged-head"><b>${t("Повышено в категории: ", "Promoted in category: ")}${batch.count} × T${batch.tier} (${tier(batch.tier)}) · ${t("добавлено в Хранилище", "added to Storage")}</b>
          <div class="ig-line">${created ? lock(created) + button("openStore:" + created.id, t("Открыть в Хранилище", "Open in Storage"), "bag") : button("tab:store", t("Открыть Хранилище", "Open Storage"), "bag")}</div></div>
        ${created ? card(created, null, created.slot, true) : ""}</div>`
    : created
      ? `<div class="ig-inspect ig-forged">
        <div class="ig-forged-head"><b>${t("Объединение завершено · добавлено в Хранилище", "Reforge complete · added to Storage")}</b>
          <div class="ig-line">${lock(created)}${button("openStore:" + created.id, t("Открыть в Хранилище", "Open in Storage"), "bag")}</div></div>
        ${card(created, null, created.slot, true)}</div>`
      : "";
  if (!groups.length) {
    return `${resultBox}<div class="ig-rules"><small>${t(
      "Объедините 3 незаблокированных оружия или 3 брони одного тира (Т1–Т4) в 1 предмет следующего тира — бесплатно. Три одинаковых вида гарантируют тот же вид; смешанные выбирают вид среди трёх. Результат попадает в Хранилище.",
      "Combine 3 unlocked weapons or 3 armours of the same tier (T1–T4) into 1 next-tier item — free. Three of the same type guarantee that type; mixed inputs pick among the three. Result goes to Storage.",
    )}</small></div><p class="ig-empty">${t("Пока нет троек для повышения тира.", "No sets of 3 available to promote.")}</p>`;
  }
  return `${resultBox}
  <div class="ig-reforge-groups">${groups.map(gr => `
    <button class="ig-chip ig-reforge-group tier-${gr.tier + 1}" data-act="ig:reforgeGroup:${gr.key}" aria-pressed="${gr === current}">
      <b>${slotName(gr.slot)} · T${gr.tier} → T${gr.tier + 1}</b>
      <span>${t("Доступно ×", "Available ×")}${gr.items.length} · ${t("Бесплатно", "Free")}</span>
    </button>`).join("")}</div>
  ${reforgeBoxHtml(current, picks, u)}
  <div class="ig-grid ig-view-${u.view || "full"}">${current.items.map(q => {
    const on = picks.includes(q.id);
    const origin = g.forge.store.includes(q) ? t("Хранилище", "Storage") : t("Кузня", "Smithy");
    return `<button class="ig-item ig-batch" aria-pressed="${on}" data-act="ig:reforgePick:${q.id}" title="${itemTip(q)}">
      <b><span>${on ? t("✓ В объединение", "✓ Selected") : t("Останется", "Keeping")}</span> · ${origin}</b>${card(q)}</button>`;
  }).join("")}</div>`;
}

function moveToStoragePanel(g, u) {
  if (u.tab !== "pile" || !u.moveOpen) return "";
  const tiers = u.moveTiers instanceof Set ? u.moveTiers : (u.moveTiers = readMoveTiers());
  const counts = Object.fromEntries(MOVE_TIERS.map(k => [k, 0]));
  let total = 0;
  for (const q of g.forge.pile) {
    if (counts[q.tier] !== undefined) counts[q.tier]++;
    if (tiers.has(q.tier)) total++;
  }
  const free = I.storeFree(g);
  const movable = Math.min(total, free);
  return `<div class="ig-rules ig-move-panel" role="region" aria-label="${esc(t("Переместить в Хранилище", "Move to Storage"))}">
    <div class="ig-move-head">
      <b>${icon("bag", 16)} ${t("Переместить из Кузни в Хранилище", "Move from Smithy to Storage")}</b>
      <small>${free > 0
        ? t("Свободно в Хранилище: ", "Free in Storage: ") + free + "/" + I.storeLimit
        : '<span class="ig-full-warn">' + t("Хранилище переполнено (", "Storage full (") + g.forge.store.length + "/" + I.storeLimit + ")</span>"}</small>
    </div>
    <div class="ig-line ig-move-tiers">
      ${MOVE_TIERS.map(n => {
        const on = tiers.has(n);
        return `<button type="button" class="ig-chip ig-move-tier tier-${n}" data-act="ig:moveTier:${n}" aria-pressed="${on}"><span>T${n} · ${tier(n)}</span><small>${counts[n]}</small></button>`;
      }).join("")}
    </div>
    <div class="ig-line">
      ${button("moveBulk", t("Переместить", "Move") + " · " + movable + (total > free ? " / " + total : ""), "bag", movable > 0, "primary")}
      ${button("moveMenu", t("Закрыть", "Close"), "", true, "soft")}
    </div>
  </div>`;
}

function ensureSellState(u) {
  if (!u.sell || typeof u.sell !== "object") {
    u.sell = { source: "all", tiers: new Set([1, 2, 3, 4]), lowT5: false, picked: new Set(), lastSold: null };
  }
  if (!(u.sell.tiers instanceof Set)) u.sell.tiers = new Set(u.sell.tiers || [1, 2, 3, 4]);
  if (!(u.sell.picked instanceof Set)) u.sell.picked = new Set(u.sell.picked || []);
  return u.sell;
}

function sellPool(g, u) {
  const s = ensureSellState(u);
  const f = g.forge;
  const raw =
    s.source === "pile"
      ? f.pile
      : s.source === "store"
        ? f.store
        : [...f.pile, ...f.store];
  const unlocked = raw.filter(q => !q.locked);
  const byKind = unlocked.filter(q => !u.kind || u.kind === "fit" || q.slot === u.kind || I.type(q) === Number(u.kind));
  const filteredList = byKind
    .filter(q => {
      if (s.lowT5) return I.isLowQualityT5(q);
      return s.tiers.size === 0 || s.tiers.has(q.tier);
    })
    .sort(I.orderByStats);
  return { unlocked, byKind, filteredList };
}

function sellActionsHtml(u, filteredCount, pickedCount, pickedGold) {
  const confirming = u.confirm === "sellExec";
  return `<div class="ig-sell-actions">
        <div class="ig-line">
          ${button("sellSelectAll", t("Выбрать все по фильтру", "Select all filtered") + " (" + filteredCount + ")", "check", filteredCount > 0, "soft")}
          ${button("sellClear", t("Снять выбор", "Clear selection"), "cross", pickedCount > 0, "soft")}
        </div>
        <div class="ig-line ig-sell-commit">
          <span class="ig-sell-summary">${t("Выбрано: ", "Selected: ")}<b>${pickedCount}</b> · <b>${gold(pickedGold)}</b></span>
          ${confirming ? button("cancel", t("Отмена", "Cancel")) : ""}
          ${button(
            confirming ? "sellExec" : "ask:sellExec",
            (confirming ? t("Подтвердить продажу", "Confirm sale") : t("Продать выбранное", "Sell selected")) +
              " (" + pickedCount + ")",
            "coins",
            pickedCount > 0,
            confirming ? "danger" : "primary",
          )}
        </div>
      </div>`;
}

function massSellPanel(g, u) {
  const f = g.forge;
  const s = ensureSellState(u);
  const { byKind, filteredList } = sellPool(g, u);
  const pileUnlocked = f.pile.filter(q => !q.locked).length;
  const storeUnlocked = f.store.filter(q => !q.locked).length;
  const allIds = new Set([...f.pile, ...f.store].filter(q => !q.locked).map(q => q.id));
  for (const id of [...s.picked]) if (!allIds.has(id)) s.picked.delete(id);

  const tierCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  let lowT5Count = 0;
  for (const q of byKind) {
    if (tierCounts[q.tier] !== undefined) tierCounts[q.tier]++;
    if (I.isLowQualityT5(q)) lowT5Count++;
  }

  let pickedCount = 0, pickedGold = 0;
  for (const q of [...f.pile, ...f.store]) {
    if (!q.locked && s.picked.has(q.id)) {
      pickedCount++;
      pickedGold += I.salvage(q);
    }
  }
  const viewMode = VIEW_MODES.includes(u.view) ? u.view : "compact";
  const kinds = [t("Все", "All"), t("Оружие", "Weapons"), t("Броня", "Armour"), ...[1, 2, 3, 4, 5, 6].map(title)];
  const soldBanner = s.lastSold
    ? `<div class="ig-sell-sold">${t("Продано предметов: ", "Items sold: ")}<b>${s.lastSold.count}</b> · ${gold(s.lastSold.gold)}</div>`
    : "";

  return `<div class="ig-sell-panel">
    ${soldBanner}
    <div class="ig-rules ig-sell-rules">
      <div class="ig-line">
        <small>${t("Источник", "Source")}</small>
        ${chip("sellSource:all", t("Все", "All") + " (" + (pileUnlocked + storeUnlocked) + ")", s.source === "all")}
        ${I.maximum(g) ? chip("sellSource:pile", t("Кузня", "Smithy") + " (" + pileUnlocked + ")", s.source === "pile") : ""}
        ${chip("sellSource:store", t("Хранилище", "Storage") + " (" + storeUnlocked + ")", s.source === "store")}
        <div class="ig-view-modes ig-sell-views" role="group">
          ${chip("view:full", t("Полный", "Full"), viewMode === "full")}
          ${chip("view:compact", t("Компакт", "Compact"), viewMode === "compact")}
          ${chip("view:icons", t("Иконки", "Icons"), viewMode === "icons")}
        </div>
      </div>
      <div class="ig-line">
        <small>${t("Редкость", "Rarity")}</small>
        ${[1, 2, 3, 4, 5, 6]
          .map(n =>
            chip(
              "sellTier:" + n,
              "T" + n + " (" + tierCounts[n] + ")",
              !s.lowT5 && s.tiers.has(n),
              false,
              "tier-" + n,
            ),
          )
          .join("")}
        ${chip(
          "sellLowT5",
          t("Т5: низкое качество", "T5: low quality") + " (" + lowT5Count + ")",
          s.lowT5,
          false,
          "ig-sell-lowt5",
        )}
      </div>
      <div class="ig-line">
        <small>${t("Тип", "Kind")}</small>
        ${["", "weapon", "armour", "1", "2", "3", "4", "5", "6"]
          .map((k, n) => chip("kind:" + k, kinds[n], (u.kind || "") === k))
          .join("")}
      </div>
      ${sellActionsHtml(u, filteredList.length, pickedCount, pickedGold)}
      <small class="ig-sell-note">${
        s.lowT5
          ? t(
              "Фильтр «Т5: низкое качество» показывает только предметы Т5, у которых хотя бы один параметр ниже максимума своей категории. Идеальные Т5 и вещи под замком скрыты.",
              "The T5 low quality filter shows only T5 items where at least one stat is below its category maximum. Perfect T5 items and locked gear are safely excluded.",
            )
          : t(
              "Отображаются предметы без замка из Кузни и Хранилища. Защищённые замком и надетые вещи не могут быть проданы.",
              "Shows unlocked items across Smithy and Storage. Locked and equipped items are protected and cannot be sold.",
            )
      }</small>
    </div>
    <div class="ig-grid ig-view-${viewMode}">${(() => {
      const pileSet = new Set(f.pile);
      return filteredList
        .map(q => {
          const on = s.picked.has(q.id);
          const inPile = pileSet.has(q);
          const origin = inPile ? t("Кузня", "Smithy") : t("Хранилище", "Storage");
          const isPerf = I.isTopQualityT5(q);
          return `<button class="ig-item ig-batch ig-sell-card" aria-pressed="${on}" data-act="ig:sellToggle:${q.id}" title="${itemTip(q)}">
          <b class="ig-sell-head"><span>${on ? t("✓ Продать", "✓ Sell") : t("Оставить", "Keep")}</span><small>${origin}${isPerf ? " · ★ " + t("Макс. Т5", "Max T5") : ""}</small></b>${card(q, null, q.slot, false, isPerf)}</button>`;
        })
        .join("");
    })()}</div>
    ${filteredList.length ? "" : '<p class="ig-empty">' + t("Нет предметов без замка по выбранным фильтрам.", "No unlocked items match the active filters.") + "</p>"}
  </div>`;
}

// A selection never changes the order, contents or filters of a normal grid.
// Keep the cards and company list mounted, including keyboard focus and scroll position.
export function updateForgeSelection(dialog, g, u, cmd) {
  if (u.tab === "demon" || u.tab === "sacred") return false;
  // Workshop Merge (2 -> 1): update only .ig-work in-place so .dialog-body never loses scrollTop
  if (u.tab === "work" && (u.workMode || "reforge") === "merge") {
    if (!["pick", "pickEffect", "ask", "cancel"].includes(cmd)) return false;
    const work = dialog.querySelector(".ig-work");
    const i = find(g, u.selected);
    if (!work || !I.craftable(i)) return false;
    work.outerHTML = mergePanel(g, u, i);
    return true;
  }
  // Workshop Reforge (3 -> 1): keep .ig-grid mounted so content-visibility cards never jump scroll
  if (u.tab === "work" && (u.workMode || "reforge") === "reforge") {
    if (!["reforgePick", "ask", "cancel"].includes(cmd)) return false;
    const grid = dialog.querySelector(".ig-grid");
    const box = dialog.querySelector(".ig-reforge-box");
    const groups = reforgeGroups(g, u.kind);
    const current = activeReforgeGroup(groups, u);
    if (!grid || !box || !current) return false;
    const picks = reforgePicksFor(u, current);
    const pickSet = new Set(picks);
    const lblOn = t("✓ В объединение", "✓ Selected");
    const lblOff = t("Останется", "Keeping");
    for (const btn of grid.querySelectorAll('[data-act^="ig:reforgePick:"]')) {
      const id = Number(btn.dataset.act.split(":")[2]);
      const on = pickSet.has(id);
      btn.setAttribute("aria-pressed", String(on));
      const sp = btn.querySelector("b > span");
      if (sp) sp.textContent = on ? lblOn : lblOff;
    }
    box.outerHTML = reforgeBoxHtml(current, picks, u);
    return true;
  }
  // Mass Sell: keep .ig-grid mounted on card toggle / select-all / clear / confirm
  if (u.tab === "sell") {
    if (!["sellToggle", "sellSelectAll", "sellClear", "ask", "cancel"].includes(cmd)) return false;
    const grid = dialog.querySelector(".ig-grid");
    const actions = dialog.querySelector(".ig-sell-actions");
    if (!grid || !actions) return false;
    const f = g.forge;
    const s = ensureSellState(u);
    const { filteredList } = sellPool(g, u);
    let pickedCount = 0, pickedGold = 0;
    for (const q of [...f.pile, ...f.store]) {
      if (!q.locked && s.picked.has(q.id)) {
        pickedCount++;
        pickedGold += I.salvage(q);
      }
    }
    const lblOn = t("✓ Продать", "✓ Sell");
    const lblOff = t("Оставить", "Keep");
    for (const btn of grid.querySelectorAll('[data-act^="ig:sellToggle:"]')) {
      const id = Number(btn.dataset.act.split(":")[2]);
      const on = s.picked.has(id);
      btn.setAttribute("aria-pressed", String(on));
      const sp = btn.querySelector(".ig-sell-head > span");
      if (sp) sp.textContent = on ? lblOn : lblOff;
    }
    dialog.querySelector(".ig-sell-sold")?.remove();
    actions.outerHTML = sellActionsHtml(u, filteredList.length, pickedCount, pickedGold);
    return true;
  }
  // Storage Recycle: keep .ig-grid mounted on card keep toggle / confirm
  if (u.tab === "store" && u.recycle) {
    if (!["keep", "ask", "cancel"].includes(cmd)) return false;
    const grid = dialog.querySelector(".ig-grid");
    const rules = dialog.querySelector(".ig-rules");
    if (!grid || !rules) return false;
    const h = selectedHero(g, u);
    const list = filtered(g, u, h);
    const { items, gain } = storageBatch(list, u.recycle);
    const keepSet = u.recycle.keep;
    const lblOn = t("✓ В утиль", "✓ Recycle");
    const lblOff = t("Останется", "Keeping");
    for (const btn of grid.querySelectorAll('[data-act^="ig:keep:"]')) {
      const id = Number(btn.dataset.act.split(":")[2]);
      const on = !keepSet.has(id);
      btn.setAttribute("aria-pressed", String(on));
      const b = btn.querySelector(":scope > b");
      if (b) b.textContent = on ? lblOn : lblOff;
    }
    rules.outerHTML = storageRulesHtml(u, items, gain);
    return true;
  }
  if (u.tab === "work" || u.recycle || !["item", "ask", "cancel"].includes(cmd)) return false;
  if (u.confirm === "bulk" || dialog.querySelector('[data-act="ig:bulk"]')) return false;
  const grid = dialog.querySelector(".ig-grid");
  const filters = dialog.querySelector(".ig-filters");
  if (!grid || !filters) return false;
  const h = selectedHero(g, u), i = find(g, u.selected);
  if (cmd === "hero") {
    const panel = dialog.querySelector(".ig-roster");
    if (!panel || !h) return false;
    panel.outerHTML = roster(g, u, h);
  } else if (cmd === "item") {
    dialog.querySelector('.ig-worn [aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
    grid.querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
    if (i) grid.querySelector('[data-act="ig:item:' + i.id + '"]')?.setAttribute("aria-pressed", "true");
  }
  dialog.querySelector(".ig-inspect")?.remove();
  if (i) filters.insertAdjacentHTML("beforebegin", selection(g, u, h, i));
  return true;
}

export function forgeDialog(g, ui) {
  const u = ui.inventory, f = g.forge, h = selectedHero(g, u), i = find(g, u.selected);
  const tabs = tabNames(), max = I.maximum(g);
  const reforgeCount = max ? reforgeGroups(g).length : 0;
  const work = u.tab === "work", workMode = u.workMode || "reforge";
  const batch = u.tab === "store" && u.recycle;
  const list = filtered(g, u, h);
  const hasDemonTab = !!(max && (g.magicUnlocked || (g.darkEssence || 0) > 0));
  const hasSacredTab = (g.reputation || 0) < 0;
  if (u.tab === "sacred" && !hasSacredTab) u.tab = max ? "pile" : "store";
  const visibleTabs = [
    ...(max ? ["pile", "store", "work", "sell"] : ["store", "sell"]),
    ...(hasDemonTab ? ["demon"] : []),
    ...(hasSacredTab ? ["sacred"] : []),
  ];
  const tabLabel = k =>
    tabs[k] +
    (k === "pile"
      ? " · " + f.pile.length + "/" + I.limit
      : k === "store"
        ? " · " + f.store.length + "/" + I.storeLimit
        : k === "work" && reforgeCount
          ? " · " + reforgeCount
          : k === "demon"
            ? " · " + (g.darkEssence || 0)
            : k === "sacred" && g.forge?.autoSacred
              ? " · " + t("Авто", "Auto")
              : "");
  const tabClass = k => {
    if (k === "demon") return "ig-tab-demon";
    if (k === "sacred") return "ig-tab-sacred";
    if (k === "pile" && f.pile.length >= I.limit) return "ig-tab-full";
    if (k === "store" && I.storeFull(g)) return "ig-tab-full";
    return "";
  };
  const toolbar = `<div class="ig-top"><div class="ig-line">${visibleTabs.map(k => chip("tab:" + k, tabLabel(k), u.tab === k, false, tabClass(k))).join("")}</div>
    <b>${gold(g.gold)}</b></div>`;
  const storeBar = u.tab === "store"
    ? `<div class="ig-store-bar"><small>${t("Содержимое хранилища переходит в следующий мир.", "Storage travels to the next world.")}</small>${f.store.length ? chip("recycle", batch ? t("Выйти без утилизации", "Exit without recycling") : t("Утилизация", "Recycle"), !!batch) : ""}</div>`
    : "";
  const workBar = work
    ? `<div class="ig-store-bar"><div class="ig-line">
        ${chip("workMode:reforge", t("Повысить тир (3 → 1) · Бесплатно", "Promote tier (3 → 1) · Free") + (reforgeCount ? " · " + reforgeCount : ""), workMode === "reforge")}
        ${chip("workMode:merge", t("Слияние статов (2 → 1) · Бесплатно", "Stat merge (2 → 1) · Free"), workMode === "merge")}
      </div></div>`
    : "";
  const hint = work && workMode === "merge"
    ? t("Выберите предмет тира 2 или выше, чтобы объединить его статы с донором того же вида и тира. Предметы отсортированы по приоритету статов.", "Choose a tier 2+ item to merge its bonuses with a donor of the same type and tier. Items are sorted by stat priority.")
    : u.tab === "pile"
      ? t("Через Врата пройдут только надетые вещи и хранилище. Сверх 150 вещей слабейшие без замка уйдут в утиль.", "Only equipped and stored items cross the gate. Above 150 items the weakest unlocked ones are recycled.")
      : "";
  const bestIds = u.tab === "store" || (work && workMode === "merge") ? bestItemIds(list) : new Set();
  const viewMode = VIEW_MODES.includes(u.view) ? u.view : "full";
  const fitActive = u.kind === "fit" && !!h && !batch && !(work && workMode === "reforge");
  const fitClass = fitActive ? h.weapon.equipmentClass : 0;
  const kindPressed = k =>
    fitActive
      ? k === String(fitClass) || k === String(fitClass + 3)
      : (u.kind === "fit" ? k === "" : u.kind === k);
  const kinds = [t("Все", "All"), t("Оружие", "Weapons"), t("Броня", "Armour"), ...[1, 2, 3, 4, 5, 6].map(title)];
  const viewSwitch = `<div class="ig-view-modes" role="group" aria-label="${t("Режим отображения", "View mode")}">
    ${chip("view:full", t("Полный", "Full"), viewMode === "full")}
    ${chip("view:compact", t("Компакт", "Compact"), viewMode === "compact")}
    ${chip("view:icons", t("Иконки", "Icons"), viewMode === "icons")}
  </div>`;
  const moveBtn = u.tab === "pile"
    ? chip("moveMenu", icon("bag", 15) + t("Переместить", "Move"), !!u.moveOpen, !f.pile.length, "ig-move-btn")
    : "";
  const filters = `<div class="ig-filters"><div class="ig-line">${["", "weapon", "armour", "1", "2", "3", "4", "5", "6"].map((k, n) => chip("kind:" + k, kinds[n], kindPressed(k))).join("")}</div>${moveBtn}${viewSwitch}</div>${moveToStoragePanel(g, u)}`;

  if (u.tab === "sell") return `<div class="ig">${toolbar}${massSellPanel(g, u)}</div>`;
  if (u.tab === "demon") return `<div class="ig">${toolbar}${demonicForgePanel(g, u)}</div>`;
  if (u.tab === "sacred") return `<div class="ig">${toolbar}${holyForgePanel(g, u)}</div>`;
  if (batch) return `<div class="ig">${toolbar}${storeBar}${filters}${storagePanel(u, list)}</div>`;
  if (work && workMode === "reforge") return `<div class="ig">${toolbar}${workBar}${filters}${reforgePanel(g, u)}</div>`;
  return `<div class="ig">
    ${toolbar}
    ${u.tab === "pile" ? production(g, u) : u.tab === "store" ? storeBar : workBar}
    ${roster(g, u, h)}
    ${work && I.craftable(i) ? mergePanel(g, u, i) : `
    ${i ? selection(g, u, h, i) : ""}
    ${filters}
    ${hint ? '<div class="ig-hint">' + hint + "</div>" : ""}
    <div class="ig-grid ig-view-${viewMode}">${list.map(q => itemButton(g, q, i === q, work, "item", bestIds.has(q.id))).join("")}</div>
    ${list.length ? "" : '<p class="ig-empty">' + (u.kind ? t("Нет предметов по фильтру.", "No matching items.") : u.tab === "pile" ? t("Пока пусто. Кузницы королевства работают каждое утро вне осады.", "Empty for now. Kingdom smithies work at dawn unless besieged.") : t("Пока нет предметов.", "No items yet.")) + "</p>"}`}
  </div>`;
}

export function forgeCompanies(g) {
  const list = companyList(g);
  return `<aside class="ig-side-window" aria-label="${t("Отряды", "Companies")}">
    <div class="ig-side-head"><h3>${icon("flag", 17)} ${t("Отряды", "Companies")} · ${list.length}</h3><small>1–9</small></div>
    <div class="ig-side-list">${list.map((p, idx) => {
      const members = W.crew(g, p.id);
      const site = W.siteAt(g, p);
      const town = site?.type === "city" ? site : null;
      const up = members.some(h => I.hasUpgrade(g, h));
      return `<button class="ig-squad" data-act="ig:party:${p.id}" aria-pressed="${p.id === g.selected}">
        <span class="ig-squad-top"><strong>${idx + 1} · ${esc(W.partyName(p, lang))}${up ? ' <i class="ig-up-inline" title="' + t("Есть предмет выше тиром", "Higher-tier gear available") + '">▲</i>' : ""}</strong><span>${lv(companyLevel(g, p))}</span></span>
        <span class="ig-squad-meta"><span>${icon("people", 14)} ${members.length}</span>${town
          ? `<span class="ig-squad-town">${icon("castle", 14)} ${esc(W.siteName(town, lang))}</span>`
          : `<span class="ig-squad-field">${t("В пути", "In the field")}</span>`}</span>
      </button>`;
    }).join("")}</div>
  </aside>`;
}

export function handleForge(g, ui, cmd, arg) {
  const u = ui.inventory, f = g.forge, h = selectedHero(g, u), i = find(g, u.selected), n = Number(arg);
  if (g.battle || ui.modal !== "forge") return;
  const confirm = u.confirm;
  u.confirm = "";
  let changed = false;
  switch (cmd) {
    case "tab":
      if (arg === "sacred" && !((g.reputation || 0) < 0)) return;
      if (!["store", "sell", "sacred"].includes(arg) && !I.maximum(g)) return;
      u.tab = arg; u.kind = ""; u.recycle = null; u.moveOpen = false; u.forged = 0; u.forgedBatch = null; u.demonForged = 0; u.sacredForged = 0;
      if (u.sell) u.sell.lastSold = null;
      reset(u); break;
    case "sellSource": {
      if (u.tab !== "sell" || !["all", "pile", "store"].includes(arg)) return;
      const s = ensureSellState(u);
      s.source = arg;
      s.lastSold = null;
      break;
    }
    case "sellTier": {
      if (u.tab !== "sell" || !Number.isInteger(n) || n < 1 || n > 6) return;
      const s = ensureSellState(u);
      s.lowT5 = false;
      s.lastSold = null;
      if (!s.tiers.delete(n)) s.tiers.add(n);
      break;
    }
    case "sellLowT5": {
      if (u.tab !== "sell") return;
      const s = ensureSellState(u);
      s.lowT5 = !s.lowT5;
      s.lastSold = null;
      break;
    }
    case "sellToggle": {
      if (u.tab !== "sell") return;
      const s = ensureSellState(u);
      s.lastSold = null;
      if (!s.picked.delete(n)) s.picked.add(n);
      break;
    }
    case "sellSelectAll": {
      if (u.tab !== "sell") return;
      const s = ensureSellState(u);
      s.lastSold = null;
      const { filteredList } = sellPool(g, u);
      for (const q of filteredList) s.picked.add(q.id);
      break;
    }
    case "sellClear": {
      if (u.tab !== "sell") return;
      const s = ensureSellState(u);
      s.picked.clear();
      s.lastSold = null;
      break;
    }
    case "sellExec": {
      if (confirm !== "sellExec" || u.tab !== "sell") return;
      const s = ensureSellState(u);
      if (!s.picked.size) return;
      const res = I.recycleMany(g, s.picked);
      s.picked.clear();
      s.lastSold = res.count ? res : null;
      if (res.count > 0) changed = true;
      break;
    }
    case "moveMenu":
      if (u.tab !== "pile") return;
      u.moveOpen = !u.moveOpen;
      break;
    case "moveTier": {
      if (u.tab !== "pile" || !MOVE_TIERS.includes(n)) return;
      const tiers = u.moveTiers instanceof Set ? u.moveTiers : (u.moveTiers = readMoveTiers());
      if (!tiers.delete(n)) tiers.add(n);
      saveMoveTiers(tiers);
      break;
    }
    case "moveBulk": {
      if (u.tab !== "pile") return;
      const tiers = u.moveTiers instanceof Set ? u.moveTiers : (u.moveTiers = readMoveTiers());
      const free = I.storeFree(g);
      if (free <= 0) return;
      const targets = f.pile.filter(q => tiers.has(q.tier)).slice(0, free);
      if (!targets.length) return;
      for (const q of targets) I.storeItem(g, q);
      u.moveOpen = false;
      reset(u);
      changed = true;
      break;
    }
    case "forgeDemon": {
      const res = W.forgeDemonicItem(g);
      if (res.ok && res.item) {
        u.demonForged = res.item.id;
        changed = true;
      }
      break;
    }
    case "forgeSacred": {
      const res = W.forgeSacredGold(g);
      if (res.ok && res.item) {
        u.sacredForged = res.item.id;
        changed = true;
      }
      break;
    }
    case "toggleAutoSacred": {
      if (W.toggleAutoSacred(g)) changed = true;
      break;
    }
    case "workMode":
      if (!["reforge", "merge"].includes(arg)) return;
      u.workMode = arg; u.forged = 0; u.forgedBatch = null; reset(u); break;
    case "openStore":
      u.tab = "store"; u.kind = ""; u.recycle = null; u.moveOpen = false; u.forged = 0; u.forgedBatch = null; reset(u, n); break;
    case "reforgeGroup":
      u.reforgeGroup = arg; delete u.reforgePicks; u.forged = 0; u.forgedBatch = null; break;
    case "reforgePick": {
      const groups = reforgeGroups(g, u.kind);
      const current = activeReforgeGroup(groups, u);
      if (!current || !current.items.some(q => q.id === n)) return;
      const picks = reforgePicksFor(u, current).slice();
      const idx = picks.indexOf(n);
      if (idx >= 0) picks.splice(idx, 1);
      else if (picks.length < 3) picks.push(n);
      u.reforgePicks = picks;
      break;
    }
    case "reforge": {
      const groups = reforgeGroups(g, u.kind);
      const current = activeReforgeGroup(groups, u);
      if (!current) return;
      if (current.tier >= 4 && confirm !== "reforge") { u.confirm = "reforge"; break; }
      const picks = reforgePicksFor(u, current);
      if (picks.length !== 3) return;
      const created = I.reforge(g, picks, () => W.random(g));
      if (created) {
        u.forged = created.id;
        u.forgedBatch = null;
        delete u.reforgePicks;
        changed = true;
      }
      break;
    }
    case "reforgeAll": {
      const groups = reforgeGroups(g, u.kind);
      const current = activeReforgeGroup(groups, u);
      if (!current || current.items.length < 3) return;
      if (current.tier >= 4 && confirm !== "reforgeAll") { u.confirm = "reforgeAll"; break; }
      const picked = reforgePicksFor(u, current);
      const ordered = picked.length === 3
        ? [...picked, ...current.items.map(q => q.id).filter(id => !picked.includes(id))]
        : current.items.map(q => q.id);
      const nextTier = current.tier + 1;
      let count = 0, lastCreated = null;
      for (let k = 0; k + 2 < ordered.length; k += 3) {
        const res = I.reforge(g, [ordered[k], ordered[k + 1], ordered[k + 2]], () => W.random(g));
        if (res) {
          count++;
          lastCreated = res;
        }
      }
      if (count > 0) {
        u.forged = lastCreated ? lastCreated.id : 0;
        u.forgedBatch = { count, tier: nextTier };
        delete u.reforgePicks;
        changed = true;
      }
      break;
    }
    case "recycle":
      if (u.tab !== "store" || !f.store.length) return;
      u.recycle = u.recycle ? null : { tier: 0, keep: new Set() };
      if (u.recycle && u.kind === "fit") u.kind = "";
      reset(u); break;
    case "storeTier":
      if (!u.recycle || !Number.isInteger(n) || n < 0 || n > 5) return;
      u.recycle.tier = n;
      break;
    case "keep":
      if (!u.recycle) return;
      if (!u.recycle.keep.delete(n)) u.recycle.keep.add(n);
      break;
    case "storeBulk": {
      if (confirm !== "storeBulk" || u.tab !== "store" || !u.recycle) return;
      const { items } = storageBatch(filtered(g, u, h), u.recycle);
      if (!items.length) return;
      I.recycle(g, f.store, items);
      u.recycle = null; reset(u); changed = true; break;
    }
    case "kind": u.kind = arg; reset(u); break;
    case "view":
      if (VIEW_MODES.includes(arg)) {
        u.view = arg;
        saveViewMode(arg);
      }
      break;
    case "hero":
      if (!h || !W.crew(g).some(q => q.id === n)) return;
      u.hero = n;
      if (!(u.tab === "store" && u.recycle) && !(u.tab === "work" && u.workMode === "reforge"))
        u.kind = "fit";
      if (i && I.owner(g, i)) reset(u);
      break;
    case "party": {
      const p = g.parties.find(q => q.id === n);
      if (!p || (p.id === g.selected && !g.selectedArmy)) return;
      W.chooseParty(g, p.id);
      const next = W.crew(g).find(x => x.groupId === 1 && x.partyPosition !== 5) || W.crew(g)[0];
      u.hero = next ? next.id : 0;
      if (i && I.owner(g, i)) reset(u);
      else u.confirm = "";
      changed = true;
      break;
    }
    case "slot":
      if (!h || (u.tab === "work" && u.workMode === "merge" && !I.craftable(h[arg]))) return;
      if (h[arg].id) reset(u, u.selected === h[arg].id ? 0 : h[arg].id);
      else {
        if (u.tab === "work" || !f[u.tab].some(q => q.slot === arg))
          u.tab = I.maximum(g) && f.pile.some(q => q.slot === arg) ? "pile" : "store";
        u.kind = arg; reset(u);
      }
      break;
    case "item":
      if (u.tab === "work" && u.workMode === "merge" && !I.craftable(find(g, n))) return;
      reset(u, u.selected === n ? 0 : n); break;
    case "rules": case "progress": u[cmd] = !u[cmd]; break;
    case "notifyTier":
      if (!I.alertTiers.includes(n)) return;
      f.notifyTier = n; changed = true; break;
    case "autoTier":
      if (!Number.isInteger(n) || n < 0 || n > 4) return;
      f.autoTier = n; changed = true; break;
    case "ask": u.confirm = arg; break;
    case "cancel": break;
    case "bulk":
      if (confirm !== "bulk") return;
      I.recycle(g, f.pile, f.pile.filter(q => I.matches(f, q)));
      reset(u); changed = true; break;
    case "lock": {
      const q = find(g, n);
      if (!q) return;
      q.locked = !q.locked; changed = true; break;
    }
    case "equip":
      if (needsConfirmation(h, i) && confirm !== "equip") { u.confirm = "equip"; break; }
      if (h && i && I.equip(g, h, i)) { reset(u); changed = true; }
      break;
    case "off":
      if (h && i && h[i.slot] === i && I.unequip(g, h, i.slot)) { u.tab = "store"; u.kind = ""; reset(u, i.id); changed = true; }
      break;
    case "store": if (I.storeItem(g, i)) { reset(u); changed = true; } break;
    case "delete":
      if (confirm === "delete" && i && !i.locked && I.listOf(g, i)) {
        I.recycle(g, I.listOf(g, i), [i]); reset(u); changed = true;
      }
      break;
    case "craft":
      if (I.craftable(i) && I.maximum(g)) { u.tab = "work"; u.workMode = "merge"; }
      break;
    case "back": reset(u); break;
    case "donor": u.donor = n; u.picks = []; u.effectPick = 0; u.bestMerged = null; break;
    case "pickEffect": u.effectPick = n === 1 ? 1 : 0; break;
    case "pick": {
      const d = find(g, u.donor);
      if (!i || !d) return;
      const pool = [...i.bonuses, ...d.bonuses], on = u.picks.includes(n);
      u.picks = u.picks.filter(j => pool[j].key !== pool[n].key);
      if (!on && u.picks.length < i.tier - 1) u.picks.push(n);
      break;
    }
    case "merge": {
      const d = find(g, u.donor);
      const chosenEffect =
        i?.demonic && i.slot === "weapon" && d
          ? (u.effectPick === 1 ? d.demonEffect : i.demonEffect)
          : null;
      if (confirm === "merge" && i && I.merge(g, i, d, u.picks, () => W.random(g), chosenEffect)) { reset(u, i.id); changed = true; }
      break;
    }
    case "bestMerge": {
      if (confirm !== "bestMerge" || !i || i.demonic) return;
      const res = I.applyBestMerge(g, i);
      if (res) {
        reset(u, i.id);
        u.bestMerged = { id: i.id, count: res.consumed };
        changed = true;
      }
      break;
    }
  }
  const cur = selectedHero(g, u);
  if (changed && cur) H.syncHealth(W.crew(g));
  return changed;
}
