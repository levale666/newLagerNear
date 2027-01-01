import { t, icon, btn } from "./ui.mjs";

const AUDIO_KEY = "wayfarers.expedition.audio";
const GAP_MS = 3500;
const FADE_IN_MS = 900;
const FADE_OUT_MS = 1000;

export const MAIN_TRACKS = [
  "assets/audio/main-1.mp3",
  "assets/audio/main-2.mp3",
  "assets/audio/main-3.mp3",
];

export const CHAOS_TRACKS = [
  "assets/audio/chaos-1.mp3",
  "assets/audio/chaos-2.mp3",
  "assets/audio/chaos-3.mp3",
];

export const SFX_MAP = {
  click: ["assets/sfx/ui_click.mp3"],
  error: ["assets/sfx/ui_error.mp3"],
  step: ["assets/sfx/map_step_1.mp3", "assets/sfx/map_step_2.mp3"],
  gather: ["assets/sfx/map_gather.mp3"],
  deliver: ["assets/sfx/map_deliver.mp3"],
  build: ["assets/sfx/map_build.mp3"],
  day: ["assets/sfx/day_end.mp3"],
  sword: ["assets/sfx/combat_sword.mp3"],
  bow: ["assets/sfx/combat_bow.mp3"],
  magic: ["assets/sfx/combat_magic.mp3"],
  crit: ["assets/sfx/combat_crit.mp3"],
  miss: ["assets/sfx/combat_miss.mp3"],
  heal: ["assets/sfx/combat_heal.mp3"],
  swap: ["assets/sfx/combat_swap.mp3"],
  victory: ["assets/sfx/battle_victory.mp3"],
  defeat: ["assets/sfx/battle_defeat.mp3"],
  forge: ["assets/sfx/forge_anvil.mp3"],
  veil: ["assets/sfx/veil_ritual.mp3"],
};

export const SFX_FILES = Object.values(SFX_MAP).flat();

const defaults = {
  masterMuted: false,
  musicEnabled: true,
  musicVolume: 50,
  sfxEnabled: true,
  sfxVolume: 50,
};

const SFX_GAIN = {
  click: 0.35,
  error: 0.5,
  step: 0.55,
  gather: 0.65,
  deliver: 0.65,
  build: 0.65,
  day: 0.48,
  sword: 0.6,
  bow: 0.6,
  magic: 0.5,
  crit: 0.55,
  miss: 0.55,
  heal: 0.5,
  swap: 0.55,
  victory: 0.56,
  defeat: 0.56,
  forge: 0.62,
  veil: 0.58,
};

const prefs = { ...defaults };

function clampVol(v, fallback) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(100, n));
}

export function loadAudioPrefs() {
  Object.assign(prefs, defaults);
  try {
    const raw = JSON.parse(localStorage.getItem(AUDIO_KEY) || "{}");
    if (typeof raw.masterMuted === "boolean") prefs.masterMuted = raw.masterMuted;
    if (typeof raw.musicEnabled === "boolean") prefs.musicEnabled = raw.musicEnabled;
    if (raw.musicVolume !== undefined) prefs.musicVolume = clampVol(raw.musicVolume, defaults.musicVolume);
    if (typeof raw.sfxEnabled === "boolean") prefs.sfxEnabled = raw.sfxEnabled;
    if (raw.sfxVolume !== undefined) prefs.sfxVolume = clampVol(raw.sfxVolume, defaults.sfxVolume);
  } catch {}
  return { ...prefs };
}

function saveAudioPrefs() {
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify(prefs));
  } catch {}
}

