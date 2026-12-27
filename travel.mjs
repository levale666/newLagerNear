// Travel is visual only. World positions, resources and saves always settle immediately.
import { party, idx, tile } from "./world.mjs";
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const limit = (v) => Math.max(0, Math.min(1, v));
const smooth = (v) => {
  const n = limit(v);
  return n * n * (3 - 2 * n);
};
const mix = (a, b, t) => a + (b - a) * t;
// Join straight runs with a nonzero tangent at the boundary between tiles.
// A late keypress blends in from the curve already visible on screen.
function progress(leg, phase, camera = false) {
  const t = limit(phase);
  const single = camera ? smooth((t - 0.14) / 0.86) : smooth(t / 0.88);
  if (!leg.running && !leg.continues) return single;
  const ahead = leg.running ? t * (1 - t) ** 2 : 0;
  const onward = leg.continues ? t * t * (1 - t) : 0;
  const join = leg.join ?? 0;
  const blend = join ? smooth((t - join) / (0.85 - join)) : 1;
  const path = smooth(t) + ahead - onward * blend;
  const lag =
    0.14 *
    ((leg.running ? 1 : smooth(t / 0.45)) *
      (leg.continues ? 1 : smooth((1 - t) / 0.45)));
  const run = path - (camera ? lag : 0);
  return leg.running ? run : mix(single, run, blend);
}
const facing = new WeakMap();
function pose(g, unit, sites, enemies) {
  const k = idx(unit.x, unit.y, g);
  const overlap = !unit.type && (sites.has(k) || (enemies.has(k) && g.parties.includes(unit)));
  return {
    x: unit.x,
    y: unit.y,
    offset: overlap ? 1 : 0,
    visible: unit.plane === 1 || !!g.seen[k],
  };
}
export function createTravel(g, camera, draw) {
  let frame = 0,
    follow = false,
    last = 0,
    active = true;
  const tracks = new Map();
  function snapshot() {
    const key = u => idx(u.x, u.y, g);
    const sites = new Set(g.sites.map(key)),
      enemies = new Set([...g.enemies, ...(g.armies || [])].map(key));
    const poses = new Map();
    for (const u of [...g.parties, ...g.enemies, ...(g.armies || []), ...(g.ghosts || [])])
      poses.set(u, pose(g, u, sites, enemies));
    return poses;
  }
  let still = snapshot();
  function finish() {
    if (follow) {
      camera.x = party(g).x;
      camera.y = party(g).y;
    }
    follow = false;
    tracks.clear();
    cancelAnimationFrame(frame);
    frame = last = 0;
  }
  function sample(u) {
    const leg = tracks.get(u)?.[0];
    if (!leg) return still.get(u) ?? u;
    const { from, to, phase } = leg;
    const t = progress(leg, phase);
    return {
      x: mix(from.x, to.x, t),
      y: mix(from.y, to.y, t),
      offset: mix(from.offset, to.offset, t),
      dx: to.x - from.x,
      dy: to.y - from.y,
      phase,
      leg,
      pending: tracks.get(u).length > 1,
      from,
      to,
    };
  }
  function tick(now) {
    frame = 0;
    if (!active) return;
    if (reduced.matches || document.hidden) {
      finish();
      draw();
      return;
    }
    // Avoid teleporting across the tile after a long browser frame.
    const dt = last ? Math.min(48, now - last) : 0;
    last = now;
    for (const [unit, queue] of tracks) {
      const leg = queue[0];
      leg.phase = limit(
        leg.phase +
          (dt * Math.min(4, 1 + 0.82 * (queue.length - 1))) / leg.duration,
      );
      if (leg.to.x !== leg.from.x)
        facing.set(unit, Math.sign(leg.to.x - leg.from.x));
      if (unit === party(g) && follow) {
        const t = progress(leg, leg.phase, true);
        camera.x = mix(leg.eye.x, leg.to.x, t);
        camera.y = mix(leg.eye.y, leg.to.y, t);
      }
      if (leg.phase >= 1) {
        queue.shift();
        if (!queue.length) {
          tracks.delete(unit);
          if (unit === party(g)) follow = false;
        } else queue[0].eye = leg.continues ? leg.to : { ...camera };
      }
    }
    draw();
    if (tracks.size) frame = requestAnimationFrame(tick);
    else last = 0;
  }
  function refresh(key) {
    const next = snapshot();
    for (const [u, to] of next) {
      const from = still.get(u);
      if (
        !from ||
        !from.visible ||
        !to.visible ||
        (from.x === to.x && from.y === to.y)
      )
        continue;
      const queue = tracks.get(u) ?? [];
      const prev = queue.at(-1);
      const running =
        prev &&
        prev.phase < 0.55 &&
        from.x - prev.from.x === to.x - from.x &&
        from.y - prev.from.y === to.y - from.y;
      if (running) {
        prev.continues = true;
        prev.join = prev.phase;
      }
      queue.push({
        running,
        from,
        to,
        eye: { ...camera },
        phase: 0,
        duration: u === party(g) ? 460 : 540,
      });
      tracks.set(u, queue);
    }
    still = next;
    if (key === "move") follow = true;
    if (reduced.matches || document.hidden) finish();
    if (tracks.size && !frame) frame = requestAnimationFrame(tick);
  }
  return {
    refresh,
    sample,
    finish,
    release() {
      follow = false;
    },
    dispose() {
      active = false;
      finish();
    },
    get moving() {
      return tracks.size > 0;
    },
  };
}

