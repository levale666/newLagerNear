import {
  t,
  lang,
  esc,
  btn,
  ib,
  icon,
  crest,
  compassRose,
  langs,
  options,
  portrait,
  meter,
  labelLine,
} from "./ui.mjs";
import * as J from "./journey.mjs";
import { randomTalents } from "./family.mjs";
import * as T from "./tactics.mjs";
import * as I from "./gear.mjs";
import * as W from "./world.mjs";
import * as A from "./audio.mjs";
import {
  heroName,
  missingHp,
  weaponName,
  armourName,
  roleName,
  recruitmentCost,
  xpForLevel,
} from "./hero.mjs";

const navs = (g) => {
  const list = [
    ["map", "map", t("Карта", "Map")],
    ["heroes", "people", t("Герои", "Heroes")],
    ["magic", "portal", t("Пелена", "The Veil")],
  ];
  if (g && ((g.epoch ?? 0) >= 1 || g.finished || (g.kingdoms?.length > 0))) {
    list.push(["kingdoms", "flagpost", t("Королевства", "Kingdoms")]);
  }
  return list;
};
const wordmark = () =>
  '<span class="wordmark">' +
  crest() +
  "<span>NEW LAGER NEAR<small>✦</small></span></span>";
const SPLASHES = [
  "assets/vigil.webp",
  "assets/splash-2.webp",
  "assets/splash-3.webp",
  "assets/splash-4.webp",
];
const splashArt = SPLASHES[Math.floor(Math.random() * SPLASHES.length)];
export const role = (h) => roleName(h.weapon.equipmentClass, lang);
export function home(g, opts = {}) {
  const active = g && g.version === W.VERSION && !g.tutorialWorld;
  const firstLaunch = !!opts.firstLaunch;
  const tutProg = opts.tutorialProgress || null;
  const tutLabel =
    t("Туториал", "Tutorial") +
    (firstLaunch
      ? ' <span class="rec-badge">' + t("Рекомендовано", "Recommended") + "</span>"
      : tutProg && !tutProg.done
        ? ' <span class="tut-resume-badge">' +
          t("Гл. ", "Ch. ") +
          (tutProg.chapter + 1) +
          "/" +
          tutProg.chapters +
          "</span>"
        : "");
  return (
    '<main class="splash"><img class="splash-art" src="' +
    splashArt +
    '" alt="" fetchpriority="high"><div class="splash-shade"></div><div class="motes" aria-hidden="true">' +
    Array.from(
      { length: 28 },
      (_, i) =>
        '<i style="--x:' +
        ((i * 37) % 100) +
        "%;--y:" +
        ((i * 61) % 100) +
        "%;--delay:-" +
        ((i * 1.61) % 11) +
        's"></i>',
    ).join("") +
    '</div><div class="splash-frame"><header class="launch-head"><span class="version">v' +
    W.VERSION +
    '</span><div class="launch-tools">' +
    '<button type="button" class="launch-music-btn' +
    (A.anyAudioOn() ? "" : " is-muted") +
    '" data-act="toggleAudio" aria-pressed="' +
    A.anyAudioOn() +
    '" title="' +
    esc(A.anyAudioOn() ? t("Отключить весь звук", "Mute all audio") : t("Включить звук", "Enable audio")) +
    '">' +
    icon(A.anyAudioOn() ? "sound" : "soundOff", 16) +
    "<span>" +
    t("Звук", "Sound") +
    "</span></button>" +
    langs() +
    '</div></header><section class="launch-body"><div class="sigil" aria-hidden="true">' +
    compassRose() +
    '</div><h1 class="brand-title"><span>New</span> <em>Lager Near</em></h1><p class="brand-subtitle">' +
    t(
      "Пошаговая стратегия о выживании, развитии поселений и борьбе с Пеленой",
      "Turn-based strategy of survival, growing settlements, and pushing back the Veil",
    ) +
    '</p><div class="launch-actions">' +
    btn(
      "start",
      t("Продолжить", "Continue"),
      "play",
      active ? "start-btn" : "launch-btn",
      !active ? "disabled" : "",
    ) +
    btn(
      active ? "reset" : "start",
      t("Новая игра", "New game"),
      "swords",
      active ? "launch-btn" : "start-btn",
    ) +
    btn(
      "tutorial",
      tutLabel,
      "book",
      "launch-btn" + (firstLaunch ? " launch-btn-rec" : ""),
    ) +
    btn("settings", t("Настройки", "Settings"), "gear", "launch-btn") +
    "</div>" +
    (active
      ? '<div class="resume-line">' +
        icon("sun", 15) +
        t("День ", "Day ") +
        g.day +
        " <i>·</i> " +
        t("Мир ", "World ") +
        W.worldNumber(g) +
        "</div>"
      : "") +
    "</section></div></main>"
  );
}
export function shell(g, ui, body) {
  if (g.battle) return '<div class="game view-battle">' + body + "</div>";
  const army = W.activeArmy(g);
  const p = W.party(g),
    battle = !!g.battle;
  const shownMove = army ? W.armyMoveHours(g, army) : p.move;
  const shownFatigue = army ? W.armyMaxFatigue(g, army) : p.fatigue;
  return (
    '<div class="game view-' +
    ui.view +
    '"><header class="gamehead"><button class="brand-btn" aria-label="' +
    t("Главное меню", "Main menu") +
    '" data-act="pause">' +
    wordmark() +
    '</button><nav class="game-nav" aria-label="' +
    t("Разделы игры", "Game sections") +
    '">' +
    navs(g)
      .map(([id, ic, title]) =>
        btn(
          "nav:" + id,
          title,
          ic,
          "nav-item " +
            ((id === "heroes"
              ? ui.heroesOpen
              : ui.view === id && !(id === "map" && ui.heroesOpen))
              ? "on"
              : ""),
          battle ? "disabled" : "",
        ),
      )
      .join("") +
    (() => {
      if (!I.maximum(g) && !(g.forge?.store?.length) && !((g.reputation || 0) < 0)) return "";
      const pileLen = g.forge?.pile?.length || 0;
      const storeLen = g.forge?.store?.length || 0;
      const pileFull = pileLen >= I.limit;
      const storeFull = storeLen >= I.storeLimit;
      const bothFull = pileFull && storeFull;
      const anyFull = pileFull || storeFull;
      const tip = bothFull
        ? t(
            "Переполнены и Кузня (" + pileLen + "/" + I.limit + "), и Хранилище (" + storeLen + "/" + I.storeLimit + ")!",
            "Both Smithy (" + pileLen + "/" + I.limit + ") and Storage (" + storeLen + "/" + I.storeLimit + ") are full!",
          )
        : pileFull
          ? t(
              "Кузня заполнена (" + pileLen + "/" + I.limit + ") — лишние предметы автоматически продаются за золото",
              "Smithy full (" + pileLen + "/" + I.limit + ") — overflow items are auto-sold for gold",
            )
          : storeFull
            ? t(
                "Хранилище переполнено (" + storeLen + "/" + I.storeLimit + ") — освободите место во вкладке «Распродажа»",
                "Storage full (" + storeLen + "/" + I.storeLimit + ") — free space in Mass Sell",
              )
            : "";
      return btn(
        "world:forge",
        t("Кузня", "Smithy"),
        "hammer",
        "nav-item forge-nav" + (bothFull ? " is-full-both" : anyFull ? " is-full" : ""),
        tip ? 'title="' + esc(tip) + '"' : "",
      );
    })() +
    '</nav><div class="game-tools">' +
    ib("log", t("Журнал экспедиции", "Expedition log"), "journal") +
    ib("guide", t("Справочник", "Field guide"), "book") +
    ib(
      "toggleAudio",
      A.anyAudioOn() ? t("Отключить весь звук", "Mute all audio") : t("Включить звук", "Enable audio"),
      A.anyAudioOn() ? "sound" : "soundOff",
      "icon-btn" + (A.anyAudioOn() ? "" : " is-muted"),
    ) +
    ib("pause", t("Меню игры", "Game menu"), "menu") +
    '</div></header><div class="statusbar"><div class="status-set">' +
    (W.ensureEpochState(g) === 3
      ? '<b class="status-chaos-day" title="' +
        esc(
          t(
            "Эпоха Хаоса: обратный отсчёт до гибели мира (в скобках — всего дней мира)",
            "Age of Chaos: countdown to world collapse (total world days in parentheses)",
          ),
        ) +
        '">' +
        icon("portal", 18) +
        t("День ", "Day ") +
        g.day +
        " <small>(" +
        W.worldDayTotal(g) +
        ")</small></b>"
      : "<b>" + icon("sun", 18) + t("День ", "Day ") + g.day + "</b>") +
    "<span" +
    (army ? ' title="' + esc(t("Минимум часов в армии", "Minimum hours in army")) + '"' : "") +
    ">" +
    icon("clock", 17) +
    shownMove +
    " " +
    t("ч", "h") +
    '</span><span data-fatigue="' +
    t("Уст. ", "Fat. ") +
    shownFatigue +
    '"' +
    (army ? ' title="' + esc(t("Максимум усталости в армии", "Maximum fatigue in army")) + '"' : "") +
    ">" +
    icon("moon", 17) +
    t("Усталость ", "Fatigue ") +
    shownFatigue +
    "</span><span>" +
    icon("coins", 17) +
    g.gold +
    "</span>" +
    (!battle
      ? (!g.finished && (g.stage > 0 || g.closed > 0)
          ? '<span class="seal-score">' +
            icon("portal", 16) +
            (g.stage === 2
              ? t("Волна ", "Wave ") +
                (g.closed + 1) +
                "/3 · " +
                t("ост. ", "left ") +
                W.activeSpawners(g).length +
                "/" +
                (g.closed + 1)
              : t("Волны ", "Waves ") + g.closed + "/3") +
            "</span>"
          : "") +
        (g.kingdoms?.some(k => W.isAtWar(g, 0, k.id))
          ? btn("warList", t("Война", "War"), "swords", "report-top war-alert") : "") +
        (g.dawn
          ? btn("dawn", t("Итоги дня", "Day report"), "sun", "report-top")
          : "")
      : "") +
    '</div><div class="day-actions">' +
    (() => {
      const limiting = army
        ? W.armyParties(g, army).reduce((best, q) => {
            if (!best) return q;
            const hQ = W.tomorrowHours(q),
              hB = W.tomorrowHours(best);
            if (hQ !== hB) return hQ < hB ? q : best;
            const rQ = q.move + 24 - q.fatigue,
              rB = best.move + 24 - best.fatigue;
            return rQ < rB ? q : best;
          }, null) || p
        : p;
      const nextH = W.tomorrowHours(limiting);
      const nextRaw = limiting.move + 24;
      const limPrefix = army ? W.partyName(limiting, lang) + ": " : "";
      const dayTip =
        nextH > 0
          ? (army
              ? t("Завтра у армии: ", "Tomorrow for this army: ")
              : t("Завтра у отряда: ", "Tomorrow for this company: ")) +
            nextH +
            " " +
            t("ч", "h") +
            " (" +
            limPrefix +
            limiting.move +
            " + 24 − " +
            limiting.fatigue +
            t(" уст., макс. 32)", " fat., max 32)")
          : nextRaw < 0
            ? (army ? limPrefix : "") +
              t(
                "Завтра: долг −" + Math.abs(nextRaw) + " ч — время ещё погашается",
                "Tomorrow: debt −" + Math.abs(nextRaw) + " h — time debt still clearing",
              )
            : (army ? limPrefix : "") +
              t(
                "Завтра: 0 ч — усталость ещё списывается",
                "Tomorrow: 0 h — fatigue still clearing",
              );
      return btn(
        "world:end",
        t("Завершить день", "End day"),
        "sun",
        "day-btn",
        (battle || W.captured(g) ? "disabled " : "") + 'title="' + esc(dayTip) + '"',
      );
    })() +
    "</div></div>" +
    body +
    "</div>"
  );
}
export function titleBlock(title, sub = "") {
  return (
    '<div class="title-block"><h1>' +
    title +
    "</h1>" +
    (sub ? "<p>" + sub + "</p>" : "") +
    "</div>"
  );
}
export function action(g, id, title, ic, desc, meta = "", sty = "") {
  const err = W.can(g, id),
    why = err ? W.refusal(err)[lang] : "";
  if (err && !["time", "fatigue"].includes(err)) {
    const keepDisabled =
      (id === "recruit" && ["recruitMinPop", "people"].includes(err)) ||
      (id === "offer" && err === "anointMinPop") ||
      (id === "build" && err === "near");
    if (
      !keepDisabled &&
      [
        "gather",
        "build",
        "camp",
        "recover",
        "forge",
        "recruit",
        "deliver",
        "family",
        "capital",
        "hub",
        "offer",
      ].includes(id)
    )
      return "";
  }
  return (
    '<button type="button" class="action-card ' +
    sty +
    (err ? " unavailable" : "") +
    '" data-act="world:' +
    id +
    '"' +
    (err ? ' disabled aria-disabled="true" title="' + esc(why) + '"' : "") +
    '><span class="action-ic">' +
    icon(ic, 22) +
    '</span><span class="action-name"><b>' +
    title +
    "</b><small>" +
    (err
      ? (["tower", "upgradeTower", "pave"].includes(id) && desc
          ? desc + (err !== "resources" ? " · " + esc(why) : "")
          : esc(why))
      : desc) +
    "</small></span>" +
    (meta
      ? (() => {
          const spent = parseInt(meta);
          const showLeft =
            !err &&
            [
              "deliver",
              "trade",
              "build",
              "restoreRuins",
              "tower",
              "upgradeTower",
              "pave",
              "destroyTear",
              "closeTear",
              "camp",
              "recover",
              "gather",
              "recruit",
              "scry",
              "seal",
              "rift",
              "offer",
            ].includes(id);
          const p = showLeft ? W.party(g) : null;
          const army = showLeft ? W.activeArmy(g) : null;
          const groupAct =
            army && ["deliver", "trade", "camp", "recover", "gather"].includes(id);
          let participants = null;
          if (groupAct) {
            if (id === "gather") participants = W.armyGatherPool(g, army);
            else if (id === "deliver") participants = W.armyDeliverPool(g, army);
            else if (id === "trade") participants = W.armyTradePool(g, army);
            else if (id === "camp") {
              const all = W.armyParties(g, army);
              const needy = all.filter((q) => q.fatigue > 0 || W.crew(g, q.id).some((h) => h.health.damage > 0 || (h.health.bonusDamage || 0) > 0));
              participants = (needy.length ? needy : all).filter((q) => q.move >= 5);
            } else if (id === "recover") {
              participants = W.armyParties(g, army).filter((q) => q.fatigue > 0 && q.move >= 1);
            }
          }
          const actor = showLeft && !groupAct ? W.actionActor(g, id, spent) : p;
          const baseMove = groupAct
            ? participants && participants.length
              ? Math.min(...participants.map((q) => q.move))
              : W.armyMoveHours(g, army)
            : actor?.move || 0;
          const left = showLeft ? baseMove - spent : 0;
          const dawns =
            showLeft && left < 0 && !["camp", "recover"].includes(id)
              ? groupAct
                ? Math.max(
                    ...(participants && participants.length ? participants : W.armyParties(g, army)).map((q) => W.debtDawns(q, spent)),
                  )
                : W.debtDawns(actor, spent)
              : 0;
          const singleGroupActor = groupAct && participants && participants.length === 1 ? participants[0] : null;
          const displayActor = groupAct ? singleGroupActor : actor;
          const actorName =
            showLeft && army && displayActor && p && displayActor.id !== p.id
              ? W.partyName(displayActor, lang)
              : "";
          return (
            '<span class="cost">' +
            esc(meta) +
            (actorName
              ? '<small class="cost-actor" title="' +
                esc(actorName) +
                '">' +
                esc(actorName) +
                "</small>"
              : "") +
            (showLeft
              ? "<small>" + t("ост. ", "left ") + hr(left) + "</small>"
              : "") +
            (dawns > 0
              ? '<small class="cost-debt">' +
                t("долг · ", "debt · ") +
                dawns +
                t(" дн.", " d") +
                "</small>"
              : "") +
            "</span>"
          );
        })()
      : "") +
    "</button>"
  );
}
export const hr = (n) => n + " " + t("ч", "h");
export const terrainName = (v) => W.NAMES.terrain[v][lang === "en" ? 1 : 0];
export const resName = (k) =>
  W.NAMES.res[W.RES.indexOf(k)][lang === "en" ? 1 : 0];
