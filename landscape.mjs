// Each patch samples the same world-space noise, including across patch edges.
// The field is continuous, but movement and discovery still use the original cells.
import { idx, valid } from "./world.mjs";
const tint = [
  [163, 166, 82],
  [176, 151, 76],
  [67, 107, 64],
  [68, 110, 99],
  [124, 135, 125],
  [33, 110, 139],
];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(v, b));
export function dice(x, y, s = 0) {
  let v =
    Math.imul(x, 374761393) +
    Math.imul(y, 668265263) +
    Math.imul(s, 2891336453);
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y);
  let u = x - i,
    v = y - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  return (
    (1 - v) * ((1 - u) * dice(i, j) + u * dice(i + 1, j)) +
    v * ((1 - u) * dice(i, j + 1) + u * dice(i + 1, j + 1))
  );
}
// Charge by RGBA pixels. A zoomed-out viewport can use over 480 small
// patches, while the same number of close-up patches costs about 68 MiB.
const data = new Map(), span = 4, pixelBudget = 16 * 1024 * 1024;
let sheet, wilds, beasts, grass, field, pixelsUsed = 0, groundPending = true;
export const groundReady = () => !groundPending;
// Only the two scenery sheets cross the worker boundary. Enemy markers,
// portraits and moving units are always painted on the live map.
export async function scenery() {
  await Promise.all([sheet.decode(), wilds.decode()]);
  return { sheet: await createImageBitmap(sheet), wilds: await createImageBitmap(wilds), grass };
}
export function installScenery(art) {
  ({ sheet, wilds, grass } = art);
}
function surfaceOf(width, height) {
  if (typeof document === "undefined") return new OffscreenCanvas(width, height);
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  return c;
}
export function loadArt(refresh) {
  if (sheet) return;
  sheet = new Image();
  sheet.onload = refresh;
  sheet.src = "assets/miniatures.webp";
  wilds = new Image();
  wilds.onload = refresh;
  wilds.src = "assets/wilds.webp";
  beasts = new Image();
  beasts.onload = refresh;
  beasts.src = "assets/beasts-map.webp";
  const ground = new Image();
  ground.onload = ground.onerror = () => {
    try {
      if (ground.naturalWidth) {
        const c = document.createElement("canvas");
        c.width = c.height = 512;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(ground, 0, 0, 512, 512);
        grass = ctx.getImageData(0, 0, 512, 512).data;
      }
    } catch {
      // Keep the procedural fallback if the browser blocks pixel access.
      grass = null;
    }
    groundPending = false;
    refresh();
  };
  ground.src = "assets/meadow.webp";
}
const mirror = (n) => Math.abs(((n + 1024) % 1024) - 512);
function patch(g, x0, y0, res) {
  const side = res * span;
  // Terrain is immutable within a world. Keep a separate fog mask, including
  // a one-cell halo, so a reveal only repaints pixels touched by new samples.
  const key = res + ":" + x0 + ":" + y0;
  let entry = data.get(key);
  const mask = entry?.mask ?? new Uint8Array((span + 2) ** 2);
  let left = side, top = side, right = 0, bottom = 0, n = 0;
  for (let j = y0 - 1; j <= y0 + span; j++)
    for (let i = x0 - 1; i <= x0 + span; i++) {
      const bit = valid(i, j, g) && g.seen[idx(i, j, g)] ? 1 : 0;
      if (mask[n++] === bit) continue;
      mask[n - 1] = bit;
      // Bilinear sampling extends one cell, plus up to 0.305 cells of warp.
      const x = (i - x0 + 0.5) * res, y = (j - y0 + 0.5) * res;
      const reach = Math.ceil(1.31 * res);
      left = Math.min(left, Math.max(0, x - reach));
      top = Math.min(top, Math.max(0, y - reach));
      right = Math.max(right, Math.min(side, x + reach));
      bottom = Math.max(bottom, Math.min(side, y + reach));
    }
  if (entry) {
    data.delete(key);
    data.set(key, entry);
  }
  if (left >= right || top >= bottom) return entry?.surface;
  if (!entry) {
    const surface = surfaceOf(side, side);
    entry = { surface, mask };
    data.set(key, entry);
    pixelsUsed += side * side;
  }
  const ctx = entry.surface.getContext("2d"),
    pixels = ctx.createImageData(right - left, bottom - top),
    rgb = pixels.data;
  for (let j = top; j < bottom; j++)
    for (let i = left; i < right; i++) {
      const x = x0 - 0.5 + (i + 0.5) / res,
        y = y0 - 0.5 + (j + 0.5) / res;
      const cloud =
        noise(x * 1.6, y * 1.6) * 0.55 +
        noise(x * 4, y * 4) * 0.3 +
        noise(x * 11, y * 11) * 0.15;
      const dx = x + (cloud - 0.5) * 0.61,
        dy =
          y +
          (noise(y * 2, x * 2) - 0.5) * 0.32 +
          (noise(x * 7, y * 7) - 0.5) * 0.1;
      const a = Math.floor(dx),
        b = Math.floor(dy),
        u = dx - a,
        v = dy - b;
      let r = 0,
        h = 0,
        l = 0,
        water = 0,
        seen = 0;
      for (let q = 0; q < 4; q++) {
        const xx = a + (q & 1),
          yy = b + (q >> 1),
          k = idx(xx, yy, g);
        if (!valid(xx, yy, g) || !g.seen[k]) continue;
        const weight = (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v),
          t = g.terrain[k];
        seen += weight;
        if (t === 5) water += weight;
        else {
          r += tint[t][0] * weight;
          h += tint[t][1] * weight;
          l += tint[t][2] * weight;
        }
      }
      if (seen <= 0.035) continue;
      const dry = Math.max(0.0001, seen - water);
      water /= seen;
      const gx = clamp(mirror(Math.floor(x * 88)), 0, 511),
        gy = clamp(mirror(Math.floor(y * 88)), 0, 511);
      const light =
        (cloud - 0.5) * 69 +
        (noise(x * 0.76, y * 0.76) - 0.5) * 27 +
        (grass ? (grass[4 * (gy * 512 + gx) + 1] - 132) * 0.78 : 0);
      if (water > 0.44) {
        const surf = Math.pow(1 - clamp((water - 0.44) / 0.55), 2);
        const wave = noise(x * 9, y * 42 + cloud * 5);
        const foam =
          water < 0.49 || Math.abs(water - 0.56) < 0.012 || wave > 0.88
            ? 65
            : 0;
        r = 19 + surf * 74 + light * 0.27 + foam;
        h = 98 + surf * 81 + light * 0.61 + foam + wave * 16;
        l = 128 + surf * 58 + light * 0.45 + foam + wave * 14;
      } else {
        r = r / dry + light;
        h = h / dry + light;
        l = l / dry + light * 0.67;
        if (water > 0.32) {
          const sand = (water - 0.32) / 0.12;
          r += (220 - r) * sand;
          h += (197 - h) * sand;
          l += (134 - l) * sand;
        }
      }
      const fog = clamp((seen - 0.07) / 0.81);
      const p = ((j - top) * pixels.width + i - left) * 4;
      rgb[p] = r * fog + (80 + cloud * 55) * (1 - fog);
      rgb[p + 1] = h * fog + (119 + cloud * 50) * (1 - fog);
      rgb[p + 2] = l * fog + (143 + cloud * 45) * (1 - fog);
      rgb[p + 3] = 255 * fog * fog * (3 - 2 * fog);
    }
  ctx.putImageData(pixels, left, top);
  return entry.surface;
}
export function miniature(ctx, id, x, y, size) {
  if (id >= 25) {
    if (!beasts?.naturalWidth || id > 32) return false;
    const slot = id - 25, n = beasts.width / 4;
    ctx.drawImage(beasts, (slot % 4) * n, Math.floor(slot / 4) * n, n, n,
      x - size / 2, y - size / 2, size, size);
    return true;
  }
  if (id >= 16) {
    if (!wilds?.width) return false;
    const slot = id - 16,
      col = slot % 3,
      n = wilds.width / 3;
    const ranges = [
      [0, 414],
      [0, 417],
      [0, 396],
      [428, 801],
      [425, 797],
      [411, 805],
      [819, 1254],
      [803, 1254],
      [818, 1254],
    ];
    const [start, end] = ranges[slot];
    ctx.drawImage(
      wilds,
      col * n + 3,
      start,
      n - 6,
      end - start,
      x - size / 2,
      y - size / 2,
      size,
      size,
    );
    return true;
  }
  if (!sheet?.width) return false;
  const n = sheet.width / 4;
  const cut = [0, 313, 606, 927, 1253];
  const row = id >> 2;
  ctx.drawImage(
    sheet,
    (id % 4) * n + 2,
    cut[row] + 1,
    n - 4,
    cut[row + 1] - cut[row] - 2,
    x - size / 2,
    y - size / 2,
    size,
    size,
  );
  return true;
}
function bounds(g, view) {
  const {width, height, z, x, y} = view;
  const dx = width / 2 / z + 1.25, dy = height / 2 / z + 1.25;
  return [
    Math.max(1, Math.floor(x - dx)), Math.max(1, Math.floor(y - dy)),
    Math.min(g.size, Math.ceil(x + dx)), Math.min(g.size, Math.ceil(y + dy)),
  ];
}
export function renderLand(g, view) {
  const {width, height, d, z} = view;
  const surface = surfaceOf(Math.ceil(width * d), Math.ceil(height * d));
  const ctx = surface.getContext("2d");
  ctx.setTransform(d, 0, 0, d, 0, 0);
  paintLand(ctx, g, z, x => width / 2 + (x - view.x) * z,
    y => height / 2 + (y - view.y) * z, ...bounds(g, view), d);
  return surface;
}

