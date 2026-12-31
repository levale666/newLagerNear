import { t, icon } from "./ui.mjs";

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

const defaults = {
  musicEnabled: true,
  musicVolume: 50,
  sfxEnabled: true,
  sfxVolume: 70,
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
  return prefs.musicEnabled && prefs.musicVolume > 0;
}

export function sfxOn() {
  return prefs.sfxEnabled && prefs.sfxVolume > 0;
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
  // Mild perceptual curve so 50% sounds like comfortable background level
  const x = prefs.musicVolume / 100;
  return Math.max(0, Math.min(1, x * x * 0.72 + x * 0.28));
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
  // Smoothly fade out old mode before switching to the new mode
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
  if (key === "musicEnabled") prefs.musicEnabled = !!value;
  else if (key === "sfxEnabled") prefs.sfxEnabled = !!value;
  else if (key === "musicVolume") prefs.musicVolume = clampVol(value, prefs.musicVolume);
  else if (key === "sfxVolume") prefs.sfxVolume = clampVol(value, prefs.sfxVolume);
  else return;
  saveAudioPrefs();
  if (key === "musicEnabled" || key === "musicVolume") {
    applyMusicPrefsLive();
  }
}

export function toggleMusic() {
  setAudioPref("musicEnabled", !prefs.musicEnabled);
  if (prefs.musicEnabled && prefs.musicVolume === 0) {
    setAudioPref("musicVolume", defaults.musicVolume);
  }
  return musicOn();
}

export function toggleSfx() {
  setAudioPref("sfxEnabled", !prefs.sfxEnabled);
  if (prefs.sfxEnabled && prefs.sfxVolume === 0) {
    setAudioPref("sfxVolume", defaults.sfxVolume);
  }
  return sfxOn();
}

// ---------- Procedural Web Audio SFX Engine ----------

let sfxCtx = null;
let noiseBuf = null;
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

function getNoiseBuffer(ctx) {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.floor(ctx.sampleRate * 0.4);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  noiseBuf = buf;
  return buf;
}

function sfxGainValue() {
  if (!sfxOn()) return 0;
  const x = prefs.sfxVolume / 100;
  return (x * x * 0.7 + x * 0.3) * 0.42;
}

function tone(ctx, dest, { type = "sine", f0 = 220, f1 = f0, start = 0, dur = 0.12, gain = 0.3, attack = 0.006 }) {
  const t0 = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t0);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(attack, dur * 0.35));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(dest);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(ctx, dest, { start = 0, dur = 0.09, freq = 900, q = 1.2, filter = "bandpass", gain = 0.25 }) {
  const t0 = ctx.currentTime + start;
  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const flt = ctx.createBiquadFilter();
  flt.type = filter;
  flt.frequency.setValueAtTime(freq, t0);
  flt.Q.setValueAtTime(q, t0);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + Math.min(0.008, dur * 0.25));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(dest);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