export function shuffleOrder(list, rng = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Session-fixed randomized rotation: shuffled once on page load, then played
// sequentially in that order for the whole session.
const playlists = {
  main: shuffleOrder(MAIN_TRACKS),
  chaos: shuffleOrder(CHAOS_TRACKS),
};
const cursors = { main: 0, chaos: 0 };

export function sessionPlaylists() {
  return {
    main: [...playlists.main],
    chaos: [...playlists.chaos],
    cursors: { ...cursors },
  };
}

export function audioPrefs() {
  return { ...prefs };
}

export function musicOn() {
  return !prefs.masterMuted && prefs.musicEnabled && prefs.musicVolume > 0;
}

export function sfxOn() {
  return !prefs.masterMuted && prefs.sfxEnabled && prefs.sfxVolume > 0;
}

export function anyAudioOn() {
  return musicOn() || sfxOn();
}

loadAudioPrefs();

// ---------- Music Engine (HTMLAudioElement, lazy-loaded per track) ----------

let currentMode = null;
let desiredMode = "main";
let activeAudio = null;
let activeSrc = "";
let fadingOut = null;
let gapTimer = 0;
let fadeRaf = 0;
let fadeState = null;
let suspended = false;
let unlockArmed = false;
let autoplayBlocked = false;
let transitionSeq = 0;

const hasBrowserAudio = () =>
  typeof window !== "undefined" && typeof Audio !== "undefined";

function targetMusicGain() {
  if (!prefs.musicEnabled || prefs.musicVolume <= 0 || suspended) return 0;
  // Keeps loudly mastered Suno tracks comfortable as background music while leaving headroom for SFX
  const x = prefs.musicVolume / 100;
  return Math.max(0, Math.min(1, x * (0.35 + 0.65 * x) * 0.72));
}

function clearTimers() {
  if (gapTimer) {
    clearTimeout(gapTimer);
    gapTimer = 0;
  }
}

function stopFade() {
  if (fadeRaf && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(fadeRaf);
  }
  fadeRaf = 0;
  fadeState = null;
}

function runFade(audio, fromVol, toVol, durationMs, onDone) {
  stopFade();
  if (!audio) {
    onDone?.();
    return;
  }
  const start = typeof performance !== "undefined" ? performance.now() : Date.now();
  try {
    audio.volume = Math.max(0, Math.min(1, fromVol));
  } catch {}
  if (durationMs <= 0 || typeof requestAnimationFrame !== "function") {
    try {
      audio.volume = Math.max(0, Math.min(1, toVol));
    } catch {}
    onDone?.();
    return;
  }
  fadeState = { audio, fromVol, toVol, durationMs, start, onDone };
  const step = (now) => {
    if (!fadeState || fadeState.audio !== audio) return;
    const p = Math.min(1, Math.max(0, (now - start) / durationMs));
    try {
      audio.volume = Math.max(0, Math.min(1, fromVol + (toVol - fromVol) * p));
    } catch {}
    if (p < 1) {
      fadeRaf = requestAnimationFrame(step);
    } else {
      const done = fadeState.onDone;
      fadeRaf = 0;
      fadeState = null;
      done?.();
    }
  };
  fadeRaf = requestAnimationFrame(step);
}

function disposeAudio(el) {
  if (!el) return;
  try {
    el.pause();
    el.onended = null;
    el.onerror = null;
    el.src = "";
    el.load?.();
  } catch {}
}

function armGestureUnlock() {
  if (unlockArmed || typeof window === "undefined") return;
  unlockArmed = true;
  const unlock = () => {
    unlockArmed = false;
    window.removeEventListener("pointerdown", unlock, true);
    window.removeEventListener("keydown", unlock, true);
    ensureSfxContext();
    warmCommonSfx();
    if (autoplayBlocked && musicOn() && !suspended) {
      autoplayBlocked = false;
      if (activeAudio && activeAudio.paused && currentMode === desiredMode) {
        tryPlayAudio(activeAudio, true);
      } else {
        startCurrentTrack(desiredMode, true);
      }
    }
  };
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);
}

function tryPlayAudio(audio, withFadeIn) {
  if (!audio) return;
  const target = targetMusicGain();
  if (target <= 0) {
    try {
      audio.pause();
    } catch {}
    return;
  }
  try {
    audio.volume = withFadeIn ? 0.001 : target;
    const p = audio.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        autoplayBlocked = false;
        if (activeAudio === audio && musicOn() && !suspended) {
          if (withFadeIn) runFade(audio, audio.volume, targetMusicGain(), FADE_IN_MS);
          else audio.volume = targetMusicGain();
        }
      }).catch(() => {
        autoplayBlocked = true;
        armGestureUnlock();
      });
    } else if (withFadeIn) {
      runFade(audio, 0.001, target, FADE_IN_MS);
    }
  } catch {
    autoplayBlocked = true;
    armGestureUnlock();
  }
}