const dust = document.createElement("canvas");
dust.width = dust.height = 48;
const brush = dust.getContext("2d");
const glow = brush.createRadialGradient(24, 24, 0, 24, 24, 24);
glow.addColorStop(0, "#ffecb7");
glow.addColorStop(1, "#dbb87300");
brush.fillStyle = glow;
brush.fillRect(0, 0, 48, 48);

// Dust lifts behind the hooves, while a ford throws short-lived ripples.
export function trail(ctx, g, pos, sx, sy, z) {
  if (pos.phase === undefined || z < 30) return;
  const water = tile(g, pos.to) === 5 || tile(g, pos.from) === 5;
  const angle = Math.atan2(pos.dy, pos.dx);
  ctx.save();
  for (let i = 0; i < 12; i++) {
    const birth = 0.1 + i * 0.049,
      age = (pos.phase - birth) / 0.35;
    if (age < 0 || age >= 1) continue;
    const t = progress(pos.leg, birth),
      side = Math.sin(i * 71) * (0.05 + age * 0.13);
    const x =
      sx(mix(pos.from.x, pos.to.x, t)) -
      (Math.sin(angle) * side + Math.cos(angle) * age * 0.16) * z;
    const y =
      sy(mix(pos.from.y, pos.to.y, t)) +
      z * (0.33 + Math.cos(angle) * side - age * (water ? 0.015 : 0.14));
    ctx.globalAlpha = (1 - age) ** 2 * 0.68;
    ctx.beginPath();
    if (water) {
      ctx.ellipse(
        x,
        y,
        (0.06 + age * 0.21) * z,
        (0.018 + age * 0.065) * z,
        0,
        0,
        Math.PI * 2,
      );
      ctx.strokeStyle = "#effffb";
      ctx.lineWidth = 1.35;
      ctx.stroke();
    } else {
      const r = z * (0.028 + 0.12 * age);
      ctx.drawImage(dust, x - r, y - r, 2 * r, 2 * r);
    }
  }
  ctx.restore();
}
export const direction = (unit) => facing.get(unit) ?? 1;

const horse = new Image();
let horseLoaded = false;
function ensureHorse() {
  if (!horseLoaded) {
    horseLoaded = true;
    horse.src = "assets/gallop.webp";
  }
}
export function rider(ctx, unit, pos, x, y, scale) {
  ensureHorse();
  if (!horse.naturalWidth) return false;
  const phase = pos.phase ?? 1;
  const frame =
    (phase >= 0.9 && !pos.leg?.continues) ||
    (phase < 0.035 && !pos.leg?.running)
      ? 0
      : Math.min(8, 1 + Math.floor(phase * (pos.leg?.continues ? 8 : 9)));
  const col = frame % 3,
    row = Math.floor(frame / 3);
  const box = 418;
  const size = scale * 1.22;
  // Align on the saddle rather than the bounding box of the outstretched legs.
  const anchorX = [230, 224, 222, 222, 225, 225, 222, 220, 224][frame];
  const lift =
    Math.sin(phase * Math.PI) * (0.034 + 0.021 * Math.sin(phase * Math.PI * 4));
  ctx.save();
  ctx.translate(x, y - scale * (0.09 + lift));
  ctx.scale(direction(unit), 1);
  ctx.drawImage(
    horse,
    col * box,
    row * box,
    box,
    box,
    (-anchorX / box) * size,
    -size * 0.5,
    size,
    size,
  );
  ctx.restore();
  return true;
}
export function readyRider(draw) {
  ensureHorse();
  if (!horse.complete) horse.addEventListener("load", draw, { once: true });
}