export function playSfx(name, opts = {}) {
  const masterVol = sfxGainValue();
  if (masterVol <= 0) return false;
  const nowMs = typeof performance !== "undefined" ? performance.now() : Date.now();
  const cooldown = name === "click" ? 45 : name === "step" ? 60 : 35;
  if (nowMs - (lastSfxAt[name] || 0) < cooldown) return false;
  lastSfxAt[name] = nowMs;

  const ctx = ensureSfxContext();
  if (!ctx) return false;

  const master = ctx.createGain();
  master.gain.setValueAtTime(masterVol, ctx.currentTime);
  master.connect(ctx.destination);

  const jitter = 0.94 + Math.random() * 0.12;

  switch (name) {
    case "click":
      tone(ctx, master, { type: "triangle", f0: 520 * jitter, f1: 310 * jitter, dur: 0.045, gain: 0.18, attack: 0.003 });
      break;
    case "step":
      noiseBurst(ctx, master, { dur: 0.065, freq: 340 * jitter, q: 0.9, filter: "lowpass", gain: 0.34 });
      tone(ctx, master, { type: "sine", f0: 115 * jitter, f1: 68 * jitter, dur: 0.075, gain: 0.28, attack: 0.004 });
      break;
    case "gather":
      noiseBurst(ctx, master, { dur: 0.08, freq: 720 * jitter, q: 1.5, gain: 0.26 });
      tone(ctx, master, { type: "triangle", f0: 320 * jitter, f1: 420 * jitter, start: 0.04, dur: 0.11, gain: 0.22 });
      break;
    case "deliver":
      tone(ctx, master, { type: "triangle", f0: 392, f1: 440, start: 0, dur: 0.1, gain: 0.22 });
      tone(ctx, master, { type: "sine", f0: 587, f1: 659, start: 0.07, dur: 0.14, gain: 0.2 });
      break;
    case "build":
      noiseBurst(ctx, master, { start: 0, dur: 0.08, freq: 460, q: 1.1, filter: "lowpass", gain: 0.38 });
      tone(ctx, master, { type: "triangle", f0: 145, f1: 78, start: 0, dur: 0.11, gain: 0.32 });
      noiseBurst(ctx, master, { start: 0.12, dur: 0.09, freq: 520, q: 1.2, filter: "lowpass", gain: 0.34 });
      tone(ctx, master, { type: "triangle", f0: 175, f1: 96, start: 0.12, dur: 0.14, gain: 0.28 });
      break;
    case "day":
      tone(ctx, master, { type: "sine", f0: 293.66, f1: 293.66, start: 0, dur: 0.46, gain: 0.22, attack: 0.015 });
      tone(ctx, master, { type: "triangle", f0: 440, f1: 438, start: 0.04, dur: 0.42, gain: 0.16, attack: 0.02 });
      tone(ctx, master, { type: "sine", f0: 587.33, f1: 585, start: 0.09, dur: 0.38, gain: 0.1, attack: 0.02 });
      break;
    case "hit": {
      const kind = opts.kind || 1;
      if (kind === 2) {
        // Bow: crisp string snap + target thud
        tone(ctx, master, { type: "triangle", f0: 680 * jitter, f1: 220 * jitter, dur: 0.075, gain: 0.24 });
        noiseBurst(ctx, master, { start: 0.02, dur: 0.07, freq: 1100 * jitter, q: 1.4, gain: 0.26 });
      } else if (kind === 3) {
        // Magic: soft arcane pulse + shimmer
        tone(ctx, master, { type: "sine", f0: 420 * jitter, f1: 240 * jitter, dur: 0.16, gain: 0.26 });
        tone(ctx, master, { type: "triangle", f0: 840 * jitter, f1: 520 * jitter, start: 0.02, dur: 0.14, gain: 0.14 });
      } else {
        // Melee: weighty impact + metallic bite
        noiseBurst(ctx, master, { dur: 0.085, freq: 860 * jitter, q: 1.0, gain: 0.36 });
        tone(ctx, master, { type: "triangle", f0: 175 * jitter, f1: 72 * jitter, dur: 0.1, gain: 0.34 });
      }
      break;
    }
    case "crit":
      noiseBurst(ctx, master, { dur: 0.11, freq: 1450 * jitter, q: 1.4, gain: 0.4 });
      tone(ctx, master, { type: "triangle", f0: 240 * jitter, f1: 88 * jitter, dur: 0.13, gain: 0.36 });
      tone(ctx, master, { type: "sine", f0: 880 * jitter, f1: 1180 * jitter, start: 0.02, dur: 0.18, gain: 0.22 });
      break;
    case "miss":
      noiseBurst(ctx, master, { dur: 0.11, freq: 1350 * jitter, q: 2.2, filter: "bandpass", gain: 0.22 });
      break;
    case "heal":
      tone(ctx, master, { type: "sine", f0: 440, f1: 523.25, start: 0, dur: 0.18, gain: 0.2, attack: 0.012 });
      tone(ctx, master, { type: "sine", f0: 587.33, f1: 659.25, start: 0.08, dur: 0.24, gain: 0.18, attack: 0.012 });
      break;
    case "swap":
      noiseBurst(ctx, master, { dur: 0.09, freq: 620, q: 1.1, filter: "bandpass", gain: 0.22 });
      tone(ctx, master, { type: "sine", f0: 260, f1: 330, dur: 0.09, gain: 0.14 });
      break;
    case "victory":
      tone(ctx, master, { type: "triangle", f0: 293.66, start: 0, dur: 0.22, gain: 0.22 });
      tone(ctx, master, { type: "triangle", f0: 369.99, start: 0.12, dur: 0.22, gain: 0.24 });
      tone(ctx, master, { type: "triangle", f0: 440, start: 0.24, dur: 0.36, gain: 0.26 });
      tone(ctx, master, { type: "sine", f0: 587.33, start: 0.26, dur: 0.42, gain: 0.16 });
      break;
    case "defeat":
      tone(ctx, master, { type: "triangle", f0: 293.66, f1: 277, start: 0, dur: 0.26, gain: 0.22 });
      tone(ctx, master, { type: "triangle", f0: 246.94, f1: 220, start: 0.18, dur: 0.38, gain: 0.22 });
      break;
    case "forge":
      tone(ctx, master, { type: "triangle", f0: 980 * jitter, f1: 920 * jitter, dur: 0.24, gain: 0.24, attack: 0.002 });
      tone(ctx, master, { type: "sine", f0: 1960 * jitter, f1: 1880 * jitter, dur: 0.18, gain: 0.14, attack: 0.002 });
      noiseBurst(ctx, master, { dur: 0.045, freq: 2400, q: 1.5, gain: 0.24 });
      break;
    case "veil":
      tone(ctx, master, { type: "sine", f0: 130.81, f1: 98, start: 0, dur: 0.55, gain: 0.26, attack: 0.04 });
      tone(ctx, master, { type: "triangle", f0: 311.13, f1: 233.08, start: 0.05, dur: 0.48, gain: 0.14, attack: 0.05 });
      noiseBurst(ctx, master, { start: 0.03, dur: 0.35, freq: 520, q: 2.0, gain: 0.15 });
      break;
    case "error":
      tone(ctx, master, { type: "sine", f0: 160, f1: 118, dur: 0.09, gain: 0.2 });
      break;
    default:
      return false;
  }
  return true;
}

// ---------- Settings UI block (RU/EN) ----------

export function audioControls() {
  return (
    '<div class="audio-settings">' +
    '<div class="audio-row">' +
    '<label class="pause-option"><input type="checkbox" data-change="musicEnabled" ' +
    (prefs.musicEnabled ? "checked" : "") +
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
    (prefs.musicEnabled ? "" : "disabled") +
    "></div></div>" +
    '<div class="audio-row">' +
    '<label class="pause-option"><input type="checkbox" data-change="sfxEnabled" ' +
    (prefs.sfxEnabled ? "checked" : "") +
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
    (prefs.sfxEnabled ? "" : "disabled") +
    "></div></div>" +
    "</div>"
  );
}
