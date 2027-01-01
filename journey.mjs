import * as W from "./world.mjs";
import * as H from "./hero.mjs";
import { t, lang, esc, btn, icon } from "./ui.mjs";

const { crew, party, cities, sum, distance, siteAt, tile, idx } = W;
const hr = (n) => n + t(" ч", " h");
const named = (c) => esc(W.siteName(c, lang));

export const resource = (k) =>
  W.NAMES.res[W.RES.indexOf(k)][lang === "ru" ? 0 : 1];

export const benefit = (k) =>
  ({
    food: t(
      "Еда поддерживает рост населения",
      "Food sustains population growth",
    ),
    wood: t(
      "Древесина ускоряет рост населения",
      "Wood speeds up population growth",
    ),
    stones: t(
      "Камень развивает логистику и связывает поселения",
      "Stone develops logistics and connects towns",
    ),
    herbs: t(
      "Травы ускоряют лечение на отдыхе",
      "Herbs speed up healing at rest",
    ),
    ore: t(
      "Кузница из руды входит в Топ-3 королевства, ускоряя ковку до 1 предмета в день и повышая редкость",
      "Ore builds a smithy; your top 3 smithies drive forging speed (up to 1/day) and rarity",
    ),
    gems: t("Самоцветы усиливают оборону", "Gems strengthen defences"),
  })[k];

const facility = (k) =>
  W.NAMES.facilities[W.RES.indexOf(k)][lang === "ru" ? 0 : 1];

export const severe = (h) => h.health.damage >= h.health.mainStat * 100;

export const threatened = (g, c) =>
  g.enemies.some((e) => !e.plane && distance(c, e) <= 1) ||
  (g.armies || []).some(
    (a) =>
      a.level > 0 &&
      W.isAtWar(g, a.factionId, c.factionId || 0) &&
      distance(c, a) <= 1,
  );

export const townBlock = (g, c) =>
  threatened(g, c)
    ? t("Осада остановила производство", "Siege has stopped production")
    : c.hub
      ? t(
          "Склад копит запасы без улучшений",
          "A hub stores supplies without upgrading",
        )
      : cities(g).some((s) => s.capital && !c.capital)
        ? t(
            "Улучшения идут только в Центре снабжения",
            "Only the Supply focus town upgrades",
          )
        : null;

export function replacement(g) {
  const team = crew(g),
    line = team.filter((h) => h.groupId === 1);
  const out = line
    .filter(severe)
    .sort((a, b) => a.partyPosition - b.partyPosition)[0];
  const fresh = team.find((h) => h.groupId !== 1 && !severe(h));
  const slot =
    [1, 2, 3, 4, 5].find((n) => !line.some((h) => h.partyPosition === n)) ??
    out?.partyPosition;
  if (slot && fresh)
    return {
      fresh,
      out: line.find((h) => h.partyPosition === slot),
      slot,
    };
  return null;
}

export function cargo(p) {
  return W.RES.filter((k) => p.res[k])
    .map((k) => resource(k) + ": " + p.res[k])
    .join(" · ");
}

export function delivery(g, c) {
  const army = W.activeArmy(g);
  const deliverers = army ? W.armyDeliverPool(g, army) : null;
  const members = army
    ? deliverers.length
      ? deliverers
      : W.armyParties(g, army)
    : [party(g)];
  const totalRes = {};
  for (const k of W.RES) {
    totalRes[k] = members.reduce((n, q) => n + (q.res[k] || 0), 0);
  }
  if (!sum(totalRes))
    return t(
      "Рюкзаки пусты. Соберите местный ресурс.",
      "Bags empty. Gather local supplies.",
    );
  const ready = W.RES.filter(
    (k) =>
      totalRes[k] &&
      c.resourseCurrent[k] < c.resourseNeed[k] &&
      totalRes[k] + c.resourseCurrent[k] >= c.resourseNeed[k],
  );
  return (
    t("Весь груз: ", "Entire cargo: ") +
    cargo({ res: totalRes }) +
    (ready.length && !c.hub && !townBlock(g, c)
      ? "<br>" +
        t("Даст прирост: ", "Will upgrade: ") +
        ready.map((k) => resource(k)).join(", ")
      : "")
  );
}