const resolution = z => z < 32 ? 14 : z < 65 ? 28 : 48;
const align = n => 1 + span * Math.floor((n - 1) / span);

// Warm one ring of already revealed terrain. Never evict visible patches
// to speculate about a pan, and yield between patches for new view requests.
export function* neighbours(g, view) {
  const [left, top, right, bottom] = bounds(g, view);
  const res = resolution(view.z);
  for (let y = align(top) - span; y <= bottom + span; y += span)
    for (let x = align(left) - span; x <= right + span; x += span) {
      if (!valid(x, y, g) || (x >= align(left) && x <= right && y >= align(top) && y <= bottom)) continue;
      if (pixelsUsed + (res * span) ** 2 > pixelBudget) return;
      if (!data.has(res + ":" + x + ":" + y) && patch(g, x, y, res)) yield;
    }
}
export function paintLand(ctx, g, z, sx, sy, left, top, right, bottom, d = 1) {
  if (g.terrain !== field) {
    field = g.terrain;
    data.clear();
    pixelsUsed = 0;
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let y = align(top); y <= bottom; y += span)
    for (
      let x = align(left);
      x <= right;
      x += span
    ) {
      const c = patch(g, x, y, resolution(z));
      if (c) {
        const ax = Math.round(sx(x - 0.5) * d),
          ay = Math.round(sy(y - 0.5) * d),
          bx = Math.round(sx(x + span - 0.5) * d),
          by = Math.round(sy(y + span - 0.5) * d);
        ctx.drawImage(c, ax, ay, bx - ax, by - ay);
      }
    }
  ctx.restore();
  // Evict after the entire pass so an older row needed later in this frame
  // cannot be pushed out by the first newly visible row.
  while (pixelsUsed > pixelBudget) {
    const oldest = data.keys().next().value;
    pixelsUsed -= data.get(oldest).surface.width ** 2;
    data.delete(oldest);
  }
  // Paint from north to south so tree crowns can project beyond the footprint.
  for (let y = top; y <= bottom; y++)
    for (let x = left; x <= right; x++) {
      const k = idx(x, y, g);
      if (!g.seen[k]) continue;
      const t = g.terrain[k],
        a = dice(x, y),
        b = dice(x, y, 2),
        c = dice(x, y, 3);
      const place = (id, dx, dy, s) =>
        miniature(ctx, id, sx(x + dx), sy(y + dy), z * s);
      if (t === 0) {
        if (a < 0.69)
          place(
            c < 0.48 ? 20 : 15,
            (b - 0.5) * 0.8,
            (c - 0.5) * 0.63,
            0.18 + a * 0.33,
          );
        if (b < 0.13) place(c < 0.65 ? 21 : 1, 0.18, -0.16, 0.41 + 0.34 * a);
        else if (b > 0.9) place(7, -0.24, 0.18, 0.22 + a * 0.14);
      } else if (t === 1) {
        place(
          c < 0.35 ? 19 : 6,
          (b - 0.5) * 0.2,
          (c - 0.5) * 0.16,
          0.79 + a * 0.44,
        );
        if (c < 0.35) place(7, -0.28, 0.23, 0.31);
      } else if (t === 2) {
        place(a < 0.27 ? 1 : 0, -0.23, -0.24, 0.64 + 0.29 * c);
        place(b < 0.24 ? 2 : 3, 0.21, -0.04, 0.7 + 0.28 * a);
        place(c < 0.28 ? 1 : 0, (b - 0.62) * 0.53, 0.21, 0.59 + 0.26 * b);
      } else if (t === 3) {
        place(
          a < 0.28 ? 17 : 16,
          (b - 0.5) * 0.32,
          (c - 0.5) * 0.3,
          0.62 + 0.42 * b,
        );
        if (c < 0.75) place(18, (a - 0.5) * 0.68, 0.22, 0.22 + c * 0.38);
      } else if (t === 4) {
        place(a < 0.49 ? 4 : 5, (c - 0.5) * 0.19, -0.08, 1.05 + b * 0.31);
      } else if (a < 0.45) {
        ctx.strokeStyle = "#caf3e598";
        ctx.lineWidth = Math.max(0.7, z * 0.014);
        for (let w = 0; w < 3; w++) {
          const px = sx(x + (b - 0.5) * 0.56),
            py = sy(y + (c - 0.5) * 0.46 + w * 0.065);
          ctx.beginPath();
          ctx.moveTo(px - z * 0.12, py);
          ctx.quadraticCurveTo(
            px,
            py + z * 0.04,
            px + z * 0.11,
            py - z * 0.025,
          );
          ctx.stroke();
        }
      }
    }
}