function startCurrentTrack(mode, withFadeIn = true) {
  if (!hasBrowserAudio()) return;
  clearTimers();
  const list = playlists[mode] || playlists.main;
  if (!list.length) return;
  const idx = cursors[mode] % list.length;
  const src = list[idx];
  const seq = ++transitionSeq;

  if (activeAudio) {
    disposeAudio(activeAudio);
    activeAudio = null;
    activeSrc = "";
  }
  if (fadingOut) {
    disposeAudio(fadingOut);
    fadingOut = null;
  }

  currentMode = mode;
  activeSrc = src;
  const el = new Audio();
  el.preload = "none";
  el.src = src;
  el.loop = false;
  el.volume = 0;
  activeAudio = el;

  el.onended = () => {
    if (activeAudio !== el || seq !== transitionSeq) return;
    cursors[mode] = (cursors[mode] + 1) % list.length;
    disposeAudio(el);
    activeAudio = null;
    activeSrc = "";
    if (!musicOn() || suspended) return;
    clearTimers();
    gapTimer = setTimeout(() => {
      gapTimer = 0;
      if (seq !== transitionSeq || !musicOn() || suspended) return;
      startCurrentTrack(desiredMode, true);
    }, GAP_MS);
  };

  el.onerror = () => {
    if (activeAudio !== el || seq !== transitionSeq) return;
    cursors[mode] = (cursors[mode] + 1) % list.length;
    disposeAudio(el);
    activeAudio = null;
    activeSrc = "";
  };

  if (musicOn() && !suspended) {
    tryPlayAudio(el, withFadeIn);
  }
}

export function syncMusicMode(mode = "main") {
  const next = mode === "chaos" ? "chaos" : "main";
  desiredMode = next;
  if (!hasBrowserAudio()) {
    currentMode = next;
    return;
  }
  if (!musicOn() || suspended) {
    if (currentMode !== next && activeAudio) {
      disposeAudio(activeAudio);
      activeAudio = null;
      activeSrc = "";
      currentMode = next;
    }
    return;
  }
  if (currentMode === next) {
    if (activeAudio) {
      if (activeAudio.paused && !gapTimer) {
        tryPlayAudio(activeAudio, true);
      }
      return;
    }
    if (!gapTimer) startCurrentTrack(next, true);
    return;
  }
  clearTimers();
  const prevEl = activeAudio;
  const seq = ++transitionSeq;
  if (prevEl && !prevEl.paused) {
    activeAudio = null;
    activeSrc = "";
    if (fadingOut) disposeAudio(fadingOut);
    fadingOut = prevEl;
    runFade(prevEl, prevEl.volume, 0, FADE_OUT_MS, () => {
      if (fadingOut === prevEl) fadingOut = null;
      disposeAudio(prevEl);
      if (seq === transitionSeq && desiredMode === next && musicOn() && !suspended) {
        startCurrentTrack(next, true);
      }
    });
  } else {
    startCurrentTrack(next, true);
  }
}

export function setMusicSuspended(flag) {
  const next = !!flag;
  if (suspended === next) return;
  suspended = next;
  if (!hasBrowserAudio()) return;
  if (suspended) {
    clearTimers();
    stopFade();
    if (fadingOut) {
      disposeAudio(fadingOut);
      fadingOut = null;
    }
    if (activeAudio && !activeAudio.paused) {
      try {
        activeAudio.pause();
      } catch {}
    }
  } else if (musicOn()) {
    if (activeAudio && currentMode === desiredMode) {
      tryPlayAudio(activeAudio, true);
    } else {
      syncMusicMode(desiredMode);
    }
  }
}

function applyMusicPrefsLive() {
  if (!hasBrowserAudio()) return;
  if (!musicOn()) {
    clearTimers();
    stopFade();
    if (fadingOut) {
      disposeAudio(fadingOut);
      fadingOut = null;
    }
    if (activeAudio) {
      try {
        activeAudio.pause();
      } catch {}
    }
    return;
  }
  if (suspended) return;
  if (activeAudio && currentMode === desiredMode) {
    if (activeAudio.paused) {
      tryPlayAudio(activeAudio, true);
    } else {
      stopFade();
      try {
        activeAudio.volume = targetMusicGain();
      } catch {}
    }
  } else {
    startCurrentTrack(desiredMode, true);
  }
}

