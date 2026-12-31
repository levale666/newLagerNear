export let lang = "en";
export function setLang(value) {
  lang = value === "en" ? "en" : "ru";
  if (typeof document !== "undefined") document.documentElement.lang = lang;
}
export const t = (ru, en) => (lang === "ru" ? ru : en);
export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (k) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        k
      ],
  );
const art = {
  eye: '<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.5"/>',
  pencil: '<path d="m4 16 13-13 4 4-13 13-5 1zM14 6l4 4"/>',
  compass:
    '<circle cx="12" cy="12" r="8.5"/><path d="m16 8-2.7 5.3L8 16l2.7-5.3z"/>',
  sword:
    '<path d="m5 19 4-4m-3-3 6 6m-3-5L18 4l3-1-1 4-9 9"/><path d="m3 20 1 1 2-2-1-1z"/>',
  swords:
    '<path d="m4 3 3 1 12 13-2 2L4 6zM13 17l5-5M4 20l4-4m-4-3 7 7m1-9 7-8 2 1-1 3-6 6"/>',
  camp: '<path d="m2 20 10-16 10 16zM8 20l4-7 4 7M9 3l3 4 3-4"/>',
  people:
    '<circle cx="10" cy="8" r="3"/><path d="M3 20v-2a7 7 0 0 1 14 0v2m-1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5"/>',
  book: '<path d="M3 5c4-1 6-.5 9 1.2V21c-3-2-5-2.5-9-1.5zM21 5c-4-1-6-.5-9 1.2V21c3-2 5-2.5 9-1.5z"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3.4 9h17.2M3.4 15h17.2"/>',
  gear: '<path d="m9.5 3-.7 2.3-2 .9-2.2-.6-1.8 3.1 1.6 1.7v2.5L2.9 15l1.8 3.2 2.2-.5 2 .9.6 2.4h4.1l.7-2.4 2-.9 2.2.5 1.8-3.2-1.6-2.1v-2.4l1.6-1.8-1.8-3.1-2.2.6-2-.9-.7-2.3z"/><circle cx="11.6" cy="12" r="3.2"/>',
  lock: '<rect x="5.5" y="10" width="13" height="10" rx="2"/><path d="M8.5 10V7a3.5 3.5 0 0 1 7 0v3"/>',
  play: '<path d="m8 4 12 8-12 8z" fill="currentColor" stroke="none"/>',
  flag: '<path d="M5 22V3m0 1c4-3 7 3 14 0l-2 4 2 3c-6 3-10-3-14 0"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
  pin: '<path d="M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0z"/><circle cx="12" cy="9" r="2.1"/>',
  mountain:
    '<path d="m2 19 7-12 4 6 3-8 7 14zM6.5 11.5 9 13l1.8-2M14.3 9.5l2 1.4L18 9"/>',
  sun: '<circle cx="12" cy="12" r="4.3"/><path d="M12 1.8v3M12 19v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  moon: '<path d="M20 15.5A9 9 0 0 1 8.4 4 9 9 0 1 0 20 15.5z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  bag: '<path d="m8 7-2-4 4 1 2-2 2 2 4-1-2 4m-8 1h8m-6 1c-2 3-6 6-6 9 0 3 16 3 16 0 0-4-4-7-6-9"/>',
  leaf: '<path d="M5 18C0 8 10 4 21 3c0 10-5 18-14 15m-4 4L16 9"/>',
  spark:
    '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
  portal:
    '<path d="M4 20h16M6 20V9a6 6 0 0 1 12 0v11M9 19V9a3 3 0 0 1 6 0v10"/>',
  castle:
    '<path d="M3 21V5h3v3h3V4h6v4h3V5h3v16zM9.5 21v-5a2.5 2.5 0 0 1 5 0v5"/>',
  booklog: '<path d="M5 3h14v18H5zM8 3v18m3-13h5m-5 4h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  cross: '<path d="m6 6 12 12m0-12L6 18"/>',
  focus:
    '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m10 7h-3m-7 10v-3M2 12h3"/>',
  fit: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  undo: '<path d="M3 5v6h6M4 11a8 8 0 1 1 2 8"/>',
  shield: '<path d="m12 2 8 3v7c0 5-3 8-8 10-5-2-8-5-8-10V5z"/>',
  heart: '<path d="M12 20 4 12C-1 5 7 1 12 7c5-6 13-2 8 5z"/>',
  bow: '<path d="M3 21C13 20 21 12 21 3M3 21 21 3 10 13zM10 14l7-7"/>',
  wand: '<path d="m3 21 11-11m0-2 2-5 1 4 5 2-5 1-2 5-1-5-4-1z"/>',
  hammer: '<path d="m4 20 10-12 3 3L6 22zm7-15 4-3 7 6-4 4z"/>',
  family:
    '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 8v4m-7 4v-4h14v4"/>',
  split:
    '<path d="M12 21v-7m0 1L5 8V3m0 0-3 3m3-3 3 3m4 9 7-7V3m0 0-3 3m3-3 3 3"/>',
  coins:
    '<ellipse cx="10" cy="7" rx="7" ry="3"/><path d="M3 7v4c0 4 14 4 14 0V7M3 11v4c0 2 3 3 7 3m3 1c2 2 8 1 8-2v-5c-1-1-2-1-4-1"/>',
  journal: '<path d="M5 3h14v18H5zM8 3v18m3-13h5m-5 4h5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 10v6m0-9v.5"/>',
  check: '<path d="m4 12 5 5 11-12"/>',
  shoe: '<path d="M5 4h6l1 7 7 3c3 1 3 5 0 5H4v-6l2-3z"/>',
  layers: '<path d="m2 9 10-6 10 6-10 6zM3 13l9 5 9-5M3 17l9 5 9-5"/>',
  tent: '<path d="m2 20 10-15 10 15zM7 20l5-8 5 8"/>',
  skull:
    '<path d="M5 12a7 7 0 1 1 14 0c0 3-2 4-3 5v3H8v-3c-2-1-3-3-3-5z"/><circle cx="9" cy="11" r="1.2"/><circle cx="15" cy="11" r="1.2"/><path d="m12 13-1 2h2"/>',
  sound: '<path d="M3 9h4l6-5v16l-6-5H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  soundOff: '<path d="M3 9h4l6-5v16l-6-5H3zM16 9l5 6m0-6-5 6"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  flagpost: '<path d="M6 21V3l12 4-12 4"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1 0l2.1-2.1a5 5 0 0 0-7.1-7.1L10.5 5.4"/><path d="M14 11a5 5 0 0 0-7.1 0L4.8 13.1a5 5 0 0 0 7.1 7.1l1.6-1.6"/>',
  star: '<path d="m12 2 2.5 6.4 6.9.4-5.3 4.4 1.8 6.8-5.9-3.9-5.9 3.9 1.8-6.8-5.3-4.4 6.9-.4z"/>',
};
export const icon = (name, size = 20) =>
  '<svg aria-hidden="true" class="ic" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' +
  (art[name] || art.spark) +
  "</svg>";
