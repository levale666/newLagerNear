import * as W from "./world.mjs";
import * as I from "./gear.mjs";
import { risk, riskName, estimateText } from "./tactics.mjs";
import * as H from "./hero.mjs";
import { t, lang, esc, btn, ib, icon, labelLine } from "./ui.mjs";
const { crew, party, cities, sum, distance, enemyAt, siteAt, tile, idx } = W;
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
const atTown = (g) => (siteAt(g)?.type === "city" ? siteAt(g) : null);
export const severe = (h) => h.health.damage >= h.health.mainStat * 100;
export const threatened = (g, c) =>
  g.enemies.some((e) => !e.plane && distance(c, e) <= 1) ||
  (g.armies || []).some((a) => a.level > 0 && W.isAtWar(g, a.factionId, c.factionId || 0) && distance(c, a) <= 1);
export const townBlock = (g, c) =>
  threatened(g, c)
    ? t("Осада остановила производство", "Siege has stopped production")
    : c.hub
      ? t(
          "Склад копит запасы без улучшений",
          "A hub stores supplies without upgrading",
        )
      : cities(g).some((s) => s.capital && !c.capital)
        ? t("Улучшения идут только в Центре снабжения", "Only the Supply focus town upgrades")
        : null;
function roadGoal(g) {
  const list = cities(g);
  if (list.length < 2) return null;
  const cap = list.find((v) => v.capital);
  const saved = g.journey?.road;
  let source =
    cap ||
    list.find((s) => s.id === saved?.from) ||
    [...list].sort(
      (a, b) => b.resourseLevel.stones - a.resourseLevel.stones,
    )[0];
  let dest =
    list.find((s) => s !== source && s.id === saved?.to) ||
    list
      .filter((s) => s !== source)
      .sort((a, b) => distance(a, source) - distance(b, source))[0];
  if (!cap && dest.resourseLevel.stones > source.resourseLevel.stones)
    [source, dest] = [dest, source];
  return {
    source,
    dest,
    need: W.roadNeed(source, dest),
    linked: W.roadLinks(g, source).includes(dest),
  };
}
export function progress(g, event) {
  if (!g.journey) {
    const logs = g.log.filter((e) => (e.world ?? 1) === W.worldNumber(g));
    g.journey = {
      move:
        g.day > 1 ||
        cities(g).length > 0 ||
        (g.tutorial >= 2 && g.tutorial < 6),
      gather:
        g.parties.some((p) => sum(p.res) > 0) ||
        logs.some((e) => e.en?.startsWith("Gathered ")),
      deliver: logs.some((e) => e.en?.startsWith("Delivered ")),
      victory: logs.some((e) => e.en?.startsWith("Victory.") || (e.kind==="battle" && e.en?.includes(" · Victory."))),
      upgradeGear: g.heroes.some((h) => h.weapon.level || h.armour.level),
      track: 0,
    };
  }
  const j = g.journey;
  if (event) j[event] = true;
  const road = roadGoal(g);
  if (road && (j.road?.from !== road.source.id || j.road?.to !== road.dest.id))
    j.road = { from: road.source.id, to: road.dest.id };
  if (!road || !road.linked) j.roadRead = false;
  if (cities(g).length) j.build = true;
  if (cities(g).length > 1) j.expand = true;
  if (g.parties.length > 1) j.split = true;
  if (cities(g).some((c) => sum(c.resourseLevel) > 0)) j.growth = true;
  if (cities(g).some((c) => c.resourseLevel.ore > 0)) j.smith = true;
  if (g.closed || g.stage) j.seal = true;
  if (g.closed || g.stage === 2) j.offer = true;
  return j;
}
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
    return { slot, fresh, out: line.find((h) => h.partyPosition === slot) };
}
const dirs = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
// Search only revealed terrain. An encounter can be a destination, never a shortcut.
export function route(g, matches) {
  const p = party(g),
    queue = [p],
    visited = new Uint8Array(g.seen.length),
    occupied = new Set(g.enemies.map(e => idx(e.x, e.y, g))),
    bridges = new Set(cities(g).map(c => idx(c.x, c.y, g)));
  visited[idx(p.x, p.y, g)] = 1;
  for (let n = 0; n < queue.length; n++) {
    const a = queue[n];
    if (n && matches(a)) {
      const path = [];
      let q = a;
      while (q !== p) {
        path.push({ x: q.x, y: q.y });
        q = queue[q.parent];
      }
      return path.reverse();
    }
    const from = idx(a.x, a.y, g);
    if (n && occupied.has(from)) continue;
    for (const [dx, dy] of dirs) {
      const x = a.x + dx,
        y = a.y + dy,
        k = idx(x, y, g);
      if (!W.valid(x, y, g) || !g.seen[k] || visited[k]) continue;
      const b = { x, y, parent: n };
      if (
        tile(g, a) === 5 &&
        tile(g, b) === 5 &&
        !bridges.has(from) &&
        !bridges.has(k)
      )
        continue;
      visited[k] = 1;
      queue.push(b);
    }
  }
  return [];
}
export const chapters = () => [
  t("Первые шаги", "First steps"),
  t("Новый дом", "A new home"),
  t("Первая угроза", "First threat"),
  t("Сталь и мастерство", "Steel and craft"),
  t("Города и логистика", "Towns and logistics"),
  t("За Пеленой", "Beyond the Veil"),
];
export function completed(g) {
  const j = progress(g);
  return [
    !!j.move && g.day > 1,
    !!(j.build && j.deliver && j.growth),
    !!j.victory,
    !!j.upgradeGear,
    !!roadGoal(g)?.linked,
    !!(g.finished || g.closed >= W.MAX_WAVES),
  ];
}
function topic(g) {
  const j = progress(g),
    towns = cities(g);
  if (j.track && !completed(g)[j.track - 1]) return j.track;
  if (g.stage || g.closed || j.seeking) return 6;
  if (!towns.length) return j.move ? 2 : 1;
  if (!j.deliver || !j.growth) return 2;
  if (!j.passExpand && (!completed(g)[4] || !j.roadRead)) return 5;
  if (!j.upgradeGear && !j.passSmith) return 4;
  if (!j.victory && g.enemies.some((e) => g.seen[idx(e.x, e.y, g)])) return 3;
  if (!j.track) return 5;
  return 6;
}
export function advice(g) {
  const p = party(g),
    j = progress(g),
    team = crew(g),
    towns = cities(g),
    c = atTown(g),
    bag = sum(p.res),
    phase = g.stage;
  let chapter = topic(g);
  const goal = (title, why, act = "", label = "", path = []) => ({
    chapter,
    title,
    why,
    act,
    label,
    path,
  });
  const end = (why) =>
    goal(
      g.parties.length > 1
        ? t("Перед завершением дня", "Before ending the day")
        : t("Завершите день", "End the day"),
      why +
        (g.parties.length > 1
          ? t(
              " Сначала проверьте часы остальных отрядов.",
              " Check the other companies’ hours first.",
            )
          : ""),
      "world:end",
      t("Завершить день", "End day"),
    );
  function work(key, title, why, cost) {
    const err = W.can(g, key);
    if (err === "time" || err === "fatigue") {
      const reason =
        err === "time"
          ? t("Нужно ", "Requires ") +
            hr(cost) +
            t(", осталось ", ", left ") +
            hr(p.move)
          : t("Отряд устал. Нужен отдых.", "Your company needs rest.");
      if (err === "fatigue" && p.move > 0)
        return goal(
          t("Снимите усталость", "Recover fatigue"),
          title + " · " + reason,
          "world:recover",
          t("Отдохнуть", "Rest"),
        );
      return end(title + " · " + reason);
    }
    if (err) {
      const anyTown = cities(g)[0];
      return goal(
        title,
        W.refusal(err)[lang],
        here ? "localTown" : anyTown ? "inspectCity:" + anyTown.id : "buildMenu:1",
        t("Поселение", "Settlement"),
      );
    }
    return goal(title, why, "world:" + key, hr(cost));
  }
  const go = (title, why, test) => {
    const path = route(g, test);
    if (!path.length)
      return goal(
        title,
        t(
          "Доступного пути пока нет. Исследуйте края открытой земли.",
          "No known route yet. Explore the edges of your map.",
        ),
        "map:fit",
        t("Обзор", "Overview"),
      );
    const step = path[0],
      cost = W.moveCost(g, p, step);
    if (W.can(g, "move", step))
      return end(
        t("Для шага нужно ", "A step needs ") +
          hr(cost) +
          t(". Усталость уйдёт за ночь.", ". Recover fatigue overnight."),
      );
    return goal(
      title,
      why,
      "step:" + step.x + ":" + step.y,
      (enemyAt(g, step) ? t("К бою", "Engage") : t("Шаг", "Step")) +
        " · " +
        hr(cost),
      path,
    );
  };
  const returnTo = (s, why) =>
    go(t("Вернитесь в ", "Return to ") + named(s), why, (q) => !distance(q, s));
  const nearest = (list) =>
    [...list].sort((a, b) => distance(a, p) - distance(b, p))[0];
  const foe = (e) => {
    const n = risk(g, e);
    if (n === 4) return goal(riskName(n), estimateText(g,e), "nav:heroes", t("Строй","Formation"));
    if (n >= 2)
      return goal(
        riskName(n) + t(" · сила врага ", " · enemy strength ") + e.level,
        t(
          "Оранжевый и красный — риск плена. Проверьте строй или уходите через Врата.",
          "Orange and red mean capture risk. Check ranks or escape via the waygate.",
        ),
        "nav:heroes",
        t("Строй", "Formation"),
      );
    return go(
      t("Перехватите монстров", "Intercept monsters"),
      riskName(n) +
        t(" · сила врага ", " · enemy strength ") +
        e.level +
        t(
          ". Щёлкните по соседнему врагу, чтобы атаковать. Правая кнопка покажет прогноз.",
          ". Click to engage an adjacent enemy. Right-click for a forecast.",
        ),
      (q) => !distance(q, e),
    );
  };
  const accessible = (e) => g.seen[idx(e.x, e.y, g)];
  const enemy = nearest(g.enemies.filter(accessible));
  const danger = nearest(
    g.enemies.filter(
      (e) => accessible(e) && towns.some((s) => distance(e, s) <= 1),
    ),
  );
  if (W.captured(g))
    return goal(
      t("Экспедиция захвачена", "Expedition captured"),
      t(
        "Пелена победила. Проверьте сохранения в меню.",
        "The Veil wins. Check saved games in the menu.",
      ),
      "pause",
      t("Меню", "Menu"),
    );
  if (enemyAt(g)) {
    chapter = 3;
    if (enemyAt(g).hold && !team.some((h) => !severe(h))) {
      const free = g.parties.find((v) => !enemyAt(g, v));
      return goal(
        t("Отряд в плену", "Company captured"),
        t(
          "Приведите другой отряд на эту клетку и победите. Или приведите свободный отряд к Вратам — перейдут и пленные.",
          "Send another company to defeat the captor here, or bring a free company to the waygate to rescue everyone.",
        ),
        free ? "company:" + free.id : "pause",
        t("Помощь", "Help"),
      );
    }
    if (replacement(g))
      return goal(
        t("Подготовьте строй", "Prepare your line"),
        t(
          "Свежий боец из резерва займёт место в строю.",
          "A fresh reserve can take a place in the line.",
        ),
        "replace",
        t("В строй", "Assign"),
      );
    return goal(
      riskName(risk(g, enemyAt(g))) +
        t(" · сила врага ", " · enemy strength ") +
        enemyAt(g).level,
      risk(g, enemyAt(g)) === 4 ? estimateText(g, enemyAt(g)) : risk(g, enemyAt(g)) >= 2
        ? t(
            "Можно попасть в плен. Проверьте резерв. Другой отряд сможет прийти на помощь.",
            "Capture is possible. Check reserves. Another company can come to your aid.",
          )
        : t(
            j.victory
              ? "Лидер усиливает здоровье и урон и подменяет раненых."
              : "В бою золотом отмечен тот, кто ходит. Нажмите на врага с подсветкой. Лидер может поменяться с союзником.",
            j.victory
              ? "Leaders boost HP and damage and can swap with wounded fighters."
              : "Gold marks the active fighter. Click a highlighted enemy to attack. Leaders may swap with allies.",
          ),
      "prepare",
      t("К бою", "Prepare"),
    );
  }
  if (W.blockedParty(g))
    return goal(
      t("Другой отряд в бою", "Another company is engaged"),
      t(
        "Помогите ему до конца дня.",
        "Resolve the encounter before nightfall.",
      ),
      "company:" + W.blockedParty(g).id,
    );
  if (W.isShadow(p))
    return goal(
      t("Изнанка · зачистка Пелены", "Shadow World · cleanse the Veil"),
      t(
        "Наступайте на фиолетовые клетки или используйте Освящение (24 ч), чтобы очищать Пелену и копить Тёмную Эссенцию. Выйдите живым через открытый Разрыв, чтобы зачислить добычу.",
        "Step onto purple tiles or use Consecration (24 h) to cleanse the Veil and gather Dark Essence. Exit alive through an open Tear to bank your loot.",
      ),
      "nav:magic",
      t("Пелена", "The Veil"),
    );
  if (chapter === 8) {
    const gate = g.sites.find((v) => v.type === "exit" && accessible(v)),
      hint = j.exitHint;
    const explain = t(
      "У Врат нужен один отряд. Текущий мир встанет на паузу со всеми городами; вещи в кузне, прогресс ковки и кровь монстров пропадут.",
      "One company at the gate takes everyone across. The current world pauses with its towns; items left in the smithy, forge progress, and monster blood are lost.",
    );
    if (gate && distance(p, gate))
      return go(
        t("К Вратам исхода", "Reach the waygate"),
        explain,
        (q) => !distance(q, gate),
      );
    if (
      !gate &&
      hint?.party === p.id &&
      hint.waypoint &&
      distance(p, hint.waypoint) &&
      distance(p, hint) < 10 &&
      route(g, (q) => !distance(q, hint.waypoint)).length
    )
      return go(
        t("Путь к Вратам", "Find the waygate"),
        esc(hint[lang]),
        (q) => !distance(q, hint.waypoint),
      );
    return work(
      "exit",
      gate
        ? t("Перейти в другой мир", "Leave this world")
        : t("Искать Врата исхода", "Seek the waygate"),
      explain,
      4,
    );
  }
  if (g.finished)
    return goal(
      t("Стадия зачистки мира", "World cleansing stage"),
      t(
        "Рост Пелены остановлен. Ищите Разрывы (в дни, кратные 10), очищайте Изнанку ради Тёмной Эссенции, взаимодействуйте с королевствами или откройте другой мир.",
        "Veil growth has stopped. Look for Tears (days divisible by 10), cleanse the Shadow World for Dark Essence, engage with kingdoms, or travel to another world.",
      ),
      "nav:magic",
      t("Пелена", "The Veil"),
    );
  const connected = chapter === 5 && !j.roadRead && roadGoal(g)?.linked;
  if (!connected && danger && !j.track && risk(g, danger) < 2) {
    chapter = 3;
    return foe(danger);
  }
  if (
    !j.track &&
    team.some(
      (h) => h.groupId === 1 && h.health.damage >= 50 * h.health.mainStat,
    ) &&
    !j.passHeal &&
    !connected &&
    !danger
  ) {
    chapter = 7;
    return goal(
      t("Восстановите строй", "Recover your line"),
      t(
        "Оставляйте отряду свободные часы и завершайте день — на рассвете они уйдут в лечение. В поселении с травами восстановление быстрее.",
        "Leave spare hours and end the day — unused hours heal your heroes at dawn. Towns with herbal facilities heal faster.",
      ) +
        " ×" +
        (1 + (c?.resourseLevel.herbs || 0)),
      "world:end",
      t("Завершить день", "End day"),
    );
  }
  const yieldAt = (q) => g.rich[idx(q.x, q.y, g)] / 5;
  const fertile = (q) => tile(g, q) === 0 && !enemyAt(g, q) && !siteAt(g, q);
  // Prefer rich plains (1.8–2.0 first) within a short journey.
  const bestPlain = (minYield = 0.2) => {
    for (const [n, rad] of [
      [2.0, 5],
      [1.8, 5],
      [1.8, 8],
      [1.6, 5],
      [1.4, 5],
      [1.2, 5],
      [1.0, 5],
      [0.8, 5],
      [0.6, 5],
      [0.4, 5],
      [0.2, 5],
    ]) {
      if (n < minYield) break;
      const routeTo = route(
        g,
        (q) => fertile(q) && yieldAt(q) >= n && distance(q, p) <= rad,
      );
      if (routeTo.length) return routeTo.at(-1);
    }
  };
  if (chapter === 1 && !j.move && !towns.length) {
    const hereRich = fertile(p) && yieldAt(p) >= 1.8;
    const better = hereRich
      ? yieldAt(p) < 2.0
        ? bestPlain(2.0)
        : null
      : bestPlain();
    if (hereRich && !better) {
      return work(
        "build",
        t("Основать поселение", "Found a settlement"),
        t(
          "Вы уже стоите на богатой равнине ×" +
            yieldAt(p).toFixed(1) +
            ". Можно сразу основать первое поселение прямо здесь.",
          "You are already standing on rich ×" +
            yieldAt(p).toFixed(1) +
            " plains. You can found your first settlement right here.",
        ),
        W.buildCost(g),
      );
    }
    const best = better;
    return go(
      t("Сделайте первый шаг", "Take the first step"),
      t(
        "Нажмите на соседнюю клетку с ценой хода. Всадник ведёт всех десятерых.",
        "Click an adjacent tile with a move cost. The rider leads all ten heroes.",
      ) +
        (best
          ? t(" Цель — равнина ×", " Goal — plains ×") + yieldAt(best)
          : ""),
      best ? (q) => !distance(q, best) : (q) => !enemyAt(g, q) && !siteAt(g, q),
    );
  }
  function build(second) {
    const title = second
      ? t("Основать второе поселение", "Found a second town")
      : t("Основать поселение", "Found a settlement");
    const safe = (q) =>
      !siteAt(g, q) &&
      g.enemies.every((e) => distance(q, e) > 1 || !accessible(e));
    const focus = towns[0];
    const best = second
      ? null
      : fertile(p) && yieldAt(p) >= 1
        ? p
        : bestPlain();
    const other = (q) => safe(q) && tile(g, q) !== tile(g, focus);
    const near = (q) => other(q) && distance(q, focus) <= 2;
    const rich = (q) => near(q) && yieldAt(q) >= 1;
    const ideal = second
      ? [rich, near, other].find((test) => test(p) || route(g, test).length) ||
        safe
      : (q) => safe(q) && (best ? !distance(q, best) : tile(g, q) === 0);
    if (!ideal(p) && route(g, ideal).length)
      return go(
        second
          ? t("Найдите другой ресурс", "Find another resource")
          : t("Найдите равнину", "Find the plains"),
        second
          ? t(
              "Желательно в двух шагах от первого. Тогда хватит логистики 2-го уровня.",
              "Aim for two steps from home so level 2 logistics can connect them.",
            )
          : t(
              "Для еды ищите богатую равнину. При ×2 жители добудут в среднем в 10 раз больше, чем при ×0,2.",
              "Seek rich plains for food. At ×2 towns yield about ten times as much as at ×0.2.",
            ),
        ideal,
      );
    if (!safe(p))
      return go(
        t("Найдите свободную землю", "Find open ground"),
        t("Враг рядом мешает стройке.", "Nearby enemies prevent building."),
        safe,
      );
    return work(
      "build",
      title + " · ×" + yieldAt(p),
      t(
        "Множитель влияет на добычу жителей. Пока в клетке есть Пелена, основание поселения может привлечь монстров (проверьте «Заглянуть за Пелену»). Подготовьте строй в разделе «Герои».",
        "Yield affects town production. While Veil remains on the tile, founding a town may attract monsters (check «Read the Veil»). Prepare your line in Heroes.",
      ),
      W.buildCost(g),
    );
  }
  if (!towns.length) {
    chapter = 2;
    return build(false);
  }
  const base = towns.find((v) => v.capital) || c || nearest(towns);
  const unload = (s) =>
    distance(s, p)
      ? returnTo(
          s,
          t(
            "Передайте груз жителям. Улучшения происходят утром.",
            "Deliver your cargo. Buildings upgrade at dawn.",
          ),
        )
      : work(
          "deliver",
          t("Передайте ресурсы", "Deliver supplies"),
          t(
            "Разгрузите весь отряд здесь. Жители используют припасы утром.",
            "Unload the whole company here. Residents use supplies at dawn.",
          ),
          3,
        );
  function material(key, s) {
    if (
      p.res[key] >= s.resourseNeed[key] - s.resourseCurrent[key] ||
      bag + team.length * 10 > team.length * 100
    )
      return unload(s);
    const available = (q) => !enemyAt(g, q) && W.RES[tile(g, q)] === key;
    const left = Math.max(
      0,
      s.resourseNeed[key] - s.resourseCurrent[key] - p.res[key],
    );
    const reason =
      (key === "stones"
        ? named(s) +
          t(" · логистика ", " · logistics ") +
          s.resourseLevel.stones +
          " → " +
          (s.resourseLevel.stones + 1)
        : benefit(key)) +
      " · " +
      (key === "stones"
        ? t("на месте ", "town ") +
          s.resourseCurrent[key] +
          "/" +
          s.resourseNeed[key] +
          " · "
        : "") +
      t("добрать ", "gather ") +
      left +
      t(", за сбор +", ", per trip +") +
      team.length * 10 +
      (p.res[key] ? t(", везём ", ", carrying ") + p.res[key] : "");
    if (available(p))
      return work(
        "gather",
        t(
          "Соберите " +
            ["еду", "камень", "древесину", "травы", "руду", "самоцветы"][
              W.RES.indexOf(key)
            ],
          "Gather " + resource(key).toLowerCase(),
        ),
        reason,
        12,
      );
    if (!route(g, available).length) {
      const edge = (q) =>
        !enemyAt(g, q) &&
        dirs.some(
          ([x, y]) =>
            W.valid(q.x + x, q.y + y, g) && !g.seen[idx(q.x + x, q.y + y, g)],
        );
      if (route(g, edge).length)
        return go(
          t("Разведайте край карты", "Scout the fog"),
          resource(key) +
            t(
              " поблизости не видно. Исследуйте туман рядом с поселением.",
              " is out of sight. Reveal more terrain near town.",
            ),
          edge,
        );
    }
    return go(
      t(
        "Найдите " +
          ["равнину", "холмы", "лес", "болото", "горы", "реку"][
            W.RES.indexOf(key)
          ],
        "Find " + W.NAMES.terrain[W.RES.indexOf(key)][1].toLowerCase(),
      ),
      reason,
      available,
    );
  }
  function waitUpgrade(s, key) {
    if (s.hub) {
      if (distance(p, s))
        return returnTo(
          s,
          t("Склад не улучшает постройки.", "Hubs do not upgrade facilities."),
        );
      return goal(
        t("Возобновите развитие", "Resume development"),
        t(
          "Склад копит запасы. Отключите этот режим для улучшений.",
          "Hubs stockpile supplies. Turn off hub mode to upgrade.",
        ),
        "world:hub",
        t("Снять режим склада", "Disable hub"),
      );
    }
    if (threatened(g, s) && danger) return foe(danger);
    if (s.resourseCurrent[key] >= s.resourseNeed[key])
      return end(
        facility(key) +
          t(
            " · запасов хватает для развития.",
            " · enough supplies to upgrade.",
          ),
      );
  }
  if (chapter === 2 && (!j.growth || !j.deliver)) {
    if (bag) return unload(base);
    const ready = W.RES.find(
      (k) => base.resourseCurrent[k] >= base.resourseNeed[k],
    );
    if (ready && !j.growth) return waitUpgrade(base, ready);
    const woods = route(g, (q) => tile(g, q) === 2 && !enemyAt(g, q));
    const key =
      tile(g, p) === 2 || (woods.length && woods.length <= 2)
        ? "wood"
        : W.RES[tile(g, base)];
    if (base.hub) return waitUpgrade(base, key);
    return material(key, base);
  }
  if (chapter === 3 && !j.victory) {
    if (enemy) return foe(enemy);
    return goal(
      t("Разведайте окрестности", "Scout the area"),
      t(
        "Пока врагов не видно. Исследуйте туман или выберите следующую главу.",
        "No enemies in sight. Explore or choose the next chapter.",
      ),
      "next",
      t("Все цели", "All goals"),
    );
  }
  if (chapter === 4 && !j.upgradeGear) {
    const smith = nearest(towns.filter((s) => s.resourseLevel.ore));
    if (smith) {
      const ready = g.forge.pile.length || g.forge.store.length;
      if (ready && !atTown(g)) return returnTo(nearest(towns),
        t("В своём поселении можно надеть готовый предмет.","Visit one of your towns to equip a finished item."));
      const fs = I.forgeStatus(g);
      const speedText = fs.daily > 0
        ? t(
            "Откройте «Кузню» сверху. Топ-3 свободные кузницы дают +" +
              Math.round(fs.daily * 10) / 10 +
              " очк./утро (" +
              Math.round(fs.work) +
              "/100 · до предмета ~" +
              fs.days +
              " дн.).",
            "Open Smithy above. Your top 3 unbesieged smithies produce +" +
              Math.round(fs.daily * 10) / 10 +
              " pts/dawn (" +
              Math.round(fs.work) +
              "/100 · ~" +
              fs.days +
              " d to next item).",
          )
        : t(
            "Откройте «Кузню» сверху. Сейчас все кузницы под осадой — освободите город, чтобы возобновить ковку.",
            "Open Smithy above. All smithies are currently under siege — relieve a town to resume forging.",
          );
      return goal(ready?t("Наденьте предмет","Equip an item"):t("Дождитесь первой вещи","Wait for an item"),
        ready?t("В «Кузне» выберите героя, затем вещь и нажмите «Надеть».","Open Smithy, pick a hero and an item, then press Equip."):
        speedText,
        "world:forge",t("Кузня","Smithy"));
    }
    const ready = waitUpgrade(base, "ore");
    if (ready) return ready;
    return material("ore", base);
  }
  if (chapter === 5) {
    if (towns.length < 2 && !j.passExpand) return build(true);
    const road = roadGoal(g);
    if (road && !j.passExpand) {
      const { source, dest, need, linked } = road;
      const names = named(source) + " ↔ " + named(dest);
      if (linked && !j.roadRead)
        return goal(
          t("Города соединены", "Towns connected"),
          names +
            ". " +
            (threatened(g, source)
              ? t(
                  "Логистика налажена, но осада остановила обмен.",
                  "Logistics linked. Siege suspends trade.",
                )
              : source.capital
                ? t(
                    "Ресурсы перенаправляются в этот город по сети логистики.",
                    "Supplies are redirected into this town via logistics.",
                  )
                : t(
                    "Теперь города делят запасы каждое утро. Можно выбрать следующую цель.",
                    "Towns now share their stocks each morning. Choose the next goal.",
                  )),
          "next",
          t("Цели Пути", "Journey goals"),
        );
      if (!linked) {
        const level = source.resourseLevel.stones,
          stock = source.resourseCurrent.stones,
          cost = source.resourseNeed.stones;
        const task =
          waitUpgrade(source, "stones") || material("stones", source);
        const head =
          names + t(" · логистика ", " · logistics ") + level + "/" + need + ". ";
        const step =
          t("До уровня ", "For level ") +
          (level + 1) +
          t(" в городе «", " in ") +
          named(source) +
          t("» ", " ") +
          stock +
          "/" +
          cost +
          t(", везём ", ", carrying ") +
          p.res.stones +
          ". ";
        if (
          !source.hub &&
          !threatened(g, source) &&
          (task.act.startsWith("step:") ||
            ["world:deliver", "world:gather"].includes(task.act))
        ) {
          task.why =
            step +
            (stock + p.res.stones >= cost
              ? level + 1 < need
                ? t(
                    "Этого хватит на ближайшее улучшение. Связь появится на уровне ",
                    "Enough for the next upgrade. Connection at level ",
                  ) +
                  need +
                  "."
                : t(
                    "Передайте камень и дождитесь утра.",
                    "Deliver stone and wait for dawn.",
                  )
              : bag + team.length * 10 > team.length * 100
                ? t("Рюкзаки полны. Разгрузитесь.", "Bags full. Unload first.")
                : t("Нужно ещё ", "Still needed ") +
                  (cost - stock - p.res.stones) +
                  ".");
        }
        if (
          task.act === "world:end" &&
          stock >= cost &&
          !source.hub &&
          !threatened(g, source)
        )
          task.why =
            t("Камня хватает для уровня ", "Enough stone for level ") +
            (level + 1) +
            (level + 1 < need
              ? t(
                  ". До соединения городов ещё уровней — ",
                  ". More levels after this one — ",
                ) +
                (need - level - 1)
              : t(". Утром проверьте связь.", ". Check the link at dawn."));
        task.why = head + task.why;
        return task;
      }
    }
    return goal(
      t("Готовы к походу?", "Ready to venture out?"),
      t(
        "Перенаправление ресурсов остановит улучшения и обратную подачу еды в другие города — включайте его точечно. В главе «За Пеленой» вы сначала безопасно добудете кровь монстров и сами выберете город-очаг для трёх волн.",
        "Redirecting supplies pauses upgrades and reverse food supply to other towns — use it selectively. In Beyond the Veil you safely gather monster blood first and choose the anchor city for the three waves.",
      ),
      "next",
      t("Главы пути", "Chapters"),
    );
  }
  chapter = 6;
  const altar = nearest(towns);
  if (phase === 1) {
    const carrier = g.parties.find((q) => q.blood > 0);
    if (!p.blood && carrier)
      return goal(
        t("Смените отряд", "Switch companies"),
        esc(W.partyName(carrier, lang)) +
          t(" несёт кровь монстров к выбранному городу.", " carries monster blood to a chosen city."),
        "company:" + carrier.id,
        t("Отряд", "Company"),
      );
    if (p.blood) {
      if (!atTown(g) && altar)
        return returnTo(
          altar,
          t("Принесите кровь в выбранный город, чтобы окропить его.", "Bring blood to your chosen city to anoint it."),
        );
      return work(
        "offer",
        t("Окропить кровью монстра", "Anoint with monster blood"),
        t(
          "Этот город станет целью осады Стража и волн из порталов-спаунеров.",
          "This city becomes the siege target of the Guardian and portal spawner waves.",
        ),
        4,
      );
    }
    if (enemy) return foe(enemy);
    const fogEdge = route(
      g,
      (q) =>
        !enemyAt(g, q) &&
        dirs.some(
          ([dx, dy]) =>
            W.valid(q.x + dx, q.y + dy, g) && !g.seen[idx(q.x + dx, q.y + dy, g)],
        ),
    );
    if (fogEdge.length) {
      const dest = fogEdge.at(-1);
      return go(
        t("Разведайте туман в поисках стаи", "Scout the fog for a monster pack"),
        t(
          "На открытой карте нет стай монстров. Откройте край тумана или развивайте поселения, пока не встретите врага за кровь монстров.",
          "No monster pack is in sight. Scout the fog edge or develop towns until a pack appears for monster blood.",
        ),
        (q) => !distance(q, dest),
      );
    }
    const anyTown = towns[0];
    return goal(
      t("Победите любую стаю монстров", "Defeat any monster pack"),
      t(
        "На видимой карте пока нет стай — развивайте города или завершите день, чтобы дождаться появления врага.",
        "No packs are visible right now — develop towns or end the day until a monster pack appears.",
      ),
      anyTown ? "inspectCity:" + anyTown.id : "world:end",
      anyTown ? t("К поселению", "Open town") : t("Завершить день", "End day"),
    );
  }
  if (phase === 2) {
    const boss = W.activeBoss(g);
    const anchor = g.crisis ? towns.find((q) => q.id === g.crisis.cityId) : null;
    if (boss) {
      if (W.isVisible(g, boss))
        return goal(
          t("Уничтожьте Стража врат", "Defeat the Rift Guardian"),
          t("Страж замечен (сила ", "Guardian spotted (strength ") +
            boss.level +
            t(") — перехватите его на пути к ", ") — intercept it before it reaches ") +
            (anchor ? named(anchor) : t("городу-очагу", "the anchor city")) +
            ".",
          "gotoTarget:" + boss.id,
          t("К Стражу", "To Guardian"),
        );
      return goal(
        t("Уничтожьте Стража врат", "Defeat the Rift Guardian"),
        t(
          "Пока Страж жив, порталы-спаунеры нельзя закрыть. Он идёт строго к городу ",
          "Portals cannot be destroyed while the Guardian lives. It marches straight for ",
        ) +
          (anchor ? named(anchor) : t("очагу", "the anchor city")) +
          ".",
        "nav:magic",
        t("Пелена", "Veil"),
      );
    }
    const remPortals = W.activeSpawners(g).length;
    const sp = nearest(W.activeSpawners(g).filter((q) => W.siteVisible(g, q)));
    if (sp && accessible(sp)) {
      if (distance(p, sp))
        return go(
          t("Дойдите до портала-спаунера", "Reach the portal spawner"),
          named(sp) +
            t(" · осталось порталов в волне: ", " · portals left in wave: ") +
            remPortals +
            ".",
          (q) => !distance(sp, q),
        );
      return work(
        "rift",
        t("Уничтожить портал", "Destroy portal"),
        t("Осталось порталов в волне: ", "Portals left in this wave: ") + remPortals + ".",
        4,
      );
    }
    return goal(
      t("Найдите портал-спаунер", "Locate the portal spawner"),
      t(
        "Страж повержен. Осталось порталов в волне: " +
          remPortals +
          " (счётчик волн обновится после последнего). Идите навстречу стаям монстров.",
        "The Guardian has fallen. Portals left in this wave: " +
          remPortals +
          " (wave counter advances after the last one). Follow incoming monster packs.",
      ),
      "map:fit",
      t("Обзор", "Overview"),
    );
  }
  return work(
    "seal",
    t("Начать битву с Пеленой", "Begin Veil battle"),
    t(
      "Откройте «Пелену» и начните подготовку (4 ч): сначала нужно победить любую стаю за кровь и самому выбрать город-очаг.",
      "Open The Veil and begin preparation (4 h): win monster blood from any pack first, then choose an anchor city.",
    ),
    4,
  );
}