export const cityAt = (g) => {
  const p = W.party(g);
  if (!p || W.isShadow(p)) return null;
  const c = W.siteAt(g, p);
  return c?.type === "city" && !(c.factionId > 0) ? c : null;
};
export const partySelector = T.companies;
function cityOverview(g, c) {
  const def = W.cityDefenceBreakdown(g, c);
  const detail = t(
    "Оборона: Отряды + Управленцы + Укрепления (нажмите для подробностей)",
    "Defence: Companies + Governors + Fortifications (click for details)",
  );
  const reason = J.townBlock(g, c);
  return (
    '<div class="town-stock"><span>' +
    icon("people", 16) +
    c.humans +
    t(" · рост +", " · growth +") +
    W.cityGrowthPerDay(g, c) +
    t(" с едой", " with food") +
    '</span><button type="button" class="def-pill-btn" data-act="cityDefense:' +
    c.id +
    '" title="' +
    esc(detail) +
    '">' +
    icon("shield", 16) +
    t("Оборона ", "Defence ") +
    def.total +
    "</button></div>" +
    J.development(g, c) +
    (reason ? '<div class="risk">' + reason + "</div>" : "")
  );
}
function scryResult(g) {
  const p = W.party(g);
  if (!g.scry || g.scry.day!==g.day || W.distance(g.scry,p) || W.siteAt(g) || g.finished) return "";
  return '<div class="counsel">'+icon("swords",16)+' <b>'+
    t("Сила стаи при основании сегодня — ","Pack strength if founded today · ")+W.spawnPower(g,p)+
    '</b> · '+p.x+', '+p.y+'</div>';
}
function exitPingResult(g) {
  if (!g.exitPing || g.exitPing.day !== g.day) return "";
  return (
    '<div class="counsel">' +
    icon("compass", 16) +
    " <b>" +
    esc(g.exitPing[lang]) +
    "</b></div>"
  );
}
function field(g, ui) {
  const army = W.activeArmy(g),
    armyList = army ? W.armyParties(g, army) : null,
    p = army ? armyList[0] : W.party(g),
    shadow = W.isShadow(p),
    souls = W.isSouls(g, p),
    crew = W.crew(g, p.id),
    c = cityAt(g),
    k = W.RES[W.tile(g, p)],
    s = W.siteAt(g, p),
    bag = army
      ? armyList.reduce((acc, q) => acc + W.sum(q.res), 0)
      : W.sum(p.res),
    enemy = army
      ? armyList.map((q) => W.blockingEnemy(g, q)).find(Boolean) || null
      : W.blockingEnemy(g, p);
  const armyCount = armyList?.length || 1;
  const fresh = J.replacement(g),
    n = crew.filter((h) => h.groupId === 1 && !J.severe(h)).length,
    hasHealthy = army
      ? armyList.some((q) => W.crew(g, q.id).some((h) => !J.severe(h)))
      : crew.some((h) => !J.severe(h));
  const alert = fresh
    ? btn(
        "replace",
        fresh.out
          ? t("Заменить раненого", "Replace wounded hero")
          : t("Пополнить строй", "Fill formation"),
        "people",
        "soft full",
      )
    : "";
  if (enemy) {
    if (enemy.hold && !hasHealthy)
      return (
        '<div class="encounter captured" role="status"><b>' +
        icon("lock", 17) +
        t("Отряд в плену", "Company captured") +
        "</b><p>" +
        t("Удерживает враг силы ", "Held by enemy strength ") +
        enemy.level +
        ".</p>" +
        btn(
          "guide:capture",
          t("Как освободить отряд", "How to free a company"),
          "book",
          "soft full",
        ) +
        "</div>"
      );
    const plane = shadow ? 1 : 0;
    const isGroup =
      (W.healthyOnTile(g, p.x, p.y, plane).length > 1 && enemy.level >= 2) ||
      (g.groupBattle?.enemyId === enemy.id && !!g.groupBattle.isArmy === (enemy.factionId > 0));
    const healthyCount = W.healthyOnTile(g, p.x, p.y, plane).length;
    return (
      '<div class="encounter' +
      (enemy.hold ? " captured" : "") +
      '"><b>' +
      icon(enemy.hold ? "lock" : "swords") +
      (enemy.hold && !isGroup
        ? t("Отряд в плену", "Company captured")
        : isGroup
          ? t("Групповое столкновение", "Group encounter")
          : t("Столкновение", "Encounter")) +
      "</b><p>" +
      (isGroup
        ? t("Отрядов готово: ", "Ready companies: ") +
          healthyCount +
          " · " +
          t("В строю ", "Line ") +
          n +
          "/5"
        : t("В строю ", "Ready to fight ") + n + "/5") +
      "</p>" +
      (enemy.hold && !isGroup ? "" : T.mapWarning(g, enemy)) +
      alert +
      btn(
        "prepare",
        isGroup
          ? t("Групповая битва", "Group assault")
          : t("Подготовиться к бою", "Prepare for battle"),
        "swords",
        "primary",
      ) +
      (enemy.hold && !isGroup
        ? btn(
            "guide:capture",
            t("Как освободить отряд", "How to free a company"),
            "book",
            "text-btn",
          )
        : "") +
      "</div>"
    );
  }
  const here = !ui.cell || !W.distance(ui.cell, p);
  const engage = army
    ? armyList.map((q) => W.engageableEnemy(g, q)).find(Boolean) || null
    : W.engageableEnemy(g, p);
  const veilFriendNote =
    !enemy && engage && !souls
      ? hasHealthy
        ? (() => {
            const plane = shadow ? 1 : 0;
            const isGroup =
              (W.healthyOnTile(g, p.x, p.y, plane).length > 1 && engage.level >= 2) ||
              (g.groupBattle?.enemyId === engage.id &&
                !!g.groupBattle.isArmy === (engage.factionId > 0));
            return (
              '<button type="button" class="action-card priority" data-act="prepare"><span class="action-ic">' +
              icon("swords", 22) +
              '</span><span class="action-name"><b>' +
              (isGroup
                ? t("Групповая битва", "Group assault")
                : t("Напасть на монстра", "Attack monster")) +
              "</b><small>" +
              t("Друг Пелены · враг не блокирует · сила ", "Veil Friend · not blocking · strength ") +
              engage.level +
              "</small></span></button>"
            );
          })()
        : '<div class="veil-friend-note">' +
          icon("spark", 16) +
          "<span>" +
          t(
            "Друг Пелены. Монстры игнорируют отряд. Восстановите бойцов, чтобы напасть.",
            "Veil Friend. Monsters ignore this company. Heal fighters to attack.",
          ) +
          "</span></div>"
      : "";
  if (shadow) {
    if (!here) return "";
    const livePow = W.livingPower(g, p);
    const banner = souls
      ? '<div class="shadow-banner souls"><b>' +
        t("Души за Пеленой", "Souls in the Shadow World") +
        "</b><small>" +
        t(
          "Все герои повержены · найдите Разрыв, чтобы вернуться и вылечиться.",
          "All heroes are down · find a Tear to return and heal.",
        ) +
        "</small></div>"
      : "";
    const exitTearBtn =
      s?.type === "tear"
        ? action(
            g,
            "leaveVeil",
            t("Выйти из Пелены", "Exit Shadow World") +
              (army ? " · ×" + armyCount : ""),
            "portal",
            W.tearUnstable(s)
              ? t("⚠ Разрыв нестабилен — успейте выйти!", "⚠ Tear unstable — exit before it closes!")
              : army
                ? t("Вернуть всю армию на поверхность через Разрыв.", "Return the entire army to the surface through the Tear.")
                : t("Вернуть отряд на поверхность через Разрыв.", "Return the company to the surface through the Tear."),
            hr(2),
            "priority",
          )
        : "";
    const consecrateBtn = !souls
      ? action(
          g,
          "consecrate",
          t("Освящение", "Consecrate"),
          "spark",
          t(
            "Очистит " +
              livePow +
              " ближайших клеток (сумма уровней живых) · породит в Изнанке 1 монстра до силы " +
              livePow +
              ".",
            "Cleanses " +
              livePow +
              " nearest tiles (living hero levels) · spawns 1 Shadow monster up to strength " +
              livePow +
              ".",
          ),
          hr(24),
        )
      : "";
    const loot = p.veilLoot || 0;
    const lootRem = p.veilLootRem || 0;
    const totalEss = g.darkEssence || 0;
    const essenceCard =
      '<div class="shadow-essence-card">' +
      '<div class="se-head"><span>' +
      icon("spark", 17) +
      "<b>" +
      t("Тёмная Эссенция", "Dark Essence") +
      "</b></span>" +
      '<span class="se-bank">' +
      t("Запас: ", "Banked: ") +
      totalEss.toLocaleString(lang) +
      "</span></div>" +
      '<div class="se-body">' +
      "<div><small>" +
      t("У отряда в Изнанке", "Carried in Shadow") +
      "</small><b>" +
      loot.toLocaleString(lang) +
      "</b></div>" +
      "<div><small>" +
      t("До следующей", "Next") +
      "</small><b>" +
      lootRem.toLocaleString(lang) +
      " / 1 000</b></div>" +
      "</div>" +
      (souls
        ? '<small class="se-note">' +
          t("Собранная в походе эссенция утрачена.", "Carried essence was lost.") +
          "</small>"
        : "") +
      "</div>";
    return banner + veilFriendNote + exitTearBtn + alert + consecrateBtn + essenceCard;
  }
  const magic =
    s?.type === "tear"
      ? (() => {
          const ts = W.tearActionState(g);
          const ttlNote = t(" · ост. " + (s.ttl ?? 0) + " дн.", " · " + (s.ttl ?? 0) + "d left");
          const enterBtn = action(
            g,
            "enterVeil",
            t("Войти в Пелену", "Enter Shadow World") +
              (army ? " · ×" + armyCount : ""),
            "portal",
            (W.tearUnstable(s)
              ? t(
                  "⚠ Разрыв нестабилен и скоро закроется! Внутри Пелены нельзя лечиться.",
                  "⚠ Tear is unstable and closing soon! No HP healing inside.",
                )
              : army
                ? t(
                    "Шагнуть всей армией в Изнанку для чистки миазмов. Внутри нельзя лечиться; выход только через открытый Разрыв.",
                    "Step into the Shadow World with the entire army. No healing inside; exit only through an open Tear.",
                  )
                : t(
                    "Шагнуть в Изнанку для чистки миазмов. Внутри нельзя лечиться; выход только через открытый Разрыв.",
                    "Step inside the Veil to cleanse miasma. No healing inside; exit only through an open Tear.",
                  )) + ttlNote,
            hr(2),
            "priority",
          );
          const destroyBtn = ts.hasSacred
            ? action(
                g,
                "destroyTear",
                t("Разрушить разрыв", "Destroy Tear"),
                "star",
                t(
                  "Священное оружие мгновенно уничтожает Разрыв без 3-ходового схлопывания.",
                  "A Sacred weapon destroys the Tear instantly without the 3-turn collapse.",
                ),
                hr(4),
                "priority",
              )
            : "";
          const closeBtn = ts.hasDemon
            ? action(
                g,
                "closeTear",
                t("Закрыть портал", "Seal Tear"),
                "portal",
                ts.alreadyClosing
                  ? t(
                      "Разрыв уже закрывается (осталось " + ts.ttl + " дн.).",
                      "This Tear is already collapsing (" + ts.ttl + "d left).",
                    )
                  : t(
                      "Кровь Пелены запускает схлопывание: Разрыв перейдёт на 3 хода и закроется.",
                      "Veil blood triggers collapse: the Tear drops to 3 turns and seals.",
                    ),
                hr(4),
                "priority",
              )
            : "";
          return enterBtn + destroyBtn + closeBtn;
        })()
      : g.stage === 1 && (army ? armyList.some((q) => q.blood > 0) : p.blood) && c
      ? action(
          g,
          "offer",
          t("Окропить кровью монстра", "Anoint with monster blood"),
          "heart",
          t(
            "Этот город станет целью осады Стража и порталов. Если город падёт — битва откатится к 0/3.",
            "This city becomes the siege target of the Guardian and spawners. If it falls, progress resets to 0/3.",
          ),
          hr(4),
          "priority",
        )
      : s?.type === "rift" && g.stage === 2
        ? action(
            g,
            "rift",
            t("Уничтожить портал", "Destroy portal"),
            "portal",
            W.activeBoss(g)
              ? t("Сначала уничтожьте Стража врат этой волны.", "Defeat this wave's Rift Guardian first.")
              : t("Портал-спаунер готов к уничтожению.", "Portal spawner is ready to be destroyed."),
            hr(4),
            "priority",
          )
        : s?.type === "exit"
          ? (() => {
              const info = W.worldChoices(g);
              const others = info.worlds.filter((w) => !w.current).length;
              const sub = others
                ? t(
                    "Выбор мира (" +
                      info.total +
                      "/" +
                      info.max +
                      ")" +
                      (info.canOpenNew ? " или открыть новый" : ""),
                    "Choose a world (" +
                      info.total +
                      "/" +
                      info.max +
                      ")" +
                      (info.canOpenNew ? " or open a new one" : ""),
                  )
                : t(
                    "Открыть новый мир · текущий встанет на паузу",
                    "Open a new world · current one pauses",
                  );
              return action(
                g,
                "exit",
                t("Войти во Врата исхода", "Enter Waygate"),
                "portal",
                sub,
                hr(4),
                "priority",
              );
            })()
          : "";
  const foreignCity = !shadow && s?.type === "city" && s.factionId > 0 ? s : null;
  const foreignK = foreignCity ? W.kingdomById(g, foreignCity.factionId) : null;
  const foreignHostile = !!(foreignCity && W.isAtWar(g, foreignCity.factionId, 0));
  const pilgEntry = !shadow ? W.pilgrimageCapitalAt(g, p) : null;
  const pilgCost = W.DARK_COSTS.pilgrimage;
  const pilgStoreFull = I.storeFull(g);
  const pilgDisabled = (g.darkEssence || 0) < pilgCost.essence || pilgStoreFull;
  const pilgrimageBtn = pilgEntry
    ? '<button type="button" class="action-card priority pilgrimage-card' +
      (pilgDisabled ? " unavailable" : "") +
      '" data-act="doPilgrimage"' +
      (pilgDisabled ? ' disabled aria-disabled="true"' : "") +
      '><span class="action-ic">' +
      icon("star", 22) +
      '</span><span class="action-name"><b>' +
      t("Освятить Пелену (Паломничество)", "Consecrate Veil (Pilgrimage)") +
      "</b><small>" +
      (pilgStoreFull
        ? '<span class="pilg-store-warn">' +
          t(
            "Хранилище переполнено (" + g.forge.store.length + "/" + I.storeLimit + ") — освободите место для Священной вещи Т6",
            "Storage full (" + g.forge.store.length + "/" + I.storeLimit + ") — free space for Sacred T6 item",
          ) +
          "</span>"
        : t(
            "Столица Топ-3 · Священная вещь Т6 в хранилище · репутация −25%",
            "Top-3 capital · Sacred T6 item to Storage · reputation −25%",
          )) +
      '</small></span><span class="cost">' +
      (g.darkEssence || 0) +
      "/" +
      pilgCost.essence +
      " " +
      t("Эсс.", "Ess.") +
      "</span></button>"
    : "";
  const hostileTarget = !shadow ? W.hostileCityNear(g, p) : null;
  const assaultBtn = hostileTarget
    ? (() => {
        const def = W.hostileCityDefense(g, hostileTarget);
        const pct = Math.round(def.pct * 100);
        return action(
          g,
          "assault",
          t("Штурмовать ", "Assault ") + esc(W.siteName(hostileTarget, lang)),
          "swords",
          t("Урон жителям −", "Pop dmg −") +
            W.partyLineLevel(g, p) +
            t(" (ост. ", " (left ") +
            hostileTarget.humans +
            ")" +
            (pct > 0
              ? t(
                  def.garrison > 0
                    ? " · ответка стен + гарнизона ~"
                    : " · ответка стен ~",
                  def.garrison > 0
                    ? " · walls + garrison dmg ~"
                    : " · wall dmg ~",
                ) +
                pct +
                "%"
              : t(" · без стен", " · no walls")),
          hr(W.ASSAULT_HOURS),
          "priority",
        );
      })()
    : "";
  const tradeBtn =
    foreignCity && !foreignHostile
      ? (() => {
          const tradeLoaded = army
            ? armyList.filter((q) => W.sum(q.res) > 0)
            : bag
              ? [p]
              : [];
          const tradeReady = army ? W.armyTradePool(g, army) : tradeLoaded;
          const val = army
            ? W.armyTradeValue(g, army, foreignCity)
            : W.tradeValue(g, p, foreignCity);
          return (
            '<div class="foreign-banner">' +
            W.flagSvg(foreignK, 26) +
            "<div><b>" +
            esc(W.kingdomTitle(g, foreignK, lang)) +
            "</b><small>" +
            terrainName(W.tile(g, foreignCity)) +
            " ×" +
            (g.rich[W.idx(foreignCity.x, foreignCity.y, g)] / 5).toLocaleString(lang) +
            t(" · жители ", " · pop ") +
            foreignCity.humans +
            t(" · логистика ", " · logistics ") +
            (foreignCity.resourseLevel?.stones || 0) +
            t(" · оборона ", " · def ") +
            (foreignCity.resourseLevel?.gems || 0) +
            "</small></div></div>" +
            (tradeLoaded.length
              ? action(
                  g,
                  "trade",
                  t("Торговать грузом", "Trade supplies") +
                    (army && tradeReady.length > 1 ? " · ×" + tradeReady.length : "") +
                    (val ? " · +" + val + " " + t("з.", "g") : ""),
                  "coins",
                  t("Продать груз городу за золото (дефицит ×2)", "Sell cargo to the town for gold (shortage ×2)"),
                  hr(3),
                  "priority",
                )
              : "")
          );
        })()
      : "";
  const loadedCount = army
    ? armyList.filter((q) => W.sum(q.res) > 0).length
    : bag
      ? 1
      : 0;
  const readyDeliverCount = army
    ? W.armyDeliverPool(g, army).length
    : loadedCount;
  const delivery = c && loadedCount > 0
    ? action(
        g,
        "deliver",
        t("Передать ресурсы", "Deliver supplies") +
          (army && readyDeliverCount > 1 ? " · ×" + readyDeliverCount : ""),
        "bag",
        J.delivery(g, c),
        hr(3),
        "priority",
      )
    : "";
  const urban = c
    ? btn(
        "localTown",
        t("Управлять поселением", "Manage settlement"),
        "castle",
        "soft full",
      ) +
      (c.metropolis
        ? btn(
            "openTournament",
            g.tournament
              ? t("Продолжить турнир", "Continue tournament")
              : t("Королевский турнир", "Royal Tournament"),
            "swords",
            g.tournament ? "primary full" : "soft full",
            !g.tournament && g.parties.length < 2
              ? 'disabled title="' +
                esc(t("Нужно минимум 2 отряда", "At least 2 companies required")) +
                '"'
              : "",
          )
        : "")
    : "";
  if (!here) return "";
  const buildStock = W.constructionStock(g);
  const formatCost = (cost) =>
    Object.entries(cost)
      .map(([rk, n]) => resName(rk) + " " + (buildStock[rk] || 0) + "/" + n)
      .join(" · ");
  const staticCard = (ic, title, desc) =>
    '<button type="button" class="action-card unavailable" disabled aria-disabled="true"><span class="action-ic">' +
    icon(ic, 22) +
    '</span><span class="action-name"><b>' +
    title +
    "</b><small>" +
    desc +
    "</small></span></button>";
  const buildPanel = () => {
    const tr = W.tile(g, p),
      isTower = s?.type === "tower",
      tLv = isTower ? s.level || 1 : 0,
      r1 = W.TOWER_VISION[tr],
      r2 = W.TOWER_VISION_2[tr],
      paveStones = W.roadCost(g, p),
      paved = W.hasRoad(g, p);
    const tPlan = isTower && tLv < 2 ? W.towerDepositPlan({ res: buildStock }, s) : null;
    const tRemainCost =
      isTower && tLv < 2
        ? Object.entries(W.TOWER_COST[1])
            .map(([k, need]) => [k, Math.max(0, need - (s.paid?.[k] || 0))])
            .filter(([, rem]) => rem > 0)
            .map(([k, rem]) => resName(k) + " " + (buildStock[k] || 0) + "/" + rem)
            .join(" · ")
        : "";
    const towerBtn = !s
      ? action(
          g,
          "tower",
          t("Дозорная башня I", "Watchtower I"),
          "eye",
          t("Обзор ", "Vision ") + r1 + " · " + formatCost(W.TOWER_COST[0]),
          hr(W.TOWER_HOURS[0]),
        )
      : isTower && tLv < 2
        ? action(
            g,
            "upgradeTower",
            tPlan.willFinish
              ? t("Улучшить башню до II", "Upgrade tower to II")
              : t("Внести в башню II", "Deliver to Watchtower II"),
            "eye",
            t("Обзор ", "Vision ") +
              r1 +
              " → " +
              r2 +
              (tRemainCost ? " · " + tRemainCost : ""),
            hr(tPlan.hours),
          )
        : isTower
          ? staticCard(
              "eye",
              t("Дозорная башня II (макс.)", "Watchtower II (max)"),
              t("Обзор ", "Vision ") + r2,
            )
          : "";
    const paveBtn =
      tr === 5
        ? staticCard(
            "map",
            t("Улучшить дорогу", "Pave road"),
            t("На воде дорогу не проложить", "Cannot pave on water"),
          )
        : paved
          ? staticCard(
              "map",
              t("Дорога проложена", "Road paved"),
              t("Переход через клетку ускорен", "Travel across this tile is faster"),
            )
          : action(
              g,
              "pave",
              t("Улучшить дорогу", "Pave road"),
              "map",
              resName("stones") +
                " " +
                (buildStock.stones || 0) +
                "/" +
                paveStones +
                t(" · ускорит проход вдвое", " · halves tile cost"),
              hr(W.PAVE_HOURS),
            );
    return (
      btn("buildMenu:0", t("Вернуться", "Back"), "undo", "soft full") +
      (s?.type === "ruins"
        ? action(
            g,
            "restoreRuins",
            s.kind === 5
              ? t("Восстановить великие руины", "Restore grand ruins")
              : t("Восстановить древние руины", "Restore ancient ruins"),
            "castle",
            s.kind === 5
              ? t(
                  "Восстановит 5 связанных поселений (ур. 20 / 16 / 12)",
                  "Restores 5 linked settlements (Lv. 20 / 16 / 12)",
                )
              : t(
                  "Восстановит 3 связанных поселения (ур. 8 / 6 / 6)",
                  "Restores 3 linked settlements (Lv. 8 / 6 / 6)",
                ),
            hr(W.buildCost(g, W.actionActor(g, "restoreRuins"))),
            "priority",
          )
        : !s || isTower
          ? action(
              g,
              "build",
              t("Основать поселение", "Found settlement"),
              "castle",
              t("Ежедневно · ", "Daily · ") +
                resName(k) +
                (isTower ? t(" · уберёт башню", " · replaces tower") : "") +
                (W.veilTotal(g) > 0 ? t(" · может привлечь врага", " · may draw a foe") : ""),
              hr(W.buildCost(g, W.actionActor(g, "build"))),
            )
          : "") +
      towerBtn +
      paveBtn
    );
  };
  if (ui.buildMenu && !c) {
    return exitPingResult(g) + buildPanel();
  }
  const ruinsBtn =
    !c && !foreignCity && s?.type === "ruins"
      ? action(
          g,
          "restoreRuins",
          s.kind === 5
            ? t("Восстановить великие руины", "Restore grand ruins")
            : t("Восстановить древние руины", "Restore ancient ruins"),
          "castle",
          s.kind === 5
            ? t(
                "Восстановит 5 связанных поселений (ур. 20 / 16 / 12)",
                "Restores 5 linked settlements (Lv. 20 / 16 / 12)",
              )
            : t(
                "Восстановит 3 связанных поселения (ур. 8 / 6 / 6)",
                "Restores 3 linked settlements (Lv. 8 / 6 / 6)",
              ),
          hr(W.buildCost(g, W.actionActor(g, "restoreRuins"))),
          "priority",
        )
      : "";
  const canConstruct =
    !c &&
    !foreignCity &&
    s?.type !== "ruins" &&
    (!s || s.type === "tower" || (W.tile(g, p) !== 5 && !W.hasRoad(g, p)));
  return (
    exitPingResult(g) +
    veilFriendNote +
    magic +
    ruinsBtn +
    assaultBtn +
    pilgrimageBtn +
    tradeBtn +
    delivery +
    urban +
    alert +
    scryResult(g) +
    (canConstruct
      ? '<button type="button" class="action-card" data-act="buildMenu:1"><span class="action-ic">' +
        icon("hammer", 22) +
        '</span><span class="action-name"><b>' +
        t("Стройка", "Build") +
        "</b><small>" +
        t("Поселение · Башня · Дорога", "Settlement · Watchtower · Road") +
        '</small></span><span class="cost">' +
        icon("chevron", 16) +
        "</span></button>"
      : "") +
    (!foreignCity
      ? (() => {
          const readyGather = army ? W.armyGatherPool(g, army) : null;
          const gatherPool = army
            ? readyGather.length
              ? readyGather
              : armyList.filter((q) => {
                  const tm = W.crew(g, q.id);
                  return W.sum(q.res) + tm.length * 10 <= tm.length * 100;
                })
            : [p];
          const gatherAmt = gatherPool.reduce(
            (acc, q) => acc + W.crew(g, q.id).length * 10,
            0,
          );
          return action(
            g,
            "gather",
            t(
              "Собрать " +
                ["еду", "камень", "древесину", "травы", "руду", "самоцветы"][
                  W.RES.indexOf(k)
                ],
              "Gather " + resName(k).toLowerCase(),
            ) +
              " × " +
              (gatherAmt || crew.length * 10) +
              (army && gatherPool.length > 1
                ? " (" + gatherPool.length + ")"
                : ""),
            "leaf",
            J.benefit(k),
            hr(12),
          );
        })()
      : "")
  );
}
export function mapView(g, ui, overlay = "") {
  const playerArmy = W.activeArmy(g),
    armyList = playerArmy ? W.armyParties(g, playerArmy) : null,
    p = playerArmy ? armyList[0] : W.party(g),
    actualShadow = W.isShadow(p),
    shadow =
      ui.peekPlane === 0 || ui.peekPlane === 1
        ? ui.peekPlane === 1
        : actualShadow,
    peeking = shadow !== actualShadow,
    team = W.crew(g, p.id),
    sel = ui.cell || p,
    selKey = W.idx(sel.x, sel.y, g),
    seen = shadow ? true : g.seen[selKey],
    liveVis = shadow ? W.isVisible(g, sel, 1) : seen && W.isVisible(g, sel, 0),
    army = !shadow && liveVis ? W.armyAt(g, {x: sel.x, y: sel.y}) : null,
    veilVis = shadow ? liveVis : seen && (liveVis || W.isHumanVisible(g, sel)),
    local = !peeking && W.distance(sel, p) === 0,
    en = playerArmy
      ? armyList.map((q) => W.blockingEnemy(g, q)).find(Boolean) || null
      : W.blockingEnemy(g, p),
    rawS = shadow
      ? g.sites.find((o) => o.type === "tear" && o.x === sel.x && o.y === sel.y) || null
      : W.siteAt(g, sel),
    s = shadow
      ? rawS
      : rawS &&
          ((rawS.type !== "rift" && rawS.type !== "tear") ||
            rawS.discovered ||
            veilVis)
        ? rawS
        : null,
    tr = W.tile(g, sel),
    e = veilVis
      ? W.enemyAt(g, { x: sel.x, y: sel.y, plane: shadow ? 1 : 0 })
      : null,
    other = g.parties.find(
      (q) =>
        q.id !== p.id &&
        (!playerArmy || !playerArmy.members.includes(q.id)) &&
        (q.plane ? 1 : 0) === (shadow ? 1 : 0) &&
        W.distance(q, sel) === 0,
    );
  const canMove = W.distance(sel, p) === 1 ? W.can(g, "move", sel) : "adjacent";
  const name = shadow
    ? s
      ? W.siteName(s, lang)
      : t("За Пеленой", "Beyond the Veil")
    : seen
      ? s
        ? W.siteName(s, lang)
        : terrainName(tr)
      : t("Туман войны", "Fog of war");
  return (
    '<main class="map-main"><section class="map-pane" aria-label="' +
    t("Интерактивная карта", "Interactive map") +
    '"><canvas id="world-map" tabindex="0" aria-label="' +
    t(
      "Карта мира. Стрелки — ход, колесо — масштаб.",
      "World map. Arrow keys move, scroll to zoom.",
    ) +
    '"></canvas><div class="map-readout" hidden></div>' +
    '<div class="map-compass"><span>N</span>' +
    compassRose() +
    '</div><div class="mini-dock"><button type="button" class="mini-bar" data-act="openWorldMap" title="' +
    esc(t("Открыть карту мира и фильтры слоёв", "Open full-screen world map & layer filters")) +
    '"><span>' +
    t("Карта мира", "World map") +
    "</span>" +
    icon("fit", 14) +
    '</button><canvas class="mini-map" width="200" height="200" aria-label="' +
    t(
      "Обзор мира. Нажмите, чтобы переместить обзор.",
      "World overview. Click to move the camera.",
    ) +
    '" title="' +
    t("Переместить обзор", "Move camera") +
    '"></canvas></div><div class="map-tools">' +
    '<span class="grip" data-drag="pane" title="' +
    t("Переместить карту", "Move map window") +
    '">⠿</span>' +
    ib("map:dock", t("Вернуть карту", "Dock map"), "undo") +
    ib(
      "map:full",
      t("На весь экран / обратно", "Full screen / restore"),
      "fit",
    ) +
    ib(
      "map:rich",
      t("Богатство клеток · 1,8–2,0 золотом", "Tile yield · 1.8–2.0 in gold"),
      "eye",
    ) +
    ib("map:roads", t("Логистика и снабжение", "Logistics and supplies"), "map") +
    ((g.kingdoms || []).length
      ? ib("border:all", t("Границы королевств", "Kingdom borders"), "flagpost")
      : "") +
    ib("map:plus", t("Приблизить", "Zoom in"), "plus") +
    ib("map:minus", t("Отдалить", "Zoom out"), "minus") +
    ib("map:fit", t("Весь мир", "World overview"), "compass") +
    (g.finished || W.activeTear(g) || g.parties.some(W.isShadow)
      ? ib(
          "map:plane",
          t(
            "Переключить мир: Поверхность ↔ Изнанка",
            "Switch view: Surface ↔ Shadow World",
          ),
          "portal",
        )
      : "") +
    ib(
      "map:layer",
      t("Рельеф или сила Пелены", "Terrain or Veil strength"),
      "layers",
    ) +
    "</div>" +
    (peeking
      ? '<button type="button" class="plane-peek-pill" data-act="map:plane">' +
        icon("portal", 15) +
        (shadow
          ? t("Просмотр Изнанки · вернуться на поверхность", "Peeking Shadow World · back to surface")
          : t("Просмотр поверхности · вернуться в Изнанку", "Peeking surface · back to Shadow World")) +
        "</button>"
      : "") +
    overlay +
    "</section>" +
    '<aside class="map-side">' +
    '<section class="tile-card' +
    (shadow ? " shadow-tile" : "") +
    '">' +
    (shadow
      ? '<img src="assets/rift.webp" alt="">'
      : seen
        ? '<img src="assets/' +
          (s?.type === "city" ? "citadel" : "terrain-" + tr) +
          '.webp" alt="">'
        : "") +
    '<div><span class="eyebrow">' +
    (shadow
      ? (local
          ? t("Изнанка · отряд", "Shadow World · company")
          : t("Изнанка · клетка", "Shadow World · tile"))
      : seen && s?.type === "city" && s.factionId > 0
        ? esc(W.kingdomTitle(g, W.kingdomById(g, s.factionId), lang)) +
          (W.isAtWar(g, s.factionId, 0) ? t(" · ⚔ Война", " · ⚔ War") : t(" · Мир", " · Peace"))
      : seen && s?.type === "city"
        ? [
            t("Лагерь", "Camp"),
            t("Деревня", "Village"),
            t("Городок", "Town"),
            t("Крепость", "Fortified town"),
            t("Великий город", "Great city"),
            t("Цитадель", "Imperial citadel"),
          ][W.townStage(s)] +
          t(" · ур. ", " · Lv. ") +
          W.townLevel(s) +
          (s.metropolis && W.metropolisRadius(s) > 0
            ? t(" · ★ Столица", " · ★ Capital")
            : "")
        : seen && s?.type === "ruins"
          ? s.kind === 5
            ? t("Руины · 5 поселений", "Ruins · 5 settlements")
            : t("Руины · 3 поселения", "Ruins · 3 settlements")
        : seen && s?.type === "tower"
          ? t("Дозорная башня · ур. ", "Watchtower · Lv. ") + (s.level || 1)
          : local
            ? t("Клетка отряда", "Company tile")
            : t("Выбранная клетка", "Selected tile")) +
    (seen && (s?.type === "city" || s?.type === "ruins") ? "" : " · " + sel.x + ", " + sel.y) +
    "</span><h3>" +
    esc(name) +
    "</h3>" +
    (shadow
      ? "<small>" +
        (g.veil[selKey] > 0
          ? t("Миазмы: ", "Miasma: ") + g.veil[selKey]
          : t("Клетка очищена", "Tile cleansed")) +
        (s?.type === "tear"
          ? W.tearUnstable(s)
            ? t(" · ⚠ скоро закроется!", " · ⚠ closing soon!")
            : t(" · выход в мир", " · exit to surface")
          : "") +
        (!liveVis ? t(" · вне обзора", " · out of sight") : "") +
        "</small>"
      : seen
        ? "<small>" +
          (s?.type === "city" && s.factionId > 0
            ? terrainName(tr) +
              " (" +
              resName(W.RES[tr]) +
              " ×" +
              (g.rich[W.idx(sel.x, sel.y, g)] / 5).toLocaleString(lang) +
              ")"
            : s?.type === "city"
            ? t("Ежедневно · ", "Daily · ") +
              resName(W.RES[tr]) +
              " ×" +
              g.rich[W.idx(sel.x, sel.y, g)] / 5 +
              t(" · логистика ", " · logistics ") +
              W.effectiveFacilityLevel(g, s, "stones") +
              t(" · обзор ", " · vision ") +
              W.cityVision(s)
            : s?.type === "ruins"
              ? terrainName(tr) +
                (s.kind === 5
                  ? t(" · восстановит 5 поселений (ур. 20/16/12)", " · restores 5 settlements (Lv. 20/16/12)")
                  : t(" · восстановит 3 поселения (ур. 8/6/6)", " · restores 3 settlements (Lv. 8/6/6)"))
            : s?.type === "tower"
              ? (W.towerVision(g, s)
                  ? t("Обзор ", "Vision ") + W.towerVision(g, s)
                  : t("Ослеплена врагом", "Blinded by enemy")) +
                " · " +
                terrainName(tr) +
                (W.hasRoad(g, sel) ? t(" · Дорога", " · Road") : "")
              : s?.type === "tear"
                ? W.tearUnstable(s)
                  ? t("⚠ Разрыв нестабилен — скоро закроется!", "⚠ Tear unstable — closing soon!")
                  : t("Вход в Пелену · выпускает монстров", "Entry to Shadow World · spawns monsters")
                : resName(W.RES[tr]) +
                  " · " +
                  t("для поселения ×", "town yield ×") +
                  (g.rich[W.idx(sel.x, sel.y, g)] / 5).toLocaleString(lang) +
                  (W.hasRoad(g, sel) ? t(" · Дорога", " · Road") : "") +
                  (!liveVis ? t(" · туман", " · shroud") : "")) +
          "</small>"
        : "") +
    "</div></section>" +
    '<button class="party-preview" data-act="nav:heroes"><span class="portrait-stack">' +
    team
      .filter((h) => h.groupId === 1)
      .sort((a, b) => a.partyPosition - b.partyPosition)
      .slice(0, 5)
      .map((h) => portrait(h))
      .join("") +
    "</span><span>" +
    (playerArmy
      ? esc(W.armyName(playerArmy, lang, g)) +
        " · " +
        armyList.length +
        " " +
        t("отр.", "co.") +
        "<br>" +
        t("Ведущий: ", "Lead: ") +
        esc(W.partyName(p, lang))
      : t("Строй ", "Line ") +
        team.filter((h) => h.groupId === 1).length +
        " / 5<br>" +
        t("Резерв ", "Reserve ") +
        team.filter((h) => h.groupId !== 1).length) +
    "</span>" +
    icon("chevron", 16) +
    "</button>" +
    partySelector(g, ui) +
    (W.captured(g)
      ? '<section class="encounter captured" role="status">' + T.rescue(g) + "</section>"
      : "") +
    (en && !W.captured(g) ? field(g, ui) : "") +
    (seen && s?.type === "city" && !(s.factionId > 0) ? cityOverview(g,s) : "") +
    (!local && seen && e ? T.mapWarning(g, e) : "") +
    (other && !local
      ? '<p class="counsel">' +
        esc(W.partyName(other, lang)) +
        " · " +
        t(
          "Выберите отряд в списке. Для объединения перейдите на его клетку.",
          "Select it in the list. Move to its tile to merge.",
        ) +
        "</p>"
      : "") +
    (!local && s?.type === "city" && !(s.factionId > 0) && seen
      ? btn(
          "inspectCity:" + s.id,
          t("Управлять поселением", "Manage settlement"),
          "castle",
          "soft full",
        )
      : "") +
    (army ? '<div class="army-info"><b>' + esc(W.kingdomTitle(g, W.kingdomById(g, army.factionId), lang)) +
      (army.defense ? ' · ' + t("Армия обороны", "Defense army") : '') +
      '</b><small>' + t("Сила ", "Strength ") + army.level + " · " + t("Ветеранство · побед ", "Veterancy · wins ") + (army.victories || 0) + '</small>' +
      (army.factionId !== s?.factionId ? btn("inspectKingdom:" + army.factionId, t("О королевстве", "Kingdom info"), "info", "soft full") : "") + "</div>" : "") +
    (s?.type === "city" && s.factionId > 0 && seen
      ? btn(
          "inspectKingdom:" + s.factionId,
          t("О королевстве · ", "Kingdom info · ") +
            esc(W.kingdomById(g, s.factionId)?.name?.[lang] || ""),
          "info",
          "soft full",
        ) + btn("border:all", t("Границы", "Borders"), "flagpost", "soft full", 'aria-pressed="' + !!ui.border + '"')
      : "") +
    (!shadow ? ghostControls(g, sel) : "") +
    (!peeking && !local && W.distance(p, sel) === 1
      ? (() => {
          const selHc = !shadow ? W.hostileCityAt(g, sel) : null;
          if (selHc && playerArmy) {
            return btn(
              "step:" + sel.x + ":" + sel.y,
              t("Штурм — только отрядом", "Assault — single company only"),
              "swords",
              "soft full",
              'aria-disabled="true" title="' +
                esc(W.refusal("armyAssault")[lang]) +
                '"',
            );
          }
          return selHc
            ? btn(
                "step:" + sel.x + ":" + sel.y,
                t("Штурмовать · ", "Assault · ") + hr(W.ASSAULT_HOURS),
                "swords",
                "primary full",
                canMove ? 'aria-disabled="true"' : "",
              )
            : btn(
                "step:" + sel.x + ":" + sel.y,
                (playerArmy
                  ? t("Перейти армией · ", "Move army · ")
                  : t("Перейти · ", "Move · ")) +
                  hr(
                    playerArmy
                      ? W.armyMoveCost(g, playerArmy, sel)
                      : W.moveCost(g, p, sel),
                  ),
                "shoe",
                "soft full",
                canMove ? 'aria-disabled="true"' : "",
              );
        })()
      : "") +
    (!en ? field(g, ui) : "") +
    (actualShadow
      ? ""
      : '<div class="side-links">' +
        btn(
          "cargo",
          t("Груз ", "Cargo ") + W.sum(p.res) + "/" + team.length * 100,
          "bag",
          "soft",
        ) +
        (g.parties.length > 1 || W.cities(g).length > 1
          ? btn(
              "split",
              t("Отряды", "Companies"),
              "split",
              "soft",
              W.blockingEnemy(g, p)
                ? 'disabled title="' +
                    esc(
                      t(
                        "Нельзя делить или объединять отряды во время столкновения",
                        "Cannot split or merge companies during an encounter",
                      ),
                    ) +
                    '"'
                : "",
            )
          : "") +
        "</div>") +
    (seen && s?.type === "city" && s.factionId > 0
      ? '<section class="foreign-city-card">' +
        '<div class="fc-grid">' +
        "<div><small>" +
        t("Уровень", "Level") +
        "</small><b>" +
        W.townLevel(s) +
        "</b></div>" +
        "<div><small>" +
        t("Жители", "Population") +
        "</small><b>" +
        s.humans +
        "</b></div>" +
        "<div><small>" +
        t("Логистика", "Logistics") +
        "</small><b>" +
        (s.resourseLevel?.stones || 0) +
        "</b></div>" +
        "<div><small>" +
        t("Оборона", "Defence") +
        "</small><b>" +
        (s.resourseLevel?.gems || 0) +
        "</b></div>" +
        "<div><small>" +
        t("Кузня", "Smithy") +
        "</small><b>" +
        (s.resourseLevel?.ore || 0) +
        "</b></div>" +
        ((s.resourseLevel?.herbs || 0) > 0
          ? "<div><small>" +
            t("Лечение", "Healing") +
            "</small><b>×" +
            (1 + s.resourseLevel.herbs) +
            "</b></div>"
          : "") +
        "</div></section>"
      : "") +
    (seen && !actualShadow && s?.type === "tower" && (s.level || 1) < 2
      ? (() => {
          const tr = W.tile(g, s);
          const r1 = W.TOWER_VISION[tr],
            r2 = W.TOWER_VISION_2[tr];
          const costRows = Object.entries(W.TOWER_COST[1])
            .map(
              ([k, need]) =>
                "<div><small>" +
                resName(k) +
                "</small><b>" +
                (s.paid?.[k] || 0) +
                " / " +
                need +
                "</b></div>",
            )
            .join("");
          return (
            '<section class="foreign-city-card tower-upgrade-card">' +
            '<div class="tw-head"><b>' +
            t("Дозорная башня I → II · Внесено", "Watchtower I → II · Deposited") +
            "</b><small>" +
            t("Обзор ", "Vision ") +
            r1 +
            " → " +
            r2 +
            "</small></div>" +
            '<div class="fc-grid">' +
            costRows +
            "</div></section>"
          );
        })()
      : "") +
    "</aside></main>"
  );
}
function townOrders(g, ui, target, isLocal, list, cost, rec) {
  const p = W.party(g),
    k = W.RES[W.tile(g, p)];
  if (!target) {
    const order = action(
      g,
      "build",
      t("Основать поселение", "Found settlement"),
      "castle",
      t("Ежедневная добыча · ", "Daily harvest · ") + resName(k),
      hr(cost),
    );
    return (
      "<p>" +
      (order ? J.benefit(k) : esc(W.refusal(W.can(g, "build"))[lang])) +
      "</p>" +
      order
    );
  }
  const card = (actId, title, ic, desc, meta = "", disabled = false, sty = "") =>
    '<button type="button" class="action-card' +
    (sty ? " " + sty : "") +
    (disabled ? " unavailable" : "") +
    '" data-act="' +
    actId +
    '"' +
    (disabled ? ' disabled aria-disabled="true"' : "") +
    '><span class="action-ic">' +
    icon(ic, 22) +
    '</span><span class="action-name"><b>' +
    title +
    "</b><small>" +
    desc +
    "</small></span>" +
    (meta ? '<span class="cost">' + meta + "</span>" : "") +
    "</button>";
  let primary = "";
  if (isLocal) {
    const activeArmy = W.activeArmy(g);
    const hasCargo = activeArmy
      ? W.armyParties(g, activeArmy).some((q) => W.sum(q.res) > 0)
      : W.sum(p.res) > 0;
    const transfer = hasCargo
      ? action(
          g,
          "deliver",
          t("Передать ресурсы", "Deliver supplies"),
          "bag",
          J.delivery(g, target),
          hr(3),
          "priority",
        )
      : "";
    primary =
      transfer +
      action(
        g,
        "recruit",
        t("Нанять рекрута", "Recruit a hero"),
        "people",
        t("Новый герой в резерв · −", "Add a hero to the reserve · −") +
          rec.people +
          t(" жит.", " pop"),
        hr(rec.hours),
      ) +
      action(
        g,
        "family",
        t("Семья и наследники", "Family & heirs"),
        "family",
        t(
          "Завести нового героя с талантами родителей · в городе ",
          "Raise a new hero with parents' talents · in town ",
        ) + W.garrison(g, target).length,
      );
  } else {
    const rCost = W.remoteRecruitCost(g, target);
    const rErr = W.canRemoteRecruit(g, target.id);
    const rDesc = rErr
      ? esc(W.refusal(rErr)[lang])
      : t(
          "Создаст новый отряд с 1 героем в этом поселении · −10% запасов · −1 жит.",
          "Creates a new company with 1 hero at this town · −10% stocks · −1 pop",
        );
    primary = card(
      "remoteRecruit:" + target.id,
      t("Нанять рекрута", "Recruit a hero"),
      "people",
      rDesc,
      rCost.gold.toLocaleString(lang) + " " + t("з.", "g"),
      !!rErr,
      W.captured(g) && !rErr ? "priority" : "",
    );
  }
  const lv = W.townLevel(target);
  const metroR = W.METROPOLIS_MAX_RADIUS;
  const metroOk = lv >= W.METROPOLIS_MIN_LEVEL || !!target.metropolis;
  const metroDesc = target.metropolis
    ? t(
        "Радиус сбора " +
          metroR +
          " шага (до 13 клеток) · суммирует все свободные клетки вокруг по всем ресурсам.",
        "Harvest radius " +
          metroR +
          " steps (up to 13 tiles) · sums all free surrounding tiles across all resources.",
      )
    : lv < W.METROPOLIS_MIN_LEVEL
      ? t(
          "Нужен уровень от " + W.METROPOLIS_MIN_LEVEL + " (сейчас " + lv + ").",
          "Requires level " + W.METROPOLIS_MIN_LEVEL + "+ (now " + lv + ").",
        )
      : t(
          "Суммирует свободные клетки в радиусе " +
            metroR +
            " шагов (до 13 клеток) по всем ресурсам. Одна на мир.",
          "Harvests all free tiles within " +
            metroR +
            " steps (up to 13 tiles) across all resources. One per world.",
        );
  const net =
    '<section class="network open-network"><h3>' +
    t("Сеть поселений", "Settlement network") +
    "</h3>" +
    (list.length > 1 || target.capital
      ? card(
          "cityCapital:" + target.id,
          target.capital
            ? t("Отключить перенаправление", "Stop redirecting")
            : t("Перенаправить ресурсы", "Redirect supplies"),
          "flag",
          target.hub
            ? esc(W.refusal("incompatible")[lang])
            : target.capital
              ? t(
                  "Вернуть обычный обмен и развитие всех городов.",
                  "Restore normal trade and upgrades for all towns.",
                )
              : t(
                  "Улучшается только этот город; припасы и еда идут сюда.",
                  "Only this town upgrades; supplies and food flow here.",
                ),
          "",
          !!g.battle || !!target.hub,
        )
      : "") +
    card(
      "cityHub:" + target.id,
      target.hub
        ? t("Снять статус склада", "Remove hub status")
        : t("Назначить складом", "Designate hub"),
      "bag",
      target.capital
        ? esc(W.refusal("incompatible")[lang])
        : target.hub
          ? t("Возобновить развитие", "Resume upgrades")
          : t(
              "Приостановить улучшения и копить запасы.",
              "Pause upgrades to stockpile supplies.",
            ),
      "",
      !!g.battle || !!target.capital,
    ) +
    card(
      "cityMetropolis:" + target.id,
      target.metropolis
        ? t("Снять статус Столицы", "Remove Capital status")
        : t("Назначить Столицей", "Proclaim Capital"),
      "star",
      metroDesc,
      metroOk && !target.metropolis ? t("рад. ", "rad. ") + metroR : "",
      !!g.battle || !metroOk,
      target.metropolis ? "priority" : "",
    ) +
    "</section>";
  const tourCard = target.metropolis
    ? card(
        "openTournament",
        g.tournament
          ? t("Продолжить турнир", "Continue tournament")
          : t("Королевский турнир", "Royal Tournament"),
        "swords",
        g.tournament
          ? t(
              "Турнир #" +
                g.tournament.id +
                " · Раунд " +
                g.tournament.round +
                " · в сетке " +
                g.tournament.activeIds.length +
                " отр.",
              "Tournament #" +
                g.tournament.id +
                " · Round " +
                g.tournament.round +
                " · " +
                g.tournament.activeIds.length +
                " left",
            )
          : g.parties.length < 2
            ? t("Нужно минимум 2 отряда.", "At least 2 companies are required.")
            : t(
                "Сетка на выбывание среди всех отрядов в Столице. Реальные раны, усталость и опыт.",
                "Elimination bracket for all companies in the Capital. Real wounds, fatigue, and XP.",
              ),
        g.tournament
          ? t("Раунд ", "Rd ") + g.tournament.round
          : g.parties.length >= 2
            ? g.parties.length + " " + t("отр.", "co.")
            : "",
        !!g.battle || (!g.tournament && g.parties.length < 2),
        g.tournament ? "priority" : "",
      )
    : "";
  const abandon =
    '<section class="town-danger-zone">' +
    btn(
      "abandonCity:" + target.id,
      t("Покинуть поселение", "Abandon settlement"),
      "cross",
      "abandon-btn full",
    ) +
    "</section>";
  return tourCard + primary + net + abandon;
}
function routesPanel(g, ui, city, list) {
  if (!city) {
    return (
      '<section class="panel routes-panel"><p>' +
      t(
        "Сначала оснуйте поселение, чтобы настраивать маршруты поставок.",
        "Found a settlement first to configure supply routes.",
      ) +
      "</p></section>"
    );
  }
  const linked = new Set(W.roadLinks(g, city).map((c) => c.id));
  const others = list.filter((c) => c.id !== city.id);
  const activeRoute = city.route?.targets?.length ? city.route : null;
  const chosenRes =
    activeRoute?.resource ||
    (ui.routeResCity === city.id && W.RES.includes(ui.routeRes) ? ui.routeRes : null) ||
    W.RES[W.tile(g, city)];
  const chosenIdx = W.RES.indexOf(chosenRes);
  const picked = new Set(activeRoute?.targets || []);
  const header =
    '<div class="dev-top"><div><h3>' +
    esc(W.siteName(city, lang)) +
    " · " +
    t("Логистика ", "Logistics ") +
    W.effectiveFacilityLevel(g, city, "stones") +
    "</h3><small>" +
    t(
      "Отметьте ресурс и города-получатели — изменения сохраняются сразу. Отправитель не тратит выбранный ресурс на свои улучшения и не распыляет его по общей сети.",
      "Pick a resource and destination towns — changes save immediately. The sender skips local upgrades for that resource and keeps it out of equal-share pooling.",
    ) +
    "</small></div>" +
    (picked.size
      ? '<div class="dev-top-right">' +
        btn("routeClear:" + city.id, t("Сбросить маршрут", "Clear route"), "cross", "soft") +
        "</div>"
      : "") +
    "</div>";
  if (!others.length) {
    return (
      '<section class="panel routes-panel">' +
      header +
      "<p>" +
      t(
        "Для маршрутов нужно хотя бы два ваших поселения.",
        "You need at least two settlements to set up supply routes.",
      ) +
      "</p></section>"
    );
  }
  const resPills = W.RES.map((k, i) => {
    const prod = W.tile(g, city) === i;
    return (
      '<button type="button" class="route-res-btn' +
      (chosenRes === k ? " on" : "") +
      '" data-act="routeRes:' +
      city.id +
      ":" +
      k +
      '"><img src="assets/terrain-' +
      i +
      '.webp" alt=""><span><b>' +
      resName(k) +
      (prod ? " ★" : "") +
      "</b><small>" +
      (city.resourseCurrent[k] || 0) +
      "</small></span></button>"
    );
  }).join("");
  const policyRank = (c) => {
    const pol = (c.policy || W.cityPolicy(c))[chosenRes] ?? 1;
    return pol < 1 ? 0 : pol > 1 ? 2 : 1;
  };
  const sortedOthers = [...others].sort((a, b) => {
    const la = linked.has(a.id) ? 1 : 0,
      lb = linked.has(b.id) ? 1 : 0;
    if (la !== lb) return lb - la;
    const pa = policyRank(a),
      pb = policyRank(b);
    if (pa !== pb) return pa - pb;
    const fa = a.resourseLevel[chosenRes] || 0,
      fb = b.resourseLevel[chosenRes] || 0;
    if (fa !== fb) return fb - fa;
    return W.distance(city, a) - W.distance(city, b);
  });
  const targetCards = sortedOthers
    .map((c) => {
      const d = W.distance(city, c);
      const ok = linked.has(c.id);
      const on = picked.has(c.id);
      const tr = W.tile(g, c);
      const pol = (c.policy || W.cityPolicy(c))[chosenRes] ?? 1;
      const polTag =
        pol < 1
          ? '<span class="route-policy-tag cheap">−50%</span>'
          : pol > 1
            ? '<span class="route-policy-tag costly">×2</span>'
            : "";
      const fName = W.NAMES.facilities[chosenIdx][lang === "ru" ? 0 : 1];
      return (
        '<div class="route-target' +
        (on ? " on" : "") +
        (ok ? " linked" : " unlinked") +
        '"><button type="button" class="route-target-pick" data-act="routeToggle:' +
        city.id +
        ":" +
        c.id +
        '"><span class="route-check">' +
        (on ? "✓" : "") +
        '</span><img src="assets/terrain-' +
        tr +
        '.webp" alt=""><span class="route-target-meta"><b>' +
        esc(W.siteName(c, lang)) +
        " <em>◆" +
        W.townLevel(c) +
        "</em>" +
        polTag +
        "</b><small>" +
        terrainName(tr) +
        " · " +
        fName +
        " " +
        t("ур. ", "Lv. ") +
        (c.resourseLevel[chosenRes] || 0) +
        " (" +
        (c.resourseCurrent[chosenRes] || 0) +
        "/" +
        (c.resourseNeed[chosenRes] || 100) +
        ')</small><small class="route-dist">' +
        (ok
          ? t("Связь активна · ", "Linked · ") + d + t(" кл.", " tiles")
          : t("Вне радиуса · нужна логистика ", "Out of range · needs logistics ") +
            Math.max(2, d) +
            t(" (сейчас ", " (now ") +
            Math.max(
              W.effectiveFacilityLevel(g, city, "stones"),
              W.effectiveFacilityLevel(g, c, "stones"),
            ) +
            ")") +
        "</small></span></button>" +
        ib("showCity:" + c.id, t("Показать на карте", "Show on map"), "pin") +
        "</div>"
      );
    })
    .join("");
  return (
    '<section class="panel routes-panel">' +
    header +
    '<div class="route-step"><h4>1. ' +
    t("Ресурс отправки", "Resource to send") +
    (chosenRes === "food" && W.tile(g, city) === 0
      ? " <small>(" + t("75%, оставляя 25% на еду", "75%, keeping 25% for meals") + ")</small>"
      : " <small>(" + t("100%, поровну между целями", "100%, split evenly") + ")</small>") +
    '</h4><div class="route-res-grid">' +
    resPills +
    '</div></div><div class="route-step"><h4>2. ' +
    t("Поселения-получатели", "Destination settlements") +
    " (" +
    picked.size +
    ") <small>" +
    t("· сначала со скидкой −50%", "· −50% discount first") +
    '</small></h4><div class="route-target-grid">' +
    targetCards +
    "</div></div></section>"
  );
}
export function townView(g, ui) {
  const p = W.party(g),
    here = cityAt(g),
    list = W.cities(g),
    s = list.find((c) => c.id === ui.cityId) || here || list[0],
    isLocal = !!(here && s && here.id === s.id && !W.isShadow(p)),
    cost = W.buildCost(g, W.actionActor(g, "build")),
    rec = recruitmentCost(g.heroes, p.id),
    rawTab = ui.townTab,
    hasRoutesTab = list.length >= 2,
    hasEmpireTab = (g.epoch ?? 0) >= 1 || !!g.finished,
    tab =
      rawTab === "resources" && isLocal
        ? "resources"
        : rawTab === "develop" ||
            (rawTab === "routes" && hasRoutesTab) ||
            rawTab === "governors" ||
            (rawTab === "empire" && hasEmpireTab)
          ? rawTab
          : "manage";
  const routeBadge = s?.route?.targets?.length
    ? " · " + s.route.targets.length
    : "";
  const govBadge = s
    ? " · " + W.governorsOf(s).length + "/" + W.governorSlots(s)
    : "";
  const empBadge = s?.blockerActive
    ? " · ▶" + (s.blockerLevel || 0)
    : s?.blockerLevel > 0
      ? " · " + s.blockerLevel
      : "";
  return (
    '<main class="content-wrap town-window"><header class="town-head">' +
    '<div class="town-head-top"><h2>' +
    esc(s ? W.siteName(s, lang) : t("Поселения", "Settlements")) +
    "</h2>" +
    ib("nav:map", t("К карте", "Back to map"), "cross") +
    '</div><nav class="town-tabs" role="tablist">' +
    btn("townTab:manage", t("Управление", "Management"), "castle", tab === "manage" ? "primary" : "soft") +
    btn(
      "townTab:resources",
      t("Ресурсы", "Resources"),
      "bag",
      tab === "resources" ? "primary" : "soft",
      isLocal
        ? ""
        : 'disabled title="' +
          esc(
            t(
              "Погрузка доступна, когда отряд стоит в этом поселении",
              "Cargo loading requires a company in this settlement",
            ),
          ) +
          '"',
    ) +
    btn("townTab:develop", t("Развитие", "Development"), "hammer", tab === "develop" ? "primary" : "soft") +
    (hasRoutesTab
      ? btn(
          "townTab:routes",
          t("Маршруты", "Routes") + routeBadge,
          "map",
          tab === "routes" ? "primary" : "soft",
        )
      : "") +
    btn(
      "townTab:governors",
      t("Управленцы", "Governors") + govBadge,
      "star",
      tab === "governors" ? "primary" : "soft",
    ) +
    (hasEmpireTab
      ? btn(
          "townTab:empire",
          t("Империя", "Empire") + empBadge,
          "flag",
          tab === "empire" ? "primary" : "soft",
        )
      : "") +
    "</nav></header>" +
    (tab === "resources"
      ? cargoPanel(g, s)
      : tab === "develop"
        ? developPanel(g, s, list)
        : tab === "routes"
          ? routesPanel(g, ui, s, list)
          : tab === "governors"
            ? governorsPanel(g, s)
            : tab === "empire"
              ? empirePanel(g, s, list)
              : '<div class="two-cols"><section class="panel town-orders"><div class="section-title">' +
            icon("castle") +
            "<h2>" +
            t("На этой клетке", "At this location") +
            "</h2></div><p>" +
            esc(s ? W.siteName(s, lang) : terrainName(W.tile(g, p))) +
            (s && !isLocal
              ? ' <small class="remote-tag">' +
                t("· удалённое управление", "· remote management") +
                "</small>"
              : "") +
            "</p>" +
            townOrders(g, ui, s, isLocal, list, cost, rec) +
            '</section><section class="panel"><div class="section-title">' +
            icon("map") +
            "<h2>" +
            t("Ваши поселения", "Your settlements") +
            "</h2></div>" +
            (list.length
              ? (list.length > 1
                  ? '<select aria-label="' +
                    t("Поселение", "Settlement") +
                    '" data-change="city">' +
                    options(
                      list.map((c) => [c.id, W.siteName(c, lang)]),
                      s.id,
                    ) +
                    "</select>"
                  : "") + cityDetail(g, s)
              : '<div class="empty-scene"><div>' +
                icon("tent", 45) +
                "</div><h3>" +
                t("Первое поселение", "Your first settlement") +
                "</h3><p>" +
                t(
                  "Основать поселение можно на свободной клетке. Равнина даст еду, лес — древесину, горы — руду для кузницы.",
                  "Found a settlement on an empty tile. Plains provide food, forests yield wood, and mountains produce ore for the smithy.",
                ) +
                "</p></div>") +
            "</section></div>") +
    "</main>"
  );
}