export function setAudioPref(key, value) {
  if (key === "musicEnabled") {
    const on = !!value;
    if (on && prefs.masterMuted) {
      prefs.masterMuted = false;
      prefs.musicEnabled = true;
      prefs.sfxEnabled = false;
    } else {
      prefs.musicEnabled = on;
    }
  } else if (key === "sfxEnabled") {
    const on = !!value;
    if (on && prefs.masterMuted) {
      prefs.masterMuted = false;
      prefs.sfxEnabled = true;
      prefs.musicEnabled = false;
    } else {
      prefs.sfxEnabled = on;
    }
  } else if (key === "musicVolume") prefs.musicVolume = clampVol(value, prefs.musicVolume);
  else if (key === "sfxVolume") prefs.sfxVolume = clampVol(value, prefs.sfxVolume);
  else return;
  saveAudioPrefs();
  if (key === "musicEnabled" || key === "musicVolume") {
    applyMusicPrefsLive();
  }
}

export function toggleMusic() {
  if (musicOn()) {
    setAudioPref("musicEnabled", false);
  } else {
    if (prefs.masterMuted) {
      prefs.masterMuted = false;
      prefs.sfxEnabled = false;
    }
    prefs.musicEnabled = true;
    if (prefs.musicVolume === 0) prefs.musicVolume = defaults.musicVolume;
    saveAudioPrefs();
    applyMusicPrefsLive();
  }
  return musicOn();
}

export function toggleSfx() {
  if (sfxOn()) {
    setAudioPref("sfxEnabled", false);
  } else {
    if (prefs.masterMuted) {
      prefs.masterMuted = false;
      prefs.musicEnabled = false;
    }
    prefs.sfxEnabled = true;
    if (prefs.sfxVolume === 0) prefs.sfxVolume = defaults.sfxVolume;
    saveAudioPrefs();
  }
  return sfxOn();
}

export function toggleAllAudio() {
  if (anyAudioOn()) {
    prefs.masterMuted = true;
    saveAudioPrefs();
    applyMusicPrefsLive();
  } else {
    prefs.masterMuted = false;
    if (!prefs.musicEnabled && !prefs.sfxEnabled) {
      prefs.musicEnabled = true;
      prefs.sfxEnabled = true;
    }
    if (!musicOn() && !sfxOn()) {
      if (prefs.musicEnabled && prefs.musicVolume === 0) prefs.musicVolume = defaults.musicVolume;
      if (prefs.sfxEnabled && prefs.sfxVolume === 0) prefs.sfxVolume = defaults.sfxVolume;
    }
    saveAudioPrefs();
    applyMusicPrefsLive();
  }
  return anyAudioOn();
}

export function resetAudioPrefs() {
  Object.assign(prefs, defaults);
  saveAudioPrefs();
  applyMusicPrefsLive();
  return { ...prefs };
}

// ---------- Sample-based SFX Engine (Web Audio AudioBuffer + HTMLAudio fallback) ----------

let sfxCtx = null;
let sfxBuffers = new Map();
let sfxLoading = new Map();
let sfxWarmed = false;
let stepToggle = 0;
let lastSfxAt = Object.create(null);

function ensureSfxContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!sfxCtx) sfxCtx = new Ctx();
    if (sfxCtx.state === "suspended") sfxCtx.resume().catch(() => {});
    return sfxCtx;
  } catch {
    return null;
  }
}

function sfxGainValue() {
  if (!sfxOn()) return 0;
  const x = prefs.sfxVolume / 100;
  return Math.max(0, Math.min(1, x * (0.35 + 0.65 * x) * 0.42));
}

function resolveSfxKey(name, opts = {}) {
  if (name === "hit") {
    const kind = opts.kind || 1;
    if (kind === 2) return "bow";
    if (kind === 3) return "magic";
    return "sword";
  }
  return name;
}

function pickSfxSrc(key) {
  const list = SFX_MAP[key];
  if (!list || !list.length) return null;
  if (list.length === 1) return list[0];
  const idx = stepToggle % list.length;
  stepToggle = (stepToggle + 1) % list.length;
  return list[idx];
}