export const crest = (size = 40) =>
  '<svg class="crest" aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 50 54" fill="none"><path d="m25 2 18 10v20L25 51 7 32V12z" stroke="currentColor" stroke-width="1.3"/><path d="m25 7 13 8v15L25 44 12 30V15z" stroke="currentColor" opacity=".45"/><path d="m25 10 2.1 6.8 5.3 1.7-5.8 1.8L25 26l-1.7-5.7-5.6-1.8 5.3-1.7z" fill="currentColor"/><path d="m11 33 7-12 6 10 4-5 11 11M20 39l5-8 6 8" stroke="currentColor" stroke-width="1.8"/></svg>';
export const compassRose = () =>
  '<svg class="compass-rose" aria-hidden="true" viewBox="0 0 64 64"><g fill="none" stroke="currentColor" stroke-width=".9"><circle cx="32" cy="32" r="20"/><circle cx="32" cy="32" r="16"/><path d="M32 1v62M1 32h62m-48-17 34 34m0-34L15 49"/></g><path d="m32 3 4 24 24 5-24 4-4 25-4-25-25-4 25-5z" fill="none" stroke="currentColor"/><path d="m32 3 4 24-4 5zm28 29-24 4-4-4zM32 61l-4-25 4-4zM3 32l25-5 4 5z" fill="currentColor"/></svg>';
export const btn = (action, caption, ic = "", cls = "soft", options = "") =>
  '<button type="button" class="' +
  cls +
  '" data-act="' +
  esc(action) +
  '" ' +
  options +
  ">" +
  (ic ? icon(ic) : "") +
  "<span>" +
  caption +
  "</span></button>";
export const ib = (action, title, ic, cls = "icon-btn") =>
  '<button type="button" class="' +
  cls +
  '" data-act="' +
  esc(action) +
  '" title="' +
  esc(title) +
  '" aria-label="' +
  esc(title) +
  '">' +
  icon(ic) +
  "</button>";
export const langs = () =>
  '<div class="langs" aria-label="' +
  t("Язык", "Language") +
  '">' +
  icon("globe", 16) +
  ["ru", "en"]
    .map(
      (l) =>
        '<button type="button" data-act="lang:' +
        l +
        '" lang="' +
        l +
        '" aria-pressed="' +
        (l === lang) +
        '" aria-label="' +
        (l === "ru" ? "Русский" : "English") +
        '">' +
        l.toUpperCase() +
        "</button>",
    )
    .join("") +
  "</div>";
export const badge = (text) => '<span class="tag">' + esc(text) + "</span>";
export const portrait = (h, cl = "") => {
  const hasBossArt = Number.isInteger(h?.bossPortrait) && h.bossPortrait >= 0 && h.bossPortrait <= 3;
  const isEnemyArt = h.groupId === 666 && !h.tournamentHero;
  const isMH = !hasBossArt && !h.kingdomUnit && !isEnemyArt && (h?.demonBlood || 0) >= 100;
  const src = hasBossArt
    ? "assets/boss-" + h.bossPortrait + ".webp"
    : isMH
      ? "assets/demon-hero-" + ((((h.portrait ?? h.id ?? 0) % 6) + 6) % 6 + (h.sex === 2 ? 6 : 0)) + ".webp"
      : "assets/" +
        (h.kingdomUnit ? "soldier" : isEnemyArt ? "enemy" : "hero") +
        "-" +
        (h.portrait ?? 0) +
        ".webp";
  return (
    '<img class="portrait ' +
    cl +
    (hasBossArt ? " boss-portrait" : "") +
    (isMH ? " mh-portrait" : "") +
    '" decoding="async" src="' +
    src +
    '" alt="" draggable="false">'
  );
};
export const options = (items, current) =>
  items
    .map(
      ([v, name]) =>
        '<option value="' +
        esc(v) +
        '"' +
        (String(v) === String(current) ? " selected" : "") +
        ">" +
        esc(name) +
        "</option>",
    )
    .join("");
export const meter = (v, max, cl = "") =>
  '<span class="meter ' +
  cl +
  '"><i style="width:' +
  Math.max(0, Math.min(100, (100 * v) / Math.max(1, max))) +
  '%"></i></span>';
export const labelLine = (name, value) =>
  '<div class="label-line"><span>' + name + "</span><b>" + value + "</b></div>";