export function blockerRules() {
  const items = [
    t(
      "Блокиратор 1+ уровня запрещает ИИ-королевствам основывать новые города и появляться Свободным поселениям в манхэттенском радиусе 5 + уровень.",
      "A Lv. 1+ Blocker prevents AI kingdoms from founding new towns and blocks Free Settlements from spawning within Manhattan radius 5 + level.",
    ),
    t(
      "Для роста на уровень N требуется N дней (1, 2, 3…). Одновременно в мире может строиться только один Блокиратор.",
      "Reaching level N requires N days (1, 2, 3…). Only one Blocker can be under construction per world at a time.",
    ),
    t(
      "Во время строительства город должен быть связан единой сетью дорог со всеми вашими поселениями; все ресурсы сети перенаправляются сюда и сгорают без автоулучшений.",
      "While building, the town must be road-linked to every player settlement; all network supplies divert here and burn without auto-upgrades.",
    ),
    t(
      "Строительство можно поставить на паузу — достигнутый уровень, зона и прогресс сохраняются, а прежние настройки перенаправления возвращаются.",
      "Construction can be paused at any time — reached level, zone, and progress remain intact, and previous supply redirection is restored.",
    ),
    t(
      "Любая осада этого города (даже слабым монстром или армией) снижает уровень Блокиратора на 1 (прогресс сохраняется). Уничтожение города снимает эффект полностью.",
      "Any siege on this town (even a weak monster or army) drops the Blocker by 1 level (progress is kept). Losing the town removes its effect completely.",
    ),
  ];
  return '<ul class="ghost-rules">' + items.map((item) => "<li>" + item + "</li>").join("") + "</ul>";
}

function empirePanel(g, city, list) {
  if (!city) {
    return '<section class="panel"><p>' +
      t("Сначала оснуйте поселение.", "Found a settlement first.") +
      "</p></section>";
  }
  const select = list.length > 1
    ? '<select aria-label="' + t("Поселение", "Settlement") + '" data-change="city">' +
        options(
          list.map((c) => [
            c.id,
            W.siteName(c, lang) +
              (c.blockerActive
                ? " · ▶ " + t("ур. ", "Lv. ") + (c.blockerLevel || 0)
                : c.blockerLevel > 0
                  ? " · " + t("Блокиратор ур. ", "Blocker Lv. ") + c.blockerLevel
                  : ""),
          ]),
          city.id,
        ) +
      "</select>"
    : "";
  const bs = W.blockerState(g, city);
  const pct = Math.min(100, Math.round((100 * bs.progress) / Math.max(1, bs.need)));
  const otherActive = list.find((c) => c.id !== city.id && c.blockerActive);
  const canStart = !g.battle && bs.epochOk && bs.net.connected && !bs.besieged;
  const disabledReason = !bs.epochOk
    ? t("Доступно в Эпохах II–IV.", "Available in Ages II–IV.")
    : bs.besieged
      ? t("Город под осадой.", "Town is under siege.")
      : !bs.net.connected
        ? t(
            "Нужна единая сеть дорог (" + bs.net.reached + "/" + bs.net.total + ").",
            "Requires a unified road network (" + bs.net.reached + "/" + bs.net.total + ").",
          )
        : "";
  const missingNames = bs.net.missing
    .slice(0, 4)
    .map((c) => esc(W.siteName(c, lang)))
    .join(", ");
  const blockers = list.filter((c) => (c.blockerLevel || 0) > 0 || c.blockerActive);
  const blockerListHtml = blockers.length
    ? '<div class="ep-panel">' +
      blockers
        .map((c) => {
          const lv = c.blockerLevel || 0;
          const rad = lv > 0 ? W.BORDER_RANGE + lv : 0;
          return (
            '<div class="ep-kv"><span>' +
            esc(W.siteName(c, lang)) +
            (c.blockerActive ? " <b>(" + t("строится", "building") + ")</b>" : "") +
            "</span><b>" +
            t("ур. ", "Lv. ") +
            lv +
            (rad ? " · " + t("рад. ", "rad. ") + rad : "") +
            "</b></div>"
          );
        })
        .join("") +
      "</div>"
    : '<p class="ep-empty">' +
      t("Построенных Блокираторов пока нет.", "No Blockers built yet.") +
      "</p>";
  return (
    '<div class="two-cols"><section class="panel">' +
    '<div class="section-title">' +
    icon("flag") +
    "<h2>" +
    t("Империя · Блокиратор", "Empire · Blocker") +
    "</h2>" +
    ib("blockerHelp", t("Правила Блокиратора", "Blocker rules"), "book") +
    "</div>" +
    select +
    '<div class="ep-panel' + (bs.active && !bs.besieged && bs.net.connected ? " is-ok" : "") + '" style="margin-top:10px">' +
    '<div class="ep-panel-head"><b>' +
    esc(W.siteName(city, lang)) +
    "</b><span>" +
    (bs.active
      ? bs.besieged
        ? t("Приостановлен · осада", "Suspended · under siege")
        : !bs.net.connected
          ? t("Приостановлен · нет сети", "Suspended · no road link")
          : t("Строится (+1/ход)", "Building (+1/day)")
      : bs.level > 0
        ? t("На паузе · активен", "Paused · active")
        : bs.progress >= bs.need
          ? t("Повреждён · 1 ход до ур. 1", "Damaged · 1 turn to Lv. 1")
          : bs.progress > 0
            ? t("На паузе · ур. 0", "Paused · Lv. 0")
            : t("Не построен", "Not built")) +
    "</span></div>" +
    '<div class="ep-kv"><span>' + t("Уровень Блокиратора", "Blocker level") + "</span><b>" + bs.level + "</b></div>" +
    '<div class="ep-kv"><span>' + t("Зона запрета стройки ИИ", "AI no-build radius") + "</span><b>" +
    (bs.radius ? bs.radius + " " + t("кл.", "tiles") : "—") +
    "</b></div>" +
    '<div class="ep-kv"><span>' + t("Прогресс до ур. " + (bs.level + 1), "Progress to Lv. " + (bs.level + 1)) + "</span><b>" +
    bs.progress + " / " + bs.need + " " + t("дн.", "d") +
    "</b></div>" +
    '<div class="ep-bar"><i style="width:' + pct + '%"></i></div>' +
    '<div class="ep-kv" style="margin-top:6px"><span>' + t("Единая сеть дорог", "Unified road network") + "</span><b class=\"" +
    (bs.net.connected ? "is-ok" : "") +
    '">' +
    (bs.net.connected
      ? t("Да ✓ (", "Yes ✓ (") + bs.net.reached + "/" + bs.net.total + ")"
      : t("Нет (", "No (") + bs.net.reached + "/" + bs.net.total + ")") +
    "</b></div>" +
    (!bs.net.connected && missingNames
      ? '<small class="ep-note">' +
        t("Вне сети: ", "Disconnected: ") +
        missingNames +
        (bs.net.missing.length > 4 ? "…" : "") +
        "</small>"
      : "") +
    (otherActive && !bs.active
      ? '<small class="ep-note">' +
        t(
          "Активен в «" + otherActive.name.ru + "» — запуск здесь поставит его на паузу.",
          'Building in "' + otherActive.name.en + '" — starting here pauses it.',
        ) +
        "</small>"
      : "") +
    "</div>" +
    '<div style="margin-top:12px">' +
    (() => {
      const dis = bs.active ? !!g.battle : !canStart;
      const title = bs.active
        ? t("Поставить на паузу", "Pause Blocker")
        : t("Запустить Блокиратор", "Start Blocker");
      const desc = bs.active
        ? t("Вернёт обычное развитие; уровень и прогресс сохранятся.", "Resumes normal growth; level and progress stay.")
        : disabledReason ||
          t("Сжигает ресурсы сети за ход (+1 день, автоулучшения на паузе).", "Burns network supplies (+1 day, auto-upgrades paused).");
      const costLbl = bs.active ? t("пауза", "pause") : "+1 " + t("дн./ход", "d/turn");
      return (
        '<button type="button" class="action-card' +
        (bs.active ? " priority" : "") +
        (dis ? " unavailable" : "") +
        '" data-act="cityBlocker:' +
        city.id +
        '"' +
        (dis ? ' disabled aria-disabled="true"' : "") +
        '><span class="action-ic">' +
        icon("flag", 22) +
        '</span><span class="action-name"><b>' +
        esc(title) +
        "</b><small>" +
        esc(desc) +
        '</small></span><span class="cost">' +
        esc(costLbl) +
        "</span></button>"
      );
    })() +
    "</div></section>" +
    '<section class="panel"><div class="section-title">' +
    icon("shield") +
    "<h2>" +
    t("Блокираторы державы", "Realm Blockers") +
    (blockers.length ? " · " + blockers.length : "") +
    "</h2></div>" +
    blockerListHtml +
    "</section></div>"
  );
}

function developPanel(g, city, list) {
  if (!city) {
    return '<section class="panel develop-panel"><p>' +
      t("Сначала оснуйте поселение, чтобы вкладывать золото в его развитие.", "Found a settlement first to invest gold in its development.") +
      "</p></section>";
  }
  const select = list.length > 1
    ? '<select aria-label="' + t("Поселение", "Settlement") + '" data-change="city">' +
        options(list.map((c) => [c.id, W.siteName(c, lang) + " · ◆" + W.townLevel(c)]), city.id) +
      "</select>"
    : "";
  const cards = W.RES.map((k, i) => {
    const lv = city.resourseLevel[k] || 0;
    const nextLv = lv + 1;
    const price = W.goldUpgradeCost(city, k);
    const stock = city.resourseCurrent[k] || 0;
    const need = city.resourseNeed[k] || 100;
    const affordable = !g.battle && g.gold >= price && !(k === "ore" && lv >= 100000);
    return `<div class="dev-card">
      <div class="dev-card-head">
        <div>
          <strong>${W.NAMES.facilities[i][lang === "ru" ? 0 : 1]}</strong>
          <small class="dev-res">${resName(k)} · ${stock} / ${need}</small>
        </div>
        <span class="dev-lv">${t("ур. ", "Lv. ")}${lv}</span>
      </div>
      <small class="facility-purpose">${J.benefit(k)}</small>
      ${btn(
        "goldUpgrade:" + city.id + ":" + k,
        "+1 " + t("ур.", "Lv.") + " (" + nextLv + ") · " + price.toLocaleString(lang),
        "coins",
        affordable ? "primary full" : "soft full",
        affordable ? "" : "disabled",
      )}
    </div>`;
  }).join("");
  return `<section class="panel develop-panel">
    <div class="dev-top">
      <div>
        <h3>${esc(W.siteName(city, lang))} · ◆${W.townLevel(city)}</h3>
        <small>${t("Мгновенное повышение уровня построек за золото. Цена: (уровень + 1) × 1 000 золота.", "Instant facility upgrades for gold. Cost: (level + 1) × 1,000 gold.")}</small>
      </div>
      <div class="dev-top-right">
        ${select}
        <span class="dev-gold">${icon("coins", 16)} <b>${g.gold.toLocaleString(lang)}</b></span>
      </div>
    </div>
    <div class="dev-grid">${cards}</div>
  </section>`;
}

function cargoPanel(g, city) {
  if (!city || W.isShadow(W.party(g))) return '<p class="panel">' + t("Для погрузки приведите отряд в своё поселение.", "Bring a company to one of your towns to load cargo.") + '</p>';
  const keys = W.RES.filter(k => city.resourseCurrent[k] > 0);
  const free = Math.max(0, W.crew(g).length * 100 - W.sum(W.party(g).res));
  const err = W.can(g, "loadCargo");
  return `<section class="panel cargo-panel" data-free="${free}"><h3>${esc(W.siteName(city,lang))} · ${esc(W.partyName(W.party(g),lang))}</h3>
    ${keys.map(k => `<label><span>${resName(k)} · ${city.resourseCurrent[k]}</span>
      <input type="range" min="0" max="${Math.min(free,city.resourseCurrent[k])}" value="0" data-load="${k}"><output>0</output></label>`).join("")}
    <p>${!keys.length ? t("Склад пуст.", "Empty stockpile.") : err ? W.refusal(err)[lang] : !free ? W.refusal("capacity")[lang] :
      t("К погрузке / свободно", "To load / free capacity") + ' <b data-cargo-total>0</b> / ' + free}</p>
    ${btn("loadCargo:" + city.id, t("Подтвердить погрузку · 3 ч", "Confirm loading · 3 h"), "bag", "primary full", "disabled")}
    </section>`;
}
function supplyRows(k, rows) {
  const labels = {
    harvest: t("Добыча", "Harvest"),
    surplus: t("Автосбор отряда", "Company auto-harvest"),
    delivery: t("Отряд", "Delivery"),
    load: t("Погрузка", "Loading"),
    roads: t("Обмен (логистика)", "Logistics exchange"),
    route: t("Маршрут поставок", "Supply route"),
    capital: t("Перенаправление ресурсов", "Redirected supplies"),
    blocker: t("Строительство Блокиратора", "Blocker construction"),
    recruit: t("Удалённый найм", "Remote recruit"),
    meals: t("Питание", "Meals"),
  };
  return rows
    .slice()
    .reverse()
    .map((r) =>
      labelLine(
        t("День ", "Day ") +
          Number(r.day) +
          " · " +
          (r.kind === "upgrade"
            ? W.NAMES.facilities[W.RES.indexOf(k)][lang === "ru" ? 0 : 1] +
              " " +
              Number(r.level)
            : labels[r.kind] || ""),
        (r.amount > 0 ? "+" : "") + Number(r.amount),
      ),
    )
    .join("");
}
export function smithyHistory(g, c) {
  if (!c?.resourseLevel.ore) return "";
  const start = c.smithyStart;
  let history = "";
  if (start) history = supplyRows("ore", start);
  else {
    const logs = g.log.filter((e) => (e.world ?? 1) === W.worldNumber(g));
    const opened = logs.findIndex((e) => e.ru === c.name.ru + " · Ремесло 1.");
    const clues = logs
      .slice(0, opened < 0 ? logs.length : opened + 1)
      .filter(
        (e) =>
          e.ru?.startsWith("Собрано: руда ×") ||
          e.ru?.startsWith("В поселение доставлено припасов:") ||
          e.ru === c.name.ru + " · Ремесло 1.",
      );
    history =
      "<p>" +
      t(
        "Кузница уже была в сохранении. Состав старых доставок неизвестен.",
        "The smithy predates these records. Past deliveries were not itemised.",
      ) +
      "</p>";
    if (opened >= 0 && clues.length)
      history +=
        "<p>" +
        t(
          "Из журнала экспедиции. Сбор руды не подтверждает доставку в этот город.",
          "From the expedition journal. Gathering ore does not confirm a delivery to this town.",
        ) +
        "</p>" +
        clues
          .slice(-4)
          .map(
            (e) =>
              "<p>" +
              t("День ", "Day ") +
              Number(e.day) +
              " · " +
              esc(e[lang]) +
              "</p>",
          )
          .join("");
  }
  return (
    '<details class="prospects"><summary>' +
    t("Откуда взялась кузница?", "How was the smithy built?") +
    "</summary><p>" +
    t(
      "Для кузницы нужна руда из гор. Камень тратится на логистику.",
      "A smithy requires mountain ore. Stone is used for logistics.",
    ) +
    "</p><b>" +
    t("Руда · ", "Ore · ") +
    esc(W.siteName(c, lang)) +
    "</b>" +
    history +
    "</details>"
  );
}
function supplies(c) {
  const rows = W.RES.filter((k) => c.ledger?.[k]?.length)
    .map(
      (k) =>
        "<details><summary>" +
        resName(k) +
        " · " +
        Number(c.resourseCurrent[k]) +
        "</summary>" +
        supplyRows(k, c.ledger[k]) +
        "</details>",
    )
    .join("");
  return rows
    ? '<details class="prospects"><summary>' +
        t("Приход и расход ресурсов", "Supply history") +
        "</summary>" +
        rows +
        "</details>"
    : "";
}
export function cityDetail(g, c) {
  const level = c.resourseLevel,
    p = W.party(g);
  const local = !W.distance(c, p),
    key = W.RES[W.tile(g, c)];
  const active = (k) =>
    k === key || level[k] || c.resourseCurrent[k] || (local && p.res[k]);
  const facility = (k) => {
    const i = W.RES.indexOf(k),
      stock = c.resourseCurrent[k],
      need = c.resourseNeed[k],
      effLv = W.effectiveFacilityLevel(g, c, k),
      govAdd = effLv - level[k];
    const hint =
      stock >= need && !J.townBlock(g, c)
        ? t("Сейчас запасов хватает", "Enough in stock now")
        : J.benefit(k);
    return (
      '<div class="supply-track">' +
      labelLine(
        W.NAMES.facilities[i][lang === "ru" ? 0 : 1],
        t("ур. ", "Lv. ") +
          level[k] +
          (govAdd > 0 ? ' <span class="gov-plus">+' + govAdd + "</span>" : ""),
      ) +
      meter(stock, need) +
      "<small>" +
      resName(k) +
      " · " +
      stock +
      " / " +
      need +
      '</small><small class="facility-purpose">' +
      hint +
      "</small></div>"
    );
  };
  const def = W.cityDefenceBreakdown(g, c);
  const govs = W.governorsOf(c);
  const policy = c.policy || W.cityPolicy(c);
  const cheap = W.RES.find(k => policy[k] === 0.5), costly = W.RES.find(k => policy[k] === 2);
  const post = g.militia.filter(m=>m.cityId === c.id).reduce((n,m)=>n+m.level,0);
  const tr = W.tile(g, c);
  const rich = g.rich[W.idx(c.x, c.y, g)] / 5;
  const richStr = rich.toLocaleString(lang);
  const maxYield = Math.floor(c.humans * rich);
  const avgYield = (c.humans * rich) / 2;
  const avgStr = avgYield >= 10
    ? String(Math.round(avgYield))
    : Number(avgYield.toFixed(1)).toLocaleString(lang);
  const metro = c.metropolis ? W.metropolisFactors(g, c) : null;
  const metroSummary =
    metro && metro.radius > 0
      ? W.RES.filter((k) => metro.factors[k] > 0)
          .map(
            (k) =>
              resName(k) +
              " ×" +
              (metro.factors[k] / 5).toLocaleString(lang, { maximumFractionDigits: 1 }),
          )
          .join(" · ")
      : "";
  return (
    '<div class="city-title"><h3>' +
    esc(W.siteName(c, lang)) +
    (metro && metro.radius > 0
      ? ' <span class="capital-mark">★ ' + t("Столица", "Capital") + "</span>"
      : "") +
    "</h3></div>" +
    labelLine(t("Уровень поселения", "Settlement level"), W.townLevel(c)) +
    labelLine(t("Жители", "Inhabitants"), c.humans) +
    '<div class="line"><span>' +
    t("Оборона", "Defence") +
    '</span><button type="button" class="def-pill-btn" data-act="cityDefense:' +
    c.id +
    '" title="' +
    esc(t("Нажмите для подробного расчёта обороны", "Click for full defence breakdown")) +
    '">' +
    icon("shield", 15) +
    "<b>" +
    def.total +
    "</b></button></div>" +
    (govs.length
      ? labelLine(
          t("Управленцы", "Governors"),
          govs.length + " / " + W.governorSlots(c) + " (+" + W.governorLevelSum(c) + " " + t("ур.", "Lv.") + ")",
        )
      : "") +
    labelLine(t("Ополчение на постах","Militia on duty"), post * 10 + t(" чел. · сила "," people · strength ") + post) +
    (metro && metro.radius > 0
      ? labelLine(
          t("Добыча Столицы (рад. " + metro.radius + ")", "Capital harvest (rad. " + metro.radius + ")"),
          metro.tileCount + t(" кл.", " tiles"),
        ) +
        '<small class="city-yield-note">' +
        metroSummary +
        "</small>"
      : labelLine(
          t("Добыча в день", "Daily production"),
          resName(key) + " · 0–" + maxYield + t(" (в ср. ~", " (avg ~") + avgStr + ")",
        ) +
        '<small class="city-yield-note">' +
        t("Биом: ", "Biome: ") +
        terrainName(tr) +
        " (×" +
        richStr +
        ") · " +
        t("случайно от 0 до жит. × коэф. (", "random 0 to pop × factor (") +
        c.humans +
        " × " +
        richStr +
        ")</small>") +
    labelLine(t("Дальность обзора", "Vision range"), W.cityVision(c)) +
    '<div class="city-policy">' + (cheap && costly
      ? '<span>' + t("Улучшения · скидка 50% · ","Upgrades · half price · ") + resName(cheap) + '</span><span>' + t("Двойная цена · ","Double cost · ") + resName(costly) + '</span>'
      : t("Улучшения по обычным ценам", "Standard upgrade costs")) + "</div>" +
    J.network(g, c) +
    (c.route?.resource && c.route.targets?.length
      ? labelLine(
          t("Маршрут", "Route"),
          resName(c.route.resource) +
            " → " +
            c.route.targets.length +
            t(" пос.", " town(s)"),
        )
      : "") +
    labelLine(
      t("Прирост населения (при еде)", "Population growth (when fed)"),
      "+" + W.cityGrowthPerDay(g, c),
    ) +
    (c.capital
      ? labelLine(t("Режим", "Mode"), t("Центр снабжения", "Supply focus"))
      : "") +
    (c.hub
      ? labelLine(t("Режим", "Mode"), t("Ресурсный склад", "Resource hub"))
      : "") +
    (g.crisis?.cityId === c.id
      ? labelLine(
          t("Статус Пелены", "Veil status"),
          t("Очаг разрыва · цель осады", "Rift anchor · siege target"),
        )
      : "") +
    (J.townBlock(g, c) ? '<p class="risk">' + J.townBlock(g, c) + "</p>" : "") +
    '<div class="facilities current-supplies">' +
    W.RES.filter(active).map(facility).join("") +
    "</div>" +
    smithyHistory(g, c) +
    supplies(c) +
    btn(
      "showCity:" + c.id,
      t("Показать на карте", "Show on map"),
      "pin",
      "soft",
    )
  );
}
export function altarCost(g, cityId, amount) {
  const q = W.ghostQuote(g, cityId, amount);
  const fmt = n => n.toLocaleString(lang);
  const risk = g.epoch === 1 || g.epoch === 2
    ? '<span class="altar-risk">' + t("Риск Хаоса", "Chaos risk") + ' <b>' +
      (q.risk * 100).toLocaleString(lang, { maximumFractionDigits: 3 }) + '%</b></span>'
    : "";
  const cost = Number.isSafeInteger(amount) && amount > 0 ? "−" + fmt(amount) : "—";
  return '<div class="altar-price"><span>' + t("Души", "Souls") + ' <b>' + cost +
    '</b></span><span>' + t("Жители", "Residents") + ' <b>' + cost +
    '</b></span><span>' + t("Недоверие", "Distrust") + ' <b>+' + q.rep +
    '%</b></span>' + risk + '</div>' +
    btn("summonGhosts", t("Призвать призраков", "Summon ghosts"), "skull", "primary full", q.ok ? "" : "disabled");
}

// Use the same terrain and development variants as the surface map.
function altarTownIcon(g, city) {
  const type = W.tile(g, city), stage = W.townStage(city);
  if (W.metropolisRadius(city) > 0) return '<img class="altar-town-art" src="assets/capital-city.webp" alt="">';
  const early = stage < 3;
  const sheet = early ? Math.floor(type / 3) : stage === 4 ? 2 : stage === 3 ? 3 : 4;
  const x = (early ? stage : type % 3) * 50;
  const y = early ? (type % 3) * 50 : Math.floor(type / 3) * 100;
  return '<span class="altar-town-art" aria-hidden="true" style="background-image:url(assets/towns-' +
    sheet + '.webp);background-size:300% ' + (early ? 300 : 200) + '%;background-position:' + x + '% ' + y + '%"></span>';
}

function altarCity(g, ui, towns) {
  const army = W.activeArmy(g);
  const p = army ? W.armyParties(g, army)[0] : W.party(g);
  const surface = (ui.peekPlane ?? p.plane) !== 1;
  const at = pos => pos && towns.find(c => !W.distance(c, pos));
  return towns.find(c => c.id === ui.altarCity) ||
    (surface && at(ui.cell)) || (!W.isShadow(p) && at(p)) || null;
}

function altarView(g, ui) {
  const towns = W.cities(g).sort((a,b) =>
    (ui.altarAscending ? a.humans - b.humans : b.humans - a.humans) || a.id - b.id);
  const city = altarCity(g, ui, towns);
  const min = W.GHOST_MIN;
  const max = W.ghostQuote(g, city?.id, min).max;
  const fmt = n => n.toLocaleString(lang);
  const amount = Math.min(max, Math.max(min, ui.altarAmount || min));
  const cards = towns.map(c =>
    '<button type="button" class="altar-town" data-act="altarTown:' + c.id + '" aria-pressed="' + (c === city) + '">' +
    altarTownIcon(g, c) + '<span><b>' + esc(c.name[lang]) + '</b><small>' + icon("people", 14) +
    fmt(c.humans) + '</small></span></button>').join("");
  const title = city ? esc(city.name[lang]) : towns.length
    ? t("Выберите поселение", "Choose a settlement") : t("Нет своих поселений", "No settlements of your own");
  const controls = max < min
    ? '<p class="altar-short">' + t("Для призыва нужно хотя бы 100 душ и 101 житель.", "You need at least 100 souls and 101 residents.") + '</p>'
    : '<div class="altar-controls"><label for="ghost-amount">' + t("Сила армии", "Army strength") +
      '</label><div class="altar-stepper">' + btn("altarStep:-100", "−100") +
      '<input type="number" id="ghost-amount" data-ghost-amount step="100" min="' + min +
      '" max="' + max + '" value="' + amount + '">' + btn("altarStep:100", "+100") +
      btn("altarStep:max", t("Макс.", "Max")) + '</div>' +
      '<input type="range" aria-label="' + t("Сила армии", "Army strength") +
      '" data-ghost-range step="100" min="' + min + '" max="' + (Math.floor(max / 100) * 100) +
      '" value="' + amount + '"' + (max < 200 ? " disabled" : "") + '>' +
      '<div class="altar-bounds"><span>' + fmt(min) + '</span><span>' + t("Доступно ", "Available ") + fmt(max) +
      '</span></div></div><div data-altar-cost>' + altarCost(g,city.id,amount) + '</div>';
  return '<div class="altar-wrap"><section class="altar-panel">' +
    '<img class="altar-art" src="assets/ghost-army.webp" alt="">' +
    '<div class="altar-head"><div><div class="eyebrow">' + t("Армия призраков", "Ghost army") +
    '</div><h3>' + title + (city ? '<small>' + icon("people",16) + fmt(city.humans) + '</small>' : "") +
    '</h3></div>' + ib("guide:ghosts", t("Правила", "Rules"), "book") + '</div>' +
    (city ? '<div class="altar-form" data-altar-city="' + city.id + '">' + controls + '</div>' : '') +
    '</section>' + (towns.length ? '<div class="altar-list-head"><h3>' +
    t("Поселения", "Settlements") + ' · ' + towns.length + '</h3>' +
    btn("altarSort", t("Население", "Population") + (ui.altarAscending ? " ↑" : " ↓"), "", "soft tiny-btn") +
    '</div><div class="altar-towns">' + cards + '</div>' : '') +
    (g.ghosts?.length ? '<h3>' + t("Призраки на карте", "Ghosts on the map") +
    '</h3><div class="altar-roster">' + g.ghosts.map(u => btn("focusGhost:" + u.id,
      fmt(u.level) + ' · (' + u.x + ', ' + u.y + ')', "compass")).join("") + '</div>' : '') + '</div>';
}