function loadSfxBuffer(src) {
  if (!src || sfxBuffers.has(src) || sfxLoading.has(src)) return;
  if (typeof fetch !== "function") return;
  const ctx = ensureSfxContext();
  if (!ctx) return;
  const promise = fetch(src)
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((arr) => (arr ? ctx.decodeAudioData(arr) : null))
    .then((buf) => {
      if (buf) sfxBuffers.set(src, buf);
    })
    .catch(() => {})
    .finally(() => {
      sfxLoading.delete(src);
    });
  sfxLoading.set(src, promise);
}

function warmCommonSfx() {
  if (sfxWarmed || !sfxOn()) return;
  sfxWarmed = true;
  for (const src of SFX_FILES) loadSfxBuffer(src);
}

function playHtmlSfxFallback(src, vol) {
  if (!hasBrowserAudio()) return false;
  try {
    const el = new Audio(src);
    el.volume = Math.max(0, Math.min(1, vol));
    const p = el.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export function playSfx(name, opts = {}) {
  const vol = sfxGainValue();
  if (vol <= 0) return false;
  const key = resolveSfxKey(name, opts);
  const src = pickSfxSrc(key);
  if (!src) return false;

  const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
  const cooldown = key === "click" ? 40 : key === "step" ? 55 : 30;
  if (nowMs - (lastSfxAt[key] || 0) < cooldown) return false;
  lastSfxAt[key] = nowMs;

  if (!hasBrowserAudio()) return false;

  const ctx = ensureSfxContext();
  const gainScale = SFX_GAIN[key] ?? 0.58;
  const finalVol = Math.max(0, Math.min(1, vol * gainScale));

  if (ctx && sfxBuffers.has(src)) {
    try {
      const source = ctx.createBufferSource();
      source.buffer = sfxBuffers.get(src);
      if (["step", "sword", "bow", "magic", "crit", "miss", "click"].includes(key)) {
        source.playbackRate.value = 0.96 + Math.random() * 0.08;
      }
      const g = ctx.createGain();
      g.gain.setValueAtTime(finalVol, ctx.currentTime);
      source.connect(g);
      g.connect(ctx.destination);
      source.start(0);
      return true;
    } catch {}
  }

  // Trigger decode into AudioBuffer for instant 0ms playback on subsequent calls
  loadSfxBuffer(src);
  return playHtmlSfxFallback(src, finalVol);
}

// ---------- Settings UI block (RU/EN) ----------

export function audioControls() {
  const mChecked = !prefs.masterMuted && prefs.musicEnabled;
  const sChecked = !prefs.masterMuted && prefs.sfxEnabled;
  return (
    '<div class="audio-settings">' +
    '<div class="audio-row">' +
    '<label class="pause-option"><input type="checkbox" data-change="musicEnabled" ' +
    (mChecked ? "checked" : "") +
    ">" +
    icon(musicOn() ? "music" : "soundOff", 16) +
    " " +
    t("Музыка", "Music") +
    "</label>" +
    '<div class="audio-vol-wrap"><output data-audio-out="music">' +
    prefs.musicVolume +
    "%</output>" +
    '<input type="range" min="0" max="100" step="5" data-audio-vol="music" aria-label="' +
    t("Громкость музыки", "Music volume") +
    '" value="' +
    prefs.musicVolume +
    '" ' +
    (mChecked ? "" : "disabled") +
    "></div></div>" +
    '<div class="audio-row">' +
    '<label class="pause-option"><input type="checkbox" data-change="sfxEnabled" ' +
    (sChecked ? "checked" : "") +
    ">" +
    icon(sfxOn() ? "sound" : "soundOff", 16) +
    " " +
    t("Звуки", "Sound effects") +
    "</label>" +
    '<div class="audio-vol-wrap"><output data-audio-out="sfx">' +
    prefs.sfxVolume +
    "%</output>" +
    '<input type="range" min="0" max="100" step="5" data-audio-vol="sfx" aria-label="' +
    t("Громкость звуков", "Sound effects volume") +
    '" value="' +
    prefs.sfxVolume +
    '" ' +
    (sChecked ? "" : "disabled") +
    "></div></div>" +
    btn("resetAudio", t("Звук по умолчанию", "Reset audio"), "undo", "soft") +
    "</div>"
  );
}