function reportLine(kind, text) {
  const symbol = {
    battle: "swords",
    heal: "heart",
    build: "castle",
    stock: "bag",
    time: "clock",
    event: "book",
  }[kind];
  return (
    '<p class="event-line event-' +
    kind +
    '">' +
    icon(symbol, 18) +
    "<span>" +
    text +
    "</span></p>"
  );
}

export function journalEntry(e) {
  if (["rare3", "rare4", "rare5"].includes(e.kind))
    return '<p class="event-line ig-alert event-' + e.kind + '">' + esc(e[lang]) + "</p>";
  // Older journals only have translated messages.
  const kind =
    ["battle", "contact", "siege"].includes(e.kind) ||
    /Победа|Поражение|противник|атакой|Бой ополчения|разрушено|монстр|Страж (печати|врат)/i.test(
      e.ru,
    )
      ? "battle"
      : e.kind === "heal" || /отдыхал|лечение отряда/i.test(e.ru)
        ? "heal"
        : e.kind === "build" ||
            /Основано|Назначена столица|Ресурсы перенаправлены| · (Продовольствие|Дороги|Логистика|Рост поселения|Лечение|Кузница|Оборона|Ремесло) \d/.test(
              e.ru,
            )
          ? "build"
          : /Собрано|доставлено|подношение/i.test(e.ru)
            ? "stock"
            : /Начался день/.test(e.ru)
              ? "time"
              : "event";
  return reportLine(kind, esc(e[lang]));
}

export function report(g, full = false) {
  const r = g.dawn;
  if (!r) return "";
  const changes = (r.rare || []).map((e) => esc(e[lang]));
  const rows = { battle: [], heal: [], build: [], stock: [], time: [] };
  for (const event of r.battles || []) rows.battle.push(esc(event[lang]));
  function add(kind, text) {
    rows[kind].push(text);
    changes.push(text);
  }
  for (const batch of r.items || []) {
    if (batch.town) {
      add(
        "build",
        esc(batch.town[lang]) +
          t(" · Кузня · ур. ", " · Smithy · Lv. ") +
          batch.level +
          " × " +
          batch.made +
          (batch.recycled
            ? t(" · Утилизировано ", " · Recycled ") +
              batch.recycled +
              t(" · Золото +", " · Gold +") +
              batch.gold
            : ""),
      );
    } else if (batch.slot) {
      const itemLabel =
        batch.slot === "weapon"
          ? H.weaponName(batch.equipmentClass, lang)
          : H.armourName(batch.equipmentClass, lang);
      if (batch.sacred) {
        add(
          "build",
          t("Святая кузня · ", "Holy Forge · ") +
            itemLabel +
            " (T6) · " +
            t("−", "−") +
            batch.gold.toLocaleString(lang) +
            t(" з.", " g"),
        );
      } else {
        add(
          "build",
          t("Кузницы королевства · ", "Kingdom smithies · ") +
            itemLabel +
            " (T" +
            batch.tier +
            ")" +
            (batch.recycled
              ? t(" · Утилизировано · Золото +", " · Recycled · Gold +") + batch.gold
              : ""),
        );
      }
    }
  }
  for (const c of r.towns) {
    const output = r.output.find((o) => o.id === c.id);
    const title = esc(c.name[lang]);
    const benefits = c.upgrades.map(
      (u) =>
        facility(u.key) +
        " " +
        u.level +
        (u.spent ? " (" + resource(u.key) + " −" + u.spent + ")" : ""),
    );
    if (c.lost) add("battle", title + t(" разрушено", " destroyed"));
    else {
      if (c.blocked)
        add(
          "battle",
          title +
            t(" · добыча остановлена осадой", " · production halted by siege"),
        );
      if (benefits.length) add("build", title + " · " + benefits.join(", "));
      if (output || c.delta)
        add(
          "stock",
          title +
            " · " +
            [
              output ? resource(output.key) + " +" + output.amount : "",
              c.delta
                ? t("жители ", "residents ") +
                  (c.delta > 0 ? "+" : "") +
                  c.delta
                : "",
            ]
              .filter(Boolean)
              .join(" · "),
        );
    }
  }
  if (r.threats.length)
    add(
      "battle",
      t("Обнаружены враги", "Enemies spotted") +
        " · " +
        r.threats.map((e) => e.x + ", " + e.y).join(" / "),
    );
  const healed = g.heroes.filter((h) => r.healed.includes(h.id));
  if (healed.length)
    add(
      "heal",
      t("Лечение", "Healing") +
        " · " +
        healed.map((h) => esc(H.heroName(h, lang))).join(", "),
    );
  const recovery = r.recovery.find((v) => v.id === g.selected);
  if (recovery)
    add(
      "time",
      t("Сутки +24 ч · восстановление −", "New day +24 h · recovery −") +
        hr(recovery.hours),
    );
  if (full)
    return (
      '<div class="sun-report">' +
      (r.rare || []).map(journalEntry).join("") +
      Object.entries(rows)
        .map(([kind, lines]) => lines.map((v) => reportLine(kind, v)).join(""))
        .join("") +
      "</div>"
    );
  return btn(
    "dawn",
    t("Итоги дня", "Day report") + " · " + (changes[0] || g.day),
    "sun",
    "dawn-line",
  );
}