function ghostControls(g, sel) {
  const unit = g.ghosts?.find(u => W.distance(u, sel) === 0);
  if (!unit) return "";
  const used = unit.lastOrderDay === W.elapsedWorldDay(g);
  const arrows = [[-1,0,"←"],[0,-1,"↑"],[0,1,"↓"],[1,0,"→"]].map(([dx,dy,arrow]) => {
    const x = unit.x + dx, y = unit.y + dy;
    const attack = W.siteAt(g,{x,y})?.factionId > 0 || W.armyAt(g,{x,y});
    const title = (attack ? t("Атака", "Attack") : t("Шаг", "Step")) + " · " + x + ", " + y;
    const disabled = used || g.souls < unit.level || !W.valid(x,y,g);
    return btn("ghostStep:" + unit.id + ":" + x + ":" + y, arrow + (attack ? " ⚔" : ""), "", "soft",
      (disabled ? "disabled " : "") + 'title="' + title + '" aria-label="' + title + '"');
  }).join("");
  return '<section class="ghost-orders"><img src="assets/ghost-army.webp" alt=""><div><b>' +
    t("Призраки", "Ghosts") + ' · ' + unit.level.toLocaleString(lang) + '</b><small>' +
    (used ? t("Приказ отдан", "Order given") : t("Шаг · цена в душах ", "Extra step · souls ") +
      unit.level.toLocaleString(lang) + ' / ' + (g.souls || 0).toLocaleString(lang)) +
    '</small></div><div class="ghost-arrows">' + arrows + '</div>' +
    '</section>';
}

export function ghostRules(guide = false, showRisk = true) {
  const items = [
    t("100 душ + 100 жителей = 100 силы. Это минимум.", "100 souls + 100 residents = 100 strength. This is the minimum."),
    t("В конце дня — шаг к ближайшей чужой армии или городу. Даже в мирное время.",
      "At day’s end, ghosts advance on the nearest foreign army or town, even in peacetime."),
    t("Призраки не трогают вас и монстров. Две армии призраков на одной клетке объединяются.",
      "Ghosts ignore you and monsters. Ghost armies on the same tile merge."),
    t("Выберите армию на карте. Стрелка даёт ещё один шаг или атаку раз в день.",
      "Select an army on the map. Use an arrow for one extra step or attack per day."),
    t("Приказ стоит столько душ, сколько силы у армии.",
      "An order costs one soul per point of current strength."),
  ];
  if (showRisk) items.push(t("Во II и III эпохах призыв на 1 000 силы даёт 1% риска Хаоса.",
    "In ages II and III, summoning 1,000 strength carries a 1% risk of Chaos."));
  if (guide) items.push(
    t("В городе остаётся хотя бы один житель. Призраки сражаются по правилам монстров.",
      "At least one resident stays in town. Ghosts fight by monster rules."),
    t("Недоверие растёт на 1% за призыв и ещё на 1% за каждую начатую тысячу силы.",
      "Distrust rises by 1% per summon plus 1% per thousand strength, rounded up."),
    t("Во II и III эпохах шанс рассчитывается отдельно для каждого призыва. При силе от 100 000 Хаос неизбежен.",
      "In ages II and III, each summon rolls separately. At 100,000 strength or more, Chaos is certain.")
  );
  return '<ul class="ghost-rules">' + items.map(item => '<li>' + item + '</li>').join("") + '</ul>';
}
export function waveOneForecastBox(g, atCity) {
  if (!g || !atCity) return "";
  const p = W.party(g);
  const guardPow = W.crisisDay(g);
  const cityDef = W.defence(g, atCity);
  const bossDef = Math.floor(cityDef / 2);
  const est = T.estimate(g, { level: guardPow, blood: true });
  const riskCols = ["#73ce9f", "#ebc976", "#f09a64", "#ee7272", "#9fb1c4"];
  const rCol = riskCols[est.n] || riskCols[4];
  const estSummary =
    est.invalid || guardPow > 2000
      ? T.riskName(est.n)
      : T.riskName(est.n) + " (" + est.wins + "/10)";
  return (
    '<div class="veil-guard-preview">' +
    '<div class="vgp-head"><b>' +
    t("Прогноз первой волны сегодня", "Wave 1 forecast today") +
    "</b><small>" +
    esc(W.partyName(p, lang)) +
    "</small></div>" +
    '<div class="vgp-grid">' +
    "<div><small>" + t("Сила Стража", "Guardian strength") + "</small><b>" + guardPow + "</b></div>" +
    "<div><small>" + t("Оборона города", "City defence") + "</small><b>" + cityDef + " (" + t("Стражу: ", "vs Guardian: ") + bossDef + ")</b></div>" +
    "<div><small>" + t("Порталов", "Portals") + "</small><b>1</b></div>" +
    '<div><small>' + t("Прогноз отряда", "Company forecast") + '</small><b style="color:' + rCol + '">' + esc(estSummary) + "</b></div>" +
    "</div></div>"
  );
}
export function magicView(g, ui = {}) {
  const p = W.party(g),
    phase = g.stage,
    sealed = !!g.finished,
    anchor = W.crisisCity(g),
    boss = W.activeBoss(g),
    spawners = W.activeSpawners(g),
    rawSite = W.siteAt(g, p),
    atCity = rawSite?.type === "city" && !(rawSite.factionId > 0) ? rawSite : null,
    atRift = rawSite?.type === "rift" ? rawSite : null,
    wInfo = W.worldChoices(g),
    savedCount = wInfo.total,
    bloodCarriers = g.parties.filter((q) => q.blood > 0);

  const objectiveLabel = sealed
    ? t("Стадия зачистки · рост Пелены остановлен", "Cleansing stage · Veil growth halted")
    : phase === 0
      ? t("Начать битву с Пеленой", "Begin Veil battle")
      : phase === 1
        ? bloodCarriers.length
          ? t("Окропить выбранный город", "Anoint a chosen city")
          : t("Победить любую армию за кровь", "Defeat any army for blood")
        : boss
          ? t("Волна ", "Wave ") + (g.closed + 1) + "/3 · " + t("Убить Стража врат", "Slay the Guardian")
          : t("Волна ", "Wave ") + (g.closed + 1) + "/3 · " + t("Уничтожить порталы", "Destroy portals");

  const exitDesc = t(
    "Открыто миров: " +
      savedCount +
      " / " +
      W.MAX_WORLDS +
      ". На клетке Врат можно вернуться в любой сохранённый мир на паузе" +
      (wInfo.canOpenNew ? " или открыть новый мир." : "."),
    "Discovered worlds: " +
      savedCount +
      " / " +
      W.MAX_WORLDS +
      ". At the Waygate you can return to any paused world" +
      (wInfo.canOpenNew ? " or open a new world." : "."),
  );

  let stageBlock = "";
  if (sealed) {
    const tear = W.activeTear(g);
    const remVeil = W.veilTotal(g);
    const nextBoss = g.shadow
      ? g.shadow.nextBossAt > 0
        ? g.shadow.nextBossAt
        : "—"
      : remVeil > 0
        ? Math.floor(remVeil / 2)
        : "—";
    const inVeil = g.parties.filter((q) => W.isShadow(q));
    const inVeilText = inVeil.length
      ? inVeil
          .map(
            (q) =>
              esc(W.partyName(q, lang)) +
              (W.isSouls(g, q) ? t(" (Души)", " (Souls)") : ""),
          )
          .join(", ")
      : t("нет", "none");
    const fmt = (n) => (typeof n === "number" ? n.toLocaleString(lang) : n);
    const tearSpot = !!(tear && (W.isShadow(p) || W.siteVisible(g, tear)));
    const tearStatus = tearSpot
      ? W.tearUnstable(tear)
        ? '<span class="veil-pill danger">' +
          t("Разрыв обнаружен · нестабилен!", "Tear spotted · unstable!") +
          "</span>"
        : '<span class="veil-pill ready">' +
          t("Разрыв обнаружен · ", "Tear spotted · ") +
          tear.x +
          ", " +
          tear.y +
          "</span>"
      : '<span class="veil-pill muted">' +
        t("Разрывов в зоне видимости нет", "No Tears in sight") +
        "</span>";
    const tearSource = tearSpot
      ? W.isShadow(p)
        ? t("Виден из Изнанки · выход обратно в мир", "Visible in Shadow World · exit to surface")
        : W.isVisible(g, tear, 0)
          ? t("В зоне вашего обзора", "In your direct vision")
          : t("Замечен дозором городов людей", "Spotted by human city watch")
      : "";
    const tearRow = tearSpot
      ? '<div class="veil-anchor-row">' +
        "<div><b>" +
        t("Активный Разрыв Пелены", "Active Veil Tear") +
        " · " +
        tear.x +
        ", " +
        tear.y +
        "</b><small>" +
        (W.tearUnstable(tear)
          ? t("⚠ Нестабилен — скоро закроется! · ", "⚠ Unstable — closing soon! · ")
          : "") +
        tearSource +
        "</small></div>" +
        btn("showSite:" + tear.id, t("Показать на карте", "Show on map"), "pin", "primary") +
        "</div>"
      : "";
    const bossesInShadow = W.shadowBosses(g);
    const bossPct =
      typeof nextBoss === "number" && nextBoss > 0
        ? Math.max(0, Math.min(100, Math.round(((2 * nextBoss - remVeil) / nextBoss) * 100)))
        : remVeil <= 0
          ? 100
          : 0;
    const metricCard = (label, val, sub = "") =>
      '<div class="vm-card"><small>' +
      label +
      "</small><b>" +
      val +
      (sub ? '<span class="vm-sub">' + sub + "</span>" : "") +
      "</b></div>";
    const shadowMobsCount = W.shadowMonsterTotal(g);
    const trappedInShadow = g.parties.some((q) => q.plane === 1);
    const veilFullyClean = remVeil === 0 && shadowMobsCount === 0 && !W.activeTears(g).length;
    stageBlock =
      '<div class="veil-stage-head"><h3>' +
      t("Эпоха Королевств · Изнанка и Разрывы Пелены", "Age of Kingdoms · Shadow World & Veil Tears") +
      "</h3>" +
      tearStatus +
      "</div>" +
      tearRow +
      '<p class="veil-desc">' +
      (veilFullyClean
        ? t(
            "Пелена и Изнанка этого мира полностью очищены — рост Пелены остановлен, и новые Разрывы больше не открываются." +
              (trappedInShadow
                ? " Поскольку в Изнанке ещё есть ваши отряды, в день, кратный 10, откроется Разрыв для их выхода."
                : ""),
            "The Veil and Shadow World of this realm are completely cleansed — Veil growth has ceased and no new Tears will open." +
              (trappedInShadow
                ? " Because companies are still inside the Shadow, a Tear will open on a day divisible by 10 so they can exit."
                : ""),
          )
        : t(
            "Рост Пелены остановлен. Пока в мире остаётся Пелена, в дни, кратные 10, открываются Разрывы — сквозь них можно шагнуть в Изнанку, чтобы чистить миазмы шагом и Освящением (24 ч). Каждое сокращение остатка Пелены вдвое (50%) порождает в Изнанке Сверхбосса.",
            "Veil growth has stopped. While Veil remains in the world, Tears open on days divisible by 10 — step inside to cleanse miasma by moving and Consecration (24 h). Every 50% drop in remaining Veil spawns a Shadow Superboss.",
          )) +
      '</p><div class="veil-metrics">' +
      metricCard(t("Остаток Пелены", "Remaining Veil"), fmt(remVeil)) +
      metricCard(
        t("Очищено в Изнанке", "Cleansed in Shadow"),
        fmt(g.shadow?.cleansed || 0),
        typeof nextBoss === "number" && nextBoss > 0
          ? '<span class="vm-pct">' + bossPct + "% " + t("до Сверхбосса", "to Superboss") + "</span>"
          : "",
      ) +
      metricCard(t("Новый Сверхбосс при", "Next Superboss at"), fmt(nextBoss)) +
      metricCard(
        t("Сверхбоссы в Изнанке", "Shadow Superbosses"),
        fmt(bossesInShadow.length),
      ) +
      metricCard(
        t("Монстры (мир / Изнанка)", "Monsters (surface / Shadow)"),
        fmt(W.monsterTotal(g)) + " / " + fmt(W.shadowMonsterTotal(g)),
      ) +
      metricCard(t("Отряды в Изнанке", "Companies in Shadow"), inVeilText) +
      "</div>";
  } else if (phase === 0) {
    stageBlock =
      '<div class="veil-stage-head"><h3>' +
      t("Битва против Пелены · Подготовка", "Battle against the Veil · Preparation") +
      "</h3></div><p>" +
      t(
        "Нажатие «Начать битву с Пеленой» безопасно и ещё не запускает осаду: сначала откроется Этап 1 — нужно победить любую армию за кровь монстров и выбрать город-очаг (минимум 100 жителей). Три волны (1, 2 и 3 портала со Стражем) начнутся только после окропления выбранного города.",
        "Clicking «Begin Veil battle» is safe and does not start any siege yet: it opens Stage 1 where you win any battle for monster blood and choose an anchor city (at least 100 inhabitants). The three waves (1, 2, and 3 portals with Guardians) begin only after you anoint that city.",
      ) +
      '</p><div class="veil-warn">' +
      t(
        "На будущее — Страж врат опасен для городов: получает только 50% урона от обороны (стены + гарнизон), наносит ×2 урона жителям и не задерживается побеждёнными отрядами.",
        "For reference — the Rift Guardian is lethal to towns: takes only 50% damage from city defences (walls + garrison), inflicts ×2 population loss, and cannot be pinned by defeated companies.",
      ) +
      "</div>";
  } else if (phase === 1) {
    const carriersText = bloodCarriers.length
      ? bloodCarriers.map((q) => esc(W.partyName(q, lang))).join(", ")
      : t("пока ни у кого", "none yet");
    stageBlock =
      '<div class="veil-stage-head"><h3>' +
      t("Этап 1 · Кровь монстров и выбор города-очага", "Stage 1 · Monster blood & anchor city") +
      '</h3><span class="veil-pill">' +
      (bloodCarriers.length
        ? t("Кровь добыта", "Blood obtained")
        : t("Ожидание победы", "Awaiting victory")) +
      "</span></div>" +
      '<ol class="veil-steps">' +
      '<li class="' +
      (bloodCarriers.length ? "done" : "now") +
      '">' +
      t(
        "Победите любую армию монстров (уровень и сила не важны), чтобы отряд получил кровь монстров.",
        "Defeat any monster pack (any strength) so the company obtains monster blood.",
      ) +
      "</li>" +
      '<li class="' +
      (bloodCarriers.length ? "now" : "") +
      '">' +
      t(
        "Приведите отряд с кровью в выбранный город (минимум 100 жителей) и окропите его. После этого кровь у остальных отрядов пропадёт, и начнётся Волна 1/3.",
        "Bring a blood-bearing company into your chosen city (at least 100 inhabitants) and anoint it. All other companies lose their blood and Wave 1/3 begins.",
      ) +
      "</li></ol>" +
      labelLine(t("Отряды с кровью монстров", "Companies with blood"), carriersText) +
      '<div class="veil-warn">' +
      t(
        "Внимание: выбранный город станет источником разрыва. Страж врат пойдёт строго на него, а порталы будут выпускать стаи к очагу (или на ближайший отряд в 8 клетках). Пока город стоит — битва продолжается; если он будет разрушен, весь прогресс волн откатится к 0/3.",
        "Warning: the chosen city becomes the rift anchor. The Guardian marches straight for it, while portals send packs toward it (or any company within 8 tiles). While it stands, the battle continues; if it falls, all wave progress resets to 0/3.",
      ) +
      "</div>" +
      ((W.activeArmy(g)
        ? W.armyParties(g, W.activeArmy(g)).some((q) => q.blood > 0)
        : p.blood) && atCity
        ? waveOneForecastBox(g, atCity) +
          action(
            g,
            "offer",
            t("Окропить кровью монстра · ", "Anoint with monster blood · ") +
              esc(W.siteName(atCity, lang)),
            "heart",
            t(
              "Запустит Волну 1/3: 1 портал-спаунер и Страж врат пойдут на этот город.",
              "Launches Wave 1/3: 1 portal spawner and the Rift Guardian will target this city.",
            ),
            hr(4),
            "priority",
          )
        : "");
  } else {
    const waveNum = g.closed + 1;
    const spawnerRows = spawners
      .map((sp, i) => {
        const spotted = W.siteVisible(g, sp);
        const here = !W.distance(p, sp);
        return (
          '<div class="veil-spawner-row">' +
          "<div><b>" +
          t("Портал-спаунер #", "Portal spawner #") +
          (i + 1) +
          "</b><small>" +
          (spotted
            ? t("Обнаружен на карте", "Discovered on the map")
            : t(
                "Скрыт в тумане · отслеживайте потоки монстров",
                "Hidden in fog · track monster streams",
              )) +
          "</small></div>" +
          (here && !boss
            ? btn("world:rift", t("Уничтожить портал", "Destroy portal"), "portal", "primary")
            : '<span class="veil-tag">' +
              (boss
                ? t("Защищён Стражем", "Shielded by Guardian")
                : t("Подойдите к порталу", "Move to portal")) +
              "</span>") +
          "</div>"
        );
      })
      .join("");
    stageBlock =
      '<div class="veil-stage-head"><h3>' +
      t("Волна ", "Wave ") +
      waveNum +
      " / 3 · " +
      (boss
        ? t("Этап 2: Отразите Стража врат", "Stage 2: Defeat the Rift Guardian")
        : t("Этап 3: Уничтожьте порталы-спаунеры", "Stage 3: Destroy the portal spawners")) +
      '</h3><span class="veil-pill ' +
      (boss ? "danger" : "ready") +
      '">' +
      (boss
        ? t("Страж жив · сила ", "Guardian alive · str ") + boss.level
        : t("Страж повержен", "Guardian slain")) +
      "</span></div>" +
      (anchor
        ? '<div class="veil-anchor-row">' +
          "<div><b>" +
          t("Город-очаг: ", "Anchor city: ") +
          esc(W.siteName(anchor, lang)) +
          "</b><small>" +
          t("Жители ", "Pop ") +
          anchor.humans +
          " · " +
          t("Оборона ", "Defence ") +
          W.defence(g, anchor) +
          "</small></div>" +
          btn("showCity:" + anchor.id, t("Показать на карте", "Show on map"), "pin", "soft") +
          "</div>"
        : "") +
      (boss
        ? '<div class="veil-warn">' +
          "<b>" +
          t("Босс-страж врат · сила ", "Rift Guardian Boss · strength ") +
          boss.level +
          "</b><br>" +
          (W.isVisible(g, boss)
            ? t("В зоне обзора на карте.", "Spotted in live vision.")
            : t(
                "Идёт к городу-очагу (вне зоны обзора).",
                "Marching toward the anchor city (out of sight).",
              )) +
          "<br>" +
          t(
            "Получает 50% урона от обороны городов, наносит ×2 урона жителям, не задерживается побеждёнными отрядами. Пока Страж жив — порталы нельзя уничтожить.",
            "Takes 50% damage from city defences, deals ×2 population loss, cannot be pinned by defeated companies. Portals cannot be destroyed while the Guardian lives.",
          ) +
          "</div>"
        : '<div class="veil-ok">' +
          t(
            "Страж врат повержен! Встаньте отрядом на каждый портал-спаунер и нажмите «Уничтожить портал».",
            "The Rift Guardian has fallen! Move a company onto each portal spawner and press «Destroy portal».",
          ) +
          "</div>") +
      '<div class="veil-spawners">' +
      spawnerRows +
      "</div>" +
      (atRift && !boss
        ? action(
            g,
            "rift",
            t("Уничтожить портал на этой клетке", "Destroy portal on this tile"),
            "portal",
            t("Осталось порталов в волне: ", "Portals left in wave: ") + spawners.length,
            hr(4),
            "priority",
          )
        : "");
  }

  const magicUnlocked = !!(g.magicUnlocked || (g.darkEssence || 0) > 0 || (g.souls || 0) > 0);
  const altarUnlocked = g.altarUnlocked || g.souls > 0;
  const vTab =
    altarUnlocked && ui.veilTab === "altar" ? "altar" :
    ui.veilTab === "epochs"
      ? "epochs"
      : magicUnlocked && ui.veilTab === "magic"
        ? "magic"
        : "invasion";
  const ess = g.darkEssence || 0;
  const souls = g.souls || 0;

  const curEpoch = W.ensureEpochState(g);
  const chaosTears = curEpoch === 3 ? W.activeTears(g) : [];
  const chaosBanner =
    curEpoch === 3
      ? '<div class="veil-chaos-strip"><div><b>' +
        t("Эпоха Хаоса · до гибели мира: ", "Age of Chaos · days until collapse: ") +
        g.day +
        " (" +
        W.worldDayTotal(g) +
        ")</b><small>" +
        t(
          "Разрывов открыто: " +
            chaosTears.length +
            " · Сила монстров из порталов и Стражей зависит от суммарного дня мира (" +
            W.worldDayTotal(g) +
            "). Закрытие 3-й волны остановит Хаос и вернёт мир в Эпоху Королевств.",
          "Open Tears: " +
            chaosTears.length +
            " · Portal spawners & Guardians scale with total world days (" +
            W.worldDayTotal(g) +
            "). Sealing Wave 3/3 halts Chaos and restores the Age of Kingdoms.",
        ) +
        "</small></div>" +
        (chaosTears[0]
          ? btn("showSite:" + chaosTears[0].id, t("К разрыву", "To Tear"), "pin", "soft")
          : "") +
        "</div>"
      : "";

  const invasionBody =
    chaosBanner +
    '<div class="two-cols"><section class="panel rift-panel"><div class="rift-emblem">' +
    compassRose() +
    '</div><span class="eyebrow">' +
    t("Вторжение", "The invasion") +
    "</span><h2>" +
    t("Волны Пелены", "Waves of the Veil") +
    '</h2><div class="rift-tracker">' +
    Array.from(
      { length: 3 },
      (_, i) =>
        '<i class="' +
        (i < g.closed ? "sealed" : "") +
        '">' +
        icon(i < g.closed ? "check" : "portal", 24) +
        "</i>",
    ).join("") +
    "</div><p>" +
    t("Закрыто волн: ", "Waves sealed: ") +
    g.closed +
    " / 3</p>" +
    labelLine(t("Текущая задача", "Current objective"), objectiveLabel) +
    labelLine(t("Текущий мир", "Current world"), "#" + W.worldNumber(g) + " · " + g.size + " × " + g.size) +
    labelLine(
      t("Кровь монстров у отряда", "Company monster blood"),
      p.blood ? t("Получена", "Obtained") : t("Нет", "None"),
    ) +
    (sealed
      ? labelLine(t("Сила Пелены", "Veil strength"), W.veilTotal(g).toLocaleString(lang)) +
        labelLine(t("Сила монстров в мире", "World monster strength"), W.monsterTotal(g).toLocaleString(lang))
      : "") +
    '</section><section class="panel"><div class="section-title">' +
    icon("spark") +
    "<h2>" +
    t("Магия экспедиции", "Expedition magic") +
    "</h2></div>" +
    action(
      g,
      "scry",
      t("Заглянуть за Пелену", "Read the Veil"),
      "spark",
      t(
        "Узнать силу стаи, которую привлечёт основание поселения здесь сегодня.",
        "Predict the pack strength if you found a town here today.",
      ),
      hr(2),
    ) +
    scryResult(g) +
    (!sealed && phase === 0
      ? action(
          g,
          "seal",
          t("Начать битву с Пеленой", "Begin Veil battle"),
          "compass",
          t(
            "Безопасный старт · открывает Этап 1 (добыть кровь монстров и выбрать город-очаг).",
            "Safe start · opens Stage 1 (win monster blood and choose an anchor city).",
          ),
          hr(4),
        )
      : "") +
    action(
      g,
      "exit",
      W.siteAt(g)?.type === "exit"
        ? t("Открыть Врата исхода", "Open the Waygate")
        : t("Искать Врата исхода", "Seek the waygate"),
      "portal",
      exitDesc,
      hr(4),
    ) +
    exitPingResult(g) +
    '</section></div><section class="panel veil-stage-panel">' +
    stageBlock +
    "</section>";

  let magicBody = "";
  if (vTab === "magic") {
    const dc = W.DARK_COSTS;
    const activeA = W.activeArmy(g);
    const activeList = activeA ? W.armyParties(g, activeA) : null;
    const inOwnCity =
      !(activeList ? activeList.some(W.isShadow) : W.isShadow(p)) &&
      !!atCity &&
      !(activeList ? activeList.some((q) => W.blockingEnemy(g, q)) : W.blockingEnemy(g, p));
    const actorRu = activeA
      ? "армия «" + esc(W.armyName(activeA, "ru", g)) + "» (" + activeList.length + " отр.)"
      : "отряд «" + esc(W.partyName(p, "ru")) + "»";
    const actorEn = activeA
      ? 'army "' + esc(W.armyName(activeA, "en", g)) + '" (' + activeList.length + " companies)"
      : 'company "' + esc(W.partyName(p, "en")) + '"';
    const otherCities = W.cities(g).filter((c) => !atCity || c.id !== atCity.id);
    const allInCity =
      inOwnCity &&
      g.parties.every((q) => !q.plane && q.x === atCity.x && q.y === atCity.y && !W.blockingEnemy(g, q));

    magicBody =
      worldReputationBanner(g, true) +
      '<div class="dm-context' +
      (inOwnCity ? " ready" : "") +
      '">' +
      icon(inOwnCity ? "castle" : "info", 18) +
      "<span>" +
      (inOwnCity
        ? t(
            "Активная цель: " +
              actorRu +
              " в городе «" +
              esc(W.siteName(atCity, "ru")) +
              "» (жителей: " +
              atCity.humans +
              ") — заклинания Пелены готовы.",
            "Active target: " +
              actorEn +
              ' in "' +
              esc(W.siteName(atCity, "en")) +
              '" (pop: ' +
              atCity.humans +
              ") — Veil spells ready.",
          )
        : t(
            "Для колдовства Пелены заведите выбранный отряд или армию (" +
              actorRu +
              ") в одно из своих поселений.",
            "Bring the selected company or army (" +
              actorEn +
              ") into one of your settlements to cast Veil spells.",
          )) +
      "</span></div>" +
      '<div class="dm-grid">' +
      // 1. Shadow Path
      '<section class="dm-card"><div class="dm-card-head"><h3>' +
      icon("compass", 18) +
      t("1. Путь теней", "1. Shadow Path") +
      '</h3><span class="dm-cost">' +
      dc.shadowPath.essence +
      " " +
      t("Эсс.", "Ess.") +
      " · +" +
      dc.shadowPath.rep +
      "%</span></div><p>" +
      t(
        "Случайная телепортация отряда или всей армии из города в отдалённую часть карты (не ближе 10 клеток от ваших городов).",
        "Teleports the company or entire army from town to a random distant land tile (at least 10 tiles from your cities).",
      ) +
      "</p>" +
      btn(
        "darkSpell:shadowPath",
        t("Открыть Путь теней", "Cast Shadow Path"),
        "spark",
        "primary full",
        !inOwnCity || ess < dc.shadowPath.essence ? "disabled" : "",
      ) +
      "</section>" +
      // 2. Enter Veil
      (() => {
        const hasSurfaceBackup = W.hasOtherFreeSurfaceParty(g, activeList || p);
        const evCost = W.enterVeilCost(g, activeList || p);
        return (
          '<section class="dm-card' +
          (evCost.free ? " dm-veil-free" : "") +
          '"><div class="dm-card-head"><h3>' +
          icon("portal", 18) +
          t("2. Уйти в Пелену", "2. Enter the Veil") +
          '</h3><span class="dm-cost' +
          (evCost.free ? " dm-cost-free" : "") +
          '">' +
          (evCost.free
            ? t("0 Эсс. · Бесплатно", "0 Ess. · Free")
            : evCost.essence + " " + t("Эсс.", "Ess.") + " · +" + evCost.rep + "%") +
          "</span></div><p>" +
          t(
            "Мгновенно переносит отряд из города прямо в Изнанку (мир за Пеленой), не дожидаясь открытия Разрыва.",
            "Sends the company straight from the city into the Shadow World without waiting for a Tear.",
          ) +
          "</p>" +
          (evCost.free
            ? '<div class="dm-veil-blood-note">' +
              t(
                "Дети Пелены: герой с демонической кровью открывает проход бесплатно.",
                "Children of the Veil: a hero with demon blood opens the passage for free.",
              ) +
              "</div>"
            : "") +
          (!hasSurfaceBackup
            ? '<strong class="risk">' +
              t(
                "Нельзя прыгнуть в Пелену — это последний свободный отряд на поверхности. Оставьте на поверхности хотя бы один другой отряд.",
                "Cannot enter the Veil — this is the last free company on the surface. Keep at least one other company on the surface.",
              ) +
              "</strong>"
            : !g.finished && g.closed < W.MAX_WAVES
              ? '<strong class="risk">' +
                t(
                  "Пока не закрыты все три волны порталов, это путь в один конец. Для возвращения нужен Разрыв. Если отряд погибнет, вся собранная им Эссенция пропадёт.",
                  "This is a one-way trip until all three portal waves are sealed. A Tear is required to return. If the company falls, it loses all Essence gathered on the trip.",
                ) +
                "</strong>"
              : "") +
          btn(
            "darkSpell:enterVeil",
            evCost.free
              ? t("Шагнуть за Пелену (бесплатно)", "Step into the Veil (free)")
              : t("Шагнуть за Пелену", "Step into the Veil"),
            "portal",
            "primary full" + (evCost.free ? " dm-free-btn" : ""),
            !inOwnCity || !hasSurfaceBackup || ess < evCost.essence ? "disabled" : "",
          ) +
          "</section>"
        );
      })() +
      // 3. Teleport to another city
      '<section class="dm-card dm-wide"><div class="dm-card-head"><h3>' +
      icon("castle", 18) +
      t("3. Перемещение в другой город", "3. Teleport to another city") +
      '</h3><span class="dm-cost">' +
      dc.teleportCity.essence +
      " " +
      t("Эсс.", "Ess.") +
      " · +" +
      dc.teleportCity.rep +
      "%</span></div><p>" +
      t(
        "Мгновенная переброска отряда в любое другое ваше поселение этого мира. Выберите город ниже:",
        "Instantly teleports this company to any of your other settlements in this world. Pick a destination below:",
      ) +
      "</p>" +
      (otherCities.length
        ? '<div class="dm-city-grid">' +
          otherCities
            .map((c) => {
              const tr = W.tile(g, c);
              const disabled = !inOwnCity || ess < dc.teleportCity.essence;
              return (
                '<button type="button" class="dm-city-tile" data-act="darkTeleport:' +
                c.id +
                '" ' +
                (disabled ? "disabled" : "") +
                '><img src="assets/terrain-' +
                tr +
                '.webp" alt=""><span><b>' +
                esc(W.siteName(c, lang)) +
                "</b><small>" +
                terrainName(tr) +
                " · " +
                t("ур. ", "Lv. ") +
                W.townLevel(c) +
                " · " +
                c.x +
                ", " +
                c.y +
                "</small></span></button>"
              );
            })
            .join("") +
          "</div>"
        : '<p class="dm-empty">' +
          t("Нет других ваших поселений для перемещения.", "No other settlements to teleport to.") +
          "</p>") +
      "</section>" +
      // 4. City Waygate
      '<section class="dm-card"><div class="dm-card-head"><h3>' +
      icon("portal", 18) +
      t("4. Врата в другой мир", "4. City Waygate") +
      '</h3><span class="dm-cost">' +
      dc.cityWaygate.essence +
      " " +
      t("Эсс.", "Ess.") +
      "</span></div><p>" +
      t(
        "Открывает переход в любой сохранённый или новый мир прямо из города. Совет: соберите все отряды в этот город, чтобы при возвращении в открытый мир все вышли вместе у Врат исхода.",
        "Opens passage to any paused or new world directly from the city. Tip: gather all companies into this city so returning to a visited world lands everyone together at the Waygate.",
      ) +
      "</p>" +
      '<small class="dm-sub-status">' +
      (inOwnCity
        ? allInCity
          ? t("✓ Все отряды в этом городе — высадка в открытый мир будет у Врат.", "✓ All companies gathered here — return jump lands at the Waygate.")
          : t("⚠ Не все отряды в этом городе — при возвращении отряды разбросает случайно.", "⚠ Not all companies are here — returning will scatter companies randomly.")
        : "") +
      "</small>" +
      btn(
        "darkSpell:cityWaygate",
        t("Открыть Врата из города", "Open City Waygate"),
        "portal",
        "primary full",
        !inOwnCity || ess < dc.cityWaygate.essence || W.waygateDestination(g).mode === "none"
          ? "disabled"
          : "",
      ) +
      "</section>" +
      "</div>";
  }

  let epochsBody = "";
  if (vTab === "epochs") {
    const epochNow = W.ensureEpochState(g);
    const eDays = g.epochDays || [0, null, null, null];
    const totalDay = W.worldDayTotal(g);
    const kList = g.kingdoms || [];
    const kTowns = (g.sites || []).filter((s) => s.type === "city" && s.factionId > 0);
    const openTears = W.activeTears(g);
    const veilRem = W.veilTotal(g);
    const shadowRem = W.shadowMonsterTotal(g);
    const surfMon = W.monsterTotal(g);

    // Epoch II: exact Hegemon & Coalition telemetry matching world.mjs checkEpochTransitions
    let topK = null,
      topPop = 0,
      topCities = 0,
      totalAiPop = 0,
      majorRealms = 0,
      aiWars = 0;
    for (const k of kList) {
      const cs = W.factionCities(g, k.id).filter((c) => c.humans > 0);
      const pop = cs.reduce((a, c) => a + c.humans, 0);
      totalAiPop += pop;
      if (pop >= 1500) majorRealms++;
      aiWars += (k.wars || []).filter((w) => w > k.id).length;
      if (pop > topPop || (pop === topPop && topK && k.id < topK.id)) {
        topPop = pop;
        topCities = cs.length;
        topK = k;
      }
    }
    const playerTowns = W.cities(g).filter((c) => c.humans > 0).length;
    const minHegCities = Math.max(5, playerTowns * 2);
    const totalAllTowns = playerTowns + kTowns.length;
    const otherPop = Math.max(0, totalAiPop - topPop);
    const reqPop = Math.max(10000, 100 * (otherPop + 1));
    const hegPct = topK ? Math.min(100, Math.round((100 * topPop) / Math.max(1, reqPop))) : 0;
    const coalIsPlayer = g.coalitionTargetId === 0;
    const coalTarget = g.coalitionTargetId > 0 ? W.kingdomById(g, g.coalitionTargetId) : null;
    const coalActive = coalIsPlayer || !!coalTarget;
    const coalShare = coalIsPlayer
      ? totalAllTowns > 0
        ? Math.round((100 * playerTowns) / totalAllTowns)
        : 0
      : coalTarget && totalAiPop > 0
        ? Math.round((100 * W.factionPop(g, coalTarget.id)) / totalAiPop)
        : 0;
    const coalAllies = coalIsPlayer
      ? kList.filter((k) => W.factionPop(g, k.id) >= 1500).length
      : coalTarget
        ? kList.filter((k) => k.id !== coalTarget.id && W.factionPop(g, k.id) >= 1500).length
        : 0;

    // Epoch III: Hegemon telemetry
    const heg = g.hegemonId ? W.kingdomById(g, g.hegemonId) : null;
    const hegName = heg
      ? W.kingdomTitle(g, heg, lang)
      : g.hegemonName?.[lang] || t("Неизвестная Империя", "Unknown Empire");
    const hegCities = g.hegemonId
      ? W.factionCities(g, g.hegemonId).filter((c) => c.humans > 0).length
      : 0;
    const hegPop = g.hegemonId ? W.factionPop(g, g.hegemonId) : 0;

    const sealedWaves = Math.max(0, Math.min(3, g.closed || 0));
    const closedPrevWaves = (sealedWaves * (sealedWaves + 1)) / 2;
    const waveSize = Math.min(3, sealedWaves + 1);
    const closedInWave =
      g.stage === 2 && !g.finished
        ? Math.max(0, waveSize - W.activeSpawners(g).length)
        : 0;
    const portalClosed = g.finished
      ? 6
      : g.stage === 2
        ? Math.min(6, closedPrevWaves + closedInWave)
        : 0;
    const waveNum = Math.min(3, sealedWaves + 1);
    const invasionLabel =
      g.stage === 2
        ? t("Волна ", "Wave ") +
          waveNum +
          "/3 · " +
          t("Порталы ", "Portals ") +
          portalClosed +
          "/6"
        : t("Подготовка · Порталы ", "Preparation · Portals ") + "0/6";

    const specs = [
      {
        idx: 0,
        roman: "I",
        key: "veil",
        art: "assets/epoch-veil.webp",
        title: t("Эпоха Пелены", "Age of the Veil"),
        sub: t("Вторжение и запечатывание порталов", "Invasion & sealing the portals"),
        desc: t(
          "Пелена расползается по земле с каждым рассветом, порождая стаи чудовищ. Одолейте три волны Стражей и запечатайте порталы, чтобы остановить наступление тьмы.",
          "The Veil spreads across the land with every dawn, spawning packs of monsters. Defeat three waves of Guardians and seal the portals to halt the creeping darkness.",
        ),
        panel: (isCurrent) => {
          const pct = isCurrent ? Math.round((100 * portalClosed) / 6) : 100;
          return (
            '<div class="ep-panels"><div class="ep-panel">' +
            '<div class="ep-panel-head"><b>' +
            t("Прогресс вторжения", "Invasion progress") +
            "</b><span>" +
            (isCurrent
              ? invasionLabel
              : t("Все 3 волны запечатаны ✓", "All 3 waves sealed ✓")) +
            "</span></div>" +
            '<div class="ep-bar"><i style="width:' +
            pct +
            '%"></i></div>' +
            '<div class="ep-mini-stats">' +
            "<span>" + t("Пелена: ", "Veil: ") + "<b>" + veilRem.toLocaleString(lang) + "</b></span>" +
            "<span>" + t("Монстры на поверхности: ", "Surface monsters: ") + "<b>" + surfMon.toLocaleString(lang) + "</b></span>" +
            "</div></div></div>"
          );
        },
      },
      {
        idx: 1,
        roman: "II",
        key: "kingdoms",
        art: "assets/epoch-kingdoms.webp",
        title: t("Эпоха Королевств", "Age of Kingdoms"),
        sub: t("Очистка мира, возвышение держав и противостояние", "Cleansing the land, rising realms & rivalry"),
        desc: t(
          "Рост Пелены остановлен. На землях мира соперничают вольные королевства, а в редких Разрывах открыт путь в Изнанку. Призыв призраков может вызвать Хаос ещё до появления Гегемона.",
          "Veil growth has ceased. Rival kingdoms compete across the land while occasional Tears open the path into the Shadow World. Summoning ghosts can trigger Chaos before a Hegemon rises.",
        ),
        panel: () => {
          const veilDone = veilRem === 0;
          const shadowDone = shadowRem === 0;
          const darkDone = veilDone && shadowDone;
          const popDone = !!topK && topPop >= reqPop && topCities >= minHegCities;
          return (
            '<div class="ep-panels is-3">' +
            // Pillar 1: Cleansing Veil & Shadow World
            '<div class="ep-panel' + (darkDone ? " is-ok" : "") + '">' +
            '<div class="ep-panel-head"><b>' +
            t("1. Очистка от тьмы", "1. Cleansing the Veil") +
            "</b><span>" +
            (darkDone ? t("Выполнено ✓", "Cleared ✓") : t("В процессе", "In progress")) +
            "</span></div>" +
            '<div class="ep-kv"><span>' + t("Пелена на карте", "Veil on map") + "</span><b class=\"" + (veilDone ? "is-ok" : "") + '">' +
            (veilDone ? "0 ✓" : veilRem.toLocaleString(lang)) +
            "</b></div>" +
            '<div class="ep-kv"><span>' + t("Чудовища Изнанки", "Shadow monsters") + '</span><b class="' + (shadowDone ? "is-ok" : "") + '">' +
            (shadowDone ? "0 ✓" : shadowRem.toLocaleString(lang)) +
            "</b></div>" +
            '<div class="ep-kv"><span>' + t("Открытых Разрывов", "Open Tears") + "</span><b>" + openTears.length + "</b></div>" +
            "</div>" +
            // Pillar 2: Hegemon leader progress
            '<div class="ep-panel' + (popDone ? " is-ok" : "") + '">' +
            '<div class="ep-panel-head"><b>' +
            t("2. Возвышение лидера", "2. Rise of a Hegemon") +
            "</b><span>" +
            (topK ? hegPct + "%" : "—") +
            "</span></div>" +
            (topK
              ? '<div class="ep-kv"><span>' + t("Лидер ИИ", "AI leader") + "</span><b>" + esc(W.kingdomTitle(g, topK, lang)) + "</b></div>" +
                '<div class="ep-kv"><span>' + t("Население / порог", "Pop / threshold") + "</span><b>" +
                topPop.toLocaleString(lang) + " / " + reqPop.toLocaleString(lang) +
                "</b></div>" +
                '<div class="ep-bar"><i style="width:' + hegPct + '%"></i></div>' +
                '<div class="ep-kv"><span>' + t("Городов (нужно ≥" + minHegCities + ")", "Towns (need ≥" + minHegCities + ")") + "</span><b>" + topCities + " / " + minHegCities + "</b></div>" +
                '<small class="ep-note">' + t("Гегемону нужно минимум в 2 раза больше городов, чем у вас (и не менее 5).", "A Hegemon needs at least twice as many towns as you (minimum 5).") + "</small>"
              : '<p class="ep-note">' + t("В мире сейчас нет независимых королевств.", "No independent kingdoms exist in this world.") + "</p>") +
            "</div>" +
            // Pillar 3: Rivalry & Coalition
            '<div class="ep-panel' + (coalActive ? " is-coalition" : "") + '">' +
            '<div class="ep-panel-head"><b>' +
            t("3. Противостояние держав", "3. Balance of realms") +
            "</b><span>" +
            (coalActive ? t("Коалиция!", "Coalition!") : t("Королевств: ", "Realms: ") + kList.length) +
            "</span></div>" +
            (coalActive
              ? '<div class="ep-kv"><span>' +
                t("Против лидера", "Target empire") +
                "</span><b>" +
                (coalIsPlayer
                  ? t("Ваша империя (" + coalShare + "% городов)", "Your empire (" + coalShare + "% of towns)")
                  : esc(W.kingdomTitle(g, coalTarget, lang)) + " (" + coalShare + "%)") +
                "</b></div>" +
                '<div class="ep-kv"><span>' + t("Держав в союзе (1500+)", "Allied realms (1500+)") + "</span><b>" + coalAllies + "</b></div>" +
                '<small class="ep-note">' + t("Крупные державы прекратили междоусобицы и сдерживают гегемонию.", "Major realms ceased infighting to resist hegemony.") + "</small>"
              : '<div class="ep-kv"><span>' + t("Крупных держав (1500+)", "Major realms (1500+)") + "</span><b>" + majorRealms + "</b></div>" +
                '<div class="ep-kv"><span>' + t("Городов ИИ на карте", "AI towns on map") + "</span><b>" + kTowns.length + "</b></div>" +
                '<div class="ep-kv"><span>' + t("Активных войн ИИ", "Active AI wars") + "</span><b>" + aiWars + "</b></div>") +
            "</div></div>"
          );
        },
      },
      {
        idx: 2,
        roman: "III",
        key: "empire",
        art: "assets/epoch-empire.webp",
        title: t("Эпоха Империи", "Age of Empire"),
        sub: t("Единый гегемон и вечная война", "One hegemon & eternal war"),
        desc: t(
          "Пелена исчезла, и одна держава возвысилась над остальными. Гегемон не приемлет мира и бросает всю мощь против вашей экспедиции.",
          "The Veil is gone and a single realm towers over all others. The Hegemon refuses all peace and turns its full might against your expedition.",
        ),
        panel: () =>
          '<div class="ep-panels">' +
          '<div class="ep-panel is-empire">' +
          '<div class="ep-panel-head"><b>' +
          t("Владычество Гегемона", "Dominion of the Hegemon") +
          "</b><span>" +
          t("Вечная война", "Eternal war") +
          "</span></div>" +
          '<div class="ep-mini-stats">' +
          "<span>" + t("Гегемон: ", "Hegemon: ") + "<b>" + esc(hegName) + "</b></span>" +
          "<span>" + t("Городов: ", "Towns: ") + "<b>" + hegCities + "</b></span>" +
          "<span>" + t("Население: ", "Population: ") + "<b>" + hegPop.toLocaleString(lang) + "</b></span>" +
          "</div></div>" +
          '<div class="ep-paths-grid">' +
          '<div class="ep-path-card"><b>⚔ ' + t("Открытая война", "Open war") + "</b><small>" +
          t("Сокрушите армии и города Гегемона силой своих отрядов.", "Break the Hegemon’s armies and cities with your companies.") +
          "</small></div>" +
          '<div class="ep-path-card"><b>◈ ' + t("Уйти через Врата", "Cross the Waygate") + "</b><small>" +
          t("Покиньте этот мир и продолжите путь в новых землях.", "Leave this world behind and carry your expedition to new lands.") +
          "</small></div>" +
          '<button type="button" class="ep-path-card is-veil is-clickable" data-act="' +
          (altarUnlocked ? 'veilTab:altar' : 'guide:ghosts') + '"><b>✦ ' +
          t("Армии призраков", "Ghost armies") + "</b><small>" +
          t("Каждый призыв на Алтаре может вызвать Хаос.", "Each summon at the Altar can trigger Chaos.") +
          "</small></button>" +
          "</div></div>",
      },
      {
        idx: 3,
        roman: "IV",
        key: "chaos",
        art: "assets/epoch-chaos.webp",
        title: t("Эпоха Хаоса", "Age of Chaos"),
        sub: t("Возвращение Пелены и обратный отсчёт", "Return of the Veil & countdown to ruin"),
        desc: t(
          "Пелена вновь растёт, Разрывы открываются каждый день, новые королевства больше не возникают, а время мира пошло вспять к нулевому дню гибели. Лишь запечатав три волны порталов, можно спасти этот мир.",
          "The Veil grows once more, Tears open daily, no new kingdoms emerge, and world time runs backward toward collapse at day 0. Only sealing three portal waves can save this world.",
        ),
        panel: (isCurrent) => {
          const pct = isCurrent ? Math.round((100 * portalClosed) / 6) : 100;
          return (
            '<div class="ep-panels"><div class="ep-panel is-chaos">' +
            '<div class="ep-panel-head"><b>' +
            t("Обратный отсчёт спасения", "Salvation countdown") +
            "</b><span>" +
            t("До гибели: ", "Until collapse: ") + g.day + " (" + totalDay + ")" +
            "</span></div>" +
            '<div class="ep-bar"><i style="width:' + pct + '%"></i></div>' +
            '<div class="ep-mini-stats">' +
            "<span>" + t("Порталы спасения: ", "Salvation portals: ") + "<b>" + portalClosed + "/6</b></span>" +
            "<span>" + t("Разрывов: ", "Tears: ") + "<b>" + openTears.length + "</b></span>" +
            "<span>" + t("Пелена: ", "Veil: ") + "<b>" + veilRem.toLocaleString(lang) + "</b></span>" +
            "</div></div></div>"
          );
        },
      },
    ];

    const isUnlocked = (idx) => idx === epochNow || eDays[idx] != null;
    const selectedIdx =
      Number.isInteger(ui?.epochViewIdx) &&
      ui.epochViewIdx >= 0 &&
      ui.epochViewIdx < specs.length &&
      isUnlocked(ui.epochViewIdx)
        ? ui.epochViewIdx
        : epochNow;

    const stepPills = specs
      .map((sp) => {
        const unlocked = isUnlocked(sp.idx);
        const isCurrent = sp.idx === epochNow;
        const isSelected = sp.idx === selectedIdx;
        const cls =
          "ep-step" +
          (isCurrent ? " is-current" : unlocked ? " is-done" : " is-sealed") +
          (isSelected ? " is-selected" : "");
        if (!unlocked) {
          return (
            '<button type="button" class="' + cls + '" disabled>' +
            '<span class="ep-num">' + sp.roman + "</span><b>" +
            t("Скрытая эпоха", "Hidden epoch") +
            "</b></button>"
          );
        }
        return (
          '<button type="button" class="' + cls + '" data-act="epochSelect:' + sp.idx + '" aria-selected="' + isSelected + '">' +
          '<span class="ep-num">' + sp.roman + "</span><span><b>" + sp.title + "</b>" +
          (isCurrent ? "<small>" + t("Текущая", "Current") + "</small>" : eDays[sp.idx] != null ? "<small>" + t("день ", "day ") + eDays[sp.idx] + "</small>" : "") +
          "</span></button>"
        );
      })
      .join('<i class="ep-arrow" aria-hidden="true">→</i>');

    const sp = specs[selectedIdx];
    const isCurrent = sp.idx === epochNow;
    const started = eDays[sp.idx];
    const badge = isCurrent
      ? '<span class="ep-badge active">' + t("Текущая эпоха", "Current epoch") + "</span>"
      : '<span class="ep-badge done">' +
        t("Пройдена", "Reached") +
        (started != null ? " · " + t("день ", "day ") + started : "") +
        "</span>";

    const heroCard =
      '<article class="epoch-hero ep-' + sp.key + (isCurrent ? " is-active" : " is-done") + '">' +
      '<div class="epoch-hero-banner" style="--ep-art:url(\'' + sp.art + '\')">' +
      '<div class="epoch-hero-scrim" aria-hidden="true"></div>' +
      '<div class="epoch-hero-title">' +
      '<span class="ep-roman">' + sp.roman + "</span>" +
      "<div><h3>" + sp.title + "</h3><small>" + sp.sub + "</small></div>" +
      badge +
      "</div>" +
      '<p class="epoch-hero-desc">' + sp.desc + "</p>" +
      "</div>" +
      '<div class="epoch-hero-body">' +
      sp.panel(isCurrent) +
      "</div></article>";

    epochsBody =
      '<section class="epochs-view">' +
      '<div class="ep-head"><div><h2>' +
      t("Эпохи мира #", "Epochs of World #") +
      W.worldNumber(g) +
      "</h2><p>" +
      t(
        "Выберите открытую эпоху на шкале ниже. Будущие эпохи остаются скрытыми, пока мир сам не шагнёт в них.",
        "Select any unlocked epoch on the timeline below. Future epochs stay veiled until the world crosses into them.",
      ) +
      '</p></div><div class="ep-head-right">' +
      (g.allWorldsDestroyed
        ? btn("openChronicle", t("Летопись 8 миров", "8-World Chronicle"), "book", "tiny-btn")
        : "") +
      '<span class="ep-world-day">' +
      (epochNow === 3
        ? t("День ", "Day ") + g.day + " (" + totalDay + ")"
        : t("День мира: ", "World day: ") + g.day) +
      "</span></div></div>" +
      '<div class="ep-track" role="tablist">' +
      stepPills +
      "</div>" +
      heroCard +
      "</section>";
  }

  return (
    '<main class="veil-backdrop"><section class="veil-window' +
    (vTab === "epochs" ? " is-epochs" : "") +
    '" role="dialog" aria-label="' +
    t("Пелена", "The Veil") +
    '"><header class="veil-window-head tab-' +
    vTab +
    '">' +
    '<div class="veil-tabs" role="tablist">' +
    '<button type="button" class="veil-tab" data-act="veilTab:invasion" aria-selected="' +
    (vTab === "invasion") +
    '">' +
    icon("portal", 17) +
    t("Вторжение", "Invasion") +
    "</button>" +
    (magicUnlocked
      ? '<button type="button" class="veil-tab veil-tab-magic" data-act="veilTab:magic" aria-selected="' +
        (vTab === "magic") +
        '">' +
        icon("spark", 17) +
        t("Колдовство Пелены", "Veil Sorcery") +
        "</button>"
      : "") +
    (altarUnlocked ? '<button type="button" class="veil-tab veil-tab-altar" data-act="veilTab:altar" aria-selected="' +
      (vTab === "altar") + '">' + icon("skull", 17) + t("Алтарь", "Altar") + "</button>" : "") +
    '<button type="button" class="veil-tab veil-tab-epochs" data-act="veilTab:epochs" aria-selected="' +
    (vTab === "epochs") +
    '">' +
    icon("compass", 17) +
    t("Эпохи", "Epochs") +
    "</button>" +
    '</div><div class="veil-head-right">' +
    (magicUnlocked
      ? '<span class="veil-res-pill" title="' +
        esc(t("Тёмная Эссенция", "Dark Essence")) +
        '">' +
        icon("spark", 14) +
        ess.toLocaleString(lang) +
        '</span><span class="veil-res-pill souls" title="' +
        esc(t("Души", "Souls")) +
        '">' +
        icon("skull", 14) +
        souls.toLocaleString(lang) +
        "</span>"
      : "") +
    ib("nav:map", t("Закрыть", "Close"), "cross") +
    '</div></header><div class="veil-window-body">' +
    (vTab === "altar" ? altarView(g, ui) : vTab === "magic"
      ? magicBody
      : vTab === "epochs"
        ? epochsBody
        : invasionBody) +
    "</div></section></main>"
  );
}