export function cargo(p) {
  return W.RES.filter((k) => p.res[k])
    .map((k) => resource(k) + ": " + p.res[k])
    .join(" · ");
}
export function delivery(g, c) {
  const army = W.activeArmy(g);
  const members = army ? W.armyParties(g, army) : [party(g)];
  const totalRes = {};
  for (const k of W.RES) {
    totalRes[k] = members.reduce((n, q) => n + (q.res[k] || 0), 0);
  }
  if (!sum(totalRes)) return t("Рюкзаки пусты. Соберите местный ресурс.", "Bags empty. Gather local supplies.");
  const ready = W.RES.filter(k => totalRes[k] && c.resourseCurrent[k] < c.resourseNeed[k] &&
    totalRes[k] + c.resourseCurrent[k] >= c.resourseNeed[k]);
  return t("Весь груз: ", "Entire cargo: ") + cargo({ res: totalRes }) +
    (ready.length && !c.hub && !townBlock(g,c)
      ? "<br>" + t("Даст прирост: ", "Will upgrade: ") + ready.map(k => resource(k)).join(", ") : "");
}
function reportLine(kind, text) {
  const symbol = {battle:"swords",heal:"heart",build:"castle",stock:"bag",time:"clock",event:"book"}[kind];
  return '<p class="event-line event-'+kind+'">'+icon(symbol,18)+"<span>"+text+"</span></p>";
}
export function journalEntry(e) {
  if (["rare3","rare4","rare5"].includes(e.kind))
    return '<p class="event-line ig-alert event-'+e.kind+'">'+esc(e[lang])+'</p>';
  // Older journals only have translated messages.
  const kind = ["battle","contact","siege"].includes(e.kind) || /Победа|Поражение|противник|атакой|Бой ополчения|разрушено|монстр|Страж (печати|врат)/i.test(e.ru) ? "battle" :
    e.kind==="heal" || /отдыхал|лечение отряда/i.test(e.ru) ? "heal" :
    e.kind==="build" || /Основано|Назначена столица|Ресурсы перенаправлены| · (Продовольствие|Дороги|Логистика|Рост поселения|Лечение|Кузница|Оборона|Ремесло) \d/.test(e.ru) ? "build" :
    /Собрано|доставлено|подношение/i.test(e.ru) ? "stock" :
    /Начался день/.test(e.ru) ? "time" : "event";
  return reportLine(kind,esc(e[lang]));
}
export function report(g, full = false) {
  const r = g.dawn;
  if (!r) return "";
  const changes = (r.rare||[]).map(e=>esc(e[lang]));
  const rows = {battle:[],heal:[],build:[],stock:[],time:[]};
  for(const event of r.battles || []) rows.battle.push(esc(event[lang]));
  function add(kind,text) { rows[kind].push(text); changes.push(text); }
  for(const batch of r.items||[]) {
    if (batch.town) {
      add("build",esc(batch.town[lang])+t(" · Кузня · ур. "," · Smithy · Lv. ")+batch.level+" × "+batch.made+
        (batch.recycled?t(" · Утилизировано "," · Recycled ")+batch.recycled+t(" · Золото +"," · Gold +")+batch.gold:""));
    } else if (batch.slot) {
      const itemLabel = batch.slot === "weapon" ? H.weaponName(batch.equipmentClass, lang) : H.armourName(batch.equipmentClass, lang);
      if (batch.sacred) {
        add("build", t("Святая кузня · ","Holy Forge · ") + itemLabel + " (T6) · " + t("−","−") + batch.gold.toLocaleString(lang) + t(" з."," g"));
      } else {
        add("build", t("Кузницы королевства · ","Kingdom smithies · ") + itemLabel + " (T" + batch.tier + ")" +
          (batch.recycled ? t(" · Утилизировано · Золото +"," · Recycled · Gold +") + batch.gold : ""));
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
    if (c.lost) add("battle",title + t(" разрушено", " destroyed"));
    else {
      if (c.blocked)
        add("battle",
          title +
            t(" · добыча остановлена осадой", " · production halted by siege"),
        );
      if (benefits.length) add("build",title + " · " + benefits.join(", "));
      if (output || c.delta)
        add("stock",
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
    add("battle",
      t("Обнаружены враги", "Enemies spotted") +
        " · " +
        r.threats.map((e) => e.x + ", " + e.y).join(" / "),
    );
  const healed = g.heroes.filter((h) => r.healed.includes(h.id));
  if (healed.length)
    add("heal",
      t("Лечение", "Healing") +
        " · " +
        healed.map((h) => esc(H.heroName(h, lang))).join(", "),
    );
  const recovery = r.recovery.find((v) => v.id === g.selected);
  if (recovery)
    add("time",
      t("Сутки +24 ч · восстановление −", "New day +24 h · recovery −") +
        hr(recovery.hours),
    );
  if (full)
    return (
      '<div class="sun-report">' + (r.rare||[]).map(journalEntry).join("") +
      Object.entries(rows).map(([kind,lines]) => lines.map(v=>reportLine(kind,v)).join("")).join("") +
      "</div>"
    );
  return btn(
    "dawn",
    t("Итоги дня", "Day report") + " · " + (changes[0] || g.day),
    "sun",
    "dawn-line",
  );
}
// Keep the worker snapshot independent of inventory size and history.
// progress() has already initialized journey on the live world.
export function guideSnapshot(g) {
  return {
    selected: g.selected, size: g.size, day: g.day, jumps: g.jumps,
    stage: g.stage, closed: g.closed, finished: g.finished, journey: g.journey,
    terrain: Uint8Array.from(g.terrain), seen: Uint8Array.from(g.seen), rich: Uint8Array.from(g.rich),
    parties: g.parties, enemies: g.enemies, heroes: g.heroes, roads: g.roads || [],
    sites: g.sites.map(({ledger, smithyStart, ...site}) => site),
    forge: { pile: {length: g.forge.pile.length}, store: {length: g.forge.store.length}, work: g.forge.work || 0 },
  };
}
export function mission(g, ui, plan) {
  if (g?.tutorialWorld) {
    ui.path = [];
    return "";
  }
  const j = progress(g);
  if (j.off) {
    ui.path = [];
    return (
      '<div class="map-hud trail-head slim">' +
      btn("next", t("Что дальше?", "What's next?"), "compass", "quest-link") +
      "</div>"
    );
  }
  if (plan === null) {
    ui.path = [];
    return '<div class="map-hud trail-head slim" aria-busy="true">' +
      btn("next", t("Ищем путь…", "Finding a route…"), "compass", "quest-link") + "</div>";
  }
  const a = plan ?? advice(g);
  ui.path = j.fold ? [] : a.path;
  const short =
    chapters()[a.chapter - 1] ||
    (a.chapter === 8 ? t("Врата исхода", "Waygate") : t("Лечение", "Healing"));
  const heading =
    '<div class="quest-heading"><span class="grip" data-drag="path" title="' +
    t("Перетащить", "Drag") +
    '">⠿</span>' +
    btn("next", short, "compass", "quest-link") +
    ib(
      "fold",
      j.fold
        ? t("Развернуть цель", "Expand goal")
        : t("Свернуть цель", "Collapse goal"),
      j.fold ? "plus" : "minus",
      "tiny-icon",
    ) +
    "</div>";
  const later =
    a.act === "next"
      ? null
      : a.chapter === 8
        ? "passExit"
        : a.chapter === 7
          ? "passHeal"
          : a.chapter === 4
            ? "passSmith"
            : a.chapter === 5
              ? "passExpand"
              : null;
  const label =
    a.act === "next"
      ? a.label
      : a.path.length
        ? t("Показать шаг", "Show step")
        : t("Показать где", "Show where");
  const why = a.why;
  return (
    '<div class="map-hud trail-head ' +
    (j.fold ? "slim" : "") +
    '">' +
    heading +
    (j.fold
      ? ""
      : '<div class="quest-copy" aria-live="polite"><strong>' +
        a.title +
        "</strong>" +
        "<p>" +
        why +
        '</p></div><div class="quest-controls">' +
        btn(
          a.act === "next" ? "next" : "locate",
          a.act === "next" ? a.label : label,
          "pin",
          "quest-do",
        ) +
        (later ? btn(later, t("Позже", "Later"), "", "quest-link") : "") +
        "</div>") +
    "</div>"
  );
}
const check = (ok, title) =>
  '<li class="' +
  (ok ? "done" : "") +
  '">' +
  icon(ok ? "check" : "focus", 15) +
  title +
  "</li>";
export function roadmap(g, plan) {
  const j = progress(g),
    done = completed(g),
    a = plan ?? advice(g),
    team = crew(g);
  const tasks = [
    [
      [
        j.move,
        t(
          "Шагните к соседней метке. Цена шага указана в часах.",
          "Move to an adjacent marker. It shows the cost in hours.",
        ),
      ],
      [
        g.day > 1,
        t(
          "Завершите день. Усталость отнимает часть новых 24 часов.",
          "End the day. Fatigue uses part of the new 24 hours.",
        ),
      ],
    ],
    [
      [
        j.build,
        t(
          "Поставьте поселение. Равнина даёт еду для роста.",
          "Found a town. Plains supply food for growth.",
        ),
      ],
      [
        j.gather,
        t(
          "Соберите древесину для роста или другой ресурс.",
          "Gather wood for growth or another resource.",
        ),
      ],
      [
        j.deliver,
        t(
          "На клетке поселения передайте груз за 3 ч.",
          "Unload on the settlement tile for 3 h.",
        ),
      ],
      [
        j.growth,
        t(
          "Накопите запас до отметки. Утром здание улучшится само.",
          "Reach a supply threshold. Upgrades happen at dawn.",
        ),
      ],
    ],
    [
      [
        j.victory,
        t(
          "Встретьте врага. Места 1–4 атакуют, пятое командует.",
          "Meet an enemy. Slots 1–4 attack and slot 5 commands.",
        ),
      ],
      [
        j.replace || j.camp || j.recover,
        t(
          "После боя замените раненого или отдохните по необходимости.",
          "After battle, replace a wounded hero or rest if needed.",
        ),
      ],
    ],
    [
      [
        j.smith,
        t(
          "Доставьте руду из гор. При достаточном запасе утром откроется кузница.",
          "Deliver mountain ore. The smithy opens at dawn once there is enough.",
        ),
      ],
      [
        j.upgradeGear,
        t(
          "В поселении откройте «Кузню», выберите героя и наденьте предмет.",
          "In a town, open Smithy, choose a hero and equip an item.",
        ),
      ],
    ],
    [
      [
        j.expand,
        t(
          "Основать второй город у другого ресурса.",
          "Found a second town on another resource.",
        ),
      ],
      [
        done[4],
        t(
          "Камень развивает логистику. Со 2-го уровня она связывает близкие города.",
          "Stone develops logistics. Level 2 connects nearby towns.",
        ),
      ],
      [
        j.split,
        t(
          "По желанию выделите второй отряд для охраны. Даже один герой может сражаться.",
          "Optionally split off a guard company. Even one hero can fight.",
        ),
      ],
    ],
    [
      [
        g.stage > 0 || g.closed > 0 || g.finished,
        t(
          "Начните битву против Пелены (подготовка, 4 ч).",
          "Begin the Veil battle (preparation, 4 h).",
        ),
      ],
      [
        g.parties.some((q) => q.blood > 0) || g.stage === 2 || g.closed > 0 || g.finished,
        t(
          "Победите любую стаю монстров, чтобы добыть кровь монстров.",
          "Defeat any monster pack to obtain monster blood.",
        ),
      ],
      [
        g.stage === 2 || g.closed > 0 || g.finished,
        t(
          "Окропите кровью выбранный город и защитите его от Стража и волн из порталов.",
          "Anoint a chosen city and defend it against the Guardian and portal waves.",
        ),
      ],
      [
        g.finished || g.closed >= W.MAX_WAVES,
        t(
          "Уничтожьте Стража врат, затем закройте все порталы-спаунеры волны (3 волны, всего 6 порталов).",
          "Defeat the Rift Guardian, then destroy all portal spawners in each wave (3 waves, 6 portals total).",
        ),
      ],
    ],
  ];
  const chapterRows = chapters()
    .map(
      (name, i) =>
        "<details " +
        (i + 1 === a.chapter ? "open" : "") +
        "><summary>" +
        icon(done[i] ? "check" : i + 1 === a.chapter ? "compass" : "book", 18) +
        name +
        "</summary><ul>" +
        tasks[i].map((v) => check(...v)).join("") +
        "</ul>" +
        (!done[i] && i > 0
          ? btn(
              "track:" + (i + 1),
              t("Выбрать цель", "Track goal"),
              "pin",
              "tiny-btn",
            )
          : "") +
        "</details>",
    );
  const order = [0,1,4,3,2,5];
  const options = order.filter(i=>!done[i]).map(i=>chapterRows[i]).join("");
  const finished = order.filter(i=>done[i]).map(i=>chapterRows[i]);
  const talent = team.find((h) => h.talentList.some(Boolean));
  const family = team.find((h) => h.fertility > 0);
  const reborn = team.find((h) => W.canRebirth(g, h));
  const side = (name, tip, action, done) => {
    const row = "<details><summary>" +
    icon(done ? "check" : "spark", 17) +
    name +
    "</summary><p>" +
    tip +
    "</p>" +
    btn(action, t("Открыть", "Open"), "", "tiny-btn") +
    "</details>";
    if (!done) return row;
    finished.push(row);
    return "";
  };
  return (
    '<div class="route-book"><div class="route-now"><small>' +
    t("Волны Пелены закрыты", "Veil waves sealed") +
    " · " +
    g.closed +
    " / 3</small><h3>" +
    a.title +
    "</h3><p>" +
    a.why +
    "</p>" +
    btn("follow", t("К цели на карте", "Follow on map"), "map", "primary") +
    "</div>" +
    options +
    side(
      t("Лечение и резерв", "Healing and reserves"),
      t(
        "Отдых на карте лечит всех за 5 ч. Каждый уровень трав добавляет ещё такой же объём лечения. В бою лидер подменяет раненого, на следующем ходу тот может восстановить до 20% боевых HP. Раны остаются до отдыха.",
        "Rest on the map heals everyone for 5 h. Each herbal level adds another base heal. Swap a wounded fighter into command to bandage up to 20% battle HP next turn. Wounds persist until rest.",
      ),
      "nav:heroes",
      j.camp,
    ) +
    side(
      t("Риск плена и Врата", "Capture and escape"),
      t(
        "⚔ Прогноз автобоя. Серый — нет оценки. Зелёный — высокий шанс победы, жёлтый — шансы примерно равны, оранжевый — высокий риск поражения, красный — победа маловероятна. Нажмите на соседнего врага, чтобы атаковать. Правая кнопка мыши покажет прогноз без хода. Если мир слишком опасен, найдите Врата исхода: текущий мир встанет на паузу со всеми городами (вещи в самой кузне и прогресс ковки пропадут — перенесите нужное в хранилище).",
        "⚔ Auto battle estimate. Grey means no forecast. Green means victory is likely, amber means even odds, orange means defeat is likely and red means victory is unlikely. Click an adjacent enemy to engage. Right-click to inspect without moving. Seek the Waygate to travel: the current world pauses with all towns (items left in the smithy and forge progress are lost — move needed items to Storage).",
      ),
      "track:8",
      g.jumps,
    ) +
    (townsReady(g) && !(j.capital&&j.hub) || family && cities(g).length && !j.makeChild || talent && !j.reroll || reborn && j.victory && !j.rebirth || !j.replace
      ? "<h3>" + t("По желанию", "Optional paths") + "</h3>" : "") +
    (townsReady(g)
      ? side(
          t("Логистика и перенаправление ресурсов", "Logistics and supply focus"),
          t(
            "Обычно города делят запасы поровну. «Перенаправить ресурсы» стягивает всё в один город для рывка, но останавливает улучшения и подачу еды в остальные — включайте точечно и потом отключайте. Склад просто копит ресурсы.",
            "Normally towns share supplies evenly. «Redirect supplies» pulls everything into one town for a quick boost, pausing upgrades and food supply to others — use it selectively, then disable. Hubs just stockpile supplies.",
          ),
          "inspectCity:" + cities(g)[0].id,
          j.capital && j.hub,
        )
      : "") +
    (family && cities(g).length
      ? side(
          t("Наследник", "An heir"),
          t(
            "В поселении откройте «Семья». Выберите совместимую пару с плодовитостью. Наследник получит таланты родителей.",
            "Open Family in a town. Pick two compatible fertile parents. The heir inherits their talents.",
          ),
          "inspectCity:" + cities(g)[0].id,
          j.makeChild,
        )
      : "") +
    (talent
      ? side(
          t("Таланты", "Talents"),
          t(
            "Изучите условия таланта у героя. Если ранг выше первого, его можно потратить на смену таланта.",
            "Inspect a hero’s talent conditions. Spend one rank above the first to reroll.",
          ),
          "study:" + talent.id + ":talent",
          j.reroll,
        )
      : "") +
    (reborn && j.victory
      ? side(
          t("Перерождение", "Rebirth"),
          t(
            "В карточке героя откройте прогноз перерождения. С 10-го уровня можно переродить героя в своём поселении, чтобы усилить характеристики и развить таланты.",
            "Open Rebirth preview in the hero card. From level 10 you can rebirth a hero in your own town to boost attributes and grow talents.",
          ),
          "study:" + reborn.id + ":rebirth",
          j.rebirth,
        )
      : "") +
    side(
      t("Пятёрка и резерв", "Formation and reserves"),
      t(
        "Все идут вместе. Каждый несёт 100 единиц и добывает 10 за сбор. В строю можно менять раненых на резервистов; резерв также усиливает оборону города и Освящение в Изнанке.",
        "Everyone moves together. Each carries 100 and gathers 10. Swap wounded fighters for reserves; reserves also add to town defence and Shadow Consecration.",
      ),
      "nav:heroes",
      j.replace,
    ) +
    (finished.length ? '<details class="finished-goals"><summary>' + icon("check",18) +
      t("Пройдено","Completed") + " · " + finished.length + "</summary>" + finished.join("") + "</details>" : "") +
    '<div class="dialog-actions">' +
    btn(
      "track:0",
      t("Автовыбор цели", "Auto-select goals"),
      "compass",
      "soft",
    ) +
    (j.off
      ? ""
      : btn(
          "skipTutorial",
          t("Скрыть подсказки", "Hide guidance"),
          "",
          "text-btn",
        )) +
    "</div></div>"
  );
}
const townsReady = (g) => cities(g).length > 1;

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

export function bearing(g, key, result) {
  const p = party(g),
    hint = { key, party: p.id, x: p.x, y: p.y, en: result.en, ru: result.ru };
  const dx = result.en.includes("east")
    ? 1
    : result.en.includes("west")
      ? -1
      : 0;
  const dy = result.en.includes("south")
    ? 1
    : result.en.includes("north")
      ? -1
      : 0;
  for (let n = 5; n > 0; n--) {
    const x = p.x + dx * n,
      y = p.y + dy * n;
    if (
      W.valid(x, y, g) &&
      g.seen[idx(x, y, g)] &&
      route(g, (q) => q.x === x && q.y === y).length
    ) {
      hint.waypoint = { x, y };
      break;
    }
  }
  return hint;
}
export function development(g, c) {
  const last = g.journey?.lastDelivery;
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
    '<button data-act="' + (distance(party(g),c) ? "inspectCity:"+c.id : "localTown") + '" class="town-progress"><span>' +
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
    food = Math.max(0, Math.floor(s.humans / 10) - W.effectiveFacilityLevel(g, s, "food"));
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
