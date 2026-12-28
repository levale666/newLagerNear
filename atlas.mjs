import { kingdomOutline } from "./kingdoms.mjs";
import { mapForecasts, warning, colors, lineLevel } from "./tactics.mjs";
import {
  cities,
  roadLinks,
  townStage,
  townLevel,
  effectiveFacilityLevel,
  metropolisRadius,
  cityVision,
  towerVision,
  computeVisible,
  computeHumanVisible,
  hasRoad,
  valid,
  vision,
  idx,
  tile,
  party,
  siteAt,
  enemyAt,
  distance,
  can,
  refusal,
  moveCost,
  armyMoveCost,
  activeArmy,
  armyOf,
  armyName,
  siteName,
  activeBoss,
  isShadow,
  isSouls,
  tearUnstable,
  blockingEnemy,
  kingdomById,
  kingdomCityStage,
  kingdomCitySprite,
  kingdomTitle,
  factionPop,
  isAtWar,
  drawFlag,
  armyAt,
  allCities,
  hostileCityAt,
  ASSAULT_HOURS,
  NAMES,
  BORDER_RANGE,
  getMapLayers,
} from "./world.mjs";
import { renderLand, miniature, loadArt, groundReady, scenery, dice } from "./landscape.mjs";
import { landJobs } from "./jobs.mjs";
import { t, lang } from "./ui.mjs";
import { createTravel, reduced, rider, readyRider, trail } from "./travel.mjs";
// Native bounds in the regional and imperial atlases.
const frames = [
  [
    [12, 42, 387, 354],
    [402, 18, 425, 387],
    [831, 0, 430, 400],
    [0, 0, 411, 411],
  ],
  [
    [0, 432, 396, 376],
    [397, 417, 418, 392],
    [816, 403, 445, 408],
    [414, 0, 414, 407],
  ],
  [
    [0, 830, 397, 417],
    [401, 821, 414, 426],
    [820, 811, 441, 436],
    [832, 0, 422, 409],
  ],
  [
    [0, 25, 395, 369],
    [407, 12, 411, 390],
    [832, 0, 422, 401],
    [0, 411, 413, 423],
  ],
  [
    [0, 411, 389, 396],
    [392, 407, 426, 412],
    [819, 403, 435, 412],
    [414, 408, 414, 427],
  ],
  [
    [0, 840, 386, 411],
    [388, 823, 420, 431],
    [808, 819, 446, 435],
    [830, 411, 424, 423],
  ],
];
let sheets, towerSheets, riftBossImg, riftSpawnerImg, shadowGroundImg, shadowPropsImg, veilTearImg, shadowMobsImg, shadowPattern, kingdomTownSheets, kingdomArmiesImg, ghostImg, ruinsImg, capitalCityImg;
function drawTown(ctx, g, c, x, y, z, glint) {
  if (c.factionId > 0) {
    if (!kingdomTownSheets?.classic?.naturalWidth) return false;
    const k = kingdomById(g, c.factionId);
    const sp = kingdomCitySprite(c, tile(g, c));
    const sheetImg = kingdomTownSheets[sp.sheet];
    const ready = !!sheetImg?.naturalWidth;
    const img = ready ? sheetImg : kingdomTownSheets.classic;
    const cell = ready ? sp.cell : Math.min(3, kingdomCityStage(c));
    const size = z * sp.scale;
    const col = cell % 2,
      row = Math.floor(cell / 2);
    ctx.drawImage(
      img,
      col * 512,
      row * 512,
      512,
      512,
      x - size / 2,
      y + z * 0.36 - size,
      size,
      size,
    );
    if (k && z >= 28 && z < 52) {
      drawFlag(ctx, k, x, y + z * 0.36 - size * 0.94, clamp(z * 0.27, 10, 17));
    }
    return true;
  }
  const type = tile(g, c),
    stage = townStage(c),
    isCapital = !!(c.metropolis && metropolisRadius(c) > 0);
  let img, frame, size;
  if (isCapital && capitalCityImg?.naturalWidth) {
    img = capitalCityImg;
    frame = [0, 0, 512, 512];
    size = z * 1.44;
  } else if (stage === 3) {
    img = sheets[3];
    frame = [(type % 3) * 418, Math.floor(type / 3) * 418, 418, 418];
    size = z * 1.12;
  } else if (stage === 5) {
    img = sheets[4];
    frame = [(type % 3) * 418, Math.floor(type / 3) * 418, 418, 418];
    size = z * 1.26;
  } else if (stage === 4) {
    img = sheets[2];
    frame = frames[type][3];
    size = z * 1.16;
  } else {
    img = sheets[Math.floor(type / 3)];
    frame = frames[type][stage];
    size = z * [0.78, 0.94, 1.04][stage];
  }
  if (!img?.naturalWidth) return false;
  const height = (size * frame[3]) / frame[2];
  ctx.drawImage(
    img,
    ...frame,
    x - size / 2,
    y + z * 0.36 - height,
    size,
    height,
  );
  if (glint && stage >= 4 && z >= 48 && !reduced.matches) {
    // Sunlight catches the gilded roofs and the lanterns near the gates.
    const beat = performance.now() * 0.002 + c.id * 2.6;
    ctx.save();
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#ffba31";
    ctx.fillStyle = "#fffad4";
    for (const [dx, dy] of [
      [0.5, 0.24],
      [0.32, 0.51],
      [0.68, 0.44],
    ]) {
      const r = Math.max(0, Math.sin(beat + dx * 13)) ** 4;
      const px = x + (dx - 0.5) * size,
        py = y + z * 0.36 + (dy - 1) * height;
      ctx.globalAlpha = r;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const len = r * z * (k % 2 ? 0.012 : 0.048);
        ctx.lineTo(
          px + Math.cos((k * Math.PI) / 4) * len,
          py + Math.sin((k * Math.PI) / 4) * len,
        );
      }
      ctx.fill();
    }
    ctx.restore();
  }
  if (isCapital && z >= 24) {
    ctx.save();
    const cw = clamp(z * 0.36, 11, 24),
      ch = cw * 0.58;
    const cy = y + z * 0.36 - height - ch * 0.15;
    ctx.fillStyle = "#ffd95e";
    ctx.strokeStyle = "#5c3b08";
    ctx.lineWidth = Math.max(1.2, cw * 0.08);
    ctx.shadowColor = "rgba(255, 206, 82, 0.75)";
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.moveTo(x - cw * 0.48, cy + ch * 0.5);
    ctx.lineTo(x - cw * 0.54, cy - ch * 0.3);
    ctx.lineTo(x - cw * 0.2, cy + ch * 0.08);
    ctx.lineTo(x, cy - ch * 0.55);
    ctx.lineTo(x + cw * 0.2, cy + ch * 0.08);
    ctx.lineTo(x + cw * 0.54, cy - ch * 0.3);
    ctx.lineTo(x + cw * 0.48, cy + ch * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  return true;
}
function drawRuins(ctx, s, x, y, z) {
  const grand = s.kind === 5;
  if (ruinsImg?.naturalWidth) {
    const size = z * (grand ? 1.12 : 0.96);
    ctx.drawImage(
      ruinsImg,
      grand ? 512 : 0,
      0,
      512,
      512,
      x - size / 2,
      y + z * 0.36 - size,
      size,
      size,
    );
    return true;
  }
  const sc = z * (grand ? 0.94 : 0.78);
  const by = y + z * 0.3;
  ctx.save();
  if (grand) {
    const gRad = ctx.createRadialGradient(x, by - sc * 0.34, sc * 0.06, x, by - sc * 0.34, sc * 0.58);
    gRad.addColorStop(0, "rgba(255, 226, 128, 0.42)");
    gRad.addColorStop(0.55, "rgba(110, 232, 184, 0.20)");
    gRad.addColorStop(1, "rgba(110, 232, 184, 0)");
    ctx.fillStyle = gRad;
    ctx.beginPath();
    ctx.arc(x, by - sc * 0.34, sc * 0.58, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#5d6870";
    ctx.strokeStyle = "#20272e";
    ctx.lineWidth = Math.max(1, sc * 0.032);
    ctx.beginPath();
    ctx.roundRect(x - sc * 0.42, by - sc * 0.14, sc * 0.84, sc * 0.14, sc * 0.03);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#7a8790";
    ctx.beginPath();
    ctx.roundRect(x - sc * 0.33, by - sc * 0.25, sc * 0.66, sc * 0.12, sc * 0.025);
    ctx.fill();
    ctx.stroke();

    const cols = [
      [-0.31, 0.46],
      [-0.17, 0.62],
      [0.17, 0.58],
      [0.31, 0.41],
    ];
    for (const [ox, h] of cols) {
      ctx.fillStyle = "#b8c1c6";
      ctx.beginPath();
      ctx.moveTo(x + sc * (ox - 0.045), by - sc * 0.24);
      ctx.lineTo(x + sc * (ox - 0.04), by - sc * h);
      ctx.lineTo(x + sc * (ox + 0.01), by - sc * (h + 0.05));
      ctx.lineTo(x + sc * (ox + 0.045), by - sc * (h - 0.03));
      ctx.lineTo(x + sc * (ox + 0.045), by - sc * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#dfd7c3";
    ctx.beginPath();
    ctx.moveTo(x - sc * 0.09, by - sc * 0.24);
    ctx.lineTo(x - sc * 0.06, by - sc * 0.78);
    ctx.lineTo(x, by - sc * 0.9);
    ctx.lineTo(x + sc * 0.06, by - sc * 0.78);
    ctx.lineTo(x + sc * 0.09, by - sc * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffe078";
    ctx.shadowColor = "#ffd15c";
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(x, by - sc * 0.67);
    ctx.lineTo(x + sc * 0.055, by - sc * 0.56);
    ctx.lineTo(x, by - sc * 0.45);
    ctx.lineTo(x - sc * 0.055, by - sc * 0.56);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = "#5f6a64";
    ctx.strokeStyle = "#1e2722";
    ctx.lineWidth = Math.max(1, sc * 0.036);
    ctx.beginPath();
    ctx.roundRect(x - sc * 0.34, by - sc * 0.12, sc * 0.68, sc * 0.12, sc * 0.03);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#aeb8ae";
    ctx.beginPath();
    ctx.moveTo(x - sc * 0.24, by - sc * 0.12);
    ctx.lineTo(x - sc * 0.24, by - sc * 0.56);
    ctx.lineTo(x + sc * 0.06, by - sc * 0.62);
    ctx.lineTo(x + sc * 0.08, by - sc * 0.48);
    ctx.lineTo(x - sc * 0.11, by - sc * 0.45);
    ctx.lineTo(x - sc * 0.11, by - sc * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#95a197";
    ctx.beginPath();
    ctx.moveTo(x + sc * 0.11, by - sc * 0.12);
    ctx.lineTo(x + sc * 0.11, by - sc * 0.4);
    ctx.lineTo(x + sc * 0.18, by - sc * 0.44);
    ctx.lineTo(x + sc * 0.24, by - sc * 0.34);
    ctx.lineTo(x + sc * 0.24, by - sc * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#6aa876";
    ctx.beginPath();
    ctx.arc(x - sc * 0.18, by - sc * 0.54, sc * 0.06, 0, Math.PI * 2);
    ctx.arc(x + sc * 0.17, by - sc * 0.36, sc * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return true;
}
function drawTower(ctx, g, s, x, y, z, blinded) {
  const img = towerSheets?.[(s.level || 1) >= 2 ? 1 : 0];
  if (!img?.naturalWidth) return false;
  const type = tile(g, s);
  const size = z * ((s.level || 1) >= 2 ? 0.96 : 0.88);
  ctx.save();
  if (blinded) ctx.globalAlpha = 0.62;
  ctx.drawImage(
    img,
    (type % 3) * 418,
    Math.floor(type / 3) * 418,
    418,
    418,
    x - size / 2,
    y + z * 0.38 - size,
    size,
    size,
  );
  ctx.restore();
  return true;
}
function drawRiftBoss(ctx, x, y, z, bob = 0) {
  if (!riftBossImg?.naturalWidth) return false;
  const size = z * 1.16;
  ctx.drawImage(
    riftBossImg,
    0,
    0,
    512,
    512,
    x - size / 2,
    y + z * (0.42 - bob) - size,
    size,
    size,
  );
  return true;
}
function drawRiftSpawner(ctx, g, x, y, z) {
  if (!riftSpawnerImg?.naturalWidth) return false;
  const vulnerable = !activeBoss(g);
  const size = z * 1.12;
  ctx.drawImage(
    riftSpawnerImg,
    vulnerable ? 512 : 0,
    0,
    512,
    512,
    x - size / 2,
    y + z * 0.42 - size,
    size,
    size,
  );
  return true;
}
function drawTear(ctx, s, x, y, z, inShadow) {
  const unstable = tearUnstable(s);
  if (veilTearImg?.naturalWidth) {
    const size = z * 1.24;
    ctx.drawImage(
      veilTearImg,
      unstable ? 512 : 0,
      0,
      512,
      512,
      x - size / 2,
      y + z * 0.42 - size,
      size,
      size,
    );
    return true;
  }
  const cy = y - z * 0.04;
  const rx = z * 0.34,
    ry = z * 0.46;
  ctx.save();
  const glow = ctx.createRadialGradient(x, cy, rx * 0.12, x, cy, ry * 1.4);
  glow.addColorStop(0, unstable ? "#fff6d6" : "#e7faff");
  glow.addColorStop(0.35, unstable ? "#ff5533dd" : inShadow ? "#52f0ffdd" : "#c85cffdd");
  glow.addColorStop(1, "rgba(32, 8, 56, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, cy, ry * 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, cy, rx * 0.72, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#160726";
  ctx.fill();
  ctx.lineWidth = Math.max(1.8, z * 0.055);
  ctx.strokeStyle = unstable ? "#ff7744" : inShadow ? "#6bf5ff" : "#e38cff";
  ctx.stroke();
  ctx.restore();
  return true;
}
function drawShadowMob(ctx, v, x, y, z, bob = 0) {
  if (!shadowMobsImg?.naturalWidth) return false;
  const isSuper = !!v.shadowBoss;
  const frames2x2 = [
    [0, 0],
    [512, 0],
    [0, 512],
  ];
  const [fx, fy] = isSuper ? [512, 512] : frames2x2[v.id % 3];
  const size = z * (isSuper ? 1.24 : 1.08);
  ctx.drawImage(
    shadowMobsImg,
    fx,
    fy,
    512,
    512,
    x - size / 2,
    y + z * (0.42 - bob) - size,
    size,
    size,
  );
  return true;
}
function drawKingdomArmy(ctx, g, a, x, y, z, bob = 0) {
  if (!kingdomArmiesImg?.naturalWidth) return false;
  const heavy = (a.level || 0) >= 35;
  const size = z * (heavy ? 1.12 : 1.0);
  ctx.drawImage(
    kingdomArmiesImg,
    heavy ? 512 : 0,
    0,
    512,
    512,
    x - size / 2,
    y + z * (0.4 - bob) - size,
    size,
    size,
  );
  const k = kingdomById(g, a.factionId);
  if (k && z >= 28) {
    drawFlag(ctx, k, x + size * 0.28, y + z * (0.4 - bob) - size * 0.85, clamp(z * 0.26, 10, 18));
  }
  return true;
}
function drawPatrol(ctx, x, y, scale, direction) {
  const image = sheets[2];
  if (!image.naturalWidth) return false;
  ctx.drawImage(
    image,
    (direction + 1) * 418,
    837,
    418,
    417,
    x - scale * 0.5,
    y - scale * 0.62,
    scale,
    scale,
  );
  return true;
}
let live = null,
  camera = { x: 0, y: 0, z: 50 },
  selected = null,
  mode = "land";
const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
export function redrawOverview() {
  live?.drawOverview?.();
}
export function renderWorldOverview(targetCanvas) {
  if (!targetCanvas || !live?.drawOverviewTo) return false;
  live.drawOverviewTo(targetCanvas, true);
  return true;
}
export function jumpCamera(x, y) {
  live?.jumpTo?.(x, y);
}
export function tileScreenRect(x, y) {
  return live?.tileRect?.(x, y) || null;
}
export function setInspect(cell) {
  selected = cell;
}
export function centerOn(p, reset = false) {
  live?.settle();
  camera.x = p.x;
  camera.y = p.y;
  if (reset) camera.z = 0;
  live?.draw();
}
export function refreshMap(key) {
  live?.refresh(key);
}
export function redrawMap() {
  live?.scheduleDraw();
}
export function disposeMap() {
  live?.dispose();
  live = null;
}
export function atlasAction(a) {
  if (!live) return;
  if (a === "plus" || a === "minus") live.zoom(a === "plus" ? 1.33 : 0.75);
  if (a === "fit") live.fit();
  if (a === "layer") {
    mode = mode === "land" ? "veil" : "land";
    live.draw();
  }
}
export const atlasMode = () => mode;
// Load map textures when entering the map instead of competing with the title screen.
const repaint = () => live?.invalidate();
let artLoaded = false;
let shadowDisc = null;
function getShadowDisc() {
  if (shadowDisc) return shadowDisc;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g2 = c.getContext("2d");
  const gr = g2.createRadialGradient(32, 32, 4, 32, 32, 30);
  gr.addColorStop(0, "rgba(0, 10, 26, 0.52)");
  gr.addColorStop(0.65, "rgba(0, 10, 26, 0.24)");
  gr.addColorStop(1, "rgba(0, 10, 26, 0)");
  g2.fillStyle = gr;
  g2.fillRect(0, 0, 64, 64);
  shadowDisc = c;
  return c;
}
let textures, sentTerrain;
let threaded = typeof OffscreenCanvas !== "undefined" &&
  typeof createImageBitmap === "function" && !!OffscreenCanvas.prototype.transferToImageBitmap;
async function buildBackground(g, view) {
  // Decode once. The worker retains its own textures and world between views.
  try {
    textures ??= scenery();
    const art = await textures;
    return await landJobs.run("terrain", () => {
      const message = { view, size: g.size, seen: Uint8Array.from(g.seen) };
      const transfer = [message.seen.buffer];
      if (!sentTerrain) {
        message.art = art;
        transfer.push(art.sheet, art.wilds);
      }
      if (sentTerrain !== g.terrain) {
        sentTerrain = g.terrain;
        message.terrain = Uint8Array.from(g.terrain);
        transfer.push(message.terrain.buffer);
      }
      return { message, transfer };
    });
  } catch { return null; }
}
function loadShadowArt() {
  if (!shadowGroundImg) {
    shadowGroundImg = new Image();
    shadowGroundImg.onload = () => {
      shadowPattern = null;
      repaint();
    };
    shadowGroundImg.src = "assets/shadow-ground.webp";
  }
  if (!shadowPropsImg) {
    shadowPropsImg = new Image();
    shadowPropsImg.onload = repaint;
    shadowPropsImg.src = "assets/shadow-props.webp";
  }
  if (!veilTearImg) {
    veilTearImg = new Image();
    veilTearImg.onload = repaint;
    veilTearImg.src = "assets/veil-tear.webp";
  }
  if (!shadowMobsImg) {
    shadowMobsImg = new Image();
    shadowMobsImg.onload = repaint;
    shadowMobsImg.src = "assets/shadow-mobs.webp";
  }
}
function loadKingdomArt() {
  if (!kingdomTownSheets) {
    const srcMap = {
      classic: "assets/kingdom-towns.webp",
      wood: "assets/kingdom-towns-wood.webp",
      stone: "assets/kingdom-towns-stone.webp",
      water: "assets/kingdom-towns-water.webp",
      mid: "assets/kingdom-towns-mid.webp",
    };
    kingdomTownSheets = {};
    for (const [key, src] of Object.entries(srcMap)) {
      const img = new Image();
      img.onload = repaint;
      img.src = src;
      kingdomTownSheets[key] = img;
    }
  }
  if (!ghostImg) {
    ghostImg = new Image();
    ghostImg.onload = repaint;
    ghostImg.src = "assets/ghost-army.webp";
  }
  if (!kingdomArmiesImg) {
    kingdomArmiesImg = new Image();
    kingdomArmiesImg.onload = repaint;
    kingdomArmiesImg.src = "assets/kingdom-armies.webp";
  }
}

function supplyNetwork(g) {
  const towns = cities(g), foreign = new Map();
  for (const c of allCities(g)) {
    if (!(c.factionId > 0)) continue;
    if (!foreign.has(c.factionId)) foreign.set(c.factionId, []);
    foreign.get(c.factionId).push(c);
  }
  const links = new Map(towns.map(c => [c, roadLinks(g, c, towns)]));
  for (const pool of foreign.values())
    for (const c of pool) links.set(c, roadLinks(g, c, pool).filter(q => q.id > c.id));
  return { towns, foreign, links };
}

// Test both box axes and the line normal. Roads crossing the screen with
// both endpoints outside must still be included. Keep paths in world units.
function foreignRoads(g, routes, x, y, rx, ry) {
  const prev = routes.paths;
  if (prev && Math.abs(x - prev.x) + rx <= prev.rx && Math.abs(y - prev.y) + ry <= prev.ry)
    return prev.list;
  rx += 0.75;
  ry += 0.75;
  const list = [];
  for (const [fid, pool] of routes.foreign) {
    const path = new Path2D();
    for (const a of pool) {
      if (!g.seen[idx(a.x, a.y, g)]) continue;
      for (const b of routes.links.get(a)) {
        if (Math.max(a.x, b.x) < x-rx || Math.min(a.x, b.x) > x+rx ||
            Math.max(a.y, b.y) < y-ry || Math.min(a.y, b.y) > y+ry) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        if (Math.abs((x-a.x)*dy - (y-a.y)*dx) > rx*Math.abs(dy) + ry*Math.abs(dx)) continue;
        if (!g.seen[idx(b.x, b.y, g)]) continue;
        path.moveTo(a.x, a.y);
        path.lineTo(b.x, b.y);
      }
    }
    list.push({ fid, path });
  }
  routes.paths = { x, y, rx, ry, list };
  return list;
}

export function mountMap(canvas, g, events) {
  disposeMap();
  if (!artLoaded) {
    artLoaded = true;
    loadArt(repaint);
  }
  const ctx = canvas.getContext("2d", { alpha: false }),
    pointers = new Map(),
    ev = new AbortController();
  let w = 0,
    h = 0,
    canvasRect = null,
    canvasOffsetTop = 0,
    readoutKey = "",
    readoutW = 0,
    readoutH = 0,
    over = null,
    start = null,
    pinch = 0,
    pinched = false,
    drag = false;
  const SIZE = g.size;
  const glint = () => events.glint?.() === true;
  const inset = canvas.parentElement.querySelector(".mini-map");
  const base = document.createElement("canvas");
  base.width = base.height = SIZE;
  const pixels = base.getContext("2d");
  const fogCanvas = document.createElement("canvas");
  fogCanvas.width = fogCanvas.height = SIZE;
  const fogCtx = fogCanvas.getContext("2d");
  const fogImage = fogCtx.createImageData(SIZE, SIZE);
  const fogU32 = new Uint32Array(fogImage.data.buffer);
  const fogSample = new ImageData(1, 1);
  fogSample.data[0] = 10;
  fogSample.data[1] = 17;
  fogSample.data[2] = 29;
  fogSample.data[3] = 138;
  const FOG_RGBA32 = new Uint32Array(fogSample.data.buffer)[0];
  const shadowMini = document.createElement("canvas");
  shadowMini.width = shadowMini.height = 200;
  const shadowMiniCtx = shadowMini.getContext("2d");
  let shadowMiniDirty = true;
  let vis = new Uint8Array(SIZE * SIZE);
  let humanVis = new Uint8Array(SIZE * SIZE);
  let shadowVis = new Uint8Array(SIZE * SIZE);
  let maxVeil = 1;
  const viewShadow = () => {
    const pk = events.plane?.();
    return pk === 0 || pk === 1 ? pk === 1 : isShadow(party(g));
  };
  function rebuildVisibility() {
    if (g.epoch >= 1 || g.finished || g.kingdoms?.length || g.armies?.length)
      loadKingdomArt();
    const needShadow =
      viewShadow() ||
      g.parties.some((p) => p.plane === 1) ||
      g.sites.some((s) => s.type === "tear");
    if (needShadow) loadShadowArt();
    vis = computeVisible(g, 0);
    humanVis = computeHumanVisible(g);
    shadowVis = needShadow ? computeVisible(g, 1) : new Uint8Array(SIZE * SIZE);
    let mv = 0;
    const arr = g.veil;
    for (let i = 0; i < arr.length; i++) if (arr[i] > mv) mv = arr[i];
    maxVeil = Math.max(1, mv);
    const seen = g.seen;
    const total = SIZE * SIZE;
    for (let k = 0; k < total; k++) {
      fogU32[k] = seen[k] && !vis[k] ? FOG_RGBA32 : 0;
    }
    fogCtx.putImageData(fogImage, 0, 0);
    shadowMiniDirty = true;
  }
  const tones = [
    "#bfbd79",
    "#c29259",
    "#437760",
    "#5f9892",
    "#b4bec1",
    "#4195bc",
  ];
  const travel = createTravel(g, camera, draw);
  let background = null,
    building = false,
    zoomTimer = 0,
    revision = 0,
    yieldLayer = null,
    outline = null,
    routes = null,
    queued = 0,
    fading = null,
    lastTerrain = g.seen;
  function detachCamera() {
    travel.release();
    fading?.surface.close?.();
    fading = null;
  }
  const known = new Uint8Array(g.seen.length);
  function revealOverview(p) {
    let changed = false;
    const x0 = p ? Math.max(1, p.x - vision) : 1, x1 = p ? Math.min(SIZE, p.x + vision) : SIZE;
    const y0 = p ? Math.max(1, p.y - vision) : 1, y1 = p ? Math.min(SIZE, p.y + vision) : SIZE;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const k = idx(x, y, g);
        if (!g.seen[k] || known[k]) continue;
        known[k] = 1;
        changed = true;
        pixels.fillStyle = tones[g.terrain[k]];
        pixels.fillRect(x - 1, y - 1, 1, 1);
      }
    return changed;
  }
  revealOverview();
  rebuildVisibility();
  function rebuildShadowMini() {
    shadowMiniDirty = false;
    const ratio = 200 / SIZE;
    shadowMiniCtx.fillStyle = "#110620";
    shadowMiniCtx.fillRect(0, 0, 200, 200);
    const step = Math.max(1, Math.floor(SIZE / 100));
    const cellSz = Math.max(1.4, step * ratio);
    for (let y = 0; y < SIZE; y += step) {
      const row = y * SIZE;
      for (let x = 0; x < SIZE; x += step) {
        const val = g.veil[row + x];
        if (val <= 0) continue;
        const frac = Math.pow(Math.min(1, val / maxVeil), 0.38);
        const a = 0.25 + 0.72 * frac;
        shadowMiniCtx.fillStyle = "rgba(176, 68, 245, " + a.toFixed(2) + ")";
        shadowMiniCtx.fillRect(x * ratio, y * ratio, cellSz, cellSz);
      }
    }
  }
  function drawOverviewTo(targetCanvas, isBig = false) {
    if (!targetCanvas || !targetCanvas.width) return;
    const mini = targetCanvas.getContext("2d");
    const dim = targetCanvas.width;
    const ratio = dim / SIZE;
    const sc = isBig ? dim / 360 : 1;
    const L = getMapLayers();
    const inShadow = viewShadow();
    const selParty = party(g);
    if (inShadow) {
      if (shadowMiniDirty) rebuildShadowMini();
      mini.imageSmoothingEnabled = false;
      mini.drawImage(shadowMini, 0, 0, dim, dim);
      if (L.monsters) {
        for (const e of g.enemies || []) {
          if (e.plane !== 1 || !(e.level > 0)) continue;
          mini.fillStyle = "#ff2e55";
          mini.strokeStyle = "#ffffff";
          mini.lineWidth = Math.max(1, 0.9 * sc);
          mini.beginPath();
          mini.arc((e.x - 0.5) * ratio, (e.y - 0.5) * ratio, (e.shadowBoss ? 5.2 : 3.2) * sc, 0, Math.PI * 2);
          mini.fill();
          mini.stroke();
        }
      }
      if (L.portals) {
        for (const s of g.sites) {
          if (s.type !== "tear") continue;
          mini.fillStyle = tearUnstable(s) ? "#ff95d5" : "#5ef4ff";
          mini.strokeStyle = "#081222";
          mini.lineWidth = Math.max(1, 1.1 * sc);
          mini.beginPath();
          mini.arc((s.x - 0.5) * ratio, (s.y - 0.5) * ratio, 4.8 * sc, 0, Math.PI * 2);
          mini.fill();
          mini.stroke();
        }
      }
      if (L.myRealm) {
        for (const v of g.parties) {
          if (v.plane !== 1) continue;
          mini.fillStyle = isSouls(g, v) ? "#8ef6ff" : "#ffce64";
          mini.beginPath();
          const marker = travel.sample(v);
          mini.arc((marker.x - 0.5) * ratio, (marker.y - 0.5) * ratio, (v === selParty ? 4.8 : 3.2) * sc, 0, Math.PI * 2);
          mini.fill();
        }
      }
    } else {
      mini.fillStyle = "#0c182b";
      mini.fillRect(0, 0, dim, dim);
      mini.imageSmoothingEnabled = false;
      mini.drawImage(base, 0, 0, dim, dim);
      // 1. Vision / lit zones layer (fog shading + watchtower beacons)
      if (L.vision) {
        mini.drawImage(fogCanvas, 0, 0, dim, dim);
        for (const v of g.sites) {
          if (v.type !== "tower") continue;
          const mk = idx(v.x, v.y, g);
          if (!g.seen[mk]) continue;
          const px = (v.x - 0.5) * ratio, py = (v.y - 0.5) * ratio, sz = 3.2 * sc;
          mini.fillStyle = "#22ff99";
          mini.strokeStyle = "#061a14";
          mini.lineWidth = Math.max(1, 0.9 * sc);
          mini.beginPath();
          mini.moveTo(px, py - sz);
          mini.lineTo(px + sz, py);
          mini.lineTo(px, py + sz);
          mini.lineTo(px - sz, py);
          mini.closePath();
          mini.fill();
          mini.stroke();
        }
      }
      // 2. Kingdom borders layer (territory fill + crisp outline)
      if (L.borders) {
        const owner = new Int32Array(SIZE * SIZE);
        const ownerDist = new Uint8Array(SIZE * SIZE);
        ownerDist.fill(255);
        const cityList = allCities(g);
        for (const c of cityList) {
          if (!(c.humans > 0)) continue;
          const fid = c.factionId || 0;
          if (fid === 0 && !L.myRealm) continue;
          const r = BORDER_RANGE;
          const x0 = Math.max(1, c.x - r), x1 = Math.min(SIZE, c.x + r);
          const y0 = Math.max(1, c.y - r), y1 = Math.min(SIZE, c.y + r);
          for (let cy = y0; cy <= y1; cy++) {
            const dy = Math.abs(cy - c.y);
            const row = (cy - 1) * SIZE;
            for (let cx = x0; cx <= x1; cx++) {
              const d = dy + Math.abs(cx - c.x);
              if (d > r) continue;
              const ci = row + (cx - 1);
              if (!g.seen[ci]) continue;
              if (d < ownerDist[ci]) {
                ownerDist[ci] = d;
                owner[ci] = fid === 0 ? -1 : fid;
              }
            }
          }
        }
        const colCache = new Map();
        colCache.set(-1, "#70e8ff");
        for (const k of g.kingdoms || []) colCache.set(k.id, k.color || "#9cb4cf");
        const cellW = Math.max(1, ratio);
        for (let cy = 0; cy < SIZE; cy++) {
          const row = cy * SIZE;
          for (let cx = 0; cx < SIZE; cx++) {
            const ci = row + cx;
            const o = owner[ci];
            if (!o) continue;
            const isEdge =
              cx === 0 || cx === SIZE - 1 || cy === 0 || cy === SIZE - 1 ||
              owner[ci - 1] !== o || owner[ci + 1] !== o ||
              owner[ci - SIZE] !== o || owner[ci + SIZE] !== o;
            mini.fillStyle = colCache.get(o) || "#9cb4cf";
            mini.globalAlpha = isEdge ? 0.85 : 0.24;
            mini.fillRect(cx * ratio, cy * ratio, cellW, cellW);
          }
        }
        mini.globalAlpha = 1;
      }
      // 3. Blocker zones layer (5 + blockerLevel Manhattan diamonds)
      if (L.blockers) {
        const bTowns = cities(g).filter((c) => c.humans > 0 && (c.blockerLevel || 0) > 0);
        if (bTowns.length) {
          const blocked = new Uint8Array(SIZE * SIZE);
          for (const bc of bTowns) {
            const r = BORDER_RANGE + bc.blockerLevel;
            const x0 = Math.max(1, bc.x - r), x1 = Math.min(SIZE, bc.x + r);
            const y0 = Math.max(1, bc.y - r), y1 = Math.min(SIZE, bc.y + r);
            for (let cy = y0; cy <= y1; cy++) {
              const dy = Math.abs(cy - bc.y);
              const row = (cy - 1) * SIZE;
              for (let cx = x0; cx <= x1; cx++) {
                if (dy + Math.abs(cx - bc.x) <= r) blocked[row + (cx - 1)] = 1;
              }
            }
          }
          const cellW = Math.max(1, ratio);
          for (let cy = 0; cy < SIZE; cy++) {
            const row = cy * SIZE;
            for (let cx = 0; cx < SIZE; cx++) {
              const ci = row + cx;
              if (!blocked[ci]) continue;
              const isEdge =
                cx === 0 || cx === SIZE - 1 || cy === 0 || cy === SIZE - 1 ||
                !blocked[ci - 1] || !blocked[ci + 1] ||
                !blocked[ci - SIZE] || !blocked[ci + SIZE];
              mini.fillStyle = isEdge ? "#6ef7ff" : "#38d9f5";
              mini.globalAlpha = isEdge ? 0.92 : 0.22;
              mini.fillRect(cx * ratio, cy * ratio, cellW, cellW);
            }
          }
          mini.globalAlpha = 1;
        }
      }
      // 4. Sites: AI cities (hostile/neutral) and player structures (myRealm)
      for (const v of g.sites) {
        const mk = idx(v.x, v.y, g);
        if (!g.seen[mk]) continue;
        if (v.type === "city") {
          if (v.factionId > 0) {
            const hostile = isAtWar(g, 0, v.factionId);
            if (hostile ? !L.hostile : !L.neutral) continue;
            mini.fillStyle = kingdomById(g, v.factionId)?.color || "#9cb4cf";
            mini.beginPath();
            mini.arc((v.x - 0.5) * ratio, (v.y - 0.5) * ratio, (isBig ? 2.8 : 2.6) * sc, 0, Math.PI * 2);
            mini.fill();
            if (hostile) {
              mini.strokeStyle = "#ff4757";
              mini.lineWidth = Math.max(1, 0.8 * sc);
              mini.stroke();
            }
          } else {
            if (!L.myRealm) continue;
            const isCap = !!(v.metropolis && metropolisRadius(v) > 0);
            mini.fillStyle = isCap ? "#ffe066" : "#c9faff";
            mini.beginPath();
            mini.arc((v.x - 0.5) * ratio, (v.y - 0.5) * ratio, (isCap ? 4.4 : 3) * sc, 0, Math.PI * 2);
            mini.fill();
            if (v.blockerLevel > 0) {
              mini.strokeStyle = "#5ef4ff";
              mini.lineWidth = Math.max(1, 1.1 * sc);
              mini.stroke();
            }
          }
        } else if (v.type === "ruins") {
          if (!L.myRealm) continue;
          mini.fillStyle = v.kind === 5 ? "#ffd978" : "#cde0b8";
          mini.beginPath();
          mini.arc((v.x - 0.5) * ratio, (v.y - 0.5) * ratio, 2.5 * sc, 0, Math.PI * 2);
          mini.fill();
        }
      }
      // 5. AI armies (hostile / neutral) — strictly player vision only (matches main map)
      for (const a of g.armies || []) {
        if (!(a.level > 0)) continue;
        const mk = idx(a.x, a.y, g);
        if (!g.seen[mk] || !vis[mk]) continue;
        const hostile = isAtWar(g, 0, a.factionId);
        if (hostile ? !L.hostile : !L.neutral) continue;
        const px = (a.x - 0.5) * ratio, py = (a.y - 0.5) * ratio, sz = 2.6 * sc;
        mini.fillStyle = hostile ? "#ff6b6b" : kingdomById(g, a.factionId)?.color || "#a5d8ff";
        mini.beginPath();
        mini.moveTo(px, py - sz);
        mini.lineTo(px + sz, py + sz);
        mini.lineTo(px - sz, py + sz);
        mini.closePath();
        mini.fill();
      }
      // 6. Player companies & ghosts (myRealm)
      if (L.myRealm) {
        for (const gh of g.ghosts || []) {
          if (!(gh.level > 0)) continue;
          mini.fillStyle = "#d8b4fe";
          mini.beginPath();
          mini.arc((gh.x - 0.5) * ratio, (gh.y - 0.5) * ratio, 3.2 * sc, 0, Math.PI * 2);
          mini.fill();
        }
        for (const v of g.parties) {
          if (v.plane === 1) continue;
          const mk = idx(v.x, v.y, g);
          if (!g.seen[mk]) continue;
          mini.fillStyle = "#ffce64";
          mini.beginPath();
          const marker = travel.sample(v);
          mini.arc(
            (marker.x - 0.5) * ratio,
            (marker.y - 0.5) * ratio,
            (v === selParty ? 4.8 : 3) * sc,
            0,
            Math.PI * 2,
          );
          mini.fill();
        }
      }
      // 7. Monsters layer (drawn on top with high contrast so lone monsters are unmistakable)
      if (L.monsters) {
        for (const e of g.enemies || []) {
          if (e.plane || !(e.level > 0)) continue;
          const mk = idx(e.x, e.y, g);
          if (!g.seen[mk] || (!vis[mk] && !humanVis[mk] && !e.boss)) continue;
          mini.fillStyle = e.boss ? "#ff006e" : "#ff2e55";
          mini.strokeStyle = "#ffffff";
          mini.lineWidth = Math.max(1, 0.9 * sc);
          mini.beginPath();
          mini.arc((e.x - 0.5) * ratio, (e.y - 0.5) * ratio, (e.boss ? 5.2 : isBig ? 3.5 : 3) * sc, 0, Math.PI * 2);
          mini.fill();
          mini.stroke();
        }
      }
      // 8. Portals & Tears layer (drawn on the very top)
      if (L.portals) {
        for (const v of g.sites) {
          if (v.type !== "tear" && v.type !== "rift" && v.type !== "exit") continue;
          const mk = idx(v.x, v.y, g);
          if (!g.seen[mk] && v.type !== "tear") continue;
          if ((v.type === "rift" || v.type === "tear") && !v.discovered && !vis[mk] && !humanVis[mk]) continue;
          const px = (v.x - 0.5) * ratio, py = (v.y - 0.5) * ratio;
          const rad = (v.type === "tear" ? 4.8 : 4.2) * sc;
          mini.fillStyle =
            v.type === "tear"
              ? tearUnstable(v) ? "#ff6ec7" : "#38f8ff"
              : v.type === "exit" ? "#ffe680" : "#ff5ef7";
          mini.strokeStyle = "#081222";
          mini.lineWidth = Math.max(1, 1.1 * sc);
          mini.beginPath();
          mini.arc(px, py, rad, 0, Math.PI * 2);
          mini.fill();
          mini.stroke();
        }
      }
    }
    mini.lineWidth = Math.max(1.5, 1.6 * sc);
    mini.strokeStyle = inShadow ? "#d4a6ff" : "#ffefd0";
    mini.strokeRect(
      (camera.x - 0.5 - w / 2 / camera.z) * ratio,
      (camera.y - 0.5 - h / 2 / camera.z) * ratio,
      (w * ratio) / camera.z,
      (h * ratio) / camera.z,
    );
  }
  function overview() {
    if (!inset || !inset.clientWidth) return;
    drawOverviewTo(inset, false);
  }
  function jumpTo(tx, ty) {
    detachCamera();
    camera.x = clamp(tx, 1, SIZE);
    camera.y = clamp(ty, 1, SIZE);
    if (camera.z < 20) camera.z = 0;
    over = null;
    draw();
  }
  if (inset) {
    inset.addEventListener(
      "click",
      (e) => {
        const r = inset.getBoundingClientRect();
        jumpTo(
          ((e.clientX - r.left) / r.width) * SIZE + 0.5,
          ((e.clientY - r.top) / r.height) * SIZE + 0.5,
        );
      },
      { signal: ev.signal },
    );
  }
  const readout = canvas.parentElement.querySelector(".map-readout");
  sheets ??= [0, 1, 2, 3, 4].map((n) => {
    const im = new Image();
    im.onload = repaint;
    im.src = "assets/towns-" + n + ".webp";
    return im;
  });
  towerSheets ??= [1, 2].map((n) => {
    const im = new Image();
    im.onload = repaint;
    im.src = "assets/towers-" + n + ".webp";
    return im;
  });
  if (!riftBossImg) {
    riftBossImg = new Image();
    riftBossImg.onload = repaint;
    riftBossImg.src = "assets/rift-boss.webp";
  }
  if (!riftSpawnerImg) {
    riftSpawnerImg = new Image();
    riftSpawnerImg.onload = repaint;
    riftSpawnerImg.src = "assets/rift-spawner.webp";
  }
  if (!ruinsImg) {
    ruinsImg = new Image();
    ruinsImg.onload = repaint;
    ruinsImg.src = "assets/ruins.webp";
  }
  if (!capitalCityImg) {
    capitalCityImg = new Image();
    capitalCityImg.onload = repaint;
    capitalCityImg.src = "assets/capital-city.webp";
  }
  readyRider(repaint);
  function placeReadout(point, shadowStyle) {
    const rx = shadowStyle
      ? clamp(point.x + 14, 8, Math.max(8, w - readoutW - 8))
      : clamp(point.x + 16, 8, Math.max(8, w - readoutW - 8));
    const ry = shadowStyle
      ? clamp(point.y - readoutH - 12, 8, Math.max(8, h - readoutH - 8))
      : canvasOffsetTop +
        (point.y > readoutH + 25 ? point.y - readoutH - 14 : point.y + 18);
    readout.style.transform =
      "translate3d(" + Math.round(rx) + "px," + Math.round(ry) + "px,0)";
  }
  function describe(point, preCell) {
    const cell = preCell || cellAt(point.x, point.y),
      p = party(g),
      inShadow = viewShadow(),
      ownPlane = inShadow === isShadow(p);
    if (!valid(cell.x, cell.y, g)) {
      readout.hidden = true;
      readoutKey = "";
      return;
    }
    const nextKey = (inShadow ? "S:" : "L:") + cell.x + "," + cell.y + ":" + (events.rich?.() ? 1 : 0);
    if (nextKey === readoutKey && !readout.hidden) {
      placeReadout(point, inShadow);
      return;
    }
    readoutKey = nextKey;
    const k = idx(cell.x, cell.y, g);
    if (inShadow) {
      const liveVis = !!shadowVis[k],
        tear = g.sites.find((s) => s.type === "tear" && s.x === cell.x && s.y === cell.y),
        enemy = liveVis ? enemyAt(g, { x: cell.x, y: cell.y, plane: 1 }) : null,
        density = g.veil[k] || 0;
      const info = [
        tear ? siteName(tear, lang) : t("Мир за Пеленой", "Shadow World"),
        cell.x + ", " + cell.y,
        density > 0
          ? t("Миазмы: ", "Miasma: ") + density.toLocaleString(lang)
          : t("Очищено", "Cleansed"),
      ];
      if (tear) {
        info.push(
          tearUnstable(tear)
            ? t("Разрыв нестабилен — скоро закроется!", "Tear unstable — closing soon!")
            : t("Выход в мир", "Exit to surface"),
        );
      }
      if (!liveVis) info.push(t("Вне обзора", "Out of sight"));
      if (enemy?.shadowBoss) info.push(t("Сверхбосс Изнанки", "Shadow Superboss"));
      if (enemy) info.push(t("Сила врага ", "Enemy strength ") + enemy.level);
      const levels = g.parties
        .filter((q) => q.plane === 1 && !distance(q, cell))
        .map((q) => (isSouls(g, q) ? t("Души", "Souls") : lineLevel(g, q)));
      if (levels.length)
        info.push(t("⚑ Отряды · ", "⚑ Companies · ") + levels.join("+"));
      if (ownPlane && distance(cell, p) === 1) {
        const reason = can(g, "move", cell);
        info.push(
          reason
            ? refusal(reason)[lang]
            : t("Перейти · 2 ч", "Move · 2 h"),
        );
      }
      readout.textContent = info.join(" · ");
      readout.hidden = false;
      readoutW = readout.offsetWidth;
      readoutH = readout.offsetHeight;
      placeReadout(point, true);
      canvas.style.cursor = ownPlane && distance(cell, p) === 1 ? "pointer" : "grab";
      return;
    }
    const known = g.seen[k],
      liveVis = !!vis[k],
      humanWatch = !!humanVis[k],
      veilVis = liveVis || humanWatch,
      rawSpot = siteAt(g, cell),
      spot =
        rawSpot &&
        ((rawSpot.type !== "rift" && rawSpot.type !== "tear") ||
          rawSpot.discovered ||
          veilVis)
          ? rawSpot
          : null,
      enemy = veilVis ? enemyAt(g, cell) : null;
    const biomeLabel = NAMES.terrain[tile(g, cell)][lang === "ru" ? 0 : 1];
    const title = known
      ? spot
        ? siteName(spot, lang)
        : biomeLabel
      : t("Туман войны", "Unexplored");
    const info =
      known && (spot?.type === "city" || spot?.type === "ruins")
        ? [title, biomeLabel]
        : [title, cell.x + ", " + cell.y];
    if (known && hasRoad(g, cell)) info.push(t("Дорога", "Road"));
    if (known && spot?.metropolis && metropolisRadius(spot) > 0)
      info.push(
        t("Столица · радиус сбора ", "Capital · harvest radius ") +
          metropolisRadius(spot),
      );
    const ghosts = g.ghosts?.find(u => u.x === cell.x && u.y === cell.y);
    if (ghosts) info.push(t("Призраки ", "Ghosts ") + ghosts.level);
    if (spot?.type === "tear")
      info.push(
        (tearUnstable(spot) ? "⚠ " : "") +
          t("Разрыв · ост. ", "Tear · ") +
          (spot.ttl ?? 0) +
          t(" дн.", "d left"),
      );
    if (known && spot?.capital) info.push(t("Центр снабжения", "Supply focus"));
    if (known && spot?.type === "city" && spot.factionId > 0) {
      const fk = kingdomById(g, spot.factionId);
      if (fk) info.push(kingdomTitle(g, fk, lang));
      info.push(t("Жители ", "Pop ") + spot.humans);
      info.push(
        isAtWar(g, spot.factionId, 0)
          ? t("⚔ Война", "⚔ At war")
          : t("Мир · торговля и отдых", "Peace · trade & rest"),
      );
    }
    if (known && liveVis) {
      const ka = armyAt(g, cell);
      if (ka) {
        const fk = kingdomById(g, ka.factionId);
        const hostile = isAtWar(g, ka.factionId, 0);
        info.push(
          (ka.defense ? "⛨ " : hostile ? "⚔ " : "⚑ ") +
            (ka.defense
              ? t("Армия обороны ", "Defense army of ")
              : t("Армия ", "Army of ")) +
            (fk ? fk.name[lang] : "#" + ka.factionId) +
            " · " +
            ka.level,
        );
      }
    }
    if (known && spot?.type === "tower") {
      const r = towerVision(g, spot);
      info.push(r ? t("Обзор ", "Vision ") + r : t("Ослеплена врагом", "Blinded by enemy"));
    }
    if (known && !liveVis)
      info.push(
        humanWatch
          ? t("Дозор людей (видны монстры и разрывы)", "Human watch (monsters & Tears visible)")
          : t("Вне зоны обзора", "Out of sight"),
      );
    if (known && spot?.type === "city" && g.crisis?.cityId === spot.id)
      info.push(t("Очаг разрыва Пелены", "Veil rift anchor"));
    if (known && spot?.type === "rift")
      info.push(t("Портал-спаунер", "Portal spawner"));
    if (known && spot?.type === "tear")
      info.push(
        tearUnstable(spot)
          ? t("Нестабилен — скоро закроется!", "Unstable — closing soon!")
          : t("Вход в Пелену (выпускает монстров)", "Entry to Shadow World (spawns monsters)"),
      );
    if (known && enemy?.boss)
      info.push(
        t(
          "Босс-страж врат (×2 урон городам, 50% от обороны)",
          "Rift Guardian Boss (×2 city dmg, 50% def dmg)",
        ),
      );
    else if (known && enemy?.blood) info.push(t("Страж врат", "Rift guardian"));
    const active = activeArmy(g);
    const cellParties = known
      ? g.parties.filter((q) => !q.plane && !distance(q, cell))
      : [];
    const cellArmy = cellParties.map((q) => armyOf(g, q.id)).find(Boolean) || null;
    if (known) {
      for (const m of g.militia || [])
        if (!distance(m, cell))
          info.push(t("Ополчение · ", "Militia · ") + m.level);
      const levels = cellParties.map((q) => lineLevel(g, q));
      if (levels.length)
        info.push(
          (cellArmy
            ? "⚑ " + armyName(cellArmy, lang, g) + " (×" + cellArmy.members.length + ") · "
            : t("⚑ Отряды · ", "⚑ Companies · ")) + levels.join("+"),
        );
    }
    if (known && enemy)
      info.push(t("Сила врага ", "Enemy strength ") + enemy.level);
    const ally =
      known &&
      cellParties.find(
        (q) => q.id !== p.id && (!active || !active.members.includes(q.id)),
      );
    if (known && events.rich?.())
      info.push("×" + (g.rich[idx(cell.x, cell.y, g)] / 5).toFixed(1));
    if (ally)
      info.push(
        ownPlane && distance(cell, p) === 1
          ? t("Перейти или выбрать отряд", "Move or select company")
          : cellArmy
            ? t("Выбрать армию", "Select army")
            : t("Выбрать отряд", "Select company"),
      );
    else if (ownPlane && known && distance(cell, p) === 1) {
      const reason = can(g, "move", cell);
      const hc = !inShadow ? hostileCityAt(g, cell) : null;
      const stepCost = active ? armyMoveCost(g, active, cell) : moveCost(g, p, cell);
      info.push(
        reason
          ? refusal(reason)[lang]
          : (hc
              ? t("Штурмовать за ", "Assault for ") + ASSAULT_HOURS
              : (enemy
                  ? t("Атаковать за ", "Attack for ")
                  : active
                    ? t("Перейти армией за ", "Move army for ")
                    : t("Перейти за ", "Move for ")) + stepCost) +
              t(" ч", " h"),
      );
    }
    if (known && enemy)
      info.push(t("ПКМ — прогноз", "Right-click for forecast"));
    readout.textContent = info.join(" · ");
    readout.hidden = false;
    readoutW = readout.offsetWidth;
    readoutH = readout.offsetHeight;
    placeReadout(point, false);
    canvas.style.cursor = known && distance(cell, p) === 1 ? "pointer" : "grab";
  }
  const syncRect = () => {
    canvasRect = canvas.getBoundingClientRect();
    canvasOffsetTop = canvas.offsetTop;
    return canvasRect;
  };
  const pos = (e, fresh = false) => {
    const r = fresh || !canvasRect ? syncRect() : canvasRect;
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const mapAt = (x, y) => ({
    x: camera.x + (x - w / 2) / camera.z,
    y: camera.y + (y - h / 2) / camera.z,
  });
  const cellAt = (x, y) => {
    const p = mapAt(x, y);
    return { x: Math.floor(p.x + 0.5), y: Math.floor(p.y + 0.5) };
  };
  const scaleLabel = () => {
    const el = document.querySelector("#mapscale");
    const text = Math.round((camera.z / 80) * 100) + "%";
    if (el && el.textContent !== text) el.textContent = text;
  };
  function scheduleDraw() {
    // The travel loop already draws the next frame, including worker replies.
    if (!queued && !travel.moving) queued = requestAnimationFrame(draw);
  }
  function zoom(f, x = w / 2, y = h / 2) {
    readout.hidden = true;
    readoutKey = "";
    over = null;
    detachCamera();
    const at = mapAt(x, y);
    camera.z = clamp(camera.z * f, Math.max(2, Math.min(w, h) / (SIZE+10)), 152);
    camera.x = clamp(at.x - (x - w / 2) / camera.z, 1, SIZE);
    camera.y = clamp(at.y - (y - h / 2) / camera.z, 1, SIZE);
    // Reuse the full-resolution layer through a burst of wheel events.
    clearTimeout(zoomTimer);
    zoomTimer = setTimeout(() => {
      zoomTimer = 0;
      if (background?.z !== camera.z) scheduleDraw();
    }, 90);
    scheduleDraw();
  }
  function fit() {
    detachCamera();
    camera.x = camera.y = (SIZE + 1) / 2;
    camera.z = Math.min(w, h) / (SIZE+4);
    draw();
  }
  function resetLand(fade = false) {
    revision++;
    if (fade && !background) return;
    fading?.surface.close?.();
    fading = fade ? background : null;
    if (!fade) background?.surface.close?.();
    background = null;
  }
  function terrain(z, d) {
    const overviewOnly = z < 12 || !groundReady();
    const pad = Math.ceil(z * 1.45);
    const distanceToView = layer => Math.max(
      Math.abs(layer.x - camera.x), Math.abs(layer.y - camera.y),
    ) * z;
    const fits = layer => layer && layer.z === z && layer.d === d && distanceToView(layer) <= pad - 2;
    const preview = zoomTimer && background && distanceToView(background) <= pad - 2 &&
      Math.abs(z / background.z - 1) < 0.35;
    if (!overviewOnly && !fits(background) && !building && !preview) {
      // Anchor the raster on a cell during travel. Otherwise a job that
      // starts halfway through a stride can leave the resting map blurred.
      const anchor = value => travel.moving ? Math.round(value) : value;
      const view = { x: anchor(camera.x), y: anchor(camera.y), z, d,
        width: w + 2 * pad, height: h + 2 * pad };
      if (threaded && landJobs.available) {
        const stamp = revision;
        building = true;
        buildBackground(g, view).then(surface => {
          building = false;
          if (surface === null) threaded = false;
          if (ev.signal.aborted || stamp !== revision) surface?.close();
          else if (surface) {
            background?.surface.close?.();
            background = { ...view, surface };
          }
          // The camera may have moved while painting. Only request its
          // latest position and never wait for a frame before accepting input.
          if (!ev.signal.aborted) scheduleDraw();
        });
      } else {
        background?.surface.close?.();
        background = { ...view, surface: renderLand(g, view) };
      }
    }
    // While zooming, project the last finished surface into the live camera.
    // When it no longer overlaps the view, use the known terrain overview.
    function paint(layer) {
      const scale = z / layer.z;
      ctx.drawImage(layer.surface,
        w / 2 + (layer.x - camera.x) * z - layer.width * scale / 2,
        h / 2 + (layer.y - camera.y) * z - layer.height * scale / 2,
        layer.surface.width / layer.d * scale, layer.surface.height / layer.d * scale);
    }
    const layer = background || fading;
    const covers = layer && Math.abs(layer.x - camera.x) * z + w / 2 <= layer.width * z / layer.z / 2 &&
      Math.abs(layer.y - camera.y) * z + h / 2 <= layer.height * z / layer.z / 2;
    if (overviewOnly || !covers) {
      ctx.drawImage(base, w / 2 + (0.5 - camera.x) * z, h / 2 + (0.5 - camera.y) * z,
        SIZE * z, SIZE * z);
      if (overviewOnly || !layer || distanceToView(layer) > Math.min(w,h) / 2 || layer.z > z * 1.8) return;
    }
    if (!background) {
      paint(layer);
      return;
    }
    const phase = travel.sample(party(g)).phase ?? 1;
    if (fits(fading) && phase < 0.87) {
      const fraction = phase / 0.87;
      paint(fading);
      ctx.globalAlpha = fraction * fraction * (3 - 2 * fraction);
      paint(background);
      ctx.globalAlpha = 1;
    } else {
      fading?.surface.close?.();
      fading = null;
      paint(background);
    }
  }
  let forecasts;
  function forecast(v) {
    if (forecasts?.selected !== g.selected) {
      forecasts?.stop();
      forecasts = mapForecasts(g, () => {
        fillWarnings();
        scheduleDraw();
      });
    }
    return forecasts.get(v);
  }
  function fillWarnings() {
    for (const node of document.querySelectorAll(".map-side [data-threat]")) {
      const list = node.dataset.threatArmy ? g.armies || [] : g.enemies;
      const enemy = list.find(e => e.id === Number(node.dataset.threat));
      if (enemy && forecast(enemy)) node.outerHTML = warning(g, enemy);
    }
  }
  function refresh(key) {
    forecasts?.stop();
    forecasts = null;
    fillWarnings();
    if (key !== "move") routes = null;
    if (key || lastTerrain !== g.seen) outline = null;
    over = null;
    readout.hidden = true;
    readoutKey = "";
    const reset = lastTerrain !== g.seen;
    if (reset) {
      known.fill(0);
      pixels.clearRect(0, 0, SIZE, SIZE);
      revealOverview();
    }
    if (
      reset ||
      (key === "move" && revealOverview(party(g))) ||
      (key === "ghostStep" && revealOverview(selected)) ||
      (["build", "tower", "upgradeTower", "end"].includes(key) && revealOverview())
    ) {
      resetLand(!reset && !reduced.matches);
      if (routes) routes.paths = null;
      yieldLayer = null;
      lastTerrain = g.seen;
    }
    rebuildVisibility();
    if (key) travel.refresh(key);
    draw();
  }
  let glintTimer;
  function draw() {
    cancelAnimationFrame(queued);
    queued = 0;
    if (w < 1 || h < 1) return;
    if (!camera.z) camera.z = clamp(Math.min(w / 9.7, h / 7.6), 38, 104);
    const d = window.devicePixelRatio || 1;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const z = camera.z,
      sx = (x) => w / 2 + (x - camera.x) * z,
      sy = (y) => h / 2 + (y - camera.y) * z;
    const left = clamp(Math.floor(camera.x - w / (2 * z) - 0.8), 1, SIZE),
      right = clamp(Math.ceil(camera.x + w / (2 * z) + 0.8), 1, SIZE);
    const top = clamp(Math.floor(camera.y - h / (2 * z) - 0.8), 1, SIZE),
      bottom = clamp(Math.ceil(camera.y + h / (2 * z) + 0.8), 1, SIZE);
    const p = party(g),
      inShadow = viewShadow(),
      ownPlane = inShadow === isShadow(p),
      step = travel.sample(p);
    const phase = step.phase ?? 1;
    ctx.fillStyle = inShadow ? "#090412" : "#0c182b";
    ctx.fillRect(0, 0, w, h);
    if (inShadow) {
      // Shadow World is a completely separate realm — seamless obsidian ground + Shadow props, no surface terrain.
      ctx.save();
      ctx.fillStyle = "#090412";
      ctx.fillRect(0, 0, w, h);
      const mapL = sx(0.5),
        mapT = sy(0.5),
        mapS = SIZE * z;
      if (shadowGroundImg?.naturalWidth) {
        if (!shadowPattern)
          shadowPattern = ctx.createPattern(shadowGroundImg, "repeat");
        const tileWorldSpan = 4; // 1 seamless 512px tile spans 4x4 world cells
        const patScale = (z * tileWorldSpan) / 512;
        ctx.save();
        ctx.beginPath();
        ctx.rect(mapL, mapT, mapS, mapS);
        ctx.clip();
        ctx.translate(mapL, mapT);
        ctx.scale(patScale, patScale);
        ctx.fillStyle = shadowPattern;
        ctx.fillRect(0, 0, mapS / patScale, mapS / patScale);
        ctx.restore();
      } else {
        ctx.fillStyle = "#140924";
        ctx.fillRect(mapL, mapT, mapS, mapS);
      }
      ctx.strokeStyle = "#7c3ec266";
      ctx.lineWidth = 2;
      ctx.strokeRect(mapL, mapT, mapS, mapS);
      ctx.restore();
    } else {
      terrain(z, d);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fogCanvas, sx(0.5), sy(0.5), SIZE * z, SIZE * z);
      ctx.restore();
      if (Array.isArray(g.roads) && g.roads.length && z >= 22) {
        ctx.save();
        ctx.strokeStyle = "#e8d2a29e";
        ctx.fillStyle = "#c9b07d6e";
        ctx.lineWidth = clamp(z * 0.04, 1.2, 3);
        for (const k of g.roads) {
          if (!g.seen[k]) continue;
          const rx = (k % SIZE) + 1, ry = Math.floor(k / SIZE) + 1;
          if (rx < left || rx > right || ry < top || ry > bottom) continue;
          const px = sx(rx), py = sy(ry);
          ctx.beginPath();
          ctx.roundRect(px - z * 0.16, py - z * 0.09, z * 0.32, z * 0.18, z * 0.07);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    const ring = (x, y, r, color, bg, aspect = 1) => {
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * aspect, 0, 0, 2 * Math.PI);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = Math.max(1, r * 0.065);
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    const factor = events.labelScale?.() || 1;
    const badgeWidth = (text, sz) => {
      ctx.save();
      sz *= factor;
      ctx.font = "600 " + sz + 'px "Source Sans 3", sans-serif';
      const width = ctx.measureText(text).width + sz * 0.96;
      ctx.restore();
      return width;
    };
    const badge = (x, y, text, color, bg, sz = 13) => {
      ctx.save();
      sz *= factor;
      ctx.font = "600 " + sz + 'px "Source Sans 3", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const width = ctx.measureText(text).width + sz * 0.96;
      ctx.beginPath();
      ctx.roundRect(x - width / 2, y - sz * 0.76, width, sz * 1.52, sz);
      ctx.strokeStyle = "#060b16cc";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillText(text, x, y + 0.5);
      ctx.restore();
    };
    const border = !inShadow && events.border?.();
    if (border && (g.kingdoms || []).length) {
      if (!Array.isArray(outline)) {
        outline = (g.kingdoms || []).map((k) => kingdomOutline(g, k.id));
      }
      ctx.save();
      ctx.translate(sx(.5), sy(.5));
      ctx.scale(z, z);
      ctx.lineCap = "round";
      for (const o of outline) {
        ctx.strokeStyle = "#0a1422";
        ctx.lineWidth = 5 / z;
        ctx.stroke(o.path);
        ctx.strokeStyle = o.color;
        ctx.lineWidth = 3 / z;
        ctx.stroke(o.path);
      }
      ctx.restore();
      if (z <= 46) {
        ctx.save();
        const fontSize = clamp(Math.round(11.5 * factor), 10, 14);
        ctx.font = "700 " + fontSize + 'px "Source Sans 3", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const placed = [];
        for (const o of outline) {
          if (!o.seenCount || !o.name) continue;
          const lx = sx(o.cx), ly = sy(o.cy);
          if (lx < -80 || lx > w + 80 || ly < -30 || ly > h + 30) continue;
          const label = o.name[lang] || o.name.ru || "";
          if (!label) continue;
          const tw = ctx.measureText(label).width + 14;
          const th = fontSize + 8;
          let py = ly;
          for (const dy of [0, -th - 3, th + 3, -(th + 3) * 2, (th + 3) * 2]) {
            const cy = ly + dy;
            if (!placed.some((p) => Math.abs(p.x - lx) < (tw + p.w) / 2 + 4 && Math.abs(p.y - cy) < th + 2)) {
              py = cy;
              break;
            }
          }
          placed.push({ x: lx, y: py, w: tw });
          const war = isAtWar(g, o.id, 0);
          ctx.fillStyle = "rgba(8, 17, 31, 0.86)";
          ctx.strokeStyle = war ? "#ff5b77" : o.color;
          ctx.lineWidth = war ? 2 : 1.4;
          ctx.beginPath();
          ctx.roundRect(lx - tw / 2, py - th / 2, tw, th, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = war ? "#ffd0d8" : "#f5ebd4";
          ctx.fillText(label, lx, py + 0.5);
        }
        ctx.restore();
      }
    } else outline = null;
    if (!inShadow && events.roads?.()) {
      ctx.save();
      routes ??= supplyNetwork(g);
      ctx.save();
      ctx.translate(sx(0), sy(0));
      ctx.scale(z, z);
      const paths = foreignRoads(g, routes, camera.x, camera.y, (w/2+4)/z, (h/2+4)/z);
      for (const { fid, path } of paths) {
        ctx.strokeStyle = "#101d30cc";
        ctx.lineWidth = 5 / z;
        ctx.stroke(path);
        ctx.strokeStyle = kingdomById(g, fid)?.color || "#88b7bd";
        ctx.lineWidth = 2.5 / z;
        ctx.stroke(path);
      }
      ctx.restore();
      for (const s of routes.towns) {
        const r = effectiveFacilityLevel(g, s, "stones");
        if (r < 2) continue;
        ctx.beginPath();
        for (let [a, b] of [
          [0, -r],
          [r, 0],
          [0, r],
          [-r, 0],
        ])
          ctx.lineTo(sx(s.x + a), sy(s.y + b));
        ctx.closePath();
        ctx.fillStyle = "#71dbcb10";
        ctx.fill();
        ctx.strokeStyle = "#c3ffeb";
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const towns = routes.towns,
        capital = towns.find((s) => s.capital);
      // Paint supply routes last so overlapping radii never hide them.
      for (const s of capital
        ? [...towns.filter((q) => q !== capital), capital]
        : towns) {
        const active = !capital || s === capital;
        for (const q of routes.links.get(s)) {
          if (!active && q === capital) continue;
          if (s !== capital && q.id < s.id) continue;
          ctx.beginPath();
          ctx.moveTo(sx(s.x), sy(s.y));
          ctx.lineTo(sx(q.x), sy(q.y));
          ctx.lineWidth = active ? 7 : 3;
          ctx.strokeStyle = active ? "#24202e" : "#45536099";
          ctx.stroke();
          ctx.strokeStyle = active ? "#ffd379" : "#c1c8d4aa";
          ctx.lineWidth = active ? 3 : 1;
          ctx.stroke();
        }
      }
      // Paint custom resource routes on top of normal links
      for (const s of towns) {
        if (!s.route?.resource || !s.route?.targets?.length) continue;
        const linkedSet = new Set(routes.links.get(s).map((c) => c.id));
        for (const tid of s.route.targets) {
          if (!linkedSet.has(tid)) continue;
          const q = towns.find((c) => c.id === tid);
          if (!q) continue;
          const x1 = sx(s.x), y1 = sy(s.y), x2 = sx(q.x), y2 = sy(q.y);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = "#0e2a2d";
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.strokeStyle = "#6ef0d2";
          ctx.lineWidth = 2.6;
          ctx.stroke();
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const al = clamp(z * 0.24, 7, 13);
          ctx.fillStyle = "#6ef0d2";
          ctx.beginPath();
          ctx.moveTo(mx + Math.cos(ang) * al * 0.6, my + Math.sin(ang) * al * 0.6);
          ctx.lineTo(mx + Math.cos(ang + 2.4) * al * 0.55, my + Math.sin(ang + 2.4) * al * 0.55);
          ctx.lineTo(mx + Math.cos(ang - 2.4) * al * 0.55, my + Math.sin(ang - 2.4) * al * 0.55);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }
    if (!inShadow && mode === "land") {
      const metro = cities(g).find((c) => c.metropolis && metropolisRadius(c) > 0);
      const showMetro =
        metro &&
        (events.roads?.() ||
          (selected && selected.x === metro.x && selected.y === metro.y) ||
          (p.x === metro.x && p.y === metro.y));
      if (showMetro) {
        const mr = metropolisRadius(metro);
        // Orthogonal stepped perimeter matching the exact tiles with |dx|+|dy| <= mr
        ctx.save();
        ctx.beginPath();
        for (let dy = -mr; dy <= mr; dy++) {
          const span = mr - Math.abs(dy);
          for (let dx = -span; dx <= span; dx++) {
            const tx = metro.x + dx, ty = metro.y + dy;
            if (!valid(tx, ty, g)) continue;
            const x0 = sx(tx - 0.5), y0 = sy(ty - 0.5), x1 = sx(tx + 0.5), y1 = sy(ty + 0.5);
            if (Math.abs(dx) + Math.abs(dy - 1) > mr || !valid(tx, ty - 1, g)) { ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); }
            if (Math.abs(dx) + Math.abs(dy + 1) > mr || !valid(tx, ty + 1, g)) { ctx.moveTo(x0, y1); ctx.lineTo(x1, y1); }
            if (Math.abs(dx - 1) + Math.abs(dy) > mr || !valid(tx - 1, ty, g)) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); }
            if (Math.abs(dx + 1) + Math.abs(dy) > mr || !valid(tx + 1, ty, g)) { ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); }
          }
        }
        ctx.strokeStyle = "#ffd95e";
        ctx.lineWidth = clamp(z * 0.06, 2, 4);
        ctx.setLineDash([8, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }
    if (inShadow) {
      const hasProps = !!shadowPropsImg?.naturalWidth;
      const showNums = z > 23;
      const useRound = z >= 34;
      ctx.save();
      if (showNums) {
        ctx.textAlign = "center";
        ctx.font =
          "600 " +
          factor * Math.min(18, Math.round(z * 0.32)) +
          'px "Source Sans 3", sans-serif';
      }
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) {
          const i = idx(x, y, g);
          const v = g.veil[i];
          const inVis = !!shadowVis[i];
          const tx = sx(x - 0.5),
            ty = sy(y - 0.5);
          if (v > 0) {
            ctx.fillStyle = inVis
              ? "rgba(28, 14, 48, 0.24)"
              : "rgba(10, 8, 22, 0.48)";
            ctx.fillRect(tx, ty, z + 0.6, z + 0.6);
            const frac = Math.pow(Math.min(1, v / maxVeil), 0.35);
            const box = z * (0.28 + 0.72 * frac);
            const rad = frac > 0.92 ? 0 : Math.min(box * 0.34, z * 0.24);
            const alpha = (inVis ? 0.44 : 0.30) + 0.46 * frac;
            ctx.fillStyle = inVis
              ? "rgba(166, 56, 242, " + alpha.toFixed(2) + ")"
              : "rgba(92, 24, 152, " + alpha.toFixed(2) + ")";
            const bx = sx(x) - box / 2,
              by = sy(y) - box / 2;
            if (useRound && rad >= 1.5) {
              ctx.beginPath();
              ctx.roundRect(bx, by, box, box, rad);
              ctx.fill();
              if (frac > 0.72) {
                ctx.strokeStyle = inVis
                  ? "rgba(232, 168, 255, 0.52)"
                  : "rgba(182, 108, 232, 0.32)";
                ctx.lineWidth = Math.max(1, z * 0.03);
                ctx.stroke();
              }
            } else {
              ctx.fillRect(bx, by, box, box);
              if (frac > 0.72 && z >= 20) {
                ctx.strokeStyle = inVis
                  ? "rgba(232, 168, 255, 0.52)"
                  : "rgba(182, 108, 232, 0.32)";
                ctx.lineWidth = Math.max(1, z * 0.03);
                ctx.strokeRect(bx, by, box, box);
              }
            }
          } else {
            ctx.fillStyle = inVis
              ? "rgba(48, 86, 118, 0.28)"
              : "rgba(10, 12, 26, 0.52)";
            ctx.fillRect(tx, ty, z + 0.6, z + 0.6);
            if (z >= 30) {
              ctx.strokeStyle = inVis
                ? "rgba(130, 206, 236, 0.16)"
                : "rgba(86, 126, 160, 0.09)";
              ctx.lineWidth = 1;
              ctx.strokeRect(tx + 0.5, ty + 0.5, z - 1, z - 1);
            }
          }
          if (hasProps && z >= 22) {
            const h1 = dice(x, y, 71);
            if (h1 < 0.28) {
              const propIdx = Math.floor(dice(x, y, 137) * 8) % 8;
              // Index 4 (bottom-left miasma cloud) only appears on uncleansed Veil cells
              if (propIdx !== 4 || v > 0) {
                const col = propIdx % 4,
                  row = Math.floor(propIdx / 4);
                const ps = z * (0.68 + dice(x, y, 193) * 0.22);
                const ox = (dice(x, y, 211) - 0.5) * z * 0.18;
                const oy = (dice(x, y, 241) - 0.5) * z * 0.14;
                ctx.globalAlpha = v > 0 ? (inVis ? 0.88 : 0.54) : (inVis ? 0.48 : 0.28);
                ctx.drawImage(
                  shadowPropsImg,
                  col * 256,
                  row * 256,
                  256,
                  256,
                  sx(x) + ox - ps / 2,
                  sy(y) + oy - ps * 0.58,
                  ps,
                  ps,
                );
                ctx.globalAlpha = 1;
              }
            }
          }
          if (v > 0 && showNums) {
            const cx = sx(x),
              cy = sy(y) - z * 0.16,
              maxW = z * 0.92;
            ctx.fillStyle = "#090212";
            ctx.fillText(v, cx, cy + 1, maxW);
            ctx.fillStyle = inVis ? "#fff0ff" : "#caa6e0cc";
            ctx.fillText(v, cx, cy, maxW);
          }
        }
      ctx.restore();
      const consecrate = events.consecrateCells?.();
      if (consecrate?.length) {
        ctx.save();
        const lw = clamp(z * 0.09, 2.5, 5.5);
        const pad = lw / 2;
        ctx.strokeStyle = "#f5c542";
        ctx.lineWidth = lw;
        for (const c of consecrate) {
          if (c.x < left || c.x > right || c.y < top || c.y > bottom) continue;
          ctx.strokeRect(
            sx(c.x - 0.5) + pad,
            sy(c.y - 0.5) + pad,
            z - pad * 2,
            z - pad * 2,
          );
        }
        ctx.restore();
      }
    } else if (mode === "veil") {
      const showNums = z > 23;
      const useRound = z >= 34;
      ctx.save();
      if (showNums) {
        ctx.textAlign = "center";
        ctx.font =
          "600 " +
          factor * Math.min(18, Math.round(z * 0.34)) +
          'px "Source Sans 3", sans-serif';
      }
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) {
          const i = idx(x, y, g);
          if (!g.seen[i]) continue;
          const v = g.veil[i];
          ctx.fillStyle = "rgba(22, 8, 38, 0.26)";
          ctx.fillRect(sx(x - 0.5), sy(y - 0.5), z + 0.5, z + 0.5);
          if (v > 0) {
            const frac = Math.pow(Math.min(1, v / maxVeil), 0.35);
            const box = z * (0.28 + 0.72 * frac);
            const rad = frac > 0.92 ? 0 : Math.min(box * 0.34, z * 0.24);
            const alpha = 0.42 + 0.46 * frac;
            ctx.fillStyle = "rgba(154, 48, 230, " + alpha.toFixed(2) + ")";
            const bx = sx(x) - box / 2,
              by = sy(y) - box / 2;
            if (useRound && rad >= 1.5) {
              ctx.beginPath();
              ctx.roundRect(bx, by, box, box, rad);
              ctx.fill();
              if (frac > 0.72) {
                ctx.strokeStyle = "rgba(232, 168, 255, 0.55)";
                ctx.lineWidth = Math.max(1, z * 0.03);
                ctx.stroke();
              }
            } else {
              ctx.fillRect(bx, by, box, box);
              if (frac > 0.72 && z >= 20) {
                ctx.strokeStyle = "rgba(232, 168, 255, 0.55)";
                ctx.lineWidth = Math.max(1, z * 0.03);
                ctx.strokeRect(bx, by, box, box);
              }
            }
          }
          if (showNums) {
            const cx = sx(x),
              cy = sy(y) - z * 0.17,
              maxW = z * 0.92;
            ctx.fillStyle = "#080210";
            ctx.fillText(v, cx, cy + 1, maxW);
            ctx.fillStyle = v > 0 ? "#fff3f9" : "#9b8aa8aa";
            ctx.fillText(v, cx, cy, maxW);
          }
        }
      ctx.restore();
    }
    if (z > 15) {
      for (const cell of [selected, over]) {
        if (
          !cell ||
          !valid(cell.x, cell.y, g) ||
          (!inShadow && !g.seen[idx(cell.x, cell.y, g)]) ||
          distance(cell, p) === 0
        )
          continue;
        ring(
          sx(cell.x),
          sy(cell.y),
          z * 0.44,
          cell === over
            ? inShadow ? "#8ef6ff" : "#fff2c8"
            : inShadow ? "#d48cff" : "#f3c878",
          inShadow ? "#b05eff22" : "#ffde801e",
          0.88,
        );
      }
    }
    const path = events.path?.();
    if (!inShadow && path?.length && phase > 0.72 && mode === "land") {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (phase - 0.72) / 0.28);
      ctx.strokeStyle = "#ffeb9a";
      ctx.lineWidth = clamp(z * 0.05, 2, 4);
      ctx.shadowColor = "#422506";
      ctx.shadowBlur = 4;
      ctx.setLineDash([3, Math.max(4, z * 0.12)]);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sx(p.x), sy(p.y));
      for (const q of path) ctx.lineTo(sx(q.x), sy(q.y));
      ctx.stroke();
      ctx.setLineDash([]);
      const q = path.at(-1);
      ring(
        sx(q.x),
        sy(q.y),
        Math.max(6, z * 0.45),
        "#ffe994",
        "#ffbc4529",
        0.93,
      );
      ctx.restore();
    }
    // Group stationary parties on the same tile. A galloping rider keeps its
    // own marker until it actually reaches the other companies.
    const cells = new Map(),
      objects = [],
      labels = [],
      crests = [];
    function place(v, kind) {
      const pos = travel.sample(v),
        key = idx(v.x, v.y, g);
      if (inShadow) {
        if (kind === "ghost" || kind === "militia" || kind === "army") return;
        if (kind === "site" && v.type !== "tear") return;
        if (kind === "ally" && v.plane !== 1) return;
        if (kind === "enemy" && (v.plane !== 1 || !shadowVis[key])) return;
        if (pos.x < left || pos.x > right || pos.y < top || pos.y > bottom)
          return;
      } else {
        if (kind === "ally" && v.plane === 1) return;
        if (kind === "enemy" && v.plane === 1) return;
        if (
          !g.seen[key] ||
          (kind === "enemy" && !vis[key] && !humanVis[key]) ||
          (kind === "army" && !vis[key]) ||
          (kind === "site" &&
            (v.type === "rift" || v.type === "tear") &&
            !v.discovered &&
            !vis[key] &&
            !humanVis[key]) ||
          pos.x < left ||
          pos.x > right ||
          pos.y < top ||
          pos.y > bottom
        )
          return;
      }
      const cell = pos.leg ? {} : cells.get(key) || {};
      if (!pos.leg) cells.set(key, cell);
      if (cell[kind]) {
        cell[kind].units.push(v);
        if (v === p) cell[kind].v = p;
        return;
      }
      const item = { v, pos, kind, cell, units: [v] };
      cell[kind] = item;
      objects.push(item);
    }
    for (const v of g.sites) place(v, "site");
    for (const v of g.enemies) place(v, "enemy");
    for (const v of g.armies || []) place(v, "army");
    for (const v of g.militia || []) place(v, "militia");
    for (const v of g.parties) place(v, "ally");
    for (const v of g.ghosts || []) place(v, "ghost");
    let lit = false;
    for (const { v, pos, kind, cell, units } of objects) {
      const ally = kind === "ally",
        souls = ally && isSouls(g, v),
        enemy = kind === "enemy",
        ghost = kind === "ghost",
        kArmy = kind === "army",
        kArmyHostile = kArmy && isAtWar(g, v.factionId, 0),
        kFaction = (kArmy || (kind === "site" && v.factionId > 0))
          ? kingdomById(g, v.factionId)
          : null,
        patrol = kind === "militia",
        boss = enemy && units.some((q) => q.boss || q.shadowBoss),
        guardian = enemy && (boss || units.some((q) => q.blood === 1)),
        isTear = kind === "site" && v.type === "tear",
        anchor = v.type === "city" && g.crisis?.cityId === v.id;
      const color = ghost ? "#7bffe5" : patrol
        ? "#8affcc"
        : kArmy
          ? kArmyHostile
            ? "#ff5d78"
            : kFaction?.color || "#9bd3ff"
          : boss
            ? "#ff4fb8"
            : guardian
              ? "#fa9cff"
              : isTear
                ? tearUnstable(v)
                  ? "#ff84c8"
                  : "#5ef4ff"
                : anchor
                  ? "#ff7a59"
                  : v.capital
                    ? "#ffcf50"
                    : souls
                      ? "#8ef6ff"
                      : ally
                        ? "#ffdf90"
                        : enemy
                          ? "#fc8c78"
                          : v.type === "city"
                            ? kFaction
                              ? isAtWar(g, v.factionId, 0)
                                ? "#ff687d"
                                : kFaction.color
                              : "#a6e3fe"
                            : v.type === "ruins"
                              ? v.kind === 5
                                ? "#ffd874"
                                : "#c8dbb4"
                            : v.type === "tower"
                              ? "#8df2b8"
                              : v.type === "rift" && !activeBoss(g)
                                ? "#ff7b47"
                                : "#eeb2ff";
      const groups = ["enemy", "army", "ally", "militia", "ghost"].filter((k) => cell[k]);
      const shared = groups.length > 1 && kind !== "site";
      const conflict = pos.offset ?? 0,
        cx = sx(pos.x),
        cy = sy(pos.y);
      let x = cx - conflict * z * 0.27,
        y = cy + conflict * z * 0.17;
      if (shared && cell.ghost) {
        const i = groups.indexOf(kind);
        x = cx + ((i % 2) - 0.5) * 0.5 * z;
        y = cy + (groups.length > 2 ? Math.floor(i / 2) * 0.46 - 0.23 : 0) * z;
      } else if (shared) {
        const top = groups.length === 3 && enemy;
        x = cx + (top ? 0 : (ally || (!cell.ally && enemy) ? -0.24 : 0.24) * z);
        y = cy + (top ? -0.21 : groups.length === 3 ? 0.14 : 0) * z;
      }
      if (v.type === "city" && !(v.factionId > 0) && (v.capital || v.hub)) {
        const hasCrown = v.metropolis && metropolisRadius(v) > 0;
        crests.push({
          x: hasCrown ? x + z * 0.28 : x,
          y,
          kind: v.capital ? "redirect" : "hub",
          shared,
          cell,
        });
      }
      if (guardian)
        crests.push({ x, y, kind: "guardian", shared, cell });
      if (z < 24) {
        ring(
          x,
          y,
          clamp(z * (isTear ? 0.42 : 0.3), 2.8, isTear ? 9 : 7),
          color,
          souls
            ? "#2d7c8a"
            : ally
              ? "#f69d32"
              : enemy
                ? "#9d292c"
                : isTear
                  ? "#6a1b9a"
                  : "#3f5884",
        );
        continue;
      }
      const scale = z * (shared ? 0.58 : 1 - 0.26 * conflict) * (boss ? 1.18 : 1);
      if (v.type === "city" && townStage(v) >= 4) lit = true;
      if (ally) trail(ctx, g, pos, sx, sy, z);
      const id = ally
        ? 12
        : enemy
          ? [13, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32][v.id % 12]
          : v.type === "city"
            ? v.capital ||
              (v.humans >= 18 && Object.values(v.resourseLevel).some(Boolean))
              ? 10
              : 9
            : v.type === "seal"
              ? 14
              : 11;
      ctx.save();
      if (souls) ctx.globalAlpha = 0.72;
      ctx.drawImage(
        getShadowDisc(),
        x - scale * 0.58,
        y + scale * 0.26 - scale * 0.26,
        scale * 1.16,
        scale * 0.52,
      );
      ring(
        x,
        y + scale * 0.26,
        scale * 0.44,
        color,
        v === p
          ? souls
            ? "#3494a899"
            : "#ffca4b99"
          : enemy
            ? "#661c1cbb"
            : "#152741a6",
        0.4,
      );
      const cellArmy = ally
        ? units.map((q) => armyOf(g, q.id)).find(Boolean) || null
        : null;
      const isSelectedAlly = ally && (v === p || (cellArmy && activeArmy(g)?.id === cellArmy.id));
      if (isSelectedAlly)
        ring(x, y + scale * 0.26, scale * 0.53, souls ? "#b8fdff" : "#fff1b7", "#ffdf7511", 0.4);
      if (cellArmy)
        ring(x, y + scale * 0.26, scale * (isSelectedAlly ? 0.61 : 0.52), "#ffd875", "#b87c2418", 0.4);
      if (boss)
        ring(x, y + scale * 0.26, scale * 0.56, "#ff68cc", "#7a114955", 0.5);
      if (anchor)
        ring(x, y + scale * 0.26, scale * 0.54, "#ff7a59", "#ff4a2a28", 0.45);
      const bob =
        (enemy || ghost) && pos.phase != null
          ? Math.abs(Math.sin(pos.phase * Math.PI * 2)) * 0.08
          : 0;
      const home = patrol && g.sites.find((s) => s.id === v.cityId);
      if (ghost && ghostImg?.naturalWidth) {
        ctx.drawImage(ghostImg, x - scale * 0.56, y - scale * (0.72 + bob), scale * 1.12, scale * 1.12);
      } else if (
        !(v.type === "city" && drawTown(ctx, g, v, x, y, scale, glint())) &&
        !(v.type === "ruins" && drawRuins(ctx, v, x, y, scale)) &&
        !(v.type === "tower" && drawTower(ctx, g, v, x, y, scale, !!cell.enemy)) &&
        !(v.type === "rift" && drawRiftSpawner(ctx, g, x, y, scale)) &&
        !(isTear && drawTear(ctx, v, x, y, scale, inShadow)) &&
        !(kArmy && drawKingdomArmy(ctx, g, v, x, y, scale, bob)) &&
        !(enemy && v.plane === 1 && drawShadowMob(ctx, v, x, y, scale, bob)) &&
        !(boss && drawRiftBoss(ctx, x, y, scale, bob)) &&
        !(
          patrol &&
          drawPatrol(ctx, x, y, scale, home ? Math.sign(v.x - home.x) : 0)
        ) &&
        !(ally && rider(ctx, v, pos, x, y, scale)) &&
        !miniature(
          ctx,
          id,
          x,
          y - scale * (0.11 + bob),
          scale * (ally ? 1.16 : 1),
        )
      )
        ring(x, y, scale * 0.23, color, "#101c32");
      ctx.restore();
      if (!inShadow && events.rich?.()) continue;
      if ((ghost || enemy || kArmy || ally || patrol) && z >= 32) {
        const cellArmy = ally
          ? units.map((q) => armyOf(g, q.id)).find(Boolean) || null
          : null;
        const levels = units
          .map((q) => (ally ? (isSouls(g, q) ? t("Души", "Souls") : lineLevel(g, q)) : q.level))
          .join("+");
        const tag = ghost ? "✧" : boss
          ? "☠"
          : enemy || kArmyHostile
            ? "⚔"
            : kArmy
              ? "⚑"
              : souls
                ? "✦"
                : ally
                  ? "⚑"
                  : "⛨";
        const ink = boss
          ? "#ffd9f2"
          : enemy || kArmyHostile
            ? "#ffffff"
            : kArmy
              ? "#b9e1e3"
              : souls
                ? "#c6fbff"
                : cellArmy
                  ? "#ffe8a6"
                  : ally
                    ? "#c3faff"
                    : "#a6ffdd";
        const bg = boss
          ? "#7a1149"
          : enemy
            ? colors[forecast(v)?.n ?? 4]
            : kArmy
              ? kArmyHostile
                ? colors[forecast(v)?.n ?? 4]
                : "#285662"
              : souls
                ? "#1b4459"
                : cellArmy
                  ? "#3f2e12"
                  : ally
                    ? "#123e5e"
                    : "#164739";
        const font = z < 58 ? 12 : 14;
        const label = [cx, cy + z * 0.34, tag + " " + levels, ink, bg, font];
        labels.push(label);
        if (guardian) cell.guardLabel = label;
        if (!shared) continue;
        if (groups.length === 3 && enemy) {
          label[1] -= Math.max(z * 0.48, (font * factor * 1.52 + 2) * 2);
        } else if (cell.firstLabel) {
          const first = cell.firstLabel;
          const gap =
            badgeWidth(first[2], font) / 2 + badgeWidth(label[2], font) / 2 + 3;
          if (gap <= z * 0.54) {
            const shift = Math.sign(x - cx) * Math.max(gap / 2, z * 0.22);
            first[0] -= shift;
            label[0] += shift;
          } else first[1] -= font * factor * 1.52 + 2;
        } else cell.firstLabel = label;
      } else if (isTear && z >= 32 && !groups.length) {
        labels.push([
          cx,
          cy + z * 0.39,
          tearUnstable(v)
            ? t("⚠ Разрыв нестабилен", "⚠ Tear unstable")
            : inShadow
              ? t("✦ Выход (Разрыв)", "✦ Exit (Tear)")
              : t("Разрыв Пелены", "Veil Tear"),
          tearUnstable(v) ? "#ffd99a" : "#9cfaff",
          tearUnstable(v) ? "#6e1746ee" : "#25144ae8",
          13,
        ]);
      } else if (
        v.type === "city" &&
        events.roads?.() &&
        (!groups.length || z >= 66)
      )
        labels.push([
          x,
          y + (groups.length ? 0 : z * 0.4),
          t("Логистика ", "Logistics ") + effectiveFacilityLevel(g, v, "stones"),
          "#ffe2a0",
          "#132534",
        ]);
      else if (
        v.type === "city" &&
        !(v.factionId > 0) &&
        z >= 58 &&
        distance(v, p) > 1 &&
        !groups.length
      )
        labels.push([
          x,
          y + z * 0.39,
          siteName(v, lang),
          "#f4dfae",
          "#112335ed",
          14,
        ]);
    }
    const wantAnim = glint() && lit && z >= 48;
    if (!wantAnim && glintTimer) {
      clearTimeout(glintTimer);
      glintTimer = 0;
    }
    if (wantAnim && !glintTimer && !reduced.matches && !document.hidden)
      glintTimer = setTimeout(() => {
        glintTimer = 0;
        if (!travel.moving && !document.hidden) draw();
      }, 90);
    for (const args of labels) badge(...args);
    if (!inShadow && !events.rich?.() && z >= 52) {
      for (const c of allCities(g)) {
        if (!g.seen[idx(c.x, c.y, g)]) continue;
        if (c.x < left || c.x > right || c.y < top || c.y > bottom) continue;
        const x = sx(c.x),
          y = sy(c.y) - z * (cells.get(idx(c.x, c.y, g))?.ghost ? 0.48 : 0.28),
          size = clamp(z * 0.16, 11, 15);
        if (c.factionId > 0) {
          const fk = kingdomById(g, c.factionId);
          const war = isAtWar(g, c.factionId, 0);
          const lvText = "◆" + townLevel(c);
          const popText = (war ? "⚔" : "♟") + c.humans;
          const sz = clamp(size * 0.92, 10, 14);
          // Level on left, heraldic flag dead center, population on right (matching player towns!)
          badge(x - z * 0.32, y, lvText, "#ffde90", "#322213ed", sz);
          if (fk) drawFlag(ctx, fk, x, y - 1, clamp(z * 0.24, 12, 18));
          badge(
            x + z * 0.32,
            y,
            popText,
            war ? "#ffd8df" : "#c7f5f1",
            war ? "#6d1428ed" : "#0d3641ed",
            sz,
          );
          continue;
        }
        const cityLevel = "◆" + townLevel(c),
          people = "♟" + c.humans;
        if (
          badgeWidth(cityLevel, size) + badgeWidth(people, size) + 4 >
          z * 1.16
        ) {
          badge(x, y, cityLevel + " · " + people, "#ffde90", "#132534", size);
          continue;
        }
        badge(x - z * 0.29, y, cityLevel, "#ffde90", "#322213ed", size);
        badge(x + z * 0.29, y, people, "#c7f5f1", "#0d3641ed", size);
      }
    }
    for (const { x, y, kind, shared, cell } of crests) {
      const r = clamp(z * 0.14, 3, 14),
        ty = Math.min(
          y - z * (shared ? 0.24 : 0.5),
          cell.guardLabel ? cell.guardLabel[1] - r - 11 : Infinity,
        );
      ctx.save();
      ctx.shadowColor = "#132032";
      ctx.shadowBlur = 5;
      ring(
        x,
        ty,
        r,
        kind === "redirect" ? "#74f0dc" : kind === "hub" ? "#e5b86d" : "#ffbcea",
        kind === "redirect" ? "#0f3e4a" : kind === "hub" ? "#452d14" : "#701565",
      );
      ctx.shadowBlur = 0;
      ctx.translate(x, ty);
      ctx.scale(r / 12, r / 12);
      if (kind === "redirect") {
        // Converging supply arrows (distinct from Capital crown)
        ctx.strokeStyle = "#ffe58f";
        ctx.fillStyle = "#ffe58f";
        ctx.lineWidth = 1.9;
        ctx.lineCap = "round";
        for (const [dx, dy] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          ctx.beginPath();
          ctx.moveTo(dx * 7.2, dy * 7.2);
          ctx.lineTo(dx * 2.5, dy * 2.5);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 2.7, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === "hub") {
        // Warehouse chest / stockpile crate
        ctx.fillStyle = "#ffe4a8";
        ctx.fillRect(-6.8, -4.6, 13.6, 3.2);
        ctx.fillRect(-6.2, -0.5, 12.4, 6.2);
        ctx.fillStyle = "#452d14";
        ctx.fillRect(-1.4, -2.2, 2.8, 3.4);
      } else {
        ctx.fillStyle = "#fff4f9";
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(7, -5);
        ctx.quadraticCurveTo(7, 5, 0, 8);
        ctx.quadraticCurveTo(-7, 5, -7, -5);
        ctx.fill();
      }
      ctx.restore();
    }
    if (!inShadow && events.rich?.()) {
      const key = [camera.x, camera.y, z, d, factor].join("/");
      if (yieldLayer?.key !== key) {
        const surface = yieldLayer?.surface ?? document.createElement("canvas");
        surface.width = canvas.width;
        surface.height = canvas.height;
        const layer = surface.getContext("2d");
        layer.setTransform(d, 0, 0, d, 0, 0);
        paintYields(layer);
        yieldLayer = { surface, key };
      }
      ctx.drawImage(yieldLayer.surface, 0, 0, canvas.width / d, canvas.height / d);
    } else yieldLayer = null;
    function paintYields(ctx) {
      const palette = [
        "",
        "#76818e",
        "#76818e",
        "#9ba9b6",
        "#9ba9b6",
        "#cee0eb",
        "#cee0eb",
        "#7dffcf",
        "#7dffcf",
        "#ffdf70",
        "#ffdf70",
      ];
      const font = factor * clamp(z * 0.29, 4, 17);
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold " + font + 'px "Source Sans 3", sans-serif';
      for (let i = left; i <= right; i++)
        for (let j = top; j <= bottom; j++) {
          const n = idx(i, j, g);
          if (!g.seen[n]) continue;
          const val = g.rich[n],
            x = sx(i),
            y = sy(j);
          const gold = val >= 9;
          ctx.fillStyle = gold ? palette[val] : "#071522df";
          const bw = Math.min(font * 2.12, z * 0.95),
            bh = Math.min(font * 1.42, z * 0.93);
          ctx.beginPath();
          ctx.roundRect(x - bw / 2, y - bh / 2, bw, bh, Math.min(6, z * 0.1));
          ctx.fill();
          ctx.fillStyle = gold ? "#261709" : palette[val];
          ctx.fillText((val / 5).toFixed(1), x, y + 0.5, bw * 0.91);
        }
      ctx.restore();
    }
    if (ownPlane && (!inShadow ? !events.rich?.() : true) && z > 28 && !step.pending && phase > 0.64) {
      ctx.save();
      ctx.globalAlpha = clamp((phase - 0.64) / 0.36, 0, 1);
      const soulsP = isSouls(g, p);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const next = { x: p.x + dx, y: p.y + dy, plane: inShadow ? 1 : 0 };
        if (!valid(next.x, next.y, g)) continue;
        const blocked = can(g, "move", next);
        const x = sx(next.x),
          y = sy(next.y);
        const hc = !inShadow ? hostileCityAt(g, next) : null;
        if (
          (!hc && !soulsP && enemyAt(g, next)) ||
          g.parties.some((q) => (q.plane ? 1 : 0) === next.plane && distance(q, next) === 0)
        )
          continue;
        const occupied =
          siteAt(g, next) || (!inShadow && cells.get(idx(next.x, next.y, g))?.militia);
        const hot =
          (over && distance(over, next) === 0) ||
          (path?.length && distance(path[0], next) === 0);
        const ink = hc
          ? hot
            ? "#ffffff"
            : blocked
              ? "#dfb8bf"
              : "#ffd8de"
          : hot
            ? "#fff8e0"
            : blocked
              ? "#dbc4ae"
              : inShadow
                ? "#d4f7ff"
                : "#ffe9a3";
        badge(
          x,
          y + (occupied ? -0.08 : inShadow || mode === "veil" ? 0.22 : 0) * z,
          (hc ? "⚔ " + ASSAULT_HOURS : moveCost(g, p, next)) +
            (z < 43 ? "" : t(" ч", " h")),
          ink,
          hc
            ? hot
              ? "#a82438"
              : blocked
                ? "#4a242be6"
                : "#7c1a2be8"
            : hot
              ? "#925526"
              : blocked
                ? "#473133e6"
                : inShadow
                  ? "#2d144ee8"
                  : "#182338e8",
          clamp(z * 0.2, 11, 15),
        );
      }
      ctx.restore();
    }
    const tt = events.tutorialTile?.();
    if (tt && valid(tt.x, tt.y, g)) {
      const tx = sx(tt.x),
        ty = sy(tt.y);
      const pad = Math.max(2, z * 0.06);
      ctx.save();
      ctx.shadowColor = "rgba(255, 200, 62, 0.9)";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#ffe280";
      ctx.lineWidth = Math.max(2.5, z * 0.055);
      ctx.fillStyle = "rgba(255, 214, 96, 0.16)";
      ctx.beginPath();
      ctx.roundRect(tx - z / 2 + pad, ty - z / 2 + pad, z - pad * 2, z - pad * 2, Math.min(10, z * 0.14));
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    const layer = canvas.parentElement.querySelector('[data-act="map:layer"]');
    const pressed = String(mode === "veil");
    if (layer && layer.getAttribute("aria-pressed") !== pressed)
      layer.setAttribute("aria-pressed", pressed);
    const planeBtn = canvas.parentElement.querySelector('[data-act="map:plane"]');
    const planePressed = String(!ownPlane);
    if (planeBtn && planeBtn.getAttribute("aria-pressed") !== planePressed)
      planeBtn.setAttribute("aria-pressed", planePressed);
    overview();
    scaleLabel();
    events.onDraw?.();
  }
  function resize() {
    const r = syncRect();
    const d = window.devicePixelRatio || 1;
    if (r.width === w && r.height === h && canvas.width === Math.round(w*d) && canvas.height === Math.round(h*d)) return;
    w = r.width;
    h = r.height;
    yieldLayer = null;
    resetLand();
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    draw();
  }
  const on = (n, f, o = {}) =>
    canvas.addEventListener(n, f, { ...o, signal: ev.signal });
  on("pointerenter", () => {
    syncRect();
  });
  on(
    "wheel",
    (e) => {
      e.preventDefault();
      const q = pos(e, true);
      zoom(Math.exp(-clamp(e.deltaY, -220, 220) * 0.0027), q.x, q.y);
    },
    { passive: false },
  );
  on("contextmenu", (e) => {
    e.preventDefault();
    const q = pos(e, true),
      c = cellAt(q.x, q.y);
    if (valid(c.x, c.y, g)) events.pick(c, true);
  });
  on("pointerdown", (e) => {
    if (e.button !== 0 && e.button !== 1) return;
    const q = pos(e, true);
    readout.hidden = true;
    readoutKey = "";
    pointers.set(e.pointerId, q);
    canvas.setPointerCapture(e.pointerId);
    if (pointers.size === 1) {
      pinched = false;
      start = { ...q, worldX: camera.x, worldY: camera.y };
      drag = false;
    } else {
      const [a, b] = [...pointers.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
      pinched = true;
    }
  });
  on("pointermove", (e) => {
    const q = pos(e);
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === "touch") return;
      const cell = cellAt(q.x, q.y);
      describe(q, cell);
      if (!over || distance(cell, over)) {
        over = cell;
        scheduleDraw();
      }
      return;
    }
    pointers.set(e.pointerId, q);
    if (pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0) zoom(dist / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch = dist;
      return;
    }
    if (!start || pinched) return;
    const dx = q.x - start.x,
      dy = q.y - start.y;
    if (Math.hypot(dx, dy) > 5) drag = true;
    if (drag) {
      detachCamera();
      canvas.classList.add("dragging");
      camera.x = clamp(start.worldX - dx / camera.z, 1, SIZE);
      camera.y = clamp(start.worldY - dy / camera.z, 1, SIZE);
      scheduleDraw();
    }
  });
  function up(e, cancel = false) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (!pointers.size) {
      canvas.classList.remove("dragging");
      const q = pos(e);
      if (!cancel && !pinched && !drag && start && e.button === 0) {
        const c = cellAt(q.x, q.y);
        if (valid(c.x, c.y, g)) events.pick(c, e.ctrlKey || e.shiftKey);
      }
      start = null;
      pinch = 0;
    }
  }
  on("pointerup", (e) => up(e));
  on("pointercancel", (e) => up(e, true));
  on("pointerleave", () => {
    readout.hidden = true;
    readoutKey = "";
    over = null;
    draw();
  });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (!document.hidden) draw();
    },
    { signal: ev.signal },
  );
  const obs = new ResizeObserver(resize);
  obs.observe(canvas);
  live = {
    g,
    draw,
    scheduleDraw,
    zoom,
    fit,
    refresh,
    drawOverview: overview,
    drawOverviewTo,
    jumpTo,
    tileRect: (x, y) => {
      const r = canvas.getBoundingClientRect();
      const z = camera.z || 64;
      if (!r.width || !r.height) return null;
      const cx = r.left + r.width / 2 + (x - camera.x) * z;
      const cy = r.top + r.height / 2 + (y - camera.y) * z;
      return {
        left: cx - z / 2,
        top: cy - z / 2,
        right: cx + z / 2,
        bottom: cy + z / 2,
        width: z,
        height: z,
      };
    },
    settle: travel.finish,
    invalidate: () => {
      if (!threaded || !landJobs.available) resetLand();
      yieldLayer = null;
      scheduleDraw();
    },
    dispose: () => {
      forecasts?.stop();
      cancelAnimationFrame(queued);
      clearTimeout(zoomTimer);
      clearTimeout(glintTimer);
      travel.dispose();
      resetLand();
      ev.abort();
      obs.disconnect();
    },
  };
  fillWarnings();
  resize();
}