function worldReputationBanner(g, compact = false) {
  const rep = g.reputation || 0;
  const pos = Math.max(0, Math.min(100, ((rep + 100) / 300) * 100));
  const tone =
    rep <= -100
      ? "sanctity-max"
      : rep < 0
        ? "sanctity"
        : rep >= 200
          ? "crusade"
          : rep >= 100
            ? "hostile"
            : "neutral";
  const statusText =
    rep <= -100
      ? t(
          "Полная Святость (" + -rep + "%) · Святая кузня открыта · королевства не строят в 5 кл.",
          "Full Sanctity (" + -rep + "%) · Holy Forge unlocked · kingdoms keep a 5-tile buffer",
        )
      : rep < 0
        ? t(
            "Святость (" + -rep + "%) · Святая кузня открыта · цель паломничества 100%",
            "Sanctity (" + -rep + "%) · Holy Forge unlocked · pilgrimage goal 100%",
          )
        : rep >= 200
          ? t(
              "Стадия 2 · Блокада (+" +
                rep +
                "%): дары заблокированы — убивайте монстров (−1% за 100 силы, до снятия блокады нужно " +
                ((rep - 199) * 100).toLocaleString(lang) +
                ")",
              "Stage 2 · Blockade (+" +
                rep +
                "%): gifts blocked — slay monsters (−1% per 100 str, need " +
                ((rep - 199) * 100).toLocaleString(lang) +
                " to lift blockade)",
            )
          : rep >= 100
            ? t(
                "Стадия 1 · Война всех (+" + rep + "%): Солидарность отключена · дары и охота на монстров (−1%/100) · +200% блокада",
                "Stage 1 · Total war (+" + rep + "%): Solidarity off · gifts & monster slaying (−1%/100) · +200% blockade",
              )
            : t(
                "Недоверие королевств: +" + rep + "% (+100% война всех, +200% блокада даров · монстры −1% за 100 силы)",
                "Kingdom distrust: +" + rep + "% (+100% war with all, +200% gift blockade · monsters −1% per 100 str)",
              );
  if (compact) {
    return (
      '<div class="rep-compact rep-' +
      tone +
      '"><div class="rep-compact-left"><span class="rep-badge">' +
      (rep > 0 ? "+" + rep : rep) +
      "%</span><span><b>" +
      t("Отношение королевств", "Kingdom standing") +
      "</b><small>" +
      statusText +
      "</small></span></div>" +
      btn("openKingdoms", t("Королевства", "Kingdoms"), "flagpost", "soft") +
      "</div>"
    );
  }
  const maxPop = W.maxKingdomPop(g);
  const minVoicePop = maxPop > 0 ? Math.ceil(maxPop / 100) : 0;
  const magicUnlocked = !!(g.magicUnlocked || (g.darkEssence || 0) > 0 || (g.souls || 0) > 0);
  return (
    '<section class="rep-panel rep-' +
    tone +
    '">' +
    '<div class="rep-top"><div><b>' +
    t("Отношение королевств мира", "World kingdom standing") +
    "</b><small>" +
    statusText +
    '</small></div><div class="rep-top-right">' +
    '<span class="rep-meta-chip">' +
    icon("coins", 15) +
    "<b>" +
    (g.gold || 0).toLocaleString(lang) +
    "</b></span>" +
    (minVoicePop > 0
      ? '<span class="rep-meta-chip" title="' +
        esc(
          t(
            "Минимальное население королевства для влияния дара на мировое недоверие (1% голоса)",
            "Minimum kingdom population for a gift to affect world distrust (1% voice)",
          ),
        ) +
        '">' +
        t("Голос ≥1%: от ", "Voice ≥1%: ≥") +
        "<b>" +
        minVoicePop.toLocaleString(lang) +
        "</b> " +
        t("жит.", "pop") +
        "</span>"
      : "") +
    (magicUnlocked
      ? '<span class="rep-meta-chip">' +
        icon("spark", 14) +
        "<b>" +
        (g.darkEssence || 0).toLocaleString(lang) +
        "</b></span>"
      : "") +
    '<span class="rep-badge">' +
    (rep > 0 ? "+" + rep : rep) +
    "%</span></div></div>" +
    '<div class="rep-track" aria-hidden="true">' +
    '<span class="rep-zone z-green" style="width:33.33%"></span>' +
    '<span class="rep-zone z-purple" style="width:33.33%"></span>' +
    '<span class="rep-zone z-crimson" style="width:33.34%"></span>' +
    '<i class="rep-tick" style="left:33.33%"></i>' +
    '<i class="rep-tick" style="left:66.67%"></i>' +
    '<span class="rep-pin" style="left:' +
    pos.toFixed(2) +
    '%"></span></div>' +
    '<div class="rep-scale"><span>−100% ' +
    t("Святость", "Sanctity") +
    "</span><span>0%</span><span>+100% " +
    t("Война", "War") +
    "</span><span>+200% " +
    t("Блокада", "Blockade") +
    "</span></div></section>"
  );
}