export function dayHeadline(g) {
  const d = g.dawn,
    up = d.towns.find((c) => c.upgrades.length),
    lost = d.towns.find((c) => c.lost || c.blocked);
  const day = t("День ", "Day ") + g.day + " · ";
  if (lost)
    return (
      day +
      lost.name[lang] +
      (lost.lost
        ? t(" разрушено", " destroyed")
        : t(" под осадой", " under siege"))
    );
  if (up)
    return (
      day +
      up.name[lang] +
      " · " +
      up.upgrades.map((u) => facility(u.key) + " " + u.level).join(", ")
    );
  const h = d.recovery.find((v) => v.id === g.selected)?.hours ?? 0;
  return (
    day +
    t("Доступно ", "Available ") +
    hr(party(g).move) +
    t(" · на отдых ушло ", " · recovery ") +
    hr(h)
  );
}

export function development(g, c) {
  const last = g.lastDelivery || g.journey?.lastDelivery;
  const k = last?.city === c.id ? last.keys[0] : W.RES[tile(g, c)];
  if (!k) return "";
  const stock = c.resourseCurrent[k],
    need = c.resourseNeed[k],
    level = c.resourseLevel[k];
  if (!stock && !level && !last) return "";
  const made = g.dawn?.towns
    ?.find((v) => v.id === c.id)
    ?.upgrades.find((u) => u.key === k);
  return (
    '<button data-act="' +
    (distance(party(g), c) ? "inspectCity:" + c.id : "localTown") +
    '" class="town-progress"><span>' +
    facility(k) +
    " " +
    level +
    "</span><span>" +
    resource(k) +
    " " +
    stock +
    "/" +
    need +
    '</span><i style="--fill:' +
    Math.min(100, (stock / need) * 100) +
    '%"></i>' +
    (!townBlock(g, c) && stock >= need
      ? "<small>" +
        t("Сейчас запасов хватает", "Enough in stock now") +
        "</small>"
      : made
        ? "<small>" + t("Сегодня улучшено", "Upgraded today") + "</small>"
        : "") +
    "</button>"
  );
}

export function network(g, s) {
  const r = W.effectiveFacilityLevel(g, s, "stones"),
    food = Math.max(
      0,
      Math.floor(s.humans / 10) - W.effectiveFacilityLevel(g, s, "food"),
    );
  const stocks = s.resourseCurrent;
  const status = threatened(g, s)
    ? t("Осада. Жители не работают.", "Under siege. Production paused.")
    : stocks.food <= food
      ? t("Для роста нужно ещё еды — ", "More food needed for growth — ") +
        (food + 1 - stocks.food)
      : t("Еды в запасе — ", "Food stored — ") + stocks.food;
  return `<section class="supply"><div><b>${named(s)} · ${resource(W.RES[tile(g, s)])} ×${g.rich[idx(s.x, s.y, g)] / 5}</b><p>${status} · ${t("расход в день ", "daily use ")}${food}</p>
   ${t("Логистика ур. ", "Logistics Lv. ")}${r}</div></section>`;
}
