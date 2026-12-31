import { reduced } from "./travel.mjs";
import { t } from "./ui.mjs";
import { woundBar } from "./tactics.mjs";
import { playSfx } from "./audio.mjs";
const ease = "cubic-bezier(.22,.72,.22,1)";
function animate(el, frames, duration, delay = 0, easing = ease) {
  if (!el || reduced.matches) return;
  return el.animate(frames, {
    duration,
    delay,
    easing,
    fill: "backwards",
  });
}
const appear = (el, delay = 0) =>
  animate(
    el,
    [
      { opacity: 0.25, transform: "translateY(9px)" },
      { opacity: 1, transform: "none" },
    ],
    260,
    delay,
  );
export function enterView(screen, view) {
  if (reduced.matches) return;
  const root = screen.firstElementChild;
  if (view === "home") {
    appear(root.querySelector(".launch-body"));
    animate(
      root.querySelector(".splash-art"),
      [{ transform: "scale(1.045)" }, { transform: "scale(1)" }],
      1800,
    );
    return;
  }
  if (view === "map") {
    appear(root.querySelector(".map-side"));
    return;
  }
  appear(root.querySelector(".title-block"));
  const panels = root.querySelectorAll(
    view === "battle"
      ? ".battle-panel"
      : ".two-cols>.panel,.roster-grid,.formation",
  );
  panels.forEach((panel, i) => appear(panel, 35 + i * 45));
}
export function showHero(screen) {
  const detail = screen.querySelector(".hero-detail");
  if (!detail) return;
  appear(detail.querySelector(".hero-heading"));
  detail.querySelectorAll(".char-meter i").forEach((bar) =>
    animate(
      bar,
      [
        { transform: "scaleX(0)", transformOrigin: "left" },
        { transform: "scaleX(1)", transformOrigin: "left" },
      ],
      340,
    ),
  );
}
export function layout(selector) {
  const rects = new Map();
  if (!reduced.matches)
    for (const button of document.querySelectorAll(selector)) {
      if (button.dataset.act === "openRoster") continue;
      rects.set(button.dataset.act, button.getBoundingClientRect());
    }
  return rects;
}
export function worldFeedback(screen, key, jump) {
  if (reduced.matches) return;
  const root = screen.firstElementChild;
  if (key === "end" || jump) {
    const light = document.createElement("div");
    light.className = jump ? "daybreak gateway" : "daybreak";
    root.append(light);
    const animation = animate(
      light,
      [
        { opacity: 0, transform: "translateX(-30%)" },
        { opacity: 1, offset: 0.34 },
        { opacity: 0, transform: "translateX(35%)" },
      ],
      jump ? 970 : 750,
    );
    animation.onfinish = () => light.remove();
    animate(
      root.querySelector(".status-set b"),
      [
        { color: "#fff", filter: "brightness(2)" },
        { color: "#f4cb87", filter: "none" },
      ],
      750,
    );
  } else if (key === "rift") {
    const seals = root.querySelectorAll(".rift-tracker .sealed");
    animate(
      seals[seals.length - 1],
      [
        { transform: "scale(.6) rotate(-25deg)" },
        { transform: "scale(1.35)", filter: "brightness(2)" },
        { transform: "none", filter: "none" },
      ],
      620,
    );
  } else if (key === "build") {
    appear(root.querySelector(".city-title")?.parentElement);
  } else if (key === "deliver") {
    root
      .querySelectorAll(".facilities .meter i")
      .forEach((bar, i) =>
        animate(
          bar,
          [{ filter: "brightness(2.7)" }, { filter: "none" }],
          430,
          i * 45,
        ),
      );
  }
  const action = root.querySelector(
    '[data-act="world:' + key + '"] .action-ic',
  );
  animate(
    action,
    [
      { transform: "scale(.8)" },
      { transform: "scale(1.16)", filter: "brightness(1.8)" },
      { transform: "none", filter: "none" },
    ],
    410,
  );
}
const cardFor = (id) =>
  document
    .querySelector('[data-act="battleTarget:' + id + '"]')
    ?.closest(".combat-card");