function pilgrimageSection(g) {
  const p = W.party(g);
  const ess = g.darkEssence || 0;
  const tops = W.topPilgrimageCapitals(g);
  const cost = W.DARK_COSTS.pilgrimage;
  const herePilg = W.pilgrimageCapitalAt(g, p);
  const rows = tops.length
    ? '<div class="k-table-wrap"><table class="k-table pilg-table"><thead><tr>' +
      "<th>#</th>" +
      '<th class="col-name">' +
      t("Королевство", "Kingdom") +
      "</th>" +
      "<th>" +
      t("Столица", "Capital") +
      "</th>" +
      '<th class="num">' +
      t("Население", "Pop") +
      "</th>" +
      "<th>" +
      t("Отношения", "Relation") +
      "</th>" +
      "<th>" +
      t("Действия", "Actions") +
      "</th></tr></thead><tbody>" +
      tops
        .map((e, i) => {
          const atHere = herePilg && herePilg.capital.id === e.capital.id;
          const storeIsFull = I.storeFull(g);
          const canOffer = atHere && ess >= cost.essence && !storeIsFull;
          return (
            "<tr><td><b>#" +
            (i + 1) +
            '</b></td><td class="col-name"><button type="button" class="k-name-btn" data-act="inspectKingdom:' +
            e.kingdom.id +
            '">' +
            W.flagSvg(e.kingdom, 24) +
            "<b>" +
            esc(W.kingdomTitle(g, e.kingdom, lang)) +
            "</b></button></td><td>" +
            esc(W.siteName(e.capital, lang)) +
            " <small>(" +
            e.capital.x +
            ", " +
            e.capital.y +
            ')</small></td><td class="num">' +
            e.pop.toLocaleString(lang) +
            "</td><td>" +
            (e.atWar
              ? '<span class="k-status war">' + t("⚔ Война", "⚔ War") + "</span>"
              : '<span class="k-status peace">' + t("Мир", "Peace") + "</span>") +
            '</td><td class="pilg-acts">' +
            btn("gotoCity:" + e.capital.id, t("На карте", "On map"), "pin", "tiny-btn") +
            (atHere
              ? btn(
                  "doPilgrimage",
                  storeIsFull
                    ? t("Хранилище полно (400)", "Storage full (400)")
                    : t("Освятить (", "Consecrate (") + cost.essence + ")",
                  "star",
                  "tiny-btn primary",
                  canOffer ? "" : "disabled",
                )
              : "") +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table></div>"
    : '<p class="dm-empty">' +
      t(
        "В этом мире ещё нет возродившихся королевств. Столицы для паломничества появятся после закрытия 3 волн Пелены и развития свободных поселений.",
        "No kingdoms have emerged in this world yet. Pilgrimage capitals appear once 3 Veil waves are sealed and kingdoms grow.",
      ) +
      "</p>";

  return (
    '<section class="panel pilg-panel">' +
    '<div class="veil-stage-head"><h3>' +
    t("Паломничество · Освящение Пелены", "Pilgrimage · Consecrate the Veil") +
    '</h3><span class="veil-pill ready">' +
    cost.essence +
    " " +
    t("Эссенции → Священная Т6 · Реп. ", "Essence → Sacred T6 · Rep ") +
    cost.rep +
    "%</span></div>" +
    '<p class="veil-desc">' +
    t(
      "Приведите любой отряд в столицу одного из 3 крупнейших королевств (в мире с вами) и освятите Тёмную Эссенцию: получите Священную вещь 6-го тира на склад, −25% к мировому недоверию (в сторону Святости) и +30% личной репутации у принимающего королевства.",
      "Bring any company to the capital of one of the 3 largest kingdoms (at peace with you) and consecrate Dark Essence: receive a Sacred Tier 6 item in Storage, −25% world reputation toward Sanctity, and +30% personal standing with the host realm.",
    ) +
    "</p>" +
    rows +
    "</section>"
  );
}

export function kingdomsView(g, ui) {
  const list = [...(g.kingdoms || [])];
  const magicUnlocked = !!(g.magicUnlocked || (g.darkEssence || 0) > 0 || (g.souls || 0) > 0);
  const tab =
    ui.kingdomTab === "map" ||
    ui.kingdomTab === "orders" ||
    (ui.kingdomTab === "pilgrimage" && magicUnlocked)
      ? ui.kingdomTab
      : "list";
  const stats = new Map(list.map(k => [k.id, {
    towns: 0, pop: 0, armyPow: 0, armyCnt: 0, seenCapital: null,
  }]));
  let cityCount = 0, totalArmyCount = 0, totalArmyPower = 0, maxPop = 0;
  for (const c of g.sites || []) {
    if (c.type !== "city" || !(c.factionId > 0)) continue;
    cityCount++;
    const st = stats.get(c.factionId);
    if (!st) continue;
    st.towns++;
    st.pop += c.humans || 0;
    if (g.seen[W.idx(c.x, c.y, g)] && (!st.seenCapital || c.humans > st.seenCapital.humans))
      st.seenCapital = c;
  }
  for (const st of stats.values()) if (st.pop > maxPop) maxPop = st.pop;
  for (const a of g.armies || []) {
    if (a.level > 0) {
      totalArmyCount++;
      totalArmyPower += a.level;
    }
    const st = stats.get(a.factionId);
    if (st) {
      st.armyCnt++;
      st.armyPow += Math.max(0, a.level);
    }
  }
  const playerWars = list.filter((k) => W.isAtWar(g, k.id, 0)).length;

  if (!g.finished && !list.length) {
    return (
      '<main class="page kingdoms-page"><div class="veil-hero"><h2>' +
      t("Эпоха Королевств", "Age of Kingdoms") +
      "</h2><p>" +
      t(
        "Свободные поселения и возрождающиеся королевства начнут появляться на карте после закрытия всех 3 волн Пелены в этом мире.",
        "Free settlements and rising kingdoms will begin emerging across the map once all 3 Veil waves are sealed in this world.",
      ) +
      "</p></div></main>"
    );
  }

  const rep = g.reputation || 0;
  const sortKey = [
    "name",
    "towns",
    "pop",
    "army",
    "favor",
    "world",
    "armyBoost",
    "cost",
  ].includes(ui.kingdomSort)
    ? ui.kingdomSort
    : "pop";
  const sortDir = ui.kingdomDir === "asc" ? 1 : -1;
  const filter = ["all", "war", "world", "needRep", "debt"].includes(ui.kingdomFilter)
    ? ui.kingdomFilter
    : "all";

  const entries =
    tab !== "list"
      ? []
      : list.map((k) => {
          const st = stats.get(k.id);
          const warPlayer = W.isAtWar(g, k.id, 0);
          const hegemon = W.isHegemon(g, k.id);
          const terms = W.bribeTerms(g, k, maxPop);
          const favor = k.favor || 0;
          const worldEff =
            rep > 0
              ? terms.relief
              : favor >= 0 && !hegemon
                ? terms.voice
                : 0;
          const title = W.kingdomTitle(g, k, lang, st.pop);
          return { k, st, warPlayer, hegemon, terms, favor, worldEff, title };
        });

  const hasDebt = entries.some((e) => e.favor < 0 && !e.hegemon);
  const filtered = entries.filter((e) => {
    if (filter === "war") return e.warPlayer;
    if (filter === "world") return e.worldEff > 0 && !e.hegemon && e.terms.allowed;
    if (filter === "needRep") return e.terms.gain > 0 && !e.hegemon;
    if (filter === "debt") return e.favor < 0 && !e.hegemon;
    return true;
  });

  filtered.sort((a, b) => {
    if (sortKey === "pop" && sortDir === -1 && filter === "all") {
      const wa = a.warPlayer ? 1 : 0;
      const wb = b.warPlayer ? 1 : 0;
      if (wb !== wa) return wb - wa;
    }
    let cmp = 0;
    if (sortKey === "name") cmp = a.title.localeCompare(b.title, lang);
    else if (sortKey === "towns") cmp = a.st.towns - b.st.towns;
    else if (sortKey === "pop") cmp = a.st.pop - b.st.pop;
    else if (sortKey === "army") cmp = a.st.armyPow - b.st.armyPow;
    else if (sortKey === "favor") cmp = a.favor - b.favor;
    else if (sortKey === "world") cmp = a.worldEff - b.worldEff || b.terms.cost - a.terms.cost;
    else if (sortKey === "armyBoost") cmp = a.terms.armyBoost - b.terms.armyBoost;
    else if (sortKey === "cost") cmp = a.terms.cost - b.terms.cost;
    return cmp * sortDir || b.st.pop - a.st.pop || a.k.id - b.k.id;
  });

  const thSort = (key, label, cls = "num") => {
    const active = sortKey === key;
    const arrow = active ? (sortDir === -1 ? " ▼" : " ▲") : "";
    return (
      '<th class="' +
      cls +
      '"><button type="button" class="k-sort' +
      (active ? " on" : "") +
      '" data-act="kingdomSort:' +
      key +
      '">' +
      label +
      arrow +
      "</button></th>"
    );
  };

  const bulkPeace = playerWars > 1 ? W.bulkPeaceSummary(g) : null;
  const bulkPeaceBtn =
    bulkPeace
      ? btn(
          "askPeaceAll",
          t("Предложить мир всем согласным", "Offer peace to all willing") +
            " (" +
            bulkPeace.affordable.length +
            (bulkPeace.totalCost ? " · " + bulkPeace.totalCost + t(" з.", " g") : "") +
            ")",
          "flag",
          "tiny-btn bulk-peace-btn",
          bulkPeace.affordable.length === 0
            ? 'disabled title="' +
              esc(
                (g.reputation || 0) >= 100
                  ? t("Недоверие мира ≥ 100% — королевства отвергнут мир", "World distrust ≥ 100% — realms will refuse peace")
                  : t("Нет согласных держав (граница ≤ 5 кл., Гегемон или не хватает золота)", "No realms willing (5-tile border, Hegemon, or not enough gold)"),
              ) +
              '"'
            : "",
        )
      : "";

  const filterBar =
    tab === "list" && list.length
      ? '<div class="bribe-filters k-filters">' +
        btn("kingdomFilter:all", t("Все", "All") + " (" + list.length + ")", "", "tiny-btn " + (filter === "all" ? "on" : "")) +
        (playerWars
          ? btn("kingdomFilter:war", t("В войне", "At war") + " (" + playerWars + ")", "", "tiny-btn " + (filter === "war" ? "on" : ""))
          : "") +
        bulkPeaceBtn +
        btn("kingdomFilter:world", t("Влияют на мир", "World impact"), "", "tiny-btn " + (filter === "world" ? "on" : "")) +
        btn("kingdomFilter:needRep", t("Реп. < 100%", "Standing < 100%"), "", "tiny-btn " + (filter === "needRep" ? "on" : "")) +
        (hasDebt
          ? btn("kingdomFilter:debt", t("С долгом", "With debt"), "", "tiny-btn " + (filter === "debt" ? "on" : ""))
          : "") +
        '<span class="k-filter-hint">' +
        t("Нажмите на название державы для досье, войны и городов", "Click a realm name for dossier, war & towns") +
        "</span></div>"
      : "";

  const rows =
    tab !== "list"
      ? ""
      : list.length
        ? filterBar +
          '<div class="k-table-wrap"><table class="k-table realms-table"><thead><tr>' +
          thSort("name", t("Королевство", "Kingdom"), "col-name") +
          thSort("towns", t("Гор.", "Towns")) +
          thSort("pop", t("Жители", "Pop")) +
          thSort("army", t("Армия", "Army")) +
          '<th class="col-status">' +
          t("Статус", "Status") +
          "</th>" +
          thSort("favor", t("Реп.", "Standing")) +
          thSort("world", rep > 0 ? t("Мир", "World") : t("Голос", "Voice")) +
          thSort("armyBoost", t("+Арм.", "+Army")) +
          thSort("cost", t("Цена", "Cost")) +
          '<th class="col-act">' +
          t("Дар", "Gift") +
          "</th>" +
          "</tr></thead><tbody>" +
          (filtered.length
            ? filtered
                .map(({ k, st, warPlayer, hegemon, terms, favor, worldEff, title }) => {
                  const { towns, pop, armyPow, armyCnt } = st;
                  const otherWars = (k.wars || [])
                    .filter((id) => id > 0)
                    .map((id) => W.kingdomById(g, id)?.name?.[lang])
                    .filter(Boolean);
                  const favTxt = (favor > 0 ? "+" : "") + favor + "%";
                  const favCls = favor < 0 ? "kd-war-txt" : favor >= 100 ? "bribe-pos" : "";
                  const worldCell = hegemon
                    ? '<span class="bribe-zero">—</span>'
                    : favor < 0
                      ? '<span class="bribe-zero" title="' +
                        esc(t("Погашение долга не снижает недоверие мира", "Repaying debt does not reduce world distrust")) +
                        '">0%</span>'
                      : worldEff > 0
                        ? '<b class="bribe-pos">' + (rep > 0 ? "−" : "") + worldEff + "%</b>"
                        : '<span class="bribe-zero">0%</span>';
                  const boostTxt = hegemon
                    ? "—"
                    : terms.armyBoost > 0
                      ? "+" + terms.armyBoost + (terms.econGold > 0 ? " +⚙" : "")
                      : terms.econGold > 0
                        ? "⚙"
                        : "—";
                  const costTxt = hegemon || !terms.cost ? "—" : terms.cost.toLocaleString(lang);
                  const econPart =
                    terms.econGold > 0
                      ? " · " +
                        t("в экономику ", "to economy ") +
                        terms.econGold.toLocaleString(lang) +
                        t(" з.", " g")
                      : "";
                  const giftTip = hegemon
                    ? t("Гегемон не принимает даров", "Hegemon refuses gifts")
                    : terms.blockaded
                      ? t("При недоверии от 200% дары заблокированы — снизьте недоверие, убивая монстров", "At 200%+ distrust gifts are blocked — slay monsters to lower distrust")
                      : terms.giftedToday
                        ? t("Сегодня это королевство уже получило дар (лимит 1 в день)", "Already gifted today (limit 1 per day)")
                        : terms.fundingOnly
                          ? t("Помощь королевству: ", "Aid to kingdom: ") +
                            (terms.armyBoost ? t("армия +", "army +") + terms.armyBoost + " (≤50% " + t("жит.", "pop") + ")" : "") +
                            econPart
                          : t("Дар королевству: ", "Gift to realm: ") +
                            (terms.gain ? "+" + terms.gain + "% " + t("реп.", "standing") : "") +
                            (terms.relief > 0 ? " · " + t("мир −", "world −") + terms.relief + "%" : "") +
                            (terms.alliedBonus > 0 ? " (" + t("вкл. разовый бонус за 100%: −", "incl. one-time 100% bonus: −") + terms.alliedBonus + "%)" : "") +
                            (terms.armyBoost ? " · " + t("армия +", "army +") + terms.armyBoost : "") +
                            econPart;
                  const actCell = hegemon
                    ? '<span class="k-hegemon-lock">👑 ' + t("Гегемон", "Hegemon") + "</span>"
                    : terms.blockaded
                      ? '<span class="bribe-zero" title="' + esc(giftTip) + '">⛔ ' + t("Блокада", "Blocked") + "</span>"
                      : terms.giftedToday
                        ? '<span class="bribe-zero" title="' + esc(giftTip) + '">' + t("Сегодня ✓", "Today ✓") + "</span>"
                        : !terms.allowed
                          ? '<span class="bribe-zero">—</span>'
                          : btn(
                            "bribeRep:" + k.id,
                            terms.fundingOnly
                              ? terms.armyBoost > 0
                                ? t("Помощь", "Aid")
                                : t("Развить", "Invest")
                              : favor < 0
                                ? t("Долг", "Repay")
                                : t("Дар", "Gift"),
                            "coins",
                            terms.fundingOnly ? "soft bribe-go" : "primary bribe-go",
                            (g.gold < terms.cost ? "disabled " : "") + 'title="' + esc(giftTip) + '"',
                          );
                  return (
                    '<tr class="' +
                    (warPlayer ? "at-war" : "") +
                    '">' +
                    '<td class="col-name"><button type="button" class="k-name-btn" data-act="inspectKingdom:' +
                    k.id +
                    '" title="' +
                    esc(t("Открыть досье королевства", "Open kingdom dossier")) +
                    '">' +
                    W.flagSvg(k, 30) +
                    "<span><b>" +
                    esc(title) +
                    "</b>" +
                    (hegemon ? '<em class="hegemon-badge">👑 ' + t("Гегемон", "Hegemon") + "</em>" : "") +
                    (otherWars.length
                      ? '<small class="k-other-wars">' +
                        t("Воюет с: ", "At war with: ") +
                        esc(otherWars.join(", ")) +
                        "</small>"
                      : "") +
                    "</span></button></td>" +
                    '<td class="num">' +
                    towns +
                    "</td>" +
                    '<td class="num">' +
                    pop.toLocaleString(lang) +
                    "</td>" +
                    '<td class="num">' +
                    armyPow.toLocaleString(lang) +
                    (armyCnt ? '<small class="k-sub-cnt"> (' + armyCnt + ")</small>" : "") +
                    "</td>" +
                    '<td class="col-status"><span class="k-status ' +
                    (warPlayer ? "war" : otherWars.length ? "busy" : "peace") +
                    '">' +
                    (warPlayer
                      ? t("⚔ Война", "⚔ War")
                      : otherWars.length
                        ? t("Воюет", "Busy")
                        : t("Мир", "Peace")) +
                    "</span></td>" +
                    '<td class="num ' +
                    favCls +
                    '">' +
                    favTxt +
                    "</td>" +
                    '<td class="num">' +
                    worldCell +
                    "</td>" +
                    '<td class="num">' +
                    boostTxt +
                    "</td>" +
                    '<td class="num"><b>' +
                    costTxt +
                    "</b></td>" +
                    '<td class="col-act">' +
                    actCell +
                    "</td></tr>"
                  );
                })
                .join("")
            : '<tr><td colspan="10" class="bribe-empty">' +
              t("Нет королевств по выбранному фильтру.", "No kingdoms match this filter.") +
              "</td></tr>") +
          "</tbody></table></div>"
        : '<p class="counsel">' +
          (g.epoch === 3
            ? t(
                "В Эпоху Хаоса новые королевства не возникают. Последние державы человечества в этом мире пали.",
                "In the Age of Chaos no new kingdoms emerge. The last human realms of this world have fallen.",
              )
            : t(
                "В этом мире сейчас нет независимых королевств. В Эпоху Королевств они могут возникать на свободных богатых равнинах (1,6–2,0) вдали от поселений.",
                "There are currently no independent kingdoms in this world. During the Age of Kingdoms, they may emerge on open rich plains (1.6–2.0) far from settlements.",
              )) +
          "</p>";

  const isBlockade = rep >= 200;
  const isPlayerCoalition = g.coalitionTargetId === 0;
  return (
    '<main class="page kingdoms-page' +
    (tab === "map" ? " polmap-mode" : "") +
    '">' +
    '<div class="kingdoms-head' +
    (isBlockade || isPlayerCoalition ? " is-crusade" : "") +
    '"><h2>' +
    t("Королевства мира #", "Kingdoms of World #") +
    W.worldNumber(g) +
    (isBlockade
      ? ' <span class="k-crusade-badge">' + t("⛔ Блокада дипломатии (+" + rep + "%)", "⛔ Diplomatic blockade (+" + rep + "%)") + "</span>"
      : "") +
    (isPlayerCoalition
      ? ' <span class="k-crusade-badge">' + t("⚔ Коалиция против вас", "⚔ Coalition against you") + "</span>"
      : "") +
    '</h2><div class="kingdoms-summary">' +
    "<span>" + t("Королевств: ", "Realms: ") + "<b>" + list.length + "</b></span>" +
    "<span>" + t("Городов: ", "Towns: ") + "<b>" + cityCount + "</b></span>" +
    "<span>" +
      t("Армий в поле: ", "Armies: ") +
      "<b>" +
      totalArmyCount +
      "</b>" +
      (totalArmyCount
        ? " <small>(" +
          t("сила ", "str ") +
          totalArmyPower.toLocaleString(lang) +
          ")</small>"
        : "") +
      "</span>" +
    '<span class="' + (playerWars ? "war-count" : "") + '">' + t("Войн с нами: ", "Wars with us: ") + "<b>" + playerWars + "</b></span>" +
    '</div><div class="kingdoms-tabs">' +
    btn(
      "kingdomTab:list",
      t("Список королевств", "Kingdoms list"),
      "flagpost",
      tab === "list" ? "primary" : "soft",
    ) +
    btn(
      "kingdomTab:map",
      t("Политическая карта", "Political map"),
      "map",
      tab === "map" ? "primary" : "soft",
    ) +
    btn("kingdomTab:orders", t("Приказы", "Orders"), "swords", tab === "orders" ? "primary" : "soft") +
    (magicUnlocked
      ? btn(
          "kingdomTab:pilgrimage",
          t("Паломничество", "Pilgrimage"),
          "star",
          tab === "pilgrimage" ? "primary" : "soft",
        )
      : "") +
    "</div></div>" +
    (tab !== "map" && (list.length > 0 || rep !== 0) ? worldReputationBanner(g, false) : "") +
    (tab === "orders"
      ? ordersView(g, ui)
      : tab === "pilgrimage"
        ? pilgrimageSection(g)
        : tab === "map"
          ? '<section class="polmap-wrap"><div class="polmap-tools">' +
            btn("polZoom:in", "+", "", "soft") +
            btn("polZoom:out", "−", "", "soft") +
            btn("polZoom:seen", t("Разведанное", "Explored"), "focus", "soft") +
            btn("polZoom:all", t("Весь мир", "Whole world"), "compass", "soft") +
            '</div><canvas id="political-map" aria-label="' +
            t("Политическая карта королевств", "Political map of kingdoms") +
            '"></canvas><canvas class="political-fronts" aria-hidden="true"></canvas><div class="polmap-legend"><span><i style="background:#efc76c"></i>' +
            t("Ваше королевство", "Your realm") +
            '</span><span><i style="background:#ff5b77"></i>' +
            t("Штриховка — фронт · +1…3 — клеток до конфликта", "Hatching marks fronts · +1…3 tiles to conflict") +
            "</span><small>" +
            t("Колесо — масштаб · Перетаскивание — обзор · Клик по державе — к столице", "Scroll to zoom · Drag to pan · Click a realm to jump to its capital") +
            "</small></div></section>"
          : '<section class="kingdoms-list">' + rows + "</section>") +
    "</main>"
  );
}
function ordersView(g, ui) {
  const rewardFirst = ui.orderSort === "reward";
  const orders = W.monsterOrders(g).sort((a,b) => rewardFirst ? b.reward - a.reward || a.range - b.range : a.range - b.range || b.reward - a.reward);
  return `<section class="kingdoms-list"><p>${t("Уничтожьте монстра в пределах 8 клеток от города. Награда и репутация начисляются автоматически. Приказы меняются при движении монстров.",
    "Kill a monster within 8 tiles of a town to earn gold and standing automatically. Orders change as monsters move.")}</p>
    ${orders.length ? `<div class="k-table-wrap"><table class="k-table order-table"><thead><tr>
    <th>${t("Цель", "Target")}</th><th>${t("Королевство и город", "Kingdom and town")}</th>
    <th>${btn("orderSort:range", t("Расстояние", "Distance") + (rewardFirst ? "" : " ↑"), "", "soft")}</th>
    <th>${btn("orderSort:reward", t("Награда", "Reward") + (rewardFirst ? " ↓" : ""), "coins", "soft")}</th></tr></thead>
    <tbody>${orders.map(({enemy:e, kingdom:k, city:c, range, reward}) => `<tr>
    <td>${btn("gotoTarget:" + e.id, t("Монстр · сила ", "Monster · strength ") + e.level + " (" + e.x + ", " + e.y + ")", "swords", "soft")}</td>
    <td>${btn("gotoCity:" + c.id, W.flagSvg(k,22) + esc(k.name[lang]) + " · " + esc(W.siteName(c,lang)), "", "soft realm-link")}</td>
    <td class="num">${range}</td><td class="num"><b>${reward}</b></td></tr>`).join("")}</tbody></table></div>` :
    '<p class="panel">' + t("Сейчас городам не угрожают монстры.", "No monsters currently threaten any town.") + '</p>'}</section>`;
}

export function bulkPeaceDialog(g) {
  const sum = W.bulkPeaceSummary(g);
  const reasonLabel = (ev) => {
    if (ev.reason === "hegemon") return t("Гегемон (вечная война)", "Hegemon (eternal war)");
    if (ev.reason === "reputation") return t("Недоверие мира ≥ 100%", "World distrust ≥ 100%");
    if (ev.reason === "border") return t("Граница ≤ 5 кл. (", "Border ≤ 5 tiles (") + ev.minDist + ")";
    if (ev.reason === "gold") return t("Не хватает золота (", "Not enough gold (") + ev.cost + t(" з.)", " g)");
    return "";
  };
  const acceptItems = sum.affordable
    .map(
      (ev) =>
        `<span class="bp-pill is-ok">${W.flagSvg(ev.k, 16)}<b>${esc(W.kingdomTitle(g, ev.k, lang))}</b>${ev.cost ? `<small>${ev.cost}${t(" з.", " g")}</small>` : ""}</span>`,
    )
    .join("");
  const allRefused = [...sum.refused, ...sum.tooExpensive];
  const refuseItems = allRefused
    .map(
      (ev) =>
        `<span class="bp-pill is-no">${W.flagSvg(ev.k, 16)}<b>${esc(W.kingdomTitle(g, ev.k, lang))}</b><small>${esc(reasonLabel(ev))}</small></span>`,
    )
    .join("");
  return `<div class="bp-modal">
    <div class="bp-summary">
      <div><small>${t("Активных войн", "Active wars")}</small><b>${sum.warCount}</b></div>
      <div><small>${t("Примут мир", "Will accept")}</small><b class="is-ok">${sum.affordable.length}</b></div>
      <div><small>${t("Откажут / недоступно", "Refuse / unavailable")}</small><b>${allRefused.length}</b></div>
      <div><small>${t("Итого золота", "Total gold")}</small><b>${sum.totalCost ? sum.totalCost.toLocaleString(lang) + t(" з.", " g") : t("Бесплатно", "Free")}</b></div>
    </div>
    ${
      sum.affordable.length
        ? `<div class="bp-section"><h4>${t("Заключат мир", "Will make peace")} (${sum.affordable.length})</h4><div class="bp-pills">${acceptItems}</div></div>`
        : `<p class="bp-empty">${t("Ни одно из королевств сейчас не согласится на мир.", "No warring realm will accept peace right now.")}</p>`
    }
    ${
      allRefused.length
        ? `<details class="bp-section" ${sum.affordable.length ? "" : "open"}><summary>${t("Откажут в мире", "Will refuse peace")} (${allRefused.length})</summary><div class="bp-pills">${refuseItems}</div></details>`
        : ""
    }
    <div class="bp-actions">
      ${btn("close", t("Отмена", "Cancel"), "cross", "soft")}
      ${btn(
        "confirmPeaceAll",
        t("Заключить мир", "Make peace") +
          " (" +
          sum.affordable.length +
          (sum.totalCost ? " · " + sum.totalCost + t(" з.", " g") : "") +
          ")",
        "flag",
        "primary",
        sum.affordable.length ? "" : "disabled",
      )}
    </div>
  </div>`;
}

export function warTable(g, owner = 0) {
  const foes = [0, ...g.kingdoms.map(k => k.id)].filter(id => W.isAtWar(g, owner, id));
  const rows = foes.map(id => {
    const towns = W.factionCities(g,id);
    const near = towns.sort((a,b) => W.distance(a,W.party(g)) - W.distance(b,W.party(g)) || a.id - b.id)[0];
    return { k: W.kingdomById(g,id), near, pop: W.factionPop(g,id), armies: id ? W.factionArmies(g,id).length : g.parties.length };
  }).sort((a,b) => b.pop - a.pop);
  if (!rows.length) return "";
  return `<div class="k-table-wrap war-table"><table class="k-table"><thead><tr><th>${t("Противник", "Opponent")}</th>
    <th>${t("Население ↓", "Population ↓")}</th><th>${t("Армии", "Armies")}</th><th>${t("Ближайший город", "Nearest town")}</th>
    </tr></thead><tbody>${rows.map(({k,near,pop,armies}) => `<tr><td class="col-name">${k ?
      btn("inspectKingdom:" + k.id, W.flagSvg(k,22) + esc(W.kingdomTitle(g,k,lang)), "", "soft realm-link") : t("Ваша экспедиция", "Your expedition")}</td>
      <td class="num">${pop}</td><td class="num">${armies}</td><td>${near ?
      btn("gotoCity:" + near.id, esc(W.siteName(near,lang)) + " · " + W.distance(near,W.party(g)), "pin", "soft") : "—"}</td></tr>`).join("")}</tbody></table></div>`;
}

export function bribeButton(g, k) {
  const { cost, gain, voice, relief, armyBoost, econGold, giftedToday, fundingOnly, hegemon, blockaded, allowed } = W.bribeTerms(g, k);
  if (hegemon) {
    return btn("bribeRep:" + k.id, t("Гегемон не принимает даров", "Hegemon refuses gifts"), "coins", "soft", "disabled");
  }
  if (blockaded) {
    return btn("bribeRep:" + k.id, t("Блокада дипломатии (≥200%)", "Diplomatic blockade (≥200%)"), "coins", "soft", "disabled");
  }
  if (giftedToday) {
    return btn("bribeRep:" + k.id, t("Дар сегодня отправлен ✓", "Gifted today ✓"), "coins", "soft", "disabled");
  }
  const hasDistrust = (g.reputation || 0) > 0;
  const hasDebt = (k.favor || 0) < 0;
  const worldPart = hasDebt
    ? ""
    : relief > 0
      ? t(" · мир −", " · world −") + relief + "%"
      : hasDistrust
        ? t(" · мир 0%", " · world 0%")
        : voice > 0
          ? t(" · голос ", " · voice ") + voice + "%"
          : t(" · голос 0%", " · voice 0%");
  const econPart = econGold > 0 ? t(" · экон. ", " · econ ") + econGold + t(" з.", " g") : "";
  const label = !allowed
    ? t("Дар не требуется", "No gift needed")
    : fundingOnly
      ? (armyBoost ? t("Армия +", "Army +") + armyBoost : t("Развитие", "Invest")) +
        econPart +
        " · " +
        cost +
        t(" з.", " g")
      : ((k.favor || 0) < 0 ? t("Погасить долг · ", "Repay debt · ") : t("Дар · ", "Gift · ")) +
        cost +
        (gain ? t(" · кор. +", " · realm +") + gain + "%" : "") +
        worldPart +
        (armyBoost ? t(" · арм. +", " · army +") + armyBoost : "") +
        econPart;
  return btn("bribeRep:" + k.id, label,
    "coins", "soft", !allowed || g.gold < cost ? "disabled" : "");
}

export function bribeListDialog(g, ui) {
  const maxPop = W.maxKingdomPop(g);
  const minVoicePop = maxPop > 0 ? Math.ceil(maxPop / 100) : 0;
  const rep = g.reputation || 0;
  const filter = ["all", "world", "needRep", "debt"].includes(ui.bribeFilter) ? ui.bribeFilter : "all";
  const sortKey = ["name", "pop", "favor", "gain", "world", "army", "cost"].includes(ui.bribeSort) ? ui.bribeSort : "world";
  const sortDir = ui.bribeDir === "asc" ? 1 : -1;

  const entries = (g.kingdoms || []).map((k) => {
    const pop = W.factionPop(g, k.id);
    const terms = W.bribeTerms(g, k, maxPop);
    const favor = k.favor || 0;
    const worldEff = rep > 0 ? terms.relief : (favor >= 0 && !terms.hegemon ? terms.voice : 0);
    return { k, pop, favor, terms, worldEff, title: W.kingdomTitle(g, k, lang) };
  });

  const hasDebt = entries.some((e) => e.favor < 0 && !e.terms.hegemon);
  const filtered = entries.filter((e) => {
    if (filter === "world") return e.worldEff > 0 && !e.terms.hegemon && e.terms.allowed;
    if (filter === "needRep") return e.terms.gain > 0 && !e.terms.hegemon;
    if (filter === "debt") return e.favor < 0 && !e.terms.hegemon;
    return true;
  });

  filtered.sort((a, b) => {
    if (a.terms.hegemon !== b.terms.hegemon) return a.terms.hegemon ? 1 : -1;
    let cmp = 0;
    if (sortKey === "name") cmp = a.title.localeCompare(b.title, lang);
    else if (sortKey === "pop") cmp = a.pop - b.pop;
    else if (sortKey === "favor") cmp = a.favor - b.favor;
    else if (sortKey === "gain") cmp = a.terms.gain - b.terms.gain;
    else if (sortKey === "world") cmp = a.worldEff - b.worldEff || b.terms.cost - a.terms.cost;
    else if (sortKey === "army") cmp = a.terms.armyBoost - b.terms.armyBoost;
    else if (sortKey === "cost") cmp = a.terms.cost - b.terms.cost;
    return cmp * sortDir || b.pop - a.pop || a.k.id - b.k.id;
  });

  const thSort = (key, label, cls = "num") => {
    const active = sortKey === key;
    const arrow = active ? (sortDir === -1 ? " ▼" : " ▲") : "";
    return (
      '<th class="' + cls + '"><button type="button" class="k-sort' + (active ? " on" : "") +
      '" data-act="bribeSort:' + key + '">' + label + arrow + "</button></th>"
    );
  };

  const summary =
    '<div class="bribe-summary">' +
    "<span>" + t("Золото: ", "Gold: ") + "<b>" + (g.gold || 0).toLocaleString(lang) + "</b></span>" +
    "<span>" +
    (rep > 0
      ? t("Недоверие мира: ", "World distrust: ") + '<b class="kd-war-txt">+' + rep + "%</b>"
      : rep < 0
        ? t("Святость мира: ", "World Sanctity: ") + '<b class="bribe-pos">' + rep + "%</b>"
        : t("Мир: ", "World: ") + "<b>0%</b>") +
    "</span>" +
    "<span>" +
    t("Голос (≥1%): ", "Voice (≥1%): ") +
    "<b>≥" + minVoicePop.toLocaleString(lang) + " " + t("жит.", "pop") + "</b>" +
    "</span></div>";

  const filters =
    '<div class="bribe-filters">' +
    btn("bribeFilter:all", t("Все", "All") + " (" + entries.length + ")", "", "tiny-btn " + (filter === "all" ? "on" : "")) +
    btn("bribeFilter:world", t("Влияют на мир", "World impact"), "", "tiny-btn " + (filter === "world" ? "on" : "")) +
    btn("bribeFilter:needRep", t("Реп. < 100%", "Standing < 100%"), "", "tiny-btn " + (filter === "needRep" ? "on" : "")) +
    (hasDebt
      ? btn("bribeFilter:debt", t("С долгом", "With debt"), "", "tiny-btn " + (filter === "debt" ? "on" : ""))
      : "") +
    "</div>";

  const rows = filtered.length
    ? filtered
        .map(({ k, pop, favor, terms, worldEff, title }) => {
          const favTxt = (favor > 0 ? "+" : "") + favor + "%";
          const favCls = favor < 0 ? "kd-war-txt" : favor >= 100 ? "bribe-pos" : "";
          const gainTxt = terms.hegemon || !terms.gain ? "—" : "+" + terms.gain + "%";
          const worldCell = terms.hegemon
            ? '<span class="bribe-zero">—</span>'
            : favor < 0
              ? '<span class="bribe-zero" title="' + esc(t("Погашение долга не снижает недоверие мира", "Repaying debt does not reduce world distrust")) + '">0%</span>'
                : worldEff > 0
                  ? '<b class="bribe-pos">' + (rep > 0 ? "−" : "") + worldEff + "%</b>"
                  : '<span class="bribe-zero">0%</span>';
          const armyTxt = terms.hegemon || !terms.armyBoost ? "—" : "+" + terms.armyBoost;
          const costTxt = terms.hegemon || !terms.cost ? "—" : terms.cost.toLocaleString(lang);
          const actCell = terms.hegemon
            ? '<span class="k-hegemon-lock">👑 ' + t("Гегемон", "Hegemon") + "</span>"
            : terms.blockaded
              ? '<span class="bribe-zero">⛔ ' + t("Блокада", "Blocked") + "</span>"
              : !terms.allowed
                ? '<span class="bribe-zero">—</span>'
                : btn(
                  "bribeRep:" + k.id,
                  terms.fundingOnly ? t("Армии", "Fund") : t("Дар", "Gift"),
                  "coins",
                  terms.fundingOnly ? "soft bribe-go" : "primary bribe-go",
                  g.gold < terms.cost ? "disabled" : "",
                );
          return (
            "<tr>" +
            '<td class="col-name"><div class="kingdom-id">' +
            W.flagSvg(k, 24) +
            "<b>" + esc(title) + "</b></div></td>" +
            '<td class="num">' + pop.toLocaleString(lang) + "</td>" +
            '<td class="num ' + favCls + '">' + favTxt + "</td>" +
            '<td class="num">' + gainTxt + "</td>" +
            '<td class="num">' + worldCell + "</td>" +
            '<td class="num">' + armyTxt + "</td>" +
            '<td class="num"><b>' + costTxt + "</b></td>" +
            '<td class="col-act">' + actCell + "</td></tr>"
          );
        })
        .join("")
    : '<tr><td colspan="8" class="bribe-empty">' +
      t("Нет королевств по выбранному фильтру.", "No kingdoms match this filter.") +
      "</td></tr>";

  return (
    summary +
    filters +
    '<div class="k-table-wrap bribe-table-wrap"><table class="k-table bribe-table"><thead><tr>' +
    thSort("name", t("Королевство", "Kingdom"), "col-name") +
    thSort("pop", t("Жители", "Pop")) +
    thSort("favor", t("Реп. кор.", "Standing")) +
    thSort("gain", t("+Кор.", "+Realm")) +
    thSort("world", rep > 0 ? t("Мир", "World") : t("Голос", "Voice")) +
    thSort("army", t("+Армия", "+Army")) +
    thSort("cost", t("Цена", "Cost")) +
    '<th class="col-act">' + t("Дар", "Gift") + "</th>" +
    "</tr></thead><tbody>" +
    rows +
    "</tbody></table></div>"
  );
}

export function kingdomDossierDialog(g, kingdomId) {
  const k = W.kingdomById(g, kingdomId);
  if (!k) return "";
  const towns = W.factionCities(g, k.id).sort((a, b) => b.humans - a.humans || a.id - b.id);
  const biomes = W.RES.map((_, i) => {
    const count = towns.filter(c => W.tile(g,c) === i).length;
    return count ? terrainName(i) + ": " + count : "";
  }).filter(Boolean).join(" · ");
  const pop = W.factionPop(g, k.id);
  const totalLv = towns.reduce((a, c) => a + W.townLevel(c), 0);
  const smiths = W.factionSmiths(g, k.id);
  const armies = W.factionArmies(g, k.id).sort((a, b) => b.level - a.level);
  const armyPow = W.factionArmyPower(g, k.id);
  const age = Math.max(1, g.day - (k.bornDay || 0));
  const warPlayer = W.isAtWar(g, k.id, 0);
  const cityRows =
    '<div class="k-table-wrap kd-table-wrap"><table class="k-table kd-table"><thead><tr>' +
    '<th class="col-name">' + t("Поселение", "Settlement") + "</th>" +
    "<th>" + t("Биом", "Biome") + "</th>" +
    '<th class="num">' + t("Ур.", "Lv.") + "</th>" +
    '<th class="num">' + t("Жители", "Pop") + "</th>" +
    '<th class="num">' + t("Логистика", "Logistics") + "</th>" +
    '<th class="num">' + t("Оборона", "Def") + "</th>" +
    '<th class="num">' + t("Кузня", "Smithy") + "</th>" +
    '<th class="num">' + t("Леч.", "Heal") + "</th>" +
    '<th class="col-map">' + t("Карта", "Map") + "</th>" +
    "</tr></thead><tbody>" +
    towns
      .map((c) => {
        const tr = W.tile(g, c);
        const seen = !!g.seen[W.idx(c.x, c.y, g)];
        const lv = W.townLevel(c);
        const r = c.resourseLevel || {};
        return (
          "<tr>" +
          '<td class="col-name"><b>' +
          esc(W.siteName(c, lang)) +
          "</b>" +
          (c === towns[0] ? '<span class="capital-mark"> ★ ' + t("Столица", "Capital") + '</span>' : "") +
          "</td>" +
          "<td>" +
          terrainName(tr) +
          ' <small class="kd-coord">×' +
          (g.rich[W.idx(c.x, c.y, g)] / 5).toLocaleString(lang) +
          "</small></td>" +
          '<td class="num">◆' + lv + "</td>" +
          '<td class="num">' + c.humans.toLocaleString(lang) + "</td>" +
          '<td class="num">' + (r.stones || 0) + "</td>" +
          '<td class="num">' + (r.gems || 0) + "</td>" +
          '<td class="num">' + (r.ore || 0) + "</td>" +
          '<td class="num">' + ((r.herbs || 0) > 0 ? "×" + (1 + r.herbs) : "—") + "</td>" +
          '<td class="col-map">' +
          (seen
            ? btn("gotoCity:" + c.id, t("На карте", "Map"), "pin", "soft")
            : '<span class="k-fog">' + t("Туман", "Fog") + "</span>") +
          "</td></tr>"
        );
      })
      .join("") +
    "</tbody></table></div>";

  return (
    '<div class="kd-head">' +
    '<div class="kd-title">' +
    W.flagSvg(k, 44) +
    "<div><h3>" +
    esc(W.kingdomTitle(g, k, lang)) +
    "</h3><small>" +
    t("Дней от основания: ", "Days since founding: ") +
    age +
    " · " +
    (warPlayer
      ? '<b class="kd-war-txt">' + t("Война с нами", "At war with us") + "</b>"
      : t("Мир с нами", "At peace with us")) +
    "</small></div></div>" +
    '<div class="kd-head-actions">' +
    (towns.some((c) => g.seen[W.idx(c.x, c.y, g)])
      ? btn("focusKingdom:" + k.id, t("К столице", "Capital"), "pin", "soft")
      : "") +
    (W.isHegemon(g, k.id)
      ? '<span class="k-hegemon-lock">' + t("👑 Гегемон · вечная война", "👑 Hegemon · eternal war") + "</span>"
      : warPlayer
        ? btn("askPeace:" + k.id, t("Предложить мир", "Offer peace"), "heart", "primary")
        : btn("askWar:" + k.id, t("Объявить войну", "Declare war"), "swords", "danger")) +
    btn("openKingdoms", t("Все королевства", "All kingdoms"), "flagpost", "soft") +
    "</div></div>" +
    '<div class="kd-summary">' +
    "<div><small>" + t("Городов", "Towns") + "</small><b>" + towns.length + "</b></div>" +
    "<div><small>" + t("Население", "Population") + "</small><b>" + pop + "</b></div>" +
    "<div><small>" + t("Сумма уровней", "Total town Lv.") + "</small><b>◆" + totalLv + "</b></div>" +
    "<div><small>" + t("Армии", "Armies") + "</small><b>" + armyPow + (armies.length ? " (" + armies.length + ")" : "") + "</b></div>" +
    "<div><small>" + t("Кузницы", "Smithies") + "</small><b>" + smiths + "</b></div>" +
    "<div><small>" + t("Войн", "Wars") + "</small><b>" + k.wars.length + "</b></div></div>" +
    '<div class="biome-summary">' + biomes + '</div>' +
    `<div class="favor-row"><b>${t("Репутация", "Standing")} ${(k.favor || 0) > 0 ? "+" : ""}${k.favor || 0}%</b>
      <span class="favor-track"><i style="width:${Math.min(100,Math.abs(k.favor || 0))/2}%;${k.favor < 0 ? "right:50%;background:#f07580" : "left:50%"}"></i></span>
      ${bribeButton(g,k)}</div>` +
    (k.wars.length ? '<h4 class="kd-sub">' + t("Противники", "Opponents") + '</h4>' + warTable(g,k.id) : "") +
    '<h4 class="kd-sub">' + t("Поселения королевства", "Kingdom settlements") + " (" + towns.length + ")</h4>" +
    '<div class="kd-cities">' + cityRows + "</div>"
  );
}
export function guide(page = "basics") {
  const rows = [
    ["basics", t("Первые шаги", "First steps")],
    ["terrain", t("Местность", "Terrain")],
    ["squad", t("Отряд и бой", "Company & combat")],
    ["settle", t("Поселения", "Settlements")],
    ["realms", t("Королевства", "Kingdoms")],
    ["goal", t("Пелена и волны", "Veil & waves")],
    ["ghosts", t("Алтарь и призраки", "Altar and ghosts")],
    ["capture", t("Плен", "Capture")],
  ];
  const txt = (a, b) => "<p>" + t(a, b) + "</p>";
  const summary = (items) =>
    '<div class="guide-summary"><b>' +
    t("Главное", "Key points") +
    "</b><ul>" +
    items.map(([ru, en]) => "<li>" + t(ru, en) + "</li>").join("") +
    "</ul></div>";
  const more = (ru, en, inner) =>
    '<details class="prospects"><summary>' +
    t(ru, en) +
    "</summary>" +
    inner +
    "</details>";
  let body = "";
  if (page === "basics")
    body =
      summary([
        [
          "Всадник ведёт всех 10 героев: четверо бьются, пятый командует, пятеро в резерве; все вместе собирают и несут груз.",
          "One rider leads all 10 heroes: four fight, the fifth commands, five stay in reserve; everyone gathers and carries cargo.",
        ],
        [
          "На рассвете добавляется +24 ч (лимит 32 ч). Часы сначала гасят долг времени, затем 1 к 1 снимают усталость.",
          "Each dawn adds +24 h (cap 32 h). Hours pay off time debt first, then clear fatigue 1:1.",
        ],
        [
          "Если усталость превышает 23, отряд не может двигаться, собирать и строить до рассвета; крупная стройка или бой могут увести часы в минус (долг).",
          "Above 23 fatigue, a company cannot move, gather, or build until dawn; heavy building or combat can push hours below zero (time debt).",
        ],
        [
          "Автолечение на рассвете работает за счёт часов, ушедших на снятие усталости, плюс излишка сверх лимита 32 ч. В городах с травами лечение в разы быстрее.",
          "Dawn auto-healing runs on the hours spent clearing fatigue plus any surplus above the 32 h cap. Towns with herbs heal several times faster.",
        ],
      ]) +
      txt(
        "Нажмите соседнюю клетку с ценой хода, чтобы переместиться. Щелчок по соседнему врагу начинает столкновение, по соседнему союзнику — позволяет перейти на клетку или выбрать его отряд. Правый щелчок показывает клетку и прогноз боя.",
        "Click an adjacent tile with a move cost to travel. Click an adjacent enemy to engage or an adjacent ally to move there or select their company. Right-click inspects a tile and shows combat forecasts.",
      ) +
      txt(
        "Управление: стрелки или WASD двигают отряд, цифры 1–9 выбирают отряд по списку, колесо мыши меняет масштаб, перетаскивание двигает карту, клик по мини-карте переносит обзор без траты часов. Флажок у «Завершить день» показывает число других отрядов с часами.",
        "Controls: Arrow keys or WASD move the company, 1–9 select companies in list order, scroll zooms, drag pans, and clicking the minimap moves the camera without spending hours. The flag on End Day counts other companies with hours left.",
      ) +
      more(
        "Подробные правила времени, усталости, лечения и сохранений",
        "Detailed rules: hours, fatigue, healing & saves",
        txt(
          "Расчёт рассвета: к текущим часам отряда прибавляется +24 ч. Если часы были в минусе (долг), они сначала приближаются к нулю. Из оставшихся положительных часов списывается усталость: h = min(часы, усталость), затем итоговые часы ограничиваются лимитом 32 ч, а избыток сверх 32 ч даёт излишек (surplus = max(0, часы − 32)).",
          "Dawn calculation: +24 h is added to the company's hours. Negative hours (time debt) clear toward zero first. Fatigue is then cleared 1:1 from remaining positive hours: h = min(hours, fatigue), hours cap at 32 h, and anything above 32 h becomes surplus (surplus = max(0, hours − 32)).",
        ) +
          txt(
            "Восстановление здоровья на рассвете получает (h + surplus) часов отдыха: сначала погашаются красные ранения, затем возвращаются основные и бонусные HP. Если у отряда 0 усталости и 5 часов, утром станет 29 часов без автолечения — для лечения без усталости держите запас выше 8 часов к рассвету (чтобы возник избыток сверх 32 ч). В своём свободном поселении этот же избыток сверх 32 ч автоматически собирает местный ресурс прямо на склад.",
            "Dawn healing runs on (h + surplus) recovery hours: red wounds heal first, then base and bonus HP. With 0 fatigue and 5 hours left, dawn yields 29 h with no auto-healing — to heal with zero fatigue, end the day with over 8 hours so a surplus above 32 h occurs. In your own unbesieged town, that surplus above 32 h also auto-harvests the local resource into storage.",
          ) +
          txt(
            "Каждое действие сохраняется в браузере, а перед завершением дня создаётся копия предыдущего дня (доступна в меню игры; при желании поход можно сохранить в файл). На сенсорном экране используйте два пальца для масштаба; перетащите отряд в списке, чтобы изменить порядок.",
            "Every action is saved in this browser, and a previous-day checkpoint is recorded before each day ends (available in the game menu; you can also export your expedition to a file). On touchscreens pinch with two fingers to zoom; drag companies in the list to reorder them.",
          ),
      );
  if (page === "terrain")
    body =
      summary([
        [
          "Цена шага = стоимость клетки выхода + стоимость клетки входа (например, равнина → равнина: 1 + 1 = 2 ч).",
          "Move cost = exit tile cost + entry tile cost (e.g. plains → plains = 1 + 1 = 2 h).",
        ],
        [
          "Поселения и проложенные дороги вдвое снижают стоимость своей клетки (минимум до 1 ч).",
          "Settlements and paved roads halve their tile cost (minimum 1 h).",
        ],
        [
          "Переход между двумя речными клетками возможен, только если хотя бы на одной стоит поселение.",
          "Moving directly between two river tiles requires a settlement on at least one of them.",
        ],
      ]) +
      '<div class="biomes">' +
      W.RES.map(
        (k, i) =>
          '<div><img src="assets/terrain-' +
          i +
          '.webp" alt=""><b>' +
          terrainName(i) +
          "</b><small>" +
          resName(k) +
          " · " +
          hr([1, 2, 3, 4, 5, 5][i]) +
          "</small></div>",
      ).join("") +
      "</div>" +
      txt(
        "Богатство клетки (от ×0,2 до ×2,0) определяет ежедневную добычу основанного на ней поселения. Кнопка глаза на карте подсвечивает самые богатые земли ×1,8–2,0 золотом.",
        "Tile yield (×0.2 to ×2.0) determines the daily output of a settlement founded there. The eye button on the map highlights the richest ×1.8–2.0 tiles in gold.",
      );
  if (page === "squad")
    body =
      summary([
        [
          "В строю 4 бойца атакуют (меч 1–2, лук 2–3, посох 3–4), 5-й Лидер усиливает HP и урон, перевязывает раны и меняется местами.",
          "4 fighters attack (sword 1–2, bow 2–3, staff 3–4); the 5th Leader boosts HP & damage, bandages wounds, and swaps slots.",
        ],
        [
          "Треугольник оружия (▲): Меч > Лук > Посох > Меч. Подходящая броня резко усиливает урон: Меч+Латы (+50%), Лук+Кожа (+50%), Посох+Роба (+100% урона и +15% меткости).",
          "Weapon triangle (▲): Sword > Bow > Staff > Sword. Matching armour boosts damage sharply: Sword+Plate (+50%), Bow+Leather (+50%), Staff+Robe (+100% dmg & +15% hit).",
        ],
        [
          "Перевязка даёт временные HP на время боя; реальные раны и красные ранения лечатся на рассвете (за часы снятия усталости + избыток сверх 32 ч, быстрее с травами).",
          "Bandages grant temporary HP for the battle only; real & red wounds heal at dawn (from fatigue-clearing hours + surplus over 32 h, faster with herbs).",
        ],
        [
          "Флаг показывает сумму уровней героев, мечи — силу врага; цвет риска на карте учитывает текущий строй одного отряда.",
          "Flags show total hero levels, swords show enemy strength; map risk colours evaluate the single selected company's lineup.",
        ],
      ]) +
      txt(
        "Урон сначала снимает бонусные HP доспехов, лидерства и талантов, затем основное здоровье. Когда реальные HP кончаются, потери становятся красными ранениями (боец продолжает драться, пока его держит перевязка). Рядом с целью в бою сразу видны шанс попадания и ожидаемый урон.",
        "Damage drains armour, leadership, and talent bonus HP first, then base health. Once real HP run out, further losses become red wounds (the fighter stays up as long as bandages hold). Hit chance and expected damage appear beside each target.",
      ) +
      txt(
        "Навыки качаются прямо от успешных и неудачных атак, каждый уровень даёт +1 инициативы, а таланты открываются на 1, 5, 10, 15 и далее через каждые 5 уровней. Сравнить сочетания оружия и брони можно на тренировочном манекене в разделе «Герои».",
        "Skills grow directly from hits and misses, each level adds +1 initiative, and talents unlock at level 1 and every multiple of 5. Test weapon and armour pairings on the training dummy in Heroes.",
      ) +
      more(
        "Подробные правила: групповые бои, Семья, Кузня и Турнир",
        "Detailed rules: group battles, Family, Smithy & Tournament",
        txt(
          "Групповые бои и армии: если на клетке врага стоят несколько ваших отрядов (или объединённая армия), открывается окно группового боя, где силу врага можно разделить ползунками между отрядами. Цвет и прогноз на карте всегда рассчитаны на один выбранный отряд — при групповом штурме доли и риск игрок оценивает сам. Отряды вступают в бой снизу вверх (от младшего к старшему), а победы отдельных долей предварительные, пока не повержена вся вражеская стая целиком.",
          "Group battles & armies: when multiple companies (or a merged army) stand on an enemy tile, the Group Assault window opens so you can split the enemy's strength across companies with sliders. Map colours and forecasts always evaluate a single selected company — in group assaults you judge splits and risks yourself. Companies fight bottom-up (weakest first), and individual slice victories remain provisional until the entire enemy pack falls.",
        ) +
          txt(
            "Королевский турнир: открывается в Столице (город ур. 200+, нужно минимум 2 отряда). В случайную сетку на выбывание попадают все отряды похода, а их боевые пятёрки фиксируются до вылета или финала (порядок 1–5, классы и снаряжение менять можно). Для матча оба отряда должны быть в Столице, с полностью восстановленной пятёркой и не менее 24 часами. Бои проходят в режиме наблюдения по равному ИИ лидера без золота, Душ, крови и исцеления Каннибала, но с реальными ранами, усталостью, опытом и пассивками. При затянутом бое с 10-го раунда можно завершить матч принудительно (по числу выживших или вничью — при ничьей оба отряда проходят дальше, включая финал).",
            "Royal Tournament: hosted from any Capital (town Lv. 200+, requires at least 2 companies). All companies enter a random elimination bracket with their active lineups locked until eliminated or finished (slot order 1–5, classes, and gear may still change). Both companies must be in the Capital at full active HP with at least 24 hours. Matches run in pure spectator mode with symmetric leader AI — no gold, Souls, monster blood, or Cannibal healing, while real wounds, fatigue, XP, and skill-ups apply. From Round 10 onward you may force-finish a prolonged match (by surviving fighters, or a draw where both advance, including the Final).",
          ) +
          txt(
            "В «Семье» можно выбрать героев из разных отрядов в одном городе. Нужны мужчина и женщина одного поколения без близкого родства. Рождение занимает 12 часов без усталости. Каждый родитель отдаёт одно очко плодовитости. Для смены снаряжения войдите в своё поселение. У предметов нет уровней — их база растёт вместе с уровнем героя и тиром. Три лучшие свободные кузницы королевства куют до 1 предмета в день, а дальнейший их рост повышает редкость и силу свойств. В Мастерской можно бесплатно повысить тир (3 → 1) или бесплатно объединить нужные свойства (2 → 1, предмет-донор исчезнет). Врата переносят хранилище и надетые вещи, но вещи в самой кузне и прогресс ковки теряются.",
            "Family lets you pair heroes from different companies in town. Choose a man and woman of the same generation who are not close relatives. Birth takes 12 hours with no fatigue. Each parent spends one fertility point. Change equipment in one of your own towns. Items have no item-level — base stats scale with hero level plus tier weight. The kingdom’s top 3 unbesieged smithies forge up to 1 item daily; higher levels boost rarity and stat rolls. In the Workshop you can promote tiers (3 → 1) or merge desired stats (2 → 1, donor consumed) for free. Equipped and stored items cross the gate, while uncollected smithy items and forge progress are lost.",
          ) +
          randomTalents(),
      );
  if (page === "settle")
    body =
      summary([
        [
          "Доставка и погрузка ресурсов стоят 3 ч; постройки улучшаются автоматически на рассвете.",
          "Delivering and loading cargo costs 3 h; town facilities upgrade automatically at dawn.",
        ],
        [
          "Пассивная оборона = укрепления + сумма уровней героев и управленцев внутри (герои 0-го ур. дают 0, но могут перехватить врага).",
          "Passive defence = walls + total levels of heroes & governors inside (Lv. 0 heroes add 0 passive defence but can still intercept foes).",
        ],
        [
          "Камень развивает Логистику и соединяет поселения; Руда строит Кузницу (Топ-3 кузницы куют до 1 предмета в день).",
          "Stone develops Logistics to connect towns; Ore builds a Smithy (your top 3 smithies forge up to 1 item/day).",
        ],
        [
          "Вне города через «Стройку» можно поставить Дозорную башню или проложить дорогу из камня (вдвое ускоряет шаг).",
          "Outside towns, Build lets you erect a Watchtower or pave a stone road (halving move cost).",
        ],
      ]) +
      txt(
        "Когда отряд с грузом стоит в поселении, нажмите «Передать ресурсы» (3 ч). На вкладке «Ресурсы» можно загрузить запасы ползунками (3 ч). Чем меньше героев в отряде, тем меньше груза он носит и тем больше часов стоит основание поселения. При отсутствии героев внутри кузница выставляет ополчение (до 1 силы за каждые 100 жителей и 1 ур. кузницы, по 10 жителей за единицу силы; выжившие возвращаются; в осаде не выходит).",
        "Bring cargo to a town and choose Deliver supplies (3 h). Use the Resources tab to load cargo with sliders (3 h). Smaller companies carry less cargo and spend more hours founding towns. Without heroes inside, the smithy deploys militia (up to 1 strength per 100 residents and per smithy level, 10 people per point; survivors return; no deployment under siege).",
      ) +
      '<details class="prospects" open><summary>' +
      t("Все шесть ресурсов и их польза", "All six resources and their uses") +
      "</summary>" +
      W.RES.map(
        (k, i) =>
          '<div class="future"><img alt="" src="assets/terrain-' +
          i +
          '.webp"><span><b>' +
          terrainName(i) +
          " · " +
          resName(k) +
          "</b><small>" +
          J.benefit(k) +
          "</small></span></div>",
      ).join("") +
      "</details>" +
      more(
        "Подробные правила: логистика, перенаправление, автосбор, Столица, Руины и Управленцы",
        "Detailed rules: logistics, redirection, auto-harvest, Capital, Ruins & Governors",
        txt(
          "Логистика: если до соседа три клетки вправо и две вверх, достаточно логистики уровня 5 в любом из двух городов (для соседних клеток нужен минимум уровень 2; одинаковые уровни тоже подходят). Золотые линии в режиме карты «Логистика и снабжение» показывают маршруты обмена; в обычном режиме города делят запасы каждое утро.",
          "Logistics: three tiles right and two up require level 5 logistics in either town (even adjacent towns need at least level 2; equal levels work too). Gold lines in «Logistics and supplies» map mode show exchange links; normally linked towns share stocks each morning.",
        ) +
          txt(
            "Перенаправление ресурсов: со вторым городом открывается «Сеть поселений». Склад копит припасы без улучшений. Режим «Перенаправить ресурсы» (Центр снабжения) ставит развитие остальных городов на паузу: выбранный город забирает все материалы и три четверти еды с равнин по прямым связям логистики. Удобно включать точечно для быстрого рывка одного города и потом отключать.",
            "Redirecting supplies: the second town unlocks the settlement network. Hubs stockpile goods without upgrading. «Redirect supplies» (Supply focus) pauses upgrades in other towns while pulling all materials and three quarters of food from plains along direct logistics links. Best used selectively to boost one town, then turned off.",
          ) +
          txt(
            "Автосбор излишка часов: если отряд заканчивает день в вашем свободном поселении и на рассвете его запас часов превышает лимит 32 ч, весь избыток сверх 32 ч автоматически собирает местный ресурс напрямую на склад поселения, не трогая 32 ч отряда и его груз.",
            "Surplus-hours auto-harvest: when a company ends the day in one of your unbesieged settlements and dawn recovery exceeds the 32 h cap, every hour above 32 h automatically gathers the local resource straight into the town’s stockpile without touching the 32 h cap or existing cargo.",
          ) +
          txt(
            "Маршруты (продвинутая логистика): во вкладке «Маршруты» любого поселения (доступна от 2 городов) можно выбрать один ресурс и направить его в одно или несколько связанных поселений (например, всю руду в кузницы). Город-отправитель не тратит этот ресурс на собственные улучшения, а общая сеть не распыляет его обратно.",
            "Routes (advanced logistics): in any settlement’s «Routes» tab (unlocked at 2+ towns) you can pick one resource and send it directly to one or more linked towns (e.g. all ore straight to your smithies). The sender skips local upgrades for that resource and equal-share pooling will not redistribute it.",
          ) +
          txt(
            "Столица: поселение 200+ уровня можно провозгласить Столицей (одна на мир). Она добывает все ресурсы со всех свободных клеток в пределах 2 шагов вокруг (до 13 клеток). Клетки, занятые другими городами, не учитываются.",
            "Capital: a settlement at level 200+ can be proclaimed Capital (one per world). It harvests every resource from all free tiles within 2 steps around it (up to 13 tiles). Tiles occupied by other towns are excluded.",
          ) +
          txt(
            "Древние и великие руины: в новых мирах на богатых узлах биомов встречаются руины (×3 и ×5). Отряд на клетке руин может восстановить их и сразу поднять 3 (ур. 8/6/6) или 5 (ур. 20/16/12) связанных поселений. Появление королевств на этой клетке затирает руины.",
            "Ancient & Grand ruins: new worlds spawn ruins on rich biome clusters (×3 and ×5). Standing on a ruins tile lets a company restore 3 (Lv. 8/6/6) or 5 (Lv. 20/16/12) linked settlements at once. Kingdoms settling on the tile overwrite the ruins.",
          ) +
          txt(
            "Управленцы: в поселение можно назначить героев из стоящего в нём отряда (1 слот до 100 ур. города, 2 слота до 200 ур., 3 слота от 200 ур.). Уровень управленцев прибавляется к ключевой постройке биома (не повышая базовый уровень города и цены улучшений), к приросту населения и к обороне города. При каждом повышении уровня города каждый управленец получает ⌊уровень города / 10⌋ опыта. После повышения уровня управленца остаток сгорает, а опыт за улучшения снова начисляется со следующего дня. Снаряжение отправляется на склад. Срок службы равен уровню при назначении, минимум 10 дней. Управленцы остаются в своём мире при переходах, а при падении города не погибают, а собираются в отряд (или попадают в плен, если город разрушен врагом).",
            "Governors: heroes from a company standing in your settlement can be assigned as governors (1 slot below town Lv. 100, 2 slots below 200, 3 slots at 200+). Their levels add to the town’s key biome facility (without raising base town level or upgrade costs), population growth, and city defence. Each time the town gains a level, every governor earns ⌊town level / 10⌋ XP. On leveling up, the governor loses any excess XP and earns no more town XP until the next day. Gear moves to Storage. The term in days equals the hero’s level at assignment, with a minimum of 10 days. Governors stay in their world on jumps and never die when a town falls — they form a company on the ruins (or are captured if razed by foes).",
          ),
      );
  if (page === "realms")
    body =
      summary([
        [
          "Королевства появляются после победы над 3 волнами Пелены. Кнопка «Границы» на карте показывает 5-клеточную зону каждого королевства.",
          "Kingdoms emerge after sealing all 3 Veil waves. The Borders button shows each realm's 5-tile zone.",
        ],
        [
          "Строительство внутри чужих границ снижает репутацию на 25% и может вызвать войну; при репутации +100% королевство не объявляет пограничных войн.",
          "Founding inside foreign borders drops standing by 25% and risks war; at +100% standing a realm will not start border wars.",
        ],
        [
          "Приказы на монстров и дары повышают репутацию и снижают мировое недоверие; при недоверии +100% все королевства воюют с вами.",
          "Monster bounties and gifts raise standing and lower world distrust; at +100% distrust all realms stay at war with you.",
        ],
        [
          "Если одна держава (или вы) контролирует >60% карты/населения, остальные крупные королевства объединяются в Коалицию.",
          "When one empire (or you) exceeds 60% share, remaining major kingdoms unite in a Coalition.",
        ],
      ]) +
      txt(
        "Нажмите «Границы» на панели карты или у любого чужого города, чтобы увидеть границы всех королевств сразу. На политической карте красная штриховка отмечает фронт. Нажмите «Война» в верхней панели, чтобы перейти к ближайшим городам противников.",
        "Press Borders on the map toolbar or on any foreign town to show every kingdom’s borders at once. Red hatching marks war fronts on the political map. Select War in the top bar to jump to the closest enemy towns.",
      ) +
      txt(
        "Приказы действуют, пока монстр находится в пределах 8 клеток от города; выполнение даёт +20% репутации у заказчика. Перед заключением мира завершите бои всех отрядов и погасите долг репутации.",
        "Bounties last while a monster stays within 8 tiles of a town and reward +20% standing with the issuer. Finish all battles and repay negative standing before making peace.",
      ) +
      more(
        "Подробные правила и формулы дипломатии, мобилизации, Коалиции и Блокиратора",
        "Detailed rules & formulas: diplomacy, mobilization, Coalition & Blocker",
        txt(
          "Границы и репутация: контур охватывает клетки в 5 манхэттенских шагах от любого города королевства. За разгром армии вы теряете 10% репутации, штрафы за жителей и разрушение города складываются. При репутации от +100% королевство строит новые города дальше 5 шагов от ваших, не объявляет пограничную войну и готово к миру даже при смежных границах. Основание города внутри чужой 5-клеточной зоны снижает репутацию на 25%, а объявление войны обнуляет положительную репутацию и добавляет −30% долга. Дары доступны до +100% (избыток последнего дара сохраняется), а приказы и паломничество поднимают репутацию ещё выше.",
          "Borders & standing: outlines cover tiles within 5 Manhattan steps of any town. Defeating an army costs 10% standing; civilian and razing penalties stack. At +100% standing or higher, that kingdom builds new towns more than five steps from yours, will not trigger 5-tile border wars, and accepts peace even across touching borders. Founding a town inside a kingdom’s 5-tile zone reduces standing by 25%, and declaring war wipes positive standing and adds −30% war debt. Gifts are available below +100% (excess carries over), while orders and pilgrimages raise standing further.",
        ) +
          txt(
            "Дары и вес голоса: курс золота за 1% растёт с населением державы (от 20 золота у малых поселений до сотен у крупных империй). Одно королевство принимает не более 1 дара в день. Дары снижают мировое недоверие по «весу голоса» державы (от 1% при населении ≥ 1/100 от крупнейшего королевства по корневой шкале до 10% у лидера), пока у королевства нет долга. Вывод любого не-гегемонного королевства в +100% личной репутации одноразово даёт дополнительное снижение мирового недоверия (от 1% до 10% по весу голоса, минимум 1%). Вложенное золото усиливает армию королевства (до 50% его населения за дар), а остаток идёт в развитие столицы. Гегемон даров не принимает.",
            "Gifts & voice weight: the gold rate per 1% scales with the realm’s population (from 20 gold for tiny settlements to hundreds for huge empires). Each kingdom accepts at most 1 gift per day. Gifts reduce world distrust by the realm’s voice weight (1% starting at 1/100 of the largest kingdom’s population on a square-root scale up to 10% for the top realm) when debt-free. Reaching +100% personal standing with any non-Hegemon realm also grants a one-time world distrust reduction (1%–10% by voice weight, minimum 1%). Gold strengthens the kingdom’s army (capped at 50% of its population per gift), and any surplus invests into its capital’s economy. A Hegemon refuses all gifts.",
          ) +
          txt(
            "Шкала недоверия и Святости: при недоверии от +100% все королевства находятся в войне с вами (даже при +100% личной репутации) и Солидарность людей отключена, но их обычные войны, Коалиция и защита от монстров продолжаются без изменений. Недоверие может расти выше +200%; начиная с +200% вводится блокада дипломатии — дары больше не принимаются. Победа отрядов игрока над монстрами (на поверхности и за Пеленой) снижает мировое недоверие на 1% за каждые полные 100 силы (но не ниже 0%). Любая положительная Святость (выше 0%, достигается через Паломничество) открывает в «Кузне» вкладку «Святая кузня» — 1 случайная Священная вещь Т6 в день за 10 000 золота с поддержкой автопокупки.",
            "Distrust & Sanctity scale: at +100% distrust all realms remain at war with you (even at +100% personal standing) and Human Solidarity turns off, while their normal wars, Coalitions, and monster defense continue unchanged. Distrust can accumulate past +200%; at +200% or higher a diplomatic blockade disables all gifts. Player company victories over monsters (on the surface or in the Shadow) reduce world distrust by 1% per full 100 strength (never below 0%). Any positive Sanctity (above 0%, gained via Pilgrimage) unlocks the «Holy Forge» tab in the Smithy — 1 random Sacred T6 item per day for 10,000 gold with optional auto-buy.",
          ) +
          txt(
            "Военная мобилизация и зонирование стройки: королевства с населением 1 500+ во время войны накапливают в резерве мобилизации ежедневный прирост всех своих городов и каждые 6–12 дней выпускают из столицы крупную ударную армию (с бонусом кузниц). Люди списываются с верхней трети городов по населению (остаток переходит на столицу, при этом в каждом городе всегда остаётся минимум 1 житель). Если суммарная сила армий королевства превышает его население, новый цикл мобилизации не запускается (и резерв не копится), пока население снова не догонит армию. Новые города нельзя строить в зоне боевых действий (в пределах 10 клеток от вражеских городов, армий и отрядов игрока), но спокойные тыловые регионы продолжают расширяться; монстры на строительство городов не влияют.",
            "Wartime mobilization & zoned expansion: realms with 1,500+ population at war accumulate the daily population growth of all their towns into a mobilization reserve and dispatch a major strike army from the capital every 6–12 days (with smithy bonus). Recruits are drawn from the top third of towns by population (any remainder falls on the capital, always leaving at least 1 inhabitant per town). If a realm’s total army strength exceeds its population, no new mobilization cycle starts (and no reserve accumulates) until population catches up again. New towns cannot be founded inside an active combat zone (within 10 tiles of hostile towns, armies, or player companies), while peaceful rear regions keep expanding; monsters do not halt settlement construction.",
          ) +
          txt(
            "Протекторат и Коалиция против гегемонии: если держава с населением ниже 1 500 капитулирует перед несколькими сильными претендентами, её города делятся между ними по ближайшему городу. Когда одна Империя (10 000+) набирает более 60% населения всех ИИ-королевств, либо игрок владеет более 60% всех городов карты (от 10 городов), все остальные королевства (1 500+) прекращают междоусобицы между собой — даже на смежных границах — и единой Коалицией объявляют ей войну, продолжая поглощать мелкие поселения (< 1 500). Коалиция действует, пока доля лидера не упадёт ниже 40%. Уничтожение любого королевства игроком или его призраками добавляет +10% мирового недоверия.",
            "Protectorates & Anti-Hegemony Coalition: when a realm below 1,500 population capitulates to multiple strong claimants, its towns are partitioned by nearest claimant town. Whenever an AI Empire (10,000+) exceeds 60% of all AI realm population, or the player controls over 60% of all map towns (minimum 10 towns), all other kingdoms (1,500+) cease fighting one another — even across touching borders — and form a united Coalition at war with that hegemon while still absorbing minor settlements (< 1,500). The Coalition holds until the target’s share drops below 40%. Destroying any kingdom (by player assault or player ghosts) adds +10% world distrust.",
          ) +
          txt(
            "Блокиратор (вкладка поселения «Империя», Эпохи II–IV): направляет все ресурсы единой сети дорог игрока в выбранный город и сжигает их без улучшений (+1 день к прогрессу за ход; для уровня N нужно N дней с обнулением при росте). Блокиратор ур. 1+ запрещает ИИ-королевствам строить новые города и появляться Свободным поселениям в манхэттенском радиусе 5 + уровень. Стройку можно ставить на паузу; любая осада города снижает уровень Блокиратора на 1 (прогресс сохраняется), а гибель города уничтожает его эффект.",
            "Blocker (settlement «Empire» tab, Ages II–IV): diverts and burns all supplies of your unified road network in the chosen town without upgrades (+1 day/turn; reaching level N requires N days, resetting on level-up). A Lv. 1+ Blocker forbids both AI kingdom colony expansion and new Free Settlement spawns within Manhattan radius 5 + level. Construction can be paused; any siege on the town lowers its Blocker by 1 level (keeping progress), and losing the town removes its effect.",
          ) +
          txt(
            "Армия подбирает бойцов против ваших четырёх боевых позиций. Каждая победа даёт ей ещё одного кандидата сверх базовых восьми. Лидера выбирают последним.",
            "Armies counter your four fighting positions. Each victory adds a candidate to the initial eight. Leaders are chosen last.",
          ),
      );
  if (page === "goal")
    body =
      summary([
        [
          "«Начать битву с Пеленой» (4 ч) безопасно: сначала добудьте кровь с любой стаи и окропите выбранный город (минимум 100 жителей).",
          "«Begin Veil battle» (4 h) is safe: first win monster blood from any pack and anoint a chosen town (at least 100 inhabitants).",
        ],
        [
          "3 волны = 1, 2 и 3 портала (всего 6). Сначала победите Стража врат, затем уничтожьте порталы. Если город-очаг падёт, волны обнулятся.",
          "3 waves = 1, 2, and 3 portals (6 total). Slay the Rift Guardian first, then destroy the portals. Losing the anchor town resets waves to 0/3.",
        ],
        [
          "После 3 волн Пелена перестаёт расти, открывается Эпоха Королевств и Разрывы в Изнанку (в дни, кратные 10).",
          "After 3 waves, Veil growth stops, unlocking the Age of Kingdoms and Tears into the Shadow World (on days divisible by 10).",
        ],
        [
          "Врата исхода позволяют поставить мир на паузу и перейти в другой (до 8 миров).",
          "The Waygate pauses the current world and lets you travel to another (up to 8 worlds).",
        ],
      ]) +
      txt(
        "Откройте раздел «Пелена» и нажмите «Начать битву с Пеленой» (4 ч) — это безопасная подготовка. На Этапе 1 победите любую стаю монстров, чтобы отряд получил кровь монстров, затем приведите его в выбранное поселение (минимум 100 жителей) и окропите город.",
        "Open The Veil and press «Begin Veil battle» (4 h) — this is a safe preparation step. In Stage 1, win any battle against monsters so the company obtains monster blood, then bring it to a chosen town (at least 100 inhabitants) and anoint it.",
      ) +
      txt(
        "Окроплённый город становится очагом на три волны подряд: 1, 2 и 3 портала-спаунера (всего 6 порталов). В каждой волне выходит Страж врат и идёт строго разрушить город-очаг. Пока Страж жив, порталы нельзя закрыть; после его гибели встаньте отрядом на каждый портал и уничтожьте его. Если город-очаг падёт, весь прогресс волн откатится к 0/3.",
        "The anointed town becomes the anchor for three consecutive waves: 1, 2, and 3 portal spawners (6 portals total). Each wave sends a Rift Guardian marching straight to destroy the anchor town. Portals cannot be destroyed while the Guardian lives; once it falls, move onto each portal and destroy it. If the anchor town falls, wave progress resets to 0/3.",
      ) +
      more(
        "Подробные правила: Изнанка, Тёмная Эссенция, Хаос и Врата исхода",
        "Detailed rules: Shadow World, Dark Essence, Chaos & Waygate",
        txt(
          "После закрытия всех 3 волн рост Пелены в этом мире останавливается, а на карте начинают возникать свободные поселения и королевства. В дни, кратные 10, на 8–12 ходов открывается Разрыв: шагнув в него, отряд попадает в Изнанку (любой шаг стоит 2 ч и очищает клетку, лечение и стройка недоступны), очищает миазмы и копит Тёмную Эссенцию (+1 за 1 000 силы; зачисляется при выходе из Разрыва живым и теряется при поражении).",
          "Once all 3 waves are sealed, Veil growth stops in this world and free settlements and kingdoms begin to emerge. On days divisible by 10, a Tear opens for 8–12 turns: stepping inside enters the Shadow World (every step costs 2 h and cleanses the tile; healing and building are disabled) to cleanse miasma and gather Dark Essence (+1 per 1,000 strength; banked upon exiting a Tear alive and lost on defeat).",
        ) +
          txt(
            "Гегемон объявляет вечную войну. Если у него останется не больше одного города, начнётся Хаос. Во II и III эпохах Хаос может вызвать и призыв призраков на Алтаре. В Эпоху Хаоса новые свободные поселения и королевства больше не возникают — люди выживают лишь в уцелевших державах. Дитя Пелены позволяет бесплатно уйти за Пелену из своего города.",
            "The Hegemon declares eternal war. Chaos begins when it has at most one town left. In ages II and III summoning ghosts at the Altar can also trigger Chaos. During the Age of Chaos no new free settlements or kingdoms emerge — humanity survives only in its remaining realms. A Child of the Veil grants free passage into the Shadow from your town.",
          ) +
          txt(
            "Закрытие Разрывов и спасение от Хаоса: если в Эпоху Хаоса начать битву с Пеленой (3 волны), все новые Разрывы получают таймер 1 000 ходов и остаются на карте даже после возвращения в Эпоху Королевств, а календарь продолжает идти вперёд с того дня, до которого успел откатиться. В любой эпохе стоящий на Разрыве на поверхности отряд со Священным оружием может «Разрушить разрыв» мгновенно (4 ч), а отряд с Дитя Пелены — «Закрыть портал» (4 ч), переведя его в 3-ходовое схлопывание.",
            "Sealing Tears & halting Chaos: starting the 3-wave Veil battle during Chaos gives every new Tear a 1,000-turn timer; those Tears remain after returning to the Age of Kingdoms, and the calendar resumes forward from the reduced day reached during Chaos. In any age, a surface company or army standing on a Tear with a Sacred weapon can «Destroy Tear» instantly (4 h), while a Child of the Veil can «Seal Tear» (4 h) to start a 3-turn collapse.",
          ) +
          txt(
            "Врата исхода позволяют поставить текущий мир на паузу и перейти в другой (до 8 миров). При возвращении в открытый мир все отряды выходят вместе у Врат, только если перед переходом все стояли на клетке Врат; иначе их разбросает случайно.",
            "The Waygate pauses the current world and lets you travel to another (up to 8 worlds). Returning to a visited world lands everyone together at the Waygate only if every company gathered on the gate before crossing; otherwise they scatter randomly.",
          ),
      );
  if (page === "ghosts")
    body =
      summary([
        [
          "Алтарь призраков открывается после добычи Душ и позволяет призывать дружественные армии призраков.",
          "The Ghost Altar unlocks after gathering Souls and lets you summon allied ghost armies.",
        ],
        [
          "Призыв призраков в Эпохах II–III несёт риск обрушить на мир Эпоху Хаоса.",
          "Summoning ghosts in Ages II–III carries a chance of triggering the Age of Chaos.",
        ],
      ]) + ghostRules(true);
  if (page === "capture")
    body =
      summary([
        [
          "Поражённый отряд не гибнет навсегда — враг удерживает его в плену на той же клетке.",
          "A defeated company is not lost forever — the enemy holds them captive on the same tile.",
        ],
        [
          "Освободить пленных можно, разбив врага другим отрядом (или здоровым резервом), либо перейдя в другой мир через Врата исхода.",
          "Free captives by defeating the guard with another company (or healthy reserves), or by crossing into another world via the Waygate.",
        ],
      ]) +
      txt(
        "Если все бойцы отряда потеряли боеспособность в бою, враг остаётся на клетке и удерживает отряд в плену. Вернуть его можно двумя способами:",
        "If every fighter in a company falls in battle, the enemy stays on the tile and holds the company captive. You can free them in two ways:",
      ) +
      txt(
        "1) Уничтожить врага, который победил отряд. Подведите другой свободный отряд на клетку с пленными и победите — после победы отряд сразу освободится. Если в самом пленном отряде остался здоровый резерв, замените раненых и снова вступите в бой.",
        "1) Defeat the enemy that beat the company. Move another free company onto the captured tile and win the battle — the captives are freed immediately. If the captured company still has healthy reserves, replace the wounded and fight again.",
      ) +
      txt(
        "2) Перейти в другой мир — пленный отряд перенесётся вместе с вами и будет освобождён (текущий мир встанет на паузу со всеми городами). Для перехода откройте раздел «Пелена» и идите по подсказкам к Вратам исхода любым свободным отрядом.",
        "2) Cross into another world — the captured company travels with you and is freed upon arrival (the current world pauses with all its towns). Open The Veil and follow the directions to the Waygate with any free company.",
      );
  return (
    '<div class="tabs">' +
    rows
      .map(([id, title]) =>
        btn("guide:" + id, title, "", "tab " + (id === page ? "selected" : "")),
      )
      .join("") +
    '</div><div class="guide-body">' +
    body +
    "</div>"
  );
}

export function worldMapDialog(g, inShadow = false) {
  const L = W.getMapLayers();
  const c = W.overviewCounts(g, inShadow);
  const items = inShadow
    ? [
        {
          key: "myRealm",
          swatch: "#ffe066",
          label: t("Отряды в Изнанке", "Companies in Shadow"),
          count: c.myRealm,
        },
        {
          key: "monsters",
          swatch: "#ff2e55",
          label: t("Монстры Изнанки", "Shadow monsters"),
          count: c.monsters,
        },
        {
          key: "portals",
          swatch: "#38f8ff",
          label: t("Разрывы Пелены", "Veil Tears"),
          count: c.portals,
        },
      ]
    : [
        {
          key: "myRealm",
          swatch: "#ffe066",
          label: t("Моё королевство и города", "My kingdom & towns"),
          count: c.myRealm,
        },
        {
          key: "monsters",
          swatch: "#ff2e55",
          label: t("Монстры", "Monsters"),
          count: c.monsters,
        },
        {
          key: "portals",
          swatch: "#38f8ff",
          label: t("Порталы и Разрывы", "Portals & Tears"),
          count: c.portals,
        },
        {
          key: "borders",
          swatch: "#a78bfa",
          label: t("Границы королевств", "Kingdom borders"),
          count: null,
        },
        {
          key: "hostile",
          swatch: "#ff6b6b",
          label: t("Враги (королевства)", "Hostile realms"),
          count: c.hostile,
        },
        {
          key: "neutral",
          swatch: "#74c0fc",
          label: t("Нейтралы (королевства)", "Neutral realms"),
          count: c.neutral,
        },
        {
          key: "vision",
          swatch: "#22ff99",
          label: t("Зоны просвета (маяки)", "Vision & beacons"),
          count: null,
        },
        {
          key: "blockers",
          swatch: "#5ef4ff",
          label: t("Зоны блокировки", "Blocker zones"),
          count: c.blockers,
        },
      ];
  const rows = items
    .map(
      (it) =>
        '<div class="wm-layer-row">' +
        '<label class="wm-check">' +
        '<input type="checkbox" data-act="mapLayer:' +
        it.key +
        '"' +
        (L[it.key] ? " checked" : "") +
        '><i class="wm-swatch" style="background:' +
        it.swatch +
        '"></i><span class="wm-label">' +
        esc(it.label) +
        (it.count != null ? ' <small class="wm-cnt">(' + it.count + ")</small>" : "") +
        "</span></label>" +
        '<button type="button" class="wm-only" data-act="mapLayerOnly:' +
        it.key +
        '" title="' +
        esc(t("Показать только этот слой", "Show only this layer")) +
        '">' +
        t("только", "only") +
        "</button></div>",
    )
    .join("");
  return (
    '<div class="wm-layout">' +
    '<div class="wm-stage">' +
    '<canvas id="world-map-big" class="wm-canvas" width="1200" height="1200" aria-label="' +
    esc(t("Тактическая карта мира. Нажмите, чтобы перейти.", "Tactical world map. Click to jump.")) +
    '"></canvas>' +
    "</div>" +
    '<aside class="wm-panel">' +
    '<div class="wm-quick">' +
    '<button type="button" class="soft" data-act="mapLayersAll">' +
    t("Показать всё", "Show all") +
    "</button>" +
    '<button type="button" class="soft" data-act="mapLayersNone">' +
    t("Снять всё", "Clear all") +
    "</button>" +
    "</div>" +
    '<div class="wm-layers">' +
    rows +
    "</div>" +
    "</aside></div>"
  );
}

export function epochEventDialog(g, ev) {
  if (!ev) return "";
  const heg = ev.hegemon?.[lang] || ev.hegemon?.ru || "";
  let art = "assets/epoch-chaos.webp";
  let eyebrow = t("Новая эпоха", "New epoch");
  let heading = "";
  let text = "";
  let pathsHtml = "";
  let extra = "";
  let actions = btn("close", t("Продолжить", "Continue"), "check", "primary");

  if (ev.type === "empire") {
    art = "assets/epoch-empire.webp";
    eyebrow = t("Эпоха III", "Epoch III");
    heading = t("Наступила Эпоха Империи!", "The Age of Empire has begun!");
    text = t(
      "Пелена исчезла, и единый гегемон — «" +
        heg +
        "» (" +
        (ev.cities || 0) +
        " городов, " +
        (ev.pop || 0).toLocaleString(lang) +
        " жит.) — объявил вам вечную войну. У вас три пути:",
      'The Veil is gone, and a single hegemon — "' +
        heg +
        '" (' +
        (ev.cities || 0) +
        " towns, " +
        (ev.pop || 0).toLocaleString(lang) +
        " pop) — has declared eternal war on you. Three paths lie ahead:",
    );
    pathsHtml =
      '<ul class="ee-paths">' +
      "<li><b>" +
      t("Победить Гегемона", "Defeat the Hegemon") +
      "</b> — " +
      t("сокрушить империю в открытой войне.", "crush the empire in open war.") +
      "</li>" +
      "<li><b>" +
      t("Бежать в другой мир", "Flee to another world") +
      "</b> — " +
      t("покинуть этот мир через Врата исхода.", "depart through the Waygate.") +
      "</li>" +
      "<li><b>" +
      t("Обрушить на мир Пелену", "Unleash the Veil") +
      "</b> — " +
      t(
        "призвать призраков на Алтаре. Каждая тысяча силы даёт 1% риска вызвать Хаос.",
        "summon ghosts at the Altar. Each thousand strength gives a 1% chance of triggering Chaos.",
      ) +
      "</li>" +
      "</ul>";
    extra = t(
      "Дети Пелены могут проникать в Пелену из города бесплатно.",
      "Children of the Veil can enter the Veil from a city for free.",
    );
  } else if (ev.type === "chaosEmpire") {
    art = "assets/epoch-chaos.webp";
    eyebrow = t("Эпоха IV · Падение Гегемона", "Epoch IV · Fall of the Hegemon");
    heading = t("Наступила Эпоха Хаоса!", "The Age of Chaos has begun!");
    text = t(
      "Империя" +
        (heg ? " «" + heg + "»" : "") +
        " пала, но её последние колдуны провели запретный обряд, вновь призвав Пелену в мир! Небо рвут ежедневные Разрывы, а время этого мира пошло вспять: осталось " +
        ev.day +
        " дн. до полного разрушения.",
      "The Empire" +
        (heg ? ' "' + heg + '"' : "") +
        " has fallen, yet its last sorcerers completed a forbidden rite, summoning the Veil back into the world! Tears rip the sky every day, and time now flows backward: " +
        ev.day +
        " days remain until collapse.",
    );
    extra = t(
      "У вас есть шанс остановить гибель мира: вновь начните битву с Пеленой и запечатайте 3 волны порталов (их сила зависит от общего числа дней мира).",
      "You still have a chance to save this world: begin the Veil battle anew and seal 3 waves of portals (their strength scales with total world days).",
    );
  } else if (ev.type === "chaosGhosts" || ev.type === "chaosRitual") {
    art = "assets/epoch-chaos.webp";
    eyebrow = t("Эпоха IV · Алтарь", "Age IV · Altar");
    heading = t("Пелена разорвана", "The Veil is torn");
    text = t(
      "Жертва принята: Пелена вновь накрыла земли и растёт с каждым рассветом. Разрывы открываются каждый ход, а время мира пошло вспять (" +
        ev.day +
        " дн. до гибели).",
      "The offering is accepted: the Veil covers the land once more and grows each dawn. Tears open every turn, and world time now flows backward (" +
        ev.day +
        " days until collapse).",
    );
    extra = t(
      "Если вы передумаете дать миру погибнуть, запечатайте 3 волны порталов — это остановит Хаос и вернёт Эпоху Королевств.",
      "If you choose to save this world, seal 3 waves of portals to halt Chaos and restore the Age of Kingdoms.",
    );
  } else if (ev.type === "chaosSaved") {
    art = "assets/epoch-kingdoms.webp";
    eyebrow = t("Спасение мира", "World saved");
    heading = t("Хаос остановлен — Эпоха Королевств!", "Chaos halted — Age of Kingdoms!");
    const tearSuffixRu = ev.openTears
      ? " Открытые Разрывы (" + ev.openTears + ") остались на карте — их нужно закрыть вручную или дождаться схлопывания."
      : "";
    const tearSuffixEn = ev.openTears
      ? " Open Tears (" + ev.openTears + ") remain on the map until closed manually or expired."
      : "";
    text =
      ev.leftDays != null
        ? t(
            "Все три волны Хаоса запечатаны! Рост Пелены остановлен, а обратный отсчёт прерван за " +
              ev.leftDays +
              " дн. до гибели. Мир возвращается в Эпоху Королевств — время вновь идёт вперёд с дня " +
              ev.day +
              "." +
              tearSuffixRu,
            "All three Chaos waves are sealed! Veil growth halted and the countdown stopped with " +
              ev.leftDays +
              " days left until collapse. The world returns to the Age of Kingdoms — time resumes forward from day " +
              ev.day +
              "." +
              tearSuffixEn,
          )
        : t(
            "Все три волны Хаоса запечатаны! Рост Пелены остановлен, а обратный отсчёт прерван на дне " +
              ev.day +
              ". Мир возвращается в Эпоху Королевств." +
              tearSuffixRu,
            "All three Chaos waves are sealed! Veil growth halted and the countdown stopped on day " +
              ev.day +
              ". The world returns to the Age of Kingdoms." +
              tearSuffixEn,
          );
  } else if (ev.type === "playerDominion") {
    art = "assets/epoch-kingdoms.webp";
    eyebrow = t("Равновесие мира", "World balance");
    heading = t("Мир под властью Странников", "A world under Wayfarer rule");
    text = t(
      "Пелена очищена, а в мире уже 5 дней не осталось ни одного соперничающего королевства. Ваша держава (" +
        (ev.cities || 0) +
        " гор., " +
        (ev.pop || 0).toLocaleString("ru") +
        " жит.) установила полное равновесие: пока вы сами не измените порядок вещей, здесь ничего не произойдёт.",
      "The Veil is cleansed and no rival kingdom has existed in this world for 5 days. Your realm (" +
        (ev.cities || 0) +
        " towns, " +
        (ev.pop || 0).toLocaleString("en") +
        " pop) has achieved complete balance: unless you change things yourself, nothing further will threaten this land.",
    );
    extra = t(
      "Вы можете спокойно развивать этот мир дальше или отправиться через Врата исхода спасать и обустраивать другие миры.",
      "You may continue developing this world in peace, or depart through the Waygate to save and shape other worlds.",
    );
  } else if (ev.type === "worldCollapsed") {
    art = "assets/epoch-chaos.webp";
    eyebrow = t("Гибель мира", "World collapse");
    heading = t("Мир #" + ev.collapsedWorld + " разрушен!", "World #" + ev.collapsedWorld + " has collapsed!");
    text = t(
      "Обратный отсчёт дошёл до нуля — Мир #" +
        ev.collapsedWorld +
        " раскололся и навсегда исчез из сети Врат. Последний импульс перебросил вашу экспедицию в " +
        (ev.isNew ? "новый Мир #" : "Мир #") +
        ev.newWorld +
        ".",
      "The countdown reached zero — World #" +
        ev.collapsedWorld +
        " shattered and is forever sealed from the Waygate network. A final surge cast your expedition into " +
        (ev.isNew ? "new World #" : "World #") +
        ev.newWorld +
        ".",
    );
  } else if (ev.type === "allWorldsDestroyed") {
    art = "assets/epoch-chaos.webp";
    eyebrow = t("Конец времён · Летопись экспедиции", "End of Time · Expedition Chronicle");
    heading = t("Восемь миров обратились в пепел", "Eight Worlds Turned to Ash");
    text = t(
      "Мир #" +
        ev.collapsedWorld +
        " пал последним. Врата умолкли навсегда — за спиной отряда не осталось ни одного берега, куда можно вернуться. Всё, что вы строили, защищали и разрушали, отныне существует лишь в памяти уцелевших Странников.",
      "World #" +
        ev.collapsedWorld +
        " was the last to fall. The Waygates have gone silent forever — no shore remains behind your company to return to. Everything you built, defended, and unmade now survives only in the memory of the Wayfarers who outlived the worlds.",
    );
    pathsHtml = endOfTimeChronicle(g, ev);
    actions =
      btn("newExpedition", t("Начать новую экспедицию", "Start new expedition"), "spark", "primary") +
      btn("close", t("Остаться здесь", "Stay here"), "", "soft");
  }

  return (
    '<div class="epoch-event-modal' +
    (ev.type === "allWorldsDestroyed" ? " is-finale" : "") +
    '">' +
    '<div class="ee-hero" style="--ep-art:url(\'' +
    art +
    '\')"><div class="ee-hero-inner"><span class="eyebrow">' +
    eyebrow +
    "</span><h3>" +
    heading +
    "</h3></div></div>" +
    "<p>" +
    esc(text) +
    "</p>" +
    pathsHtml +
    (extra ? '<p class="ee-extra">' + esc(extra) + "</p>" : "") +
    '<div class="dialog-actions confirm-actions">' +
    actions +
    "</div></div>"
  );
}

function endOfTimeChronicle(g, ev) {
  const maxWorlds = W.MAX_WORLDS || 8;
  const worldRows = [];
  let sumDays = 0;
  let totalPlayerTowns = 0;
  let peakTown = null;
  const epochNames = [
    t("Пелена", "Veil"),
    t("Королевства", "Kingdoms"),
    t("Империя", "Empire"),
    t("Хаос", "Chaos"),
  ];

  for (let i = 0; i < maxWorlds; i++) {
    const sn = g.worldSnapshots?.[i] || (i === g.worldIndex ? g : null);
    const meta = g.worlds?.[i] || null;
    if (!sn && !meta) continue;
    const days = Math.max(
      0,
      Number(sn?.chaosTotalDay) ||
        Number(meta?.chaosTotalDay) ||
        Number(sn?.day) ||
        Number(meta?.day) ||
        0,
    );
    sumDays += days;
    const size = sn?.size || meta?.size || 100;
    const sites = sn?.sites || [];
    const ownTowns = sites.filter((s) => s.type === "city" && !(s.factionId > 0));
    const aiTowns = sites.filter((s) => s.type === "city" && s.factionId > 0);
    totalPlayerTowns += ownTowns.length;
    const topOwn = ownTowns.slice().sort((a, b) => (b.humans || 0) - (a.humans || 0))[0] || null;
    if (topOwn && (!peakTown || (topOwn.humans || 0) > (peakTown.humans || 0))) {
      peakTown = { name: topOwn.name?.[lang] || topOwn.name?.ru || "", humans: topOwn.humans || 0, world: i + 1 };
    }
    const heg = sn?.hegemonName?.[lang] || sn?.hegemonName?.ru || "";
    const victoryDay = sn?.victoryDay ?? meta?.victoryDay ?? null;
    const isLast = i + 1 === ev.collapsedWorld;
    const epochReached = Number.isInteger(sn?.epoch) ? epochNames[sn.epoch] || "" : "";

    const lines = [];
    lines.push(
      `<span>${t("Прожито", "Lived")}: <b>${days.toLocaleString(lang)} ${t("дн.", "d")}</b>${victoryDay != null ? ` · ${t("победа д. ", "halted d. ")}${victoryDay.toLocaleString(lang)}` : ""}</span>`,
    );
    if (heg) {
      lines.push(`<span>${t("Гегемон", "Hegemon")}: <b>${esc(heg)}</b></span>`);
    }
    if (topOwn) {
      lines.push(
        `<span>${t("Оплот", "Stronghold")}: <b>${esc(topOwn.name?.[lang] || topOwn.name?.ru || "")}</b> (${(topOwn.humans || 0).toLocaleString(lang)})${ownTowns.length > 1 ? ` · +${ownTowns.length - 1}` : ""}</span>`,
      );
    } else if (aiTowns.length > 0) {
      lines.push(
        `<span>${t("Уцелело городов ИИ", "AI towns at end")}: <b>${aiTowns.length}</b></span>`,
      );
    } else {
      lines.push(
        `<span class="ee-muted">${t("Поселения покинуты или пали до гибели", "Settlements abandoned or lost before collapse")}</span>`,
      );
    }

    worldRows.push(
      `<article class="ee-world-card${isLast ? " is-last" : ""}">
        <div class="ee-world-head">
          <b>${t("Мир #", "World #")}${i + 1}</b>
          <small>${size}×${size}${epochReached ? " · " + epochReached : ""}</small>
          <span class="ee-world-tag">${isLast ? t("Пал последним", "Last to fall") : t("Поглощён", "Consumed")}</span>
        </div>
        <div class="ee-world-meta">${lines.join("")}</div>
      </article>`,
    );
  }

  const heroes = (g.heroes || []).slice().sort((a, b) => (b.level || 0) - (a.level || 0) || a.id - b.id);
  const maxGen = heroes.reduce((m, h) => Math.max(m, h.generation || 0), 0);
  const veilChildren = heroes.filter((h) => (h.demonBlood || 0) > 0).length;
  const topHeroes = heroes.slice(0, 6);
  const moreHeroes = Math.max(0, heroes.length - topHeroes.length);

  const heroCards = topHeroes
    .map((h) => {
      const role = roleName(h.weapon?.equipmentClass || 1, lang);
      const tags = [
        t("ур. ", "Lv. ") + (h.level || 0).toLocaleString(lang),
        role,
        h.generation ? t("пок. ", "gen. ") + h.generation : "",
        (h.demonBlood || 0) > 0 ? t("Дитя Пелены", "Child of the Veil") : "",
      ]
        .filter(Boolean)
        .join(" · ");
      return `<div class="ee-hero-chip">
        ${portrait(h)}
        <div><b>${esc(heroName(h, lang))}</b><small>${esc(tags)}</small></div>
      </div>`;
    })
    .join("");

  const fourthStat = peakTown
    ? [
        t("Крупнейший оплот", "Greatest stronghold"),
        `${esc(peakTown.name)} (${peakTown.humans.toLocaleString(lang)})`,
      ]
    : [
        t("Сокровища и души", "Treasury & souls"),
        `${(g.gold || 0).toLocaleString(lang)} ${t("з.", "g")}${g.souls ? " · " + g.souls.toLocaleString(lang) + " " + t("д.", "s.") : ""}`,
      ];

  return `<section class="ee-chronicle">
    <div class="ee-totals">
      <div><small>${t("Миров пережито", "Worlds crossed")}</small><b>${worldRows.length} / ${maxWorlds}</b></div>
      <div><small>${t("Всего дней пути", "Total days lived")}</small><b>${sumDays.toLocaleString(lang)}</b></div>
      <div><small>${t("Уцелело героев", "Surviving heroes")}</small><b>${heroes.length}${maxGen ? ` <small>(${t("пок. ", "gen. ")}${maxGen})</small>` : ""}${veilChildren ? ` · ✦${veilChildren}` : ""}</b></div>
      <div><small>${fourthStat[0]}</small><b>${fourthStat[1]}</b></div>
    </div>
    <h4 class="ee-sub">${t("Летопись восьми миров", "Chronicle of the Eight Worlds")}</h4>
    <div class="ee-world-grid">${worldRows.join("")}</div>
    ${
      topHeroes.length
        ? `<h4 class="ee-sub">${t("Странники, дошедшие до конца", "Wayfarers Who Reached the End")}${moreHeroes ? ` <small>(+${moreHeroes})</small>` : ""}</h4>
           <div class="ee-heroes-strip">${heroCards}</div>`
        : ""
    }
  </section>`;
}

export function cityDefenseDialog(g, cityId) {
  const c = (g.sites || []).find((s) => s.type === "city" && s.id === Number(cityId));
  if (!c) return "";
  const d = W.cityDefenceBreakdown(g, c);
  const byParty = new Map();
  for (const h of d.troopHeroes) {
    const arr = byParty.get(h.partyId) || [];
    arr.push(h);
    byParty.set(h.partyId, arr);
  }
  const troopRows = [...byParty.entries()]
    .map(([pid, list]) => {
      const p = g.parties.find((q) => q.id === pid);
      const sumLv = list.reduce((a, h) => a + Math.max(0, h.level || 0), 0);
      return (
        '<div class="def-list-row"><span>' +
        esc(p ? W.partyName(p, lang) : "#" + pid) +
        " (" +
        list.length +
        " " +
        t("жив.", "alive") +
        ")</span><b>+" +
        sumLv +
        "</b></div>"
      );
    })
    .join("");
  const govRows = d.governorHeroes
    .map(
      (h) =>
        '<div class="def-list-row"><span>' +
        esc(heroName(h, lang)) +
        "</span><b>+" +
        (h.level || 0) +
        "</b></div>",
    )
    .join("");
  return (
    '<div class="def-breakdown">' +
    '<div class="def-total-box">' +
    "<div><small>" +
    t("Отряды", "Companies") +
    "</small><b>" +
    d.troops +
    "</b></div>" +
    "<div><small>" +
    t("Управленцы", "Governors") +
    "</small><b>" +
    d.governors +
    "</b></div>" +
    "<div><small>" +
    t("Укрепления", "Fortifications") +
    "</small><b>" +
    d.walls +
    "</b></div>" +
    '<div class="is-total"><small>' +
    t("Итого", "Total") +
    "</small><b>" +
    d.total +
    "</b></div></div>" +
    '<section class="def-section"><h4>' +
    t("1. Отряды в городе (живые герои)", "1. Companies in town (living heroes)") +
    '</h4><div class="def-list">' +
    (troopRows ||
      '<small>' + t("В городе нет живых героев отрядов.", "No living company heroes in this town.") + "</small>") +
    "</div></section>" +
    '<section class="def-section"><h4>' +
    t("2. Управленцы поселения", "2. Settlement governors") +
    '</h4><div class="def-list">' +
    (govRows ||
      '<small>' + t("Управленцы не назначены.", "No governors assigned.") + "</small>") +
    "</div></section>" +
    '<section class="def-section"><h4>' +
    t("3. Укрепления (Самоцветы)", "3. Fortifications (Gems)") +
    '</h4><div class="def-list">' +
    '<div class="def-list-row"><span>' +
    t("Базовый уровень обороны", "Base fortification level") +
    "</span><b>+" +
    d.baseWalls +
    "</b></div>" +
    (d.govWalls > 0
      ? '<div class="def-list-row"><span>' +
        t("Бонус управленцев (биом Река)", "Governor bonus (River biome)") +
        '</span><b class="gov-plus">+' +
        d.govWalls +
        "</b></div>"
      : "") +
    "</div></section>" +
    '<div class="dialog-actions confirm-actions">' +
    btn("close", t("Закрыть", "Close"), "", "soft") +
    "</div></div>"
  );
}

export function governorsPanel(g, city) {
  if (!city) {
    return (
      '<section class="panel gov-panel"><p>' +
      t(
        "Сначала оснуйте поселение, чтобы назначать управленцев.",
        "Found a settlement first to assign governors.",
      ) +
      "</p></section>"
    );
  }
  return '<section class="panel gov-panel">' + governorsContent(g, city) + "</section>";
}

export function governorsDialog(g, cityId) {
  const c = W.cities(g).find((s) => s.id === Number(cityId));
  if (!c) return "";
  return (
    '<div class="gov-dialog">' +
    governorsContent(g, c) +
    '<div class="dialog-actions confirm-actions">' +
    btn("close", t("Закрыть", "Close"), "", "soft") +
    "</div></div>"
  );
}

function governorsContent(g, c) {
  const p = W.party(g);
  const local = !!(p && !W.isShadow(p) && W.distance(p, c) === 0 && !W.blockingEnemy(g, p));
  const govs = W.governorsOf(c);
  const maxSlots = W.governorSlots(c);
  const sumLv = W.governorLevelSum(c);
  const lv = W.townLevel(c);
  const keyRes = W.RES[W.tile(g, c)];
  const keyIdx = W.RES.indexOf(keyRes);
  const fName = W.NAMES.facilities[keyIdx][lang === "ru" ? 0 : 1];
  const xpPerUp = Math.floor(lv / 10);

  const summary =
    '<div class="gov-summary-bar">' +
    "<span>" +
    t("Слоты: ", "Slots: ") +
    "<b>" +
    govs.length +
    " / " +
    maxSlots +
    "</b> <small>(<100 → 1 · 100+ → 2 · 200+ → 3)</small></span>" +
    "<span>" +
    t("Бонусы: ", "Bonuses: ") +
    "<b>+" +
    sumLv +
    " " +
    esc(fName) +
    " · +" +
    sumLv +
    t(" рост · +", " growth · +") +
    sumLv +
    t(" обор.", " def") +
    "</b></span>" +
    "<span>" +
    t("Опыт за ап города: ", "XP per town Lv: ") +
    "<b>+" +
    xpPerUp +
    "</b></span>" +
    "</div>";

  const assignedCards = govs.length
    ? '<div class="gov-grid">' +
      govs
        .map((h) => {
          const need = xpForLevel(h);
          const leftDays = Math.max(0, (h.governorUnlockDay || 0) - W.elapsedWorldDay(g));
          const canRecall = local && leftDays === 0 && !g.battle;
          return (
            '<div class="gov-card is-assigned">' +
            portrait(h) +
            '<div class="gov-card-info"><b>' +
            esc(heroName(h, lang)) +
            " · " +
            t("ур. ", "Lv. ") +
            (h.level || 0) +
            "</b><small>" +
            "+" +
            (h.level || 0) +
            " " +
            esc(fName) +
            " · +" +
            (h.level || 0) +
            t(" рост · +", " growth · +") +
            (h.level || 0) +
            t(" обор.", " def") +
            "</small><small>" +
            t("Опыт: ", "XP: ") +
            (h.currentExp || 0) +
            " / " +
            need +
            "</small></div>" +
            '<div class="gov-card-act">' +
            (leftDays > 0
              ? '<span class="gov-lock-pill" title="' +
                esc(
                  t(
                    "Можно забрать в отряд с " + h.governorUnlockDay + "-го дня мира",
                    "Can be recalled from world day " + h.governorUnlockDay,
                  ),
                ) +
                '">' +
                t("Ещё ", "Left ") +
                leftDays +
                t(" дн.", " d") +
                "</span>"
              : local
                ? btn(
                    "recallGovernor:" + c.id + ":" + h.id,
                    t("В отряд", "Recall"),
                    "undo",
                    "soft",
                    canRecall ? "" : "disabled",
                  )
                : '<span class="gov-lock-pill">' +
                  t("Готов к выводу", "Ready to recall") +
                  "</span>") +
            "</div></div>"
          );
        })
        .join("") +
      "</div>"
    : '<p class="dm-empty">' +
      t("В этом поселении пока нет управленцев.", "No governors assigned to this settlement yet.") +
      "</p>";

  let assignSection = "";
  if (local) {
    const localParties = g.parties
      .filter((q) => !W.isShadow(q) && W.distance(q, c) === 0 && !W.blockingEnemy(g, q))
      .sort((a, b) => (a.id === p.id ? -1 : b.id === p.id ? 1 : a.id - b.id));
    const candidates = [];
    for (const q of localParties) {
      const team = W.crew(g, q.id)
        .slice()
        .sort((a, b) => (b.level || 0) - (a.level || 0) || a.id - b.id);
      for (const h of team) candidates.push({ h, q, teamLen: team.length });
    }
    const slotsFree = govs.length < maxSlots;
    assignSection =
      '<h4 class="gov-section-title">' +
      t("Назначить героя из отрядов в городе", "Assign a hero from companies in town") +
      "</h4>" +
      (!slotsFree
        ? '<p class="dm-empty">' +
          t(
            "Все слоты заняты. Повысьте уровень города до 100 (2 слота) или 200 (3 слота).",
            "All slots occupied. Raise town level to 100 (2 slots) or 200 (3 slots).",
          ) +
          "</p>"
        : '<div class="gov-grid">' +
          candidates
            .map(({ h, q, teamLen }) => {
              const term = W.governorTermDays(h);
              const hasGear = !!(h.weapon?.id || h.armour?.id);
              const willDisband = teamLen <= 1;
              const blockedLast = willDisband && !W.hasOtherFreeSurfaceParty(g, q);
              const notes = [];
              if (hasGear) notes.push(t("вещи → на склад", "gear → Storage"));
              if (willDisband)
                notes.push(
                  blockedLast
                    ? t("последний отряд!", "last company!")
                    : t("отряд распустится", "company disbands"),
                );
              return (
                '<div class="gov-card">' +
                portrait(h) +
                '<div class="gov-card-info"><b>' +
                esc(heroName(h, lang)) +
                " · " +
                t("ур. ", "Lv. ") +
                (h.level || 0) +
                "</b><small>" +
                esc(W.partyName(q, lang)) +
                " · +" +
                (h.level || 0) +
                " " +
                esc(fName) +
                " / " +
                t("рост", "growth") +
                " / " +
                t("обор.", "def") +
                " · " +
                t("срок ", "term ") +
                term +
                t(" дн.", " d") +
                "</small>" +
                (notes.length
                  ? '<small class="gov-warn">' + esc(notes.join(" · ")) + "</small>"
                  : "") +
                '</div><div class="gov-card-act">' +
                btn(
                  "assignGovernor:" + c.id + ":" + h.id,
                  t("Назначить", "Assign"),
                  "star",
                  "primary",
                  blockedLast || g.battle ? "disabled" : "",
                ) +
                "</div></div>"
              );
            })
            .join("") +
          "</div>");
  } else {
    assignSection =
      '<p class="dm-empty">' +
      t(
        "Приведите отряд в это поселение, чтобы назначать управленцев или забирать их обратно по истечении срока.",
        "Bring a company into this settlement to assign governors or recall them once their term ends.",
      ) +
      "</p>";
  }

  return (
    summary +
    '<h4 class="gov-section-title">' +
    t("Назначенные управленцы", "Assigned governors") +
    " (" +
    govs.length +
    " / " +
    maxSlots +
    ")</h4>" +
    assignedCards +
    assignSection
  );
}

export function confirmAssignGovernorDialog(g, cityId, heroId) {
  const c = W.cities(g).find((s) => s.id === Number(cityId));
  const h = g.heroes.find((x) => x.id === Number(heroId));
  if (!c || !h) return "";
  const q = g.parties.find((p) => p.id === h.partyId);
  const teamLen = q ? W.crew(g, q.id).length : 0;
  const willDisband = teamLen <= 1;
  const hasCargo = q ? W.sum(q.res) > 0 : false;
  const hasWeapon = !!h.weapon?.id;
  const hasArmour = !!h.armour?.id;
  const lv = h.level || 0;
  const term = W.governorTermDays(h);
  const unlockDay = W.elapsedWorldDay(g) + term;
  const keyRes = W.RES[W.tile(g, c)];
  const fName = W.NAMES.facilities[W.RES.indexOf(keyRes)][lang === "ru" ? 0 : 1];
  const xpPerUp = Math.floor(W.townLevel(c) / 10);

  const gains = [
    "<b>+" + lv + "</b> " + esc(fName) + " <small>(" + t("без повышения базового уровня и цены улучшений", "without raising base town Lv. or upgrade costs") + ")</small>",
    "<b>+" + lv + "</b> " + t("к ежедневному приросту населения", "to daily population growth"),
    "<b>+" + lv + "</b> " + t("к обороне поселения", "to settlement defence"),
    "<b>+" + xpPerUp + "</b> " + t("опыта за уровень города, максимум один уровень героя в день", "XP per town level, up to one hero level per day"),
  ];
  const terms = [
    t(
      "Герой покинет отряд «" + esc(q ? W.partyName(q, "ru") : "") + "» на <b>" + term + " дн.</b> Забрать его можно с " + unlockDay + "-го дня мира.",
      "The hero leaves \"" + esc(q ? W.partyName(q, "en") : "") + "\" for <b>" + term + " days</b> and can be recalled from world day " + unlockDay + ".",
    ),
    t(
      "При переходе в другой мир управленец <b>останется в этом городе</b> (в этом мире).",
      "On jumping to another world, the governor <b>stays in this town</b> (in this world).",
    ),
  ];
  if (hasWeapon || hasArmour) {
    const parts = [
      hasWeapon ? t("оружие", "weapon") : "",
      hasArmour ? t("броня", "armour") : "",
    ].filter(Boolean);
    terms.push(
      t(
        "Надетая экипировка (" + parts.join(" и ") + ") будет <b>снята на склад Кузницы</b>.",
        "Equipped gear (" + parts.join(" & ") + ") will be <b>moved to Forge Storage</b>.",
      ),
    );
  }
  if (willDisband) {
    terms.push(
      t(
        "Это последний герой в отряде — <b>отряд будет распущен</b>" +
          (hasCargo ? " (весь груз перейдёт на склад города)." : "."),
        "This is the last hero in the company — <b>the company will be disbanded</b>" +
          (hasCargo ? " (all cargo will be deposited in the town)." : "."),
      ),
    );
  }

  return (
    '<div class="gov-confirm">' +
    '<div class="gov-confirm-head">' +
    portrait(h) +
    "<div><b>" +
    esc(heroName(h, lang)) +
    " · " +
    t("ур. ", "Lv. ") +
    lv +
    "</b><small>" +
    esc(W.siteName(c, lang)) +
    " · " +
    terrainName(W.tile(g, c)) +
    "</small></div></div>" +
    '<section class="gov-confirm-box is-gain"><h4>' +
    t("Что получит поселение", "What the settlement gains") +
    "</h4><ul>" +
    gains.map((s) => "<li>" + s + "</li>").join("") +
    "</ul></section>" +
    '<section class="gov-confirm-box is-warn"><h4>' +
    t("Условия и ограничения", "Terms & trade-offs") +
    "</h4><ul>" +
    terms.map((s) => "<li>" + s + "</li>").join("") +
    "</ul></section>" +
    '<div class="dialog-actions confirm-actions">' +
    btn(
      "confirmAssignGovernor:" + c.id + ":" + h.id,
      t("Подтвердить назначение", "Confirm assignment"),
      "star",
      "primary",
    ) +
    btn("close", t("Отмена", "Cancel"), "", "soft") +
    "</div></div>"
  );
}