function delta(card, text, kind, delay, duration) {
  const value = document.createElement("span");
  value.className = "delta " + kind;
  value.textContent = text;
  value.style.animationDelay = delay + "ms";
  value.style.animationDuration = duration + "ms";
  value.addEventListener("animationend", () => value.remove(), { once: true });
  card.append(value);
}
function burst(card, healing, delay) {
  const art = card.querySelector(".card-picture");
  for (let i = 0; i < 9; i++) {
    const spark = document.createElement("span");
    spark.className = healing ? "combat-spark restore" : "combat-spark";
    const angle = i * 2.4,
      radius = 26 + (i % 4) * 10;
    const x = healing ? (i - 4) * 7 : Math.cos(angle) * radius;
    const y = healing ? -radius : Math.sin(angle) * radius;
    art.append(spark);
    const run = animate(
      spark,
      [
        {
          opacity: 0,
          transform:
            "translate(" +
            (healing ? x : 0) +
            "px," +
            (healing ? 13 : 0) +
            "px) scale(.35)",
        },
        {
          opacity: 1,
          offset: 0.22,
          transform:
            "translate(" + x * 0.58 + "px," + y * 0.58 + "px) scale(1)",
        },
        {
          opacity: 0,
          transform: "translate(" + x + "px," + y + "px) scale(.45)",
        },
      ],
      380 + i * 19,
      delay + i * 7,
      "linear",
    );
    run.onfinish = () => spark.remove();
  }
}
export async function playCombat(
  battle,
  sequence,
  before,
  cards,
  speed,
  signal,
) {
  if (signal.aborted) return;
  const events = battle.log.filter((e) => e.sequence > sequence);
  const event = events[0];
  if (!event) return;
  const move = events.find((e) => e.code === "swap" || e.code === "reinforce");
  if (reduced.matches) {
    const kind = battle.units.find((q) => q.id === event.actor)?.weapon?.equipmentClass || 1;
    if (event.code === "miss") playSfx("miss");
    else if (event.code === "crit") playSfx("crit");
    else if (event.code === "hit") playSfx("hit", { kind });
    else if (event.code === "bandage") playSfx("heal");
    else if (move) playSfx("swap");
    return;
  }
  const actor = cardFor(event.actor),
    target = cardFor(event.target);
  const start = cards.get("battleTarget:" + event.actor),
    end = cards.get("battleTarget:" + event.target);
  const duration = { 1: 1390, 2: 920, 4: 625 }[speed] || 1390;
  const aborted = new Promise((resolve) =>
    signal.addEventListener("abort", resolve, { once: true }),
  );
  const play = async (...runs) =>
    Promise.race([
      aborted,
      Promise.allSettled(runs.filter(Boolean).map((r) => r.finished)),
    ]);
  const translate = (x, y) => "translate(" + x + "px," + y + "px)";
  const hit = (unit, card) => {
    if (!card || !unit) return;
    const diff = unit.currentHp - before.get(unit.id);
    if (!diff) return;
    const heal = diff > 0;
    const hp = card.querySelector(".meter i");
    const from = hp.style.width;
    if (unit.groupId === 1 || battle.tournament) {
      card.querySelector(".wound-track")?.remove();
      hp.parentElement.insertAdjacentHTML("afterend", woundBar([unit], true));
      const totalSel =
        unit.groupId === 1 ? ".battle-wounds" : ".battle-wounds-east";
      const total = card.closest(".arena")?.querySelector(totalSel);
      if (total)
        total.innerHTML = woundBar(
          battle.units.filter((q) => q.groupId === unit.groupId),
        );
    }
    hp.style.width = (100 * unit.currentHp) / unit.maxHp + "%";
    card.querySelector(".hp-value").textContent =
      unit.currentHp + " / " + unit.maxHp;
    animate(hp, [{ width: from }, { width: hp.style.width }], duration * 0.21);
    burst(card, heal, 0);
    delta(
      card,
      (heal ? "+" : "") + diff,
      heal ? "healed" : "",
      0,
      duration * 0.44,
    );
    const art = card.querySelector(".card-picture");
    animate(
      art,
      [
        {
          filter: "brightness(1.7)",
          transform: heal ? "none" : "translateX(-5px)",
        },
        { transform: "none", filter: "none" },
      ],
      duration * 0.18,
    );
    if (unit.currentHp <= 0)
      card.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: duration * 0.21,
        fill: "forwards",
      });
  };
  // The live DOM still represents the turn before takeAction. Only change HP at impact.
  if (
    (event.code === "hit" || event.code === "crit" || event.code === "miss") &&
    actor &&
    target &&
    start &&
    end
  ) {
    const x = end.left - start.left,
      y = end.top - start.top;
    const kind = battle.units.find((q) => q.id === event.actor).weapon
      .equipmentClass;
    const art = actor.querySelector(".card-picture");
    actor.style.zIndex = "30";
    const lunge =
      kind === 1
        ? translate(x - Math.sign(x) * start.width * 0.54, y)
        : translate(Math.sign(x) * 14, 0);
    const swing = animate(
      art.querySelector(".sprite"),
      [{ backgroundPositionX: "0%" }, { backgroundPositionX: "133.33333%" }],
      duration,
      0,
      "steps(4,end)",
    );
    const back = animate(
      art,
      [
        { transform: "none" },
        { transform: translate(-Math.sign(x) * 9, 0), offset: 0.22 },
        { transform: lunge, offset: 0.53 },
        { transform: lunge, offset: 0.64 },
        { transform: "none" },
      ],
      duration,
      0,
      "ease-in-out",
    );
    let impact;
    if (kind !== 1) {
      const bolt = document.createElement("span");
      bolt.className = "bolt type-" + kind;
      actor.append(bolt);
      let rot = " rotate(" + Math.atan2(y, x) + "rad)";
      impact = animate(
        bolt,
        [
          { transform: translate(0, 0) + rot, opacity: 0 },
          { opacity: 1, offset: 0.1 },
          { transform: translate(x, y) + rot, opacity: 1 },
        ],
        duration * 0.27,
        duration * 0.29,
        "linear",
      );
      impact.onfinish = () => bolt.remove();
    } else
      impact = animate(art, [{ opacity: 1 }, { opacity: 1 }], duration * 0.55);
    await play(impact);
    if (signal.aborted) return;
    if (event.code === "miss") {
      playSfx("miss");
      animate(
        target,
        [
          { transform: "none" },
          { transform: "translateX(10px)" },
          { transform: "none" },
        ],
        duration * 0.28,
      );
      delta(target, t("Промах", "Miss"), "miss", 0, duration * 0.42);
    } else {
      playSfx(event.code === "crit" ? "crit" : "hit", { kind });
      hit(
        battle.units.find((q) => q.id === event.target),
        target,
      );
    }
    await play(back, swing);
  } else if (event.code === "bandage" && actor) {
    playSfx("heal");
    hit(
      battle.units.find((q) => q.id === event.actor),
      actor,
    );
    await play(
      animate(
        actor,
        [{ filter: "brightness(1.4)" }, { filter: "none" }],
        duration * 0.55,
      ),
    );
  } else if (!move && actor)
    await play(
      animate(actor, [{ opacity: 0.62 }, { opacity: 1 }], duration * 0.3),
    );
  if (signal.aborted || !move) return;
  playSfx("swap");
  // The reinforcement enters an empty position after the attacker has returned.
  const runs = [];
  for (const [id, dest] of [
    [move.actor, move.target],
    [move.target, move.actor],
  ]) {
    const card = cardFor(id),
      a = cards.get("battleTarget:" + id),
      b = cards.get("battleTarget:" + dest);
    if (!card || !a || !b || !battle.units.find((q) => q.id === id)?.currentHp)
      continue;
    const x = b.left - a.left,
      y = b.top - a.top;
    card.style.zIndex = "15";
    runs.push(
      card.animate(
        [
          { transform: "none" },
          {
            transform: translate(x / 2, y / 2 + (id === move.actor ? -12 : 12)),
          },
          { transform: translate(x, y) },
        ],
        {
          duration: Math.max(460, duration * 0.72),
          easing: "ease-in-out",
          fill: "forwards",
        },
      ),
    );
  }
  await play(...runs);
}
