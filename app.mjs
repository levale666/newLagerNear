import * as D from "./display.mjs";
import {battleMarks} from "./battle-marks.mjs";
import * as T from "./tactics.mjs";
import * as J from "./journey.mjs";
import * as Tut from "./tutorial.mjs";
import { mapJobs } from "./jobs.mjs";
import { openForge, forgeDialog, forgeCompanies, handleForge, updateForgeSelection } from "./forge.mjs";
import * as W from "./world.mjs";
import * as H from "./hero.mjs";
import * as B from "./combat.mjs";
import * as A from "./audio.mjs";
import {
  t,
  lang,
  setLang,
  esc,
  btn,
  ib,
  icon,
  langs,
  labelLine,
} from "./ui.mjs";
import {
  home,
  shell,
  mapView,
  townView,
  magicView,
  kingdomsView,
  kingdomDossierDialog, warTable, bulkPeaceDialog, bribeButton, bribeListDialog,
  cityDefenseDialog, governorsDialog, confirmAssignGovernorDialog,
  altarCost, ghostRules, blockerRules, epochEventDialog, worldMapDialog,
  waveOneForecastBox,
  waygateGovernorNotice,
  guide,
  cityAt,
  cityDetail,
  resName,
  terrainName,
  hr,
} from "./views.mjs";
import { trainingRanking, familyDialog, familySelection, startFamily, familyOverridesSummary, resetChildOpt, cycleFamilySort } from "./family.mjs";
import {
  heroesView,
  chosenHero,
  splitDialog,
  rebirthDialog,
  rebirthWorkshopDialog,
  dummyDialog,
  plannerDialog,
  groupBattleDialog,
  groupForecastBadge,
  groupActionCell,
  prepareDialog,
  battleView,
  battleReport,
  tournamentDialog,
  tournamentBattleReport,
  unitDetails,
} from "./companies.mjs";
import {
  mountMap,
  refreshMap,
  redrawMap,
  disposeMap,
  setInspect,
  centerOn,
  atlasAction,
  redrawOverview,
  renderWorldOverview,
  jumpCamera,
  tileScreenRect,
} from "./atlas.mjs";
import * as S from "./saves.mjs";
import {
  enterView,
  worldFeedback,
  playCombat,
  layout,
  showHero,
} from "./motion.mjs";

const screen = document.querySelector("#screen"),
  tutLayer = document.querySelector("#tutorial-layer"),
  dialog = document.querySelector("#overlay"),
  flash = document.querySelector("#toast");
setLang(S.readLanguage());
await S.initStorage();
let lastStorageWarnAt = 0;
S.onStorageError(() => {
  const now = Date.now();
  if (now - lastStorageWarnAt < 15000) return;
  lastStorageWarnAt = now;
  msg(
    t(
      "Не удалось сохранить прогресс в браузер. Сохраните поход в файл через «Меню → Сохранить в файл».",
      "Could not save progress in this browser. Export your expedition via Menu → Save to file.",
    ),
  );
});
S.onTabConflict(() => {
  if (ui.view !== "home" && !Tut.isTutorial(g) && ui.modal !== "tabConflict") {
    modal("tabConflict");
  }
});
let g = S.readSlot() || S.readSlot("previous");
const speedKey = "wayfarers.expedition.speed";
const heroSectionsKey = "wayfarers.expedition.heroSections";
const workshopReadyKey = "wayfarers.expedition.workshopReadyOnly";
function savedWorkshopReady() {
  try {
    return localStorage.getItem(workshopReadyKey) === "true";
  } catch {
    return false;
  }
}
const defaultHeroSections = () => ({
  gear: true,
  skills: false,
  talent: false,
  family: false,
});
function savedHeroSections() {
  try {
    const raw = JSON.parse(localStorage.getItem(heroSectionsKey) || "null");
    return raw && typeof raw === "object"
      ? { ...defaultHeroSections(), ...raw }
      : defaultHeroSections();
  } catch {
    return defaultHeroSections();
  }
}
function saveHeroSections() {
  try {
    localStorage.setItem(heroSectionsKey, JSON.stringify(ui.heroSections));
  } catch {}
}
function savedSpeed() {
  try {
    const n = Number(localStorage.getItem(speedKey));
    return [2, 4].includes(n) ? n : 1;
  } catch {
    return 1;
  }
}
let ui = {
  view: "home",
  heroesOpen: false,
  buildMenu: false,
  openArmies: new Set(),
  heroSections: savedHeroSections(),
  workshopReadyOnly: savedWorkshopReady(),
  modal: null,
  guide: "basics",
  auto: false,
  speed: savedSpeed(),
  rates: false,
  checked: [],
  heroId: null,
  cell: null,
};
const warningKey = "wayfarers.expedition.landWarning";
const landWarning = { enabled: true, threshold: 5 };
try {
  const saved = JSON.parse(localStorage.getItem(warningKey));
  if (saved && Number.isInteger(saved.threshold) && saved.threshold >= 1 && saved.threshold <= 10) {
    landWarning.enabled = saved.enabled !== false;
    landWarning.threshold = saved.threshold;
  }
} catch {}
function saveWarning() {
  try { localStorage.setItem(warningKey, JSON.stringify(landWarning)); } catch {}
}
const pauseKey = "wayfarers.expedition.pauseHidden";
let pauseHidden = false,
  animating = null,
  nextTurnAt = 0;
try {
  pauseHidden = localStorage.getItem(pauseKey) === "true";
} catch {}
let combatTimer = 0,
  toastTimer = 0,
  gbForecastTimer = 0,
  gbAutoBalanceRunId = 0,
  plannerRunId = 0,
  scrollTarget = "";
function msg(text) {
  if (!text) return;
  flash.textContent = text;
  flash.classList.add("shown");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => flash.classList.remove("shown"), 4400);
}
let pendingSave = null;
let importNote = "";
let importOrigin = "settings";
let saveBusy = false;
function saveControls() {
  const st = S.storageInfo();
  const kb = st.bytes >= 1024 * 1024
    ? (st.bytes / (1024 * 1024)).toFixed(2) + t(" МБ", " MB")
    : Math.max(1, Math.round(st.bytes / 1024)) + t(" КБ", " KB");
  const storageLine =
    '<p class="storage-note">' +
    t("Хранилище: ", "Storage: ") +
    (st.mode === "idb"
      ? "IndexedDB" + (st.compressed ? t(" (сжато", " (gzip") : " (JSON") + (st.bytes ? " · " + kb : "") + ")"
      : "localStorage" + (st.bytes ? " (" + kb + ")" : "")) +
    (st.error ? " · " + esc(st.error) : "") +
    "</p>";
  return '<div class="file-actions">' +
    (g ? btn("exportSave",t("Сохранить в файл","Save to file"),"book","soft") : "") +
    btn("importSave",t("Загрузить из файла","Load from file"),"undo","soft") +
    '<input id="save-file" type="file" accept=".json,application/json" hidden></div>' +
    storageLine +
    (importNote ? '<p class="reason" role="alert">'+esc(importNote)+'</p>' : "");
}
async function readFile(file) {
  if (!file) return;
  try {
    if (file.size > 16*1024*1024) throw Error();
    const bundle = S.importSave(await file.text());
    if (!bundle) throw Error();
    // Render into strings before accepting a file, without touching the live expedition.
    for (const game of [bundle.current,bundle.previous].filter(Boolean)) {
      const trial = structuredClone(game);
      const state = {view:"map",checked:[],speed:1,guide:"basics"};
      if (trial.battle) battleView(trial,state);
      else {
        mapView(trial,state);
        heroesView(trial,state);
        townView(trial,state);
        magicView(trial,state);
        for (const c of W.cities(trial)) cityDetail(trial,c);
      }
    }
    if (ui.modal !== "settings" && ui.modal !== "pause") return;
    pendingSave = bundle;
    modal("confirmImport");
  } catch {
    if (ui.modal !== "settings" && ui.modal !== "pause") return;
    importNote = t("Файл повреждён или его формат не поддерживается. Поход сохранён.", "Invalid or unsupported save. Your expedition is unchanged.");
    drawDialog();
  }
}
function timeDebt(p) {
  const debt = -p.move, ready = Math.floor((debt+p.fatigue)/24)+1;
  return '<div class="chapter-art debt-art"><b>−'+hr(debt)+'</b></div><p>' +
    t("Отряд закончил работу за счёт будущих дней. Каждое утро даёт 24 часа. Сначала погашается долг, затем усталость.",
      "Your company borrowed time from future days. Each dawn adds 24 hours, paying off debt first, then fatigue.") +
    '</p><div class="debt-math">' + labelLine(t("Долг времени","Time owed"), hr(debt)) +
    labelLine(t("Усталость","Fatigue"),hr(p.fatigue)) +
    labelLine(t("Свободные часы появятся утром дня","Free hours on day"),g.day+ready) +
    '</div><p>'+t("Пока отряд отдыхает, управляйте остальными или завершайте день.", "Use your other companies or end the day while this one rests.")+'</p>';
}
let tutPaintRaf = 0;
function paintTutNow() {
  tutPaintRaf = 0;
  const hasMain = !!(S.readSlot("now") || S.readSlot("previous"));
  Tut.paintTutorialOverlay(tutLayer, g, ui, tileScreenRect, dialog.open, hasMain);
}
function scheduleTutPaint() {
  if (!Tut.isTutorial(g) || ui.view === "home") {
    if (tutLayer?.innerHTML) Tut.paintTutorialOverlay(tutLayer, null, ui, null, false);
    return;
  }
  if (!tutPaintRaf) tutPaintRaf = requestAnimationFrame(paintTutNow);
}
function syncTutorial(event = "") {
  if (!Tut.isTutorial(g)) {
    if (tutLayer?.innerHTML) Tut.paintTutorialOverlay(tutLayer, null, ui, null, false);
    return;
  }
  const prevStep = g.tut?.step;
  Tut.syncTutorialWorld(g, ui, event);
  if (g.tut?.done) S.markOnboarded();
  if (g.tut?.step !== prevStep) {
    ui.tutCollapsed = false;
    S.writeSlot(g, "tutorial");
    if (Tut.currentStep(g)?.mode === "finish" && dialog.open) {
      ui.modal = null;
      dialog.close();
    }
    redrawMap();
  }
  scheduleTutPaint();
}
function enterTutorial(chapter = null) {
  close();
  disposeMap();
  let tg = chapter === null ? S.readSlot("tutorial") : null;
  if (!tg || !Tut.isTutorial(tg) || (tg.tut?.done && chapter === null)) {
    tg = Tut.createTutorialWorld(chapter ?? 0);
  }
  g = tg;
  ui.full = false;
  ui.pane = null;
  ui.rates = false;
  ui.heroesOpen = false;
  ui.buildMenu = false;
  ui.roads = false;
  ui.rich = false;
  ui.border = null;
  ui.peekPlane = null;
  ui.cityId = null;
  ui.cell = null;
  ui.auto = false;
  S.writeSlot(g, "tutorial");
  navigation(g.battle ? "battle" : "map");
}
function exitTutorialToHome() {
  if (Tut.isTutorial(g)) S.writeSlot(g, "tutorial");
  close();
  disposeMap();
  g = S.readSlot() || S.readSlot("previous");
  ui.heroesOpen = false;
  ui.buildMenu = false;
  ui.roads = false;
  ui.cell = null;
  ui.view = "home";
  render();
}
function persist(immediate = false) {
  if (Tut.isTutorial(g)) {
    S.writeSlot(g, "tutorial");
    if (immediate) S.flushStorage();
    return;
  }
  const p = g && W.party(g);
  if (p && !g.debtSeen && p.move < 0 && !g.battle && !W.captured(g)) {
    g.debtSeen = true;
    ui.debt = timeDebt(p);
    queueMicrotask(() => {
      if (!ui.debt) return;
      if (ui.modal === "result") drawDialog();
      else modal("debt");
    });
  }
  if (g && !g.exitSeen && !g.battle && ui.view === "map" && W.nearbyVisibleExit(g)) {
    g.exitSeen = true;
    queueMicrotask(() => {
      if (!ui.modal && g && !g.battle && ui.view === "map") modal("exitFound");
    });
  }
  if (g) {
    if (S.isStaleTab()) {
      if (ui.modal !== "tabConflict") modal("tabConflict");
      return;
    }
    if (!S.writeSlot(g)) {
      msg(
        t(
          "Не удалось сохранить прогресс в браузер. Сохраните поход в файл через «Меню → Сохранить в файл».",
          "Could not save progress in this browser. Export your expedition via Menu → Save to file.",
        ),
      );
    } else if (immediate) {
      S.flushStorage();
    }
  }
}
function close() {
  gbAutoBalanceRunId++;
  plannerRunId++;
  if (ui.planner) ui.planner.running = false;
  clearTimeout(gbForecastTimer);
  const prev = ui.modal;
  if (prev === "planner" && ui.plannerReturn === "prepare") {
    ui.plannerReturn = null;
    modal("prepare");
    return;
  }
  if (prev === "planner") ui.plannerReturn = null;
  if (prev === "passiveRank" && ui.rankFamily) {
    const { top, lists } = ui.rankFamily;
    ui.rankFamily = null;
    modal("family");
    dialog.querySelectorAll(".parent-list").forEach((el, i) => el.scrollTop = lists[i]);
    dialog.querySelector(".dialog-body").scrollTop = top;
    return;
  }
  if (["result", "debt"].includes(prev)) ui.debt = null;
  if (prev === "confirmImport") pendingSave = null;
  if (prev === "confirmConsecrate") ui.consecrateCells = null;
  if (prev === "prepare" && g?.groupBattle && !g.battle?.groupSlice) {
    g.groupBattle.activePartyId = null;
    g.groupBattle.activeSlice = 0;
    W.pruneArmies(g);
    persist();
  }
  ui.modal = null;
  if (dialog.open) dialog.close();
  if (prev === "confirmConsecrate") redrawMap();
  if (prev === "result" && ui.reopenGroup) {
    ui.reopenGroup = false;
    if (g?.groupBattle) {
      modal("groupBattle");
      return;
    }
  }
  if (prev === "result" && ui.reopenTournament) {
    ui.reopenTournament = false;
    modal("tournament");
    return;
  }
  if (prev === "groupBattle" && g?.groupBattle?.finishedDefeat) {
    W.clearGroupBattle(g);
    persist();
    render();
    if (W.captured(g)) modal("loss");
    return;
  }
  syncTutorial();
}
function focusPreparedFighterForEdit() {
  if (ui.modal !== "prepare") return false;
  const activeId = g?.groupBattle?.activePartyId;
  if (activeId == null || activeId !== g.selected) return false;
  const prevArmy = g.selectedArmy;
  if (prevArmy != null) ui.returnArmyId = prevArmy;
  W.chooseParty(g, activeId);
  const parentArmy = W.armyOf(g, activeId);
  if (parentArmy) ui.openArmies.add(parentArmy.id);
  return prevArmy != null;
}
function restoreReturnArmyIfValid() {
  if (ui.returnArmyId == null) return false;
  const aid = ui.returnArmyId;
  ui.returnArmyId = null;
  const a = W.armyById(g, aid);
  if (!a || !a.members.includes(g.selected)) return false;
  W.chooseArmy(g, a.id);
  return true;
}
function modal(name) {
  ui.modal = name;
  drawDialog();
  scheduleCombat();
}
function syncHeroes(resetScroll = false) {
  const pane = screen.querySelector(".map-pane");
  if (!pane || ui.view !== "map") {
    render();
    return;
  }
  const existing = pane.querySelector(".heroes-backdrop");
  const scrollTop =
    !resetScroll && existing
      ? existing.querySelector(".heroes-body")?.scrollTop || 0
      : 0;
  if (ui.heroesOpen) {
    const tpl = document.createElement("template");
    tpl.innerHTML = heroesView(g, ui);
    const next = tpl.content.firstElementChild;
    if (existing) existing.replaceWith(next);
    else pane.append(next);
    const body = next.querySelector(".heroes-body");
    if (body) body.scrollTop = scrollTop;
  } else {
    existing?.remove();
  }
  screen
    .querySelector('[data-act="nav:map"]')
    ?.classList.toggle("on", ui.view === "map" && !ui.heroesOpen);
  screen
    .querySelector('[data-act="nav:heroes"]')
    ?.classList.toggle("on", !!ui.heroesOpen);
}
function navigation(view, top = true) {
  flash.classList.remove("shown");
  close();
  if (
    g?.battle &&
    view !== "home" &&
    g.battle.status !== "active" &&
    !animating
  ) {
    finishBattle();
    return;
  }
  if (g?.battle && view !== "home") view = "battle";
  if (
    view === "kingdoms" &&
    g &&
    !((g.epoch ?? 0) >= 1 || g.finished || (g.kingdoms?.length > 0))
  ) {
    view = "map";
  }
  if (view === "heroes") {
    ui.heroesOpen = true;
    ui.reserveOpen = !!W.crew(g).find(
      (h) => h.id === ui.heroId && h.groupId !== 1,
    );
    if (ui.view === "map" && screen.querySelector("#world-map")) {
      syncHeroes(true);
      return;
    }
    ui.view = "map";
    if (g && !ui.cell) {
      ui.cell = { x: W.party(g).x, y: W.party(g).y };
      centerOn(W.party(g), true);
    }
    render();
    if (top) window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  const wasHeroes = ui.heroesOpen;
  ui.heroesOpen = false;
  if (view === "map" && ui.view === "map" && ui.cell && screen.querySelector("#world-map")) {
    if (wasHeroes) syncHeroes();
    return;
  }
  if (view === "magic" && ui.view !== "magic") {
    ui.altarCity = ui.view === "town" ? ui.cityId : null;
    ui.altarAmount = null;
  }
  ui.view = view;
  if (view === "map" && g && !ui.cell) {
    ui.cell = { x: W.party(g).x, y: W.party(g).y };
    centerOn(W.party(g), true);
  }
  render();
  if (top) window.scrollTo({ top: 0, behavior: "instant" });
}
function currentMap(overlay = "") {
  return mapView(g, ui, overlay);
}
// Keep the active canvas and its gesture/animation state alive between turns.
function updateMap(key, resetHeroesScroll = false) {
  if (ui.view !== "map" || !screen.querySelector("#world-map")) {
    render();
    return;
  }
  const fragment = document.createElement("template");
  fragment.innerHTML = shell(g, ui, currentMap());
  const side = screen.querySelector(".map-side");
  const scroll = side.scrollTop;
  const nextSide = fragment.content.querySelector(".map-side");
  const keepCompanies = key === "ghostStep" || nextSide.querySelector(".ghost-orders");
  const companyScroll = keepCompanies && side.querySelector("#company-choice")?.scrollTop;
  side.replaceChildren(...nextSide.childNodes);
  if (companyScroll) {
    const companies = side.querySelector("#company-choice");
    if (companies) companies.scrollTop = companyScroll;
  }
  side.scrollTop = ["move", "build", "end"].includes(key) ? 0 : scroll;
  for (const selector of [".status-set", ".day-actions", ".map-tools"]) {
    const cur = screen.querySelector(selector);
    const next = fragment.content.querySelector(selector);
    if (cur && next) cur.replaceWith(next);
  }
  const curPill = screen.querySelector(".plane-peek-pill");
  const nextPill = fragment.content.querySelector(".plane-peek-pill");
  if (curPill && nextPill) curPill.replaceWith(nextPill);
  else if (curPill) curPill.remove();
  else if (nextPill) screen.querySelector(".map-pane")?.append(nextPill);
  if (ui.heroesOpen || screen.querySelector(".heroes-backdrop"))
    syncHeroes(resetHeroesScroll);
  placeWindows();
  refreshMap(key);
  syncTutorial(key || "");
  A.syncMusicMode(musicModeForState());
}
function musicModeForState() {
  if (ui.view !== "home" && g && !Tut.isTutorial(g) && W.ensureEpochState(g) === 3) {
    return "chaos";
  }
  return "main";
}
function syncAudioButtons() {
  const on = A.anyAudioOn();
  const lbl = on
    ? t("Отключить весь звук", "Mute all audio")
    : t("Включить звук", "Enable audio");
  for (const aBtn of screen.querySelectorAll('[data-act="toggleAudio"]')) {
    aBtn.classList.toggle("is-muted", !on);
    if (aBtn.hasAttribute("aria-pressed")) aBtn.setAttribute("aria-pressed", String(on));
    aBtn.title = lbl;
    if (aBtn.hasAttribute("aria-label")) aBtn.setAttribute("aria-label", lbl);
    const btnIc = aBtn.querySelector(".ic");
    if (btnIc) {
      const tmp = document.createElement("span");
      tmp.innerHTML = icon(on ? "sound" : "soundOff", aBtn.classList.contains("launch-music-btn") ? 16 : 20);
      if (tmp.firstElementChild) btnIc.replaceWith(tmp.firstElementChild);
    }
  }
}
let previousView = "";
function render() {
  if (animating) animating.abort();
  disposeMap();
  clearTimeout(combatTimer);
  document.title = "New Lager Near";
  A.syncMusicMode(musicModeForState());
  if (ui.view === "home") {
    const mainG = Tut.isTutorial(g) ? S.readSlot() || S.readSlot("previous") : g;
    const tutSave = S.readSlot("tutorial");
    screen.innerHTML = home(mainG, {
      firstLaunch: S.isFirstLaunch(),
      tutorialProgress: Tut.tutorialProgress(tutSave),
    });
    Tut.paintTutorialOverlay(tutLayer, null, ui, null, false);
  } else {
    if (!g) {
      ui.view = "home";
      render();
      return;
    }
    if (g.battle) {
      ui.view = "battle";
      ui.heroesOpen = false;
    } else if (ui.view === "battle") ui.view = "map";
    const bodyHtml =
      ui.view === "map"
        ? currentMap(ui.heroesOpen ? heroesView(g, ui) : "")
        : (
            {
              heroes: heroesView,
              town: townView,
              magic: magicView,
              kingdoms: kingdomsView,
              battle: battleView,
            }[ui.view] || mapView
          )(g, ui);
    screen.innerHTML = shell(g, ui, bodyHtml);
    if (ui.view === "magic" && ui.veilTab === "altar") {
      const list = screen.querySelector(".altar-towns");
      const selected = list?.querySelector('[aria-pressed="true"]');
      if (selected && selected.offsetTop + selected.offsetHeight > list.clientHeight) {
        list.scrollTop = selected.offsetTop - (list.clientHeight - selected.offsetHeight) / 2;
      }
    }
    if (ui.view === "map") {
      setInspect(ui.cell);
      mountMap(document.querySelector("#world-map"), g, {
        pick: pickCell,
        glint: D.glint,
        labelScale: D.labelScale,
        roads: () => ui.roads,
        border: () => ui.border,
        rich: () => ui.rich,
        plane: () => ui.peekPlane ?? null,
        consecrateCells: () => ui.consecrateCells,
        tutorialTile: () => Tut.tutorialTileTarget(g, ui),
        onDraw: () => scheduleTutPaint(),
      });
    } else if (ui.view === "kingdoms" && (ui.kingdomTab || "list") === "map") {
      const polCanvas = document.querySelector("#political-map");
      if (polCanvas) {
        let state = W.drawPoliticalMap(polCanvas, g, lang, ui.polCam || null);
        ui.polCam = state.cam;
        const redrawPol = () => {
          // Only the camera changes during the lifetime of this map canvas.
          state = W.drawPoliticalMap(polCanvas, g, lang, ui.polCam, state.layers);
          ui.polCam = state.cam;
        };
        polCanvas.addEventListener("political-zoom", redrawPol);
        let dragging = false, moved = false, sx0 = 0, sy0 = 0, cx0 = 0, cy0 = 0;
        polCanvas.onwheel = (ev) => {
          ev.preventDefault();
          if (!ui.polCam) return;
          const r = polCanvas.getBoundingClientRect();
          const mx = ev.clientX - r.left, my = ev.clientY - r.top;
          const factor = Math.exp(-Math.max(-180, Math.min(180, ev.deltaY)) * 0.0024);
          const nextScale = Math.max(2, Math.min(48, ui.polCam.scale * factor));
          const wx = ui.polCam.cx + (mx - state.cssW / 2) / ui.polCam.scale;
          const wy = ui.polCam.cy + (my - state.cssH / 2) / ui.polCam.scale;
          ui.polCam.scale = nextScale;
          ui.polCam.cx = wx - (mx - state.cssW / 2) / nextScale;
          ui.polCam.cy = wy - (my - state.cssH / 2) / nextScale;
          redrawPol();
        };
        polCanvas.onpointerdown = (ev) => {
          if (ev.button !== 0 || !ui.polCam) return;
          dragging = true; moved = false;
          sx0 = ev.clientX; sy0 = ev.clientY;
          cx0 = ui.polCam.cx; cy0 = ui.polCam.cy;
          polCanvas.setPointerCapture(ev.pointerId);
        };
        polCanvas.onpointermove = (ev) => {
          if (!dragging || !ui.polCam) return;
          const dx = ev.clientX - sx0, dy = ev.clientY - sy0;
          if (Math.hypot(dx, dy) > 4) moved = true;
          if (moved) {
            ui.polCam.cx = cx0 - dx / ui.polCam.scale;
            ui.polCam.cy = cy0 - dy / ui.polCam.scale;
            redrawPol();
          }
        };
        polCanvas.onpointerup = (ev) => {
          if (!dragging) return;
          dragging = false;
          if (moved) return;
          const r = polCanvas.getBoundingClientRect();
          const mx = ev.clientX - r.left, my = ev.clientY - r.top;
          const hit = state.hotspots?.find(
            (h) =>
              Math.abs(mx - h.x) <= h.w / 2 + 6 &&
              Math.abs(my - h.y) <= h.h / 2 + 6,
          );
          if (hit?.city) {
            showSurface(hit.city);
            return;
          }
          if (state.mapPx > 0) {
            const gx = Math.floor(((mx - state.ox) / state.mapPx) * state.N) + 1;
            const gy = Math.floor(((my - state.oy) / state.mapPx) * state.N) + 1;
            if (W.valid(gx, gy, g) && g.seen[W.idx(gx, gy, g)]) {
              showSurface({ x: gx, y: gy });
            }
          }
        };
      }
    }
  }
  placeWindows();
  if (previousView !== ui.view) enterView(screen, ui.view);
  previousView = ui.view;
  if (ui.modal) drawDialog();
  syncTutorial();
  scheduleCombat();
  if (scrollTarget) {
    document
      .querySelector(scrollTarget)
      ?.scrollIntoView({ block: "start", behavior: "smooth" });
    scrollTarget = "";
  }
}
function showSurface(p) {
  const onMap = ui.view === "map";
  ui.peekPlane = W.isShadow(W.party(g)) ? 0 : null;
  setCell(p, true);
  navigation("map");
  if (onMap) updateMap();
}
function setCell(p, center = false) {
  ui.border = null;
  ui.cell = { x: p.x, y: p.y };
  setInspect(ui.cell);
  if (center) centerOn(p);
}
function selectParty(id) {
  const p = g.parties.find((q) => q.id === Number(id));
  if (!p || g.battle) return;
  const side = screen.querySelector(".map-side")?.scrollTop || 0;
  const top = screen.querySelector("#company-choice")?.scrollTop || 0;
  ui.returnArmyId = null;
  W.chooseParty(g, p.id);
  const parentArmy = W.armyOf(g, p.id);
  if (parentArmy) ui.openArmies.add(parentArmy.id);
  ui.heroId = null;
  ui.cityId = null;
  ui.buildMenu = false;
  ui.peekPlane = null;
  setCell(p, true);
  persist();
  if (ui.view === "map" && screen.querySelector("#world-map")) {
    updateMap(null, true);
  } else {
    render();
  }
  if (screen.querySelector(".map-side"))
    screen.querySelector(".map-side").scrollTop = side;
  if (screen.querySelector("#company-choice"))
    screen.querySelector("#company-choice").scrollTop = top;
}
function selectArmy(id) {
  const a = W.armyById(g, id);
  const lead = a && W.armyParties(g, a)[0];
  if (!a || !lead || g.battle) return;
  const side = screen.querySelector(".map-side")?.scrollTop || 0;
  const top = screen.querySelector("#company-choice")?.scrollTop || 0;
  ui.returnArmyId = null;
  W.chooseArmy(g, a.id);
  ui.heroId = null;
  ui.cityId = null;
  ui.buildMenu = false;
  ui.peekPlane = null;
  setCell(lead, true);
  persist();
  if (ui.view === "map" && screen.querySelector("#world-map")) {
    updateMap(null, true);
  } else {
    render();
  }
  if (screen.querySelector(".map-side"))
    screen.querySelector(".map-side").scrollTop = side;
  if (screen.querySelector("#company-choice"))
    screen.querySelector("#company-choice").scrollTop = top;
}
function pickCell(c, inspect) {
  const active = W.activeArmy(g),
    p = active ? W.armyParties(g, active)[0] : W.party(g),
    actualShadow = W.isShadow(p),
    shadow =
      ui.peekPlane === 0 || ui.peekPlane === 1
        ? ui.peekPlane === 1
        : actualShadow,
    peeking = shadow !== actualShadow;
  const ghost = !shadow && g.ghosts?.find((u) => W.distance(u, c) === 0);
  if (!shadow && !g.seen[W.idx(c.x, c.y, g)]) {
    setCell(c);
    updateMap();
    return;
  }
  if (
    (ghost || W.enemyAt(g, { x: c.x, y: c.y, plane: shadow ? 1 : 0 })) &&
    (ui.pane || ui.full)
  ) {
    ui.pane = null;
    ui.full = false;
  }
  if (!inspect) {
    const other = g.parties.find(
      (q) =>
        q.id !== p.id &&
        (!active || !active.members.includes(q.id)) &&
        (q.plane ? 1 : 0) === (shadow ? 1 : 0) &&
        W.distance(q, c) === 0,
    );
    if (other || ghost) {
      if (!peeking && W.distance(p, c) === 1) {
        ui.cross = { x: c.x, y: c.y };
        modal("cross");
        return;
      }
      if (other) {
        const otherArmy = W.armyOf(g, other.id);
        if (otherArmy) selectArmy(otherArmy.id);
        else selectParty(other.id);
        return;
      }
      setCell(c);
      updateMap();
      return;
    }
    if (!peeking && W.distance(p, c) === 1) {
      walk(c);
      return;
    }
  }
  setCell(c);
  updateMap();
  if (W.siteAt(g,c)?.type==="city") {
    const side=screen.querySelector(".map-side");
    const card=side?.querySelector(".tile-card");
    if (card) side.scrollTop += card.getBoundingClientRect().top-side.getBoundingClientRect().top-12;
  }
}
function walk(c) {
  flash.classList.remove("shown");
  const r = W.move(g, c.x, c.y);
  if (r.ok) {
    A.playSfx(r.assault ? "hit" : "step");
    ui.buildMenu = false;
    if (r.assault) {
      setCell(r.fell ? W.party(g) : c);
    } else {
      setCell(W.party(g));
    }
    if (Tut.isTutorial(g)) Tut.syncTutorialWorld(g, ui, "move");
    persist();
  } else {
    A.playSfx("error");
    setCell(c);
  }
  if (r[lang]) msg(r[lang]);
  updateMap(r.ok ? (r.assault ? "assault" : "move") : null);
}
function showResult(r) {
  if (!r) return false;
  if (r[lang]) msg(r[lang]);
  else if (!r.ok && r.reason) msg(H.label(r.reason, lang));
  else if (!r.ok && r.error) msg(B.combatRuleText(r.error, lang));
  return r.ok;
}
function act(key, confirmed = false) {
  if (!g) return;
  const tutBlock = Tut.blockActionReason(g, key);
  if (tutBlock) {
    A.playSfx("error");
    msg(tutBlock);
    return;
  }
  const err = W.can(g, key);
  if (err) {
    A.playSfx("error");
    msg(W.refusal(err)[lang]);
    if (err === "lockDay") {
      const p = W.blockedParty(g);
      selectParty(p.id);
      navigation("map");
    }
    return;
  }
  if (!confirmed && (key === "build" || key === "tower")) {
    const p = W.party(g), rich = g.rich[W.idx(p.x,p.y,g)];
    if (key === "tower" ? rich >= 8 : landWarning.enabled && rich < landWarning.threshold) {
      ui.pendingBuild = { key, rich, party: p.id, x:p.x, y:p.y };
      modal("confirmLand");
      return;
    }
  }
  if (key === "family" || key === "forge") {
    if (key === "family") startFamily(g, ui);
    if (key === "forge") {
      openForge(g, ui);
      if (Tut.isTutorial(g) && Tut.currentStep(g)?.id === "ch4_smithy") {
        const warrior = W.crew(g).find((h) => h.weapon?.equipmentClass === 1);
        if (warrior && ui.inventory) ui.inventory.hero = warrior.id;
      }
    }
    modal(key);
    return;
  }
  if (key === "consecrate" && !confirmed) {
    ui.consecrateCells = W.consecratePreview(g).dirtyCells;
    redrawMap();
    modal("confirmConsecrate");
    return;
  }
  if (key === "offer" && !confirmed && ui.view === "map") {
    modal("confirmOffer");
    return;
  }
  if (key === "exit" && !confirmed && W.siteAt(g)?.type === "exit") {
    modal("leaveWorld");
    return;
  }
  if (key === "end" && !Tut.isTutorial(g) && !S.writeSlot(g, "previous"))
    msg(
      t(
        "Не удалось записать копию предыдущего дня. Рекомендуется сохранить поход в файл.",
        "Could not save the previous-day checkpoint. Consider saving your expedition to a file.",
      ),
    );
  const previousStage = g.stage,
    prevWorld = g.jumps,
    delivered = key === "deliver" ? W.RES.filter((k) => W.party(g).res[k]) : [];
  const r = W.act(g, key);
  if (!showResult(r)) {
    A.playSfx("error");
    return;
  }
  if (key === "end") A.playSfx("day");
  else if (key === "gather") A.playSfx("gather");
  else if (key === "deliver") A.playSfx("deliver");
  else if (["build", "restoreRuins", "tower", "upgradeTower", "pave"].includes(key)) A.playSfx("build");
  else if (["scry", "seal", "offer", "rift", "enterVeil", "leaveVeil", "closeTear", "consecrate", "exit"].includes(key) || r.jump || r.collapsed || r.planeSwitch) A.playSfx("veil");
  if (key === "build" || key === "restoreRuins") ui.cityId = W.siteAt(g)?.id;
  if (["build", "restoreRuins", "tower", "upgradeTower", "pave", "end"].includes(key)) ui.buildMenu = false;
  if (r.jump || r.collapsed) {
    disposeMap();
    setCell(W.party(g), true);
    ui.cityId = null;
    ui.view = "map";
  }
  if (r.jump || r.collapsed) {
    delete g.lastDelivery;
    g.tutorial = 0;
    delete g.dawn;
  } else {
    if (key === "deliver")
      g.lastDelivery = { city: W.siteAt(g).id, keys: r.deliveredKeys || delivered };
    if (key === "end" && g.dawn) msg(J.dayHeadline(g));
    if (key === "build" || key === "deliver" || key === "end" || r.planeSwitch) {
      if (r.planeSwitch) ui.peekPlane = null;
      setCell(W.party(g), !!r.planeSwitch);
    }
  }
  if (r.firstMagicUnlock || (r.banked > 0 && !g.magicHintShown)) {
    g.magicHintShown = true;
    msg(
      t(
        "Вам доступна новая магия в закладке Пелены!",
        "New magic is now available in the Veil tab!",
      ),
    );
  }
  if (r.firstPathChoice) g.pathChoiceSeen = true;
  if (Tut.isTutorial(g)) Tut.syncTutorialWorld(g, ui, key);
  persist(key === "end" || !!r.jump || !!r.collapsed);
  if (r.jump || r.collapsed || ui.view === "magic") render();
  else updateMap(key);
  worldFeedback(screen, key, r.jump);
  if (g.pendingEpochEvent) {
    ui.epochEvent = g.pendingEpochEvent;
    delete g.pendingEpochEvent;
    modal("epochEvent");
  } else if (g.finished && key === "rift") modal("win");
  else if (r.jump) modal("arrival");
  else if (r.firstPathChoice) modal("pathChoice");
  else if (r.firstRedirect) modal("redirectTip");
  else if (W.captured(g)) modal("loss");
}
function applySlot(n) {
  ui.reserveOpen = !!document.querySelector(".reserve-list[open]");

  const h = chosenHero(g, ui),
    old = h.groupId === 1 ? h.partyPosition : 0;
  if (W.isTournamentLockedParty(g, h.partyId) && (n === 0 || old === 0)) {
    msg(W.refusal("tournamentLock")[lang]);
    if (ui.view === "map" && !ui.modal && screen.querySelector("#world-map"))
      updateMap();
    else render();
    return;
  }
  const existing = W.crew(g).find(
    (q) => q !== h && q.groupId === 1 && q.partyPosition === n,
  );
  if (existing) {
    existing.partyPosition = old;
    existing.groupId = old ? 1 : 0;
  }
  h.partyPosition = n;
  h.groupId = n ? 1 : 0;
  B.assignFormation(g.heroes, g.selected);
  persist();
  if (ui.view === "map" && !ui.modal && screen.querySelector("#world-map")) {
    updateMap();
    return;
  }
  render();
}
function updatePace() {
  const next = document.createElement("template");
  next.innerHTML = battleView(g, ui);
  const pace = next.content.querySelector(".pace");
  if (pace) screen.querySelector(".pace")?.replaceWith(pace);
}
function scheduleCombat() {
  clearTimeout(combatTimer);
  const b = g?.battle;
  if (
    !b ||
    animating ||
    ui.modal ||
    ui.view !== "battle" ||
    (document.hidden && pauseHidden)
  )
    return;
  if (b.status !== "active") {
    finishBattle();
    return;
  }
  if (ui.rates) return;
  if (Tut.isBattlePaused(g)) return;
  if (b.tournament) {
    if (ui.tourPaused || ui.tourForceConfirm) return;
    const wait = nextTurnAt
      ? Math.max(90, nextTurnAt - performance.now())
      : B.combatTiming.auto / ui.speed;
    combatTimer = setTimeout(() => {
      if (
        g?.battle === b &&
        !ui.modal &&
        !animating &&
        !ui.tourPaused &&
        !ui.tourForceConfirm &&
        !(document.hidden && pauseHidden)
      )
        doCombat("auto");
    }, wait);
    return;
  }
  const enemy = B.currentUnit(b)?.groupId === 666;
  if (!enemy && !ui.auto) return;
  const wait = nextTurnAt
    ? Math.max(90, nextTurnAt - performance.now())
    : (enemy ? B.combatTiming.enemy : B.combatTiming.auto) / ui.speed;
  combatTimer = setTimeout(() => {
    if (
      g?.battle === b &&
      !ui.modal &&
      !animating &&
      !(document.hidden && pauseHidden)
    )
      doCombat("auto");
  }, wait);
}
async function doCombat(a, id) {
  const battle = g?.battle;
  if (!battle || animating || battle.status !== "active") return;
  clearTimeout(combatTimer);
  ui.rates = false;
  const sequence = battle.sequence,
    cards = layout(".combatant");
  const before = new Map(battle.units.map((q) => [q.id, q.currentHp]));
  const actorBefore = B.currentUnit(battle);
  const r = B.takeAction(battle, a, id, () => W.random(g));
  if (!showResult(r)) {
    scheduleCombat();
    return;
  }
  persist();
  const control = (animating = new AbortController());
  nextTurnAt =
    performance.now() +
    (B.currentUnit(battle)?.groupId === 666
      ? B.combatTiming.enemy
      : B.combatTiming.auto) /
      ui.speed;
  const field = screen.querySelector(".arena");
  field.inert = true;
  screen
    .querySelectorAll('[data-act^="combat:"]')
    .forEach((el) => (el.disabled = true));
  try {
    if (!document.hidden)
      await playCombat(
        battle,
        sequence,
        before,
        cards,
        ui.speed,
        control.signal,
      );
  } finally {
    if (animating === control) animating = null;
    if (g?.battle === battle && ui.view === "battle") {
      if (battle.status !== "active" && !ui.modal) finishBattle();
      else render();
    }
  }
}
function finishBattle() {
  const b = g.battle;
  if (!b || b.status === "active") return;
  nextTurnAt = 0;
  if (b.tournament) {
    const settled = W.settleTournamentBattle(g, b);
    if (!showResult(settled)) return;
    ui.result = settled.report;
    ui.reopenTournament = true;
    ui.tourPaused = false;
    ui.tourForceConfirm = false;
    ui.auto = false;
    ui.view = "map";
    A.playSfx("victory");
    persist(true);
    render();
    modal("result");
    return;
  }
  const prior = g.heroes
    .filter((h) => b.units.some((q) => q.id === h.id && q.groupId === 1))
    .map((h) => ({
      id: h.id,
      level: h.level,
      hp: T.healthPair(g, h)[0],
      xp: h.currentExp,
      limit: H.xpForLevel(h),
    }));
  const r = B.applyBattleResult(b, g.heroes, {
    portalStage: g.stage,
    rng: () => W.random(g),
  });
  if (!showResult(r)) return;
  const p = g.parties.find((q) => q.id === b.partyId) || W.party(g),
    e = W.battleTarget(g, p, b.enemyPartyId, b.enemyArmy);
  p.acted = true;
  p.move -= r.hours;
  p.fatigue += r.fatigue;
  const bloodObtained = !b.enemyArmy && g.stage === 1 && r.status === "victory";
  r.bloodObtained = bloodObtained;
  if (bloodObtained) p.blood = 1;
  g.gold += r.gold;
  if (e && b.enemyArmy && r.status === "defeat") e.victories = (e.victories || 0) + 1;
  const gr = b.groupSlice
    ? W.resolveGroupBattleStep(g, b, p, e, r)
    : { handled: false };
  if (gr.handled) {
    ui.reopenGroup = !!gr.reopen;
    if (gr.finished === "victory" && gr.finalSouls > 0) r.souls = gr.finalSouls;
    else r.souls = 0;
  } else if (e) {
    if (r.enemyRemaining === null) {
      r.bounty = W.playerVictory(g, e);
      if (b.enemyArmy) {
        if (r.souls > 0) { g.souls = (g.souls || 0) + r.souls; g.altarUnlocked = true; }
        W.seedVeilFromMonsterHuman(g, p.id, b.monsterLevel);
        g.armies = (g.armies || []).filter((q) => q !== e);
      }
    } else {
      e.level = r.enemyRemaining;
      W.postPrisonGuard(g, e);
    }
  }
  const won = r.status === "victory";
  A.playSfx(won ? "victory" : "defeat");
  if (!won && W.isSouls(g, p)) {
    const lostEss = W.wipeShadowLoot(g, p);
    W.note(
      g,
      W.partyName(p, "ru") +
        " обратился в Души!" +
        (lostEss > 0 ? " Утрачено Тёмной Эссенции: " + lostEss + "." : "") +
        " Монстры Изнанки не задерживают отряд — найдите Разрыв, чтобы вернуться в мир и восстановить героев.",
      W.partyName(p, "en") +
        " became Souls!" +
        (lostEss > 0 ? " Lost Dark Essence: " + lostEss + "." : "") +
        " Shadow monsters cannot pin them — find a Tear to return to the surface and heal.",
      "veil",
    );
  }
  W.note(
    g,
    W.partyName(p,"ru")+" · Сила врага "+b.monsterLevel+" · "+(won ? "Победа" : "Поражение") +
      ". Золото " +
      r.gold +
      ", опыт выжившим " +
      r.experience +
      (r.bloodObtained ? ", добыта кровь монстров" : "") +
      ".",
    W.partyName(p,"en")+" · Enemy strength "+b.monsterLevel+" · "+(won ? "Victory" : "Defeat") +
      ". Gold " +
      r.gold +
      ", survivor XP " +
      r.experience +
      (r.bloodObtained ? ", monster blood obtained" : "") +
      ".", "battle",
  );
  r.fighters = prior;
  ui.result = r;
  g.battle = null;
  W.pruneArmies(g);
  ui.auto = false;
  ui.view = "map";
  setCell(p, true);
  if (Tut.isTutorial(g)) Tut.syncTutorialWorld(g, ui, "battle");
  persist(true);
  render();
  modal("result");
}
function drawDialog() {
  let title = "",
    body = "",
    wide = false;
  const m = ui.modal,
    p = g && W.party(g),
    h = g && chosenHero(g, ui);
  if (!m) {
    close();
    return;
  }
  switch (m) {
    case "dawn":
      wide = true;
      title =
        t("Итоги к утру дня ", "Dawn of day ") +
        (W.ensureEpochState(g) === 3
          ? g.day + " (" + W.worldDayTotal(g) + ")"
          : g.day);
      body = J.report(g, true);
      break;
    case "guide":
      title = t("Полевой справочник", "Field guide");
      body = guide(ui.guide);
      wide = true;
      break;
    case "settings": {
      const tab = ui.settingsTab === "type" ? "type" : "main";
      title = t("Настройки", "Settings");
      body = '<div class="tabs">' +
        btn("settingsTab:main", t("Общие", "General"), "", "tab " + (tab === "main" ? "selected" : "")) +
        btn("settingsTab:type", t("Размер текста", "Text sizes"), "", "tab " + (tab === "type" ? "selected" : "")) +
        '</div>' +
        (tab === "type"
          ? D.displayControls(true)
          : A.audioControls() +
            D.displayControls() +
            `<div class="land-warning"><label class="pause-option"><input type="checkbox" data-change="warnLand" ${landWarning.enabled ? "checked" : ""}>
            ${t("Предупреждать при основании поселения, если ресурс ниже", "Warn before founding a town when yield is below")}
            <output>${(landWarning.threshold / 5).toFixed(1)}</output></label>
            <input type="range" aria-label="${t("Порог ресурса","Yield threshold")}" data-land-threshold min="0.2" max="2" step="0.2" value="${landWarning.threshold / 5}" ${landWarning.enabled ? "" : "disabled"}></div>` +
            '<label class="pause-option"><input type="checkbox" data-change="pauseHidden" ' +
            (pauseHidden ? "checked" : "") +
            ">" +
            t("Пауза при сворачивании окна", "Pause when minimized") +
            "</label><p>" +
            t(
              "Также действует при переключении вкладок. Меню игры всегда приостанавливает бой.",
              "Also applies when switching tabs. Opening the game menu always pauses combat.",
            ) +
            "</p>" +
            saveControls()) +
        btn("settingsDone", t("Готово", "Done"), "check", "primary");
      break;
    }
    case "confirmLand": {
      title = t("Место строительства", "Building site") + " · ×" + (ui.pendingBuild.rich / 5).toFixed(1);
      body = "<p>" + (ui.pendingBuild.key === "tower" ?
        t("Форпост расположен на выгодном месте. Продолжить стройку?", "This outpost occupies a productive tile. Continue building?") :
        t("На этой клетке мало ресурсов. Основать поселение?", "This tile has a low yield. Found a settlement here?")) +
        '</p><div class="dialog-actions">' + btn("confirmBuild",t("Продолжить", "Continue"),"hammer","primary") +
        btn("close",t("Отмена", "Cancel")) + "</div>";
      break;
    }
    case "passiveRank":
      title = t("Рейтинг обучения", "Training ranking");
      wide = true;
      body = trainingRanking(g, ui) + (ui.rankFamily ? btn("returnFamily", t("Вернуться к семье", "Back to family"), "undo") : "");
      break;
    case "warList":
      title = t("Войны экспедиции", "Expedition wars");
      body = warTable(g);
      break;
    case "bribeList":
      wide = true;
      title = t("Дары королевствам", "Gifts to kingdoms");
      body = bribeListDialog(g, ui);
      break;
    case "cityDefense": {
      const cid = ui.defenseCityId;
      const c = (g.sites || []).find((s) => s.type === "city" && s.id === cid);
      if (!c) {
        close();
        return;
      }
      title = t("Оборона · ", "Defence · ") + W.siteName(c, lang);
      body = cityDefenseDialog(g, c.id);
      break;
    }
    case "governors": {
      const cid = ui.governorCityId;
      const c = W.cities(g).find((s) => s.id === cid);
      if (!c) {
        close();
        return;
      }
      wide = true;
      title = t("Управленцы · ", "Governors · ") + W.siteName(c, lang);
      body = governorsDialog(g, c.id);
      break;
    }
    case "confirmAssignGovernor": {
      const req = ui.pendingGovernor;
      const c = req && W.cities(g).find((s) => s.id === req.cityId);
      const h = req && g.heroes.find((x) => x.id === req.heroId);
      if (!c || !h) {
        close();
        return;
      }
      title = t("Назначить управленцем?", "Assign as governor?");
      body = confirmAssignGovernorDialog(g, c.id, h.id);
      break;
    }
    case "confirmImport": {
      const save = pendingSave.current;
      title = t("Загрузить поход?", "Load expedition?");
      body = labelLine(t("Мир","World"),W.worldNumber(save)) + labelLine(t("День","Day"),save.day) +
        labelLine(t("Герои","Heroes"),save.heroes.length) +
        (g ? "<p>"+t("Файл заменит текущий поход и копию предыдущего дня.", "This replaces your expedition and previous-day checkpoint.")+"</p>" : "") +
        '<div class="file-actions">'+btn("installSave",t("Загрузить","Load"),"check","primary")+
        btn(importOrigin,t("Отмена","Cancel"),"","soft")+"</div>";
      break;
    }
    case "loss":
      title = t("Поход окончен","Expedition lost");
      body = T.rescue(g);
      break;
    case "debt":
      title = t("Долг времени","Time debt");
      body = ui.debt + btn("close",t("Понятно","Got it"),"check","primary");
      break;
    case "redirectTip":
      title = t("Перенаправление ресурсов", "Supply redirection");
      body =
        "<p>" +
        t(
          "Рекомендуется включать этот режим точечно — чтобы быстро вытянуть один приоритетный город, а затем отключать. Пока перенаправление активно, остальные поселения не улучшаются и не получают еду по сети логистики.",
          "Use this mode selectively to boost one priority town, then turn it off. While redirection is active, other settlements stop upgrading and receive no food via logistics.",
        ) +
        "</p>" +
        btn("close", t("Понятно", "Got it"), "check", "primary");
      break;
    case "arrival": {
      const wNum = W.worldNumber(g);
      title = (g.day > 0 ? t("Возвращение в Мир ", "Returned to World ") : t("Новый мир · ", "New world · ")) + wNum;
      const counts = W.RES.map((_,i)=>g.terrain.filter(v=>v===i).length);
      const leading = counts.indexOf(Math.max(...counts));
      const worldType = [
        t("Равнинный мир","Plains world"), t("Холмистый мир","Hill world"),
        t("Лесной мир","Forest world"), t("Болотный мир","Marsh world"),
        t("Горный мир","Mountain world"),t("Озёрный мир","Lake world"),
      ][leading];
      const category = [t("Маленький","Small"), t("Компактный","Compact"), t("Средний","Medium"),
        t("Большой","Large"), t("Огромный","Vast"), t("Гигантский","Gigantic")]
        [[65,80,100,120,135,150].findIndex(n => g.size<=n)];
      body = '<div class="chapter-art" style="background-image:url(assets/terrain-'+leading+'.webp)"><b>' +
        worldType + " · " + Math.round(counts[leading]*100/g.terrain.length) + '%</b></div>' +
        labelLine(t("Размер карты","Map size"), category+" · "+g.size+" × "+g.size) +
        labelLine(t("День мира","World day"), g.day) +
        (ui.lastJump
          ? (() => {
              const lc = ui.lastJump.landingCounts;
              const desc = lc
                ? [
                    lc.gate ? t("у Врат: ", "at Waygate: ") + lc.gate : "",
                    lc.city ? t("в крупных городах: ", "in large towns: ") + lc.city : "",
                    lc.scatter ? t("на суше: ", "scattered: ") + lc.scatter : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")
                : ui.lastJump.landing === "gate"
                  ? t("Вместе у Врат исхода", "Together at the Waygate")
                  : ui.lastJump.landing === "city"
                    ? t("В крупных городах", "In large towns")
                    : t("Случайно по карте", "Scattered randomly");
              return desc ? labelLine(t("Высадка", "Arrival"), desc) : "";
            })()
          : "") +
        (g.biomeRegion == null
          ? labelLine(t("Основа мира","Base terrain"),terrainName(g.biome ?? 0))
          : labelLine(t("Особая область","Special region"), terrainName(g.biome) + " · " +
            t(["северо-запад","север","северо-восток","запад","центр","восток","юго-запад","юг","юго-восток"],
              ["northwest","north","northeast","west","center","east","southwest","south","southeast"])[g.biomeRegion])) +
        "<p>"+(g.day > 0
          ? t("Мир снят с паузы в том же состоянии, в котором вы его оставили. Прошлый мир заморожен до возвращения.", "This world resumed from pause exactly as you left it. Your previous world is frozen until you return.")
          : t("День 0. Предыдущий мир поставлен на паузу.", "Day 0. Your previous world is paused."))+
        "</p>" +
        btn("close",t("К карте","View map"),"map","primary");
      break;
    }
    case "tutChapters":
      title = t("Главы туториала", "Tutorial chapters");
      body = Tut.tutorialChaptersDialog(g);
      break;
    case "pause": {
      if (Tut.isTutorial(g)) {
        const prog = Tut.tutorialProgress(g);
        title = t("Меню туториала", "Tutorial menu");
        body =
          '<div class="pause-info">' +
          icon("book") +
          t("Глава ", "Chapter ") +
          ((prog?.chapter ?? 0) + 1) +
          "/" +
          (prog?.chapters ?? 4) +
          " · " +
          t("День ", "Day ") +
          g.day +
          langs() +
          '</div><div class="menu-list">' +
          btn("close", t("Вернуться в обучение", "Return to tutorial"), "play", "primary") +
          btn("tut:chapters", t("Выбор главы", "Choose chapter"), "book", "soft") +
          btn("tut:restartChapter", t("Повторить текущую главу", "Restart current chapter"), "undo", "soft") +
          btn("tut:finishStart", t("Начать настоящую игру", "Start real game"), "swords", "soft") +
          btn("guide", t("Полевой справочник", "Field guide"), "book", "soft") +
          btn("settings", t("Настройки", "Settings"), "gear", "soft") +
          btn("tut:exitHome", t("Главный экран", "Title screen"), "compass", "soft") +
          btn("tut:resetAll", t("Сбросить туториал", "Reset tutorial"), "undo", "danger") +
          "</div>";
        break;
      }
      title = t("Меню экспедиции", "Expedition menu");
      const prev = S.readSlot("previous");
      body =
        '<div class="pause-info">' +
        icon("sun") +
        t("День ", "Day ") +
        g.day +
        " · " +
        t("Мир ", "World ") +
        W.worldNumber(g) +
        langs() +
        '</div><div class="menu-list">' +
        btn(
          "close",
          t("Вернуться в игру", "Return to game"),
          "play",
          "primary",
        ) +
        btn("exportSave", t("Сохранить в файл", "Save to file"), "book", "soft") +
        btn("importSave", t("Загрузить из файла", "Load from file"), "undo", "soft") +
        btn(
          "rewind",
          t("Загрузить прошлый день", "Load previous day") +
            (prev ? " · " + t("дн. ", "day ") + prev.day : ""),
          "undo",
          "soft",
          !prev ? "disabled" : "",
        ) +
        btn("settings", t("Настройки", "Settings"), "gear", "soft") +
        btn("home", t("Главный экран", "Title screen"), "compass", "soft") +
        btn("guide", t("Полевой справочник", "Field guide"), "book", "soft") +
        btn("reset", t("Сбросить игру", "Reset game"), "undo", "danger") +
        '<input id="save-file" type="file" accept=".json,application/json" hidden>' +
        "</div>" +
        (importNote ? '<p class="reason" role="alert">' + esc(importNote) + "</p>" : "");
      break;
    }
    case "tabConflict":
      title = t("Сохранение изменено в другой вкладке", "Save updated in another tab");
      body =
        "<p>" +
        t(
          "Экспедиция была продолжена в другой вкладке браузера. Автосохранение в этой вкладке остановлено, чтобы не перезаписать ваш прогресс.",
          "This expedition was updated in another browser tab. Saving in this tab has been paused so your newer progress is not overwritten.",
        ) +
        '</p><div class="dialog-actions confirm-actions">' +
        btn("reloadPage", t("Обновить вкладку", "Reload tab"), "undo", "primary") +
        btn("close", t("Закрыть", "Close"), "", "soft") +
        "</div>";
      break;
    case "reset":
      title = t("Начать заново?", "Start over?");
      body =
        "<p>" +
        t(
          "Текущий поход и копия предыдущего дня будут удалены из этого браузера (сохранение туториала останется). Вы вернётесь к началу новой экспедиции.",
          "Your expedition and previous-day checkpoint will be removed from this browser (your tutorial save is preserved). You will return to start a new expedition.",
        ) +
        '</p><div class="dialog-actions confirm-actions">' +
        btn("doReset", t("Сбросить игру", "Reset game"), "undo", "danger") +
        btn("close", t("Отмена", "Cancel"), "", "soft") +
        "</div>";
      break;
    case "rewind": {
      const prev = S.readSlot("previous");
      if (!prev) {
        title = t("Загрузить прошлый день", "Load previous day");
        body =
          "<p>" +
          t(
            "Копия предыдущего дня недоступна. Она создаётся перед каждым завершением дня.",
            "No previous-day checkpoint is available. One is saved right before each day ends.",
          ) +
          "</p>" +
          btn("close", t("Закрыть", "Close"), "", "soft");
      } else {
        title =
          t("Вернуться к дню ", "Return to day ") + prev.day + "?";
        body =
          "<p>" +
          t(
            "Действия после этой точки сохранения будут отменены (Мир #" +
              W.worldNumber(prev) +
              "). Сохранение туториала не затрагивается.",
            "Actions after this checkpoint will be undone (World #" +
              W.worldNumber(prev) +
              "). Your tutorial save is not affected.",
          ) +
          '</p><div class="dialog-actions confirm-actions">' +
          btn(
            "doRewind",
            t("Загрузить день", "Load checkpoint"),
            "undo",
            "primary",
          ) +
          btn("close", t("Отмена", "Cancel"), "", "soft") +
          "</div>";
      }
      break;
    }
    case "exitFound":
      title = t("Обнаружены Врата исхода", "Waygate discovered");
      body =
        "<p>" +
        t(
          "Вы нашли древние Врата исхода — переход в другой мир.",
          "You have discovered an ancient Waygate — a passage into another world.",
        ) +
        "</p><p>" +
        t(
          "Если завести отряд на клетку Врат и активировать их, все ваши отряды, герои (включая пленных) и предметы в Хранилище перенесутся в новый мир с другим рельефом и ресурсами. Поселения, дороги, открытая карта и прогресс порталов останутся в текущем мире.",
          "Stepping onto the Waygate and activating it carries all your companies, heroes (including captives), and Vault items into a new world with different terrain and resources. Settlements, roads, explored map, and rift progress stay behind.",
        ) +
        "</p><p>" +
        t(
          "Используйте Врата, если мир оказался бедным на нужные биомы или вы хотите начать новую главу с уже закалёнными героями. Позже найти их можно также на экране «Пелена».",
          "Use the Waygate if this world lacks needed biomes or you want to begin a new chapter with veteran heroes. You can also locate it anytime from the Veil screen.",
        ) +
        "</p>" +
        btn("close", t("Понятно", "Got it"), "check", "primary");
      break;
    case "leaveWorld":
    case "cityWaygate": {
      const viaCity = m === "cityWaygate";
      const jumpAct = viaCity ? "doCityJump:" : "doJump:";
      const info = W.worldChoices(g);
      wide = info.worlds.length > 1;
      title = viaCity
        ? t("Врата из города · Выбор мира", "City Waygate · Choose a world")
        : t("Врата исхода · Выбор мира", "Waygate · Choose a world");
      const epochLabel = (ep) =>
        [
          t("Эпоха Пелены", "Age of the Veil"),
          t("Эпоха Королевств", "Age of Kingdoms"),
          t("Эпоха Империи", "Age of Empire"),
          t("Эпоха Хаоса", "Age of Chaos"),
        ][ep] || t("Эпоха Пелены", "Age of the Veil");
      const rows = info.worlds
        .map((w) => {
          const dayText =
            w.destroyed
              ? t("Разрушен", "Destroyed")
              : w.epoch === 3 && w.chaosTotalDay != null
                ? t("День ", "Day ") + w.day + " (" + w.chaosTotalDay + ")"
                : t("День ", "Day ") + w.day;
          const status = w.destroyed
            ? t("Мир погиб в Хаосе · переход закрыт", "Consumed by Chaos · unreachable")
            : epochLabel(w.epoch) +
              (w.epoch === 0
                ? " (" + w.closed + "/3)"
                : " · " + t("Пелена ", "Veil ") + w.veil.toLocaleString(lang));
          return (
            '<div class="wg-row' +
            (w.current ? " is-current" : "") +
            (w.destroyed ? " is-destroyed" : "") +
            '"><div><b>' +
            t("Мир #", "World #") +
            w.number +
            " · " +
            dayText +
            "</b><small>" +
            status +
            (w.destroyed
              ? ""
              : " · " +
                t("Города: ", "Towns: ") +
                w.cities +
                " · " +
                t("Враги: ", "Foes: ") +
                w.monsters) +
            "</small></div>" +
            (w.destroyed
              ? '<span class="wg-tag destroyed">' + t("Разрушен", "Destroyed") + "</span>"
              : w.current
                ? '<span class="wg-tag">' + t("Текущий мир", "Current") + "</span>"
                : '<div class="wg-actions">' +
                  btn(jumpAct + w.index, t("Перейти", "Travel"), "portal", "primary") +
                  "</div>") +
            "</div>"
          );
        })
        .join("");
      const govNotice = waygateGovernorNotice(g);
      body =
        "<p>" +
        (viaCity
          ? t(
              "Переход через города стоит " +
                W.DARK_COSTS.cityWaygate.essence +
                " Тёмной Эссенции за отряд (в новый мир — " +
                W.DARK_COSTS.cityWaygate.essence +
                " за активацию). Отряды на Вратах выходят у Врат, остальные — на суше. Репутация останется в текущем мире.",
              "City transit costs " +
                W.DARK_COSTS.cityWaygate.essence +
                " Dark Essence per company (to a new world — " +
                W.DARK_COSTS.cityWaygate.essence +
                " to activate). Companies at the Waygate land at the Waygate; others scatter onto land. Reputation stays in this world.",
            )
          : t(
              "Текущий мир со всеми городами, картой и таймером встанет на паузу. Отряды на Вратах выйдут у Врат, в городах — в крупных городах цели (" +
                W.DARK_COSTS.cityWaygate.essence +
                " Эсс./отряд при наличии Эссенции), остальные — на суше.",
              "The current world pauses with all towns, map, and timer intact. Companies at the Waygate land at the Waygate, those in towns arrive in large target towns (" +
                W.DARK_COSTS.cityWaygate.essence +
                " Ess./company if available), and others scatter onto land.",
            )) +
        (g.forge.pile.length
          ? " " +
            t(
              "При переходе будут потеряны все предметы в кузне (" +
                g.forge.pile.length +
                ") и накопленный прогресс ковки — перенесите нужные вещи в хранилище.",
              "All items left in the smithy (" +
                g.forge.pile.length +
                ") and accumulated forging progress will be lost on crossing — move needed items to Storage.",
            )
          : (g.forge.work || 0) > 0
            ? " " +
              t(
                "При переходе обнулится накопленный прогресс ковки в этом мире.",
                "Accumulated forging progress in this world will reset on crossing.",
              )
            : "") +
        (g.parties.some((q) => q.plane === 1)
          ? " " +
            t(
              "Отряды в Изнанке перенесутся на поверхность; не сданный остаток Эссенции перейдёт без немедленного зачисления.",
              "Companies in the Shadow World move to the surface; unbanked Essence remainder carries over without immediate banking.",
            )
          : "") +
        (govNotice ? " " + govNotice : "") +
        "</p>" +
        '<div class="wg-list">' +
        rows +
        "</div>" +
        (!info.canOpenNew
          ? '<p class="reason">' +
            t(
              "Достигнут предел открытых миров (" + info.max + "/" + info.max + "). Выберите любой из сохранённых миров выше.",
              "Maximum discovered worlds reached (" + info.max + "/" + info.max + "). Choose any saved world above.",
            ) +
            "</p>"
          : "") +
        '<div class="dialog-actions confirm-actions">' +
        (g.forge.pile.length && !W.can(g, "forge")
          ? btn("world:forge", t("Кузня", "Smithy"), "hammer", "soft")
          : "") +
        (info.canOpenNew
          ? btn(
              jumpAct + "new",
              t(
                "Открыть новый Мир #" + info.nextNumber + " (" + info.nextNumber + "/" + info.max + ")",
                "Open new World #" + info.nextNumber + " (" + info.nextNumber + "/" + info.max + ")",
              ),
              "portal",
              "primary",
            )
          : "") +
        btn("close", t("Отмена", "Cancel"), "", "soft") +
        "</div>";
      break;
    }
    case "pathChoice": {
      wide = true;
      title = t("Первая Тёмная Эссенция · Выбор пути", "First Dark Essence · Choose your path");
      body =
        "<p>" +
        t(
          "Ваш отряд впервые вынес из Изнанки Тёмную Эссенцию (" +
            (g.darkEssence || 0) +
            "). В закладке «Пелена» открылись два новых пути — вы можете свободно сочетать их или выбрать один:",
          "Your company extracted Dark Essence (" +
            (g.darkEssence || 0) +
            ") from the Shadow World for the first time. Two new paths have opened in the Veil tab:",
        ) +
        '</p><div class="path-grid">' +
        '<article class="path-card dark"><div class="path-art" style="background-image:url(assets/path-sorcery.webp)"></div><div class="path-body"><h3>' +
        t("Путь Колдовства Пелены", "Path of Veil Sorcery") +
        "</h3><p>" +
        t(
          "Тёмная магия из городов (телепорты, уход в Изнанку), Алтарь призраков, Демоническая кузня Т6 с 9 уникальными свойствами, добыча Душ и выведение Монстро-людей. Повышает недоверие королевств.",
          "Dark spells from cities (teleports, Veil entry), the Ghost Altar, Demonic T6 Forge with 9 unique effects, Soul harvesting, and Monster-Humans. Raises kingdom distrust.",
        ) +
        "</p>" +
        btn("openDarkMagic", t("Открыть Колдовство Пелены", "Open Veil Sorcery"), "spark", "primary full") +
        '</div></article>' +
        '<article class="path-card light"><div class="path-art" style="background-image:url(assets/path-pilgrimage.webp)"></div><div class="path-body"><h3>' +
        t("Путь Паломничества", "Path of Pilgrimage") +
        "</h3><p>" +
        t(
          "Отнесите Тёмную Эссенцию в столицу одного из 3 крупнейших королевств и освятите её. Награда — Священные вещи Т6 без проклятий со всеми 5 статами и рост Святости до полного мира (−100%).",
          "Carry Dark Essence to the capital of one of the 3 largest kingdoms and consecrate it. Rewards Sacred T6 gear with all 5 affixes and zero curses, plus Sanctity toward full peace (−100%).",
        ) +
        "</p>" +
        btn("openPilgrimageTab", t("Показать столицы на карте", "View pilgrimage capitals"), "star", "soft full") +
        "</div></article></div>";
      break;
    }
    case "win":
      title = t("Стадия зачистки мира", "World cleansing stage");
      body = '<div class="chapter-art win-art"><b>' + t("Все 3 волны закрыты", "All 3 waves sealed") + '</b></div>' +
        labelLine(t("Текущий мир","Current world"), "#" + W.worldNumber(g) + t(" · день "," · day ") + (g.victoryDay ?? g.day)) +
        labelLine(t("Сила Пелены (остаток)","Remaining Veil strength"), W.veilTotal(g)) +
        labelLine(t("Сила монстров в мире","World monster strength"), W.monsterTotal(g)) +
        labelLine(t("Открыто миров","Discovered worlds"), W.worldChoices(g).total + " / " + W.MAX_WORLDS) +
        "<p>" + t(
          "Рост Пелены в этом мире остановлен, и на карте начнут появляться свободные поселения и королевства. Пока в земле остаётся Пелена, редкие стаи ещё могут выходить из неё. В дни, кратные 10, открываются временные Разрывы (8–12 ходов): через них можно войти в Изнанку, очищать миазмы и добывать Тёмную Эссенцию (Освящение и каждые −50% остатка Пелены порождают врагов и Сверхбоссов внутри Изнанки). В других мирах Пелена очищается отдельно.",
          "Veil growth in this world has stopped, and free settlements and kingdoms will begin to emerge. Remaining Veil can still release occasional packs. On days divisible by 10, temporary Tears (8–12 turns) open so companies can enter the Shadow World to cleanse miasma and gather Dark Essence (Consecration and every 50% drop spawn Shadow foes and Superbosses). Other worlds are cleansed separately.",
        ) + "</p>" +
        btn("close", t("Вернуться к миру","Return to the world"),"map","primary");
      break;
    case "log":
      wide = true;
      title = t("Журнал экспедиции", "Expedition journal");
      body =
        J.report(g) +
        '<div class="journal-list">' +
        [...g.log]
          .reverse()
          .map(
            (e) =>
              "<article><small>" +
              t("Мир ", "World ") +
              (e.world || 1) +
              " · " +
              t("День ", "Day ") +
              e.day +
              "</small>" + J.journalEntry(e) + "</article>",
          )
          .join("") +
        "</div>";
      break;
    case "cargo":
      title = t("Походный груз", "Company supplies");
      body =
        "<p>" +
        esc(W.partyName(p, lang)) +
        " · " +
        W.sum(p.res) +
        " / " +
        W.crew(g).length * 100 +
        "</p>" +
        W.RES.map((k) => labelLine(resName(k), p.res[k])).join("") +
        labelLine(t("Кровь монстров", "Monster blood"), p.blood ? t("Получена", "Obtained") : t("Нет", "None")) +
        (cityAt(g) && !W.can(g, "deliver")
          ? btn(
              "unload",
              t("Передать ресурсы · 3 ч", "Deliver supplies · 3 h"),
              "bag",
              "primary",
            )
          : "");
      break;
    case "split":
      wide = true;
      title = t("Управление отрядами", "Manage companies");
      body = splitDialog(g, ui);
      break;
    case "cross": {
      const c = ui.cross,
        active = W.activeArmy(g),
        err = W.can(g, "move", c),
        stepCost = active ? W.armyMoveCost(g, active, c) : W.moveCost(g, p, c),
        moverLabel = active ? W.armyName(active, lang, g) : W.partyName(p, lang),
        s = W.siteAt(g, { ...c, plane: p.plane ? 1 : 0 }),
        onTile = g.parties.filter(
          (q) =>
            (q.plane ? 1 : 0) === (p.plane ? 1 : 0) && !W.distance(q, c),
        ),
        seenArmies = new Set(),
        selectBtns = [];
      for (const q of onTile) {
        const qa = W.armyOf(g, q.id);
        if (qa) {
          if (seenArmies.has(qa.id)) continue;
          seenArmies.add(qa.id);
          selectBtns.push(
            btn(
              "selectArmy:" + qa.id,
              t("Выбрать ", "Select ") +
                esc(W.armyName(qa, lang, g)) +
                " (×" +
                qa.members.length +
                ")",
              "flag",
              "soft",
            ),
          );
        } else {
          selectBtns.push(
            btn(
              "selectAlly:" + q.id,
              t("Выбрать ", "Select ") + esc(W.partyName(q, lang)),
              "flag",
              "soft",
            ),
          );
        }
      }
      const ghostOnTile = !p.plane
        ? g.ghosts?.find((u) => !W.distance(u, c))
        : null;
      if (ghostOnTile) {
        selectBtns.push(
          btn(
            "selectGhost",
            t("Выбрать призраков · ", "Select ghosts · ") +
              ghostOnTile.level.toLocaleString(lang),
            "skull",
            "soft",
          ),
        );
      }
      title =
        (s?.type === "city" ? esc(W.siteName(s, lang)) + " · " : "") +
        c.x +
        ", " +
        c.y;
      body =
        '<div class="order-choice">' +
        btn(
          "crossTile",
          t("Перейти", "Move") +
            " · " +
            esc(moverLabel) +
            " · " +
            hr(stepCost),
          "shoe",
          "primary",
          err ? "disabled" : "",
        ) +
        (err ? "<small>" + esc(W.refusal(err)[lang]) + "</small>" : "") +
        selectBtns.join("") +
        "</div>";
      break;
    }
    case "partyRename": {
      const q = g.parties.find((o) => o.id === ui.renameParty);
      title = t("Переименовать отряд", "Rename company");
      body =
        `<label class="form-field">${t("Название", "Name")}<input id="party-name" maxlength="36" value="${esc(W.partyName(q, lang))}"></label>` +
        btn("nameParty", t("Сохранить", "Save"), "check", "primary");
      break;
    }
    case "armyRename": {
      const a = W.armyById(g, ui.renameArmy);
      if (!a) {
        close();
        return;
      }
      title = t("Переименовать армию", "Rename army");
      body =
        `<label class="form-field">${t("Название", "Name")}<input id="army-name" maxlength="36" value="${esc(W.armyName(a, lang, g))}"></label>` +
        btn("nameArmy", t("Сохранить", "Save"), "check", "primary");
      break;
    }
    case "armyJoinPick": {
      const p = g.parties.find((q) => q.id === Number(ui.joinParty));
      const armiesHere = p
        ? W.playerArmies(g).filter((a) => {
            const lead = W.armyParties(g, a)[0];
            return (
              lead &&
              lead.x === p.x &&
              lead.y === p.y &&
              (lead.plane ? 1 : 0) === (p.plane ? 1 : 0)
            );
          })
        : [];
      if (!p || !armiesHere.length) {
        close();
        return;
      }
      title = t("Присоединить к армии", "Join an army");
      body =
        `<p>${t("Выберите армию на этой клетке для отряда ", "Choose an army on this tile for ")}<b>${esc(W.partyName(p, lang))}</b>:</p>` +
        '<div class="stack">' +
        armiesHere
          .map((a) => {
            const list = W.armyParties(g, a);
            const hrs = list.reduce((m, q) => Math.min(m, q.move), Infinity);
            const info = `${W.armyName(a, lang, g)} · ${list.length} ${t("отр.", "co.")} · ${hrs} ${t("ч", "h")}`;
            return btn(`armyJoinOne:${a.id}:${p.id}`, info, "link", "soft");
          })
          .join("") +
        "</div>" +
        '<div class="row-actions">' +
        btn("close", t("Отмена", "Cancel"), "cross", "soft") +
        "</div>";
      break;
    }
    case "inspectCity": {
      const s = W.cities(g).find((q) => q.id === ui.cityId);
      if (!s) {
        close();
        return;
      }
      wide = true;
      title = t("Поселение", "Settlement");
      body = cityDetail(g, s);
      break;
    }
    case "rename":
      title = t("Имя героя", "Hero name");
      body =
        '<label class="form-field">' +
        t("Имя", "Given name") +
        '<input maxlength="32" id="given" value="' +
        esc(h.name) +
        '"></label><label class="form-field">' +
        t("Фамилия", "Family name") +
        '<input maxlength="32" id="surname" value="' +
        esc(h.surname) +
        '"></label>' +
        btn("saveName", t("Сохранить", "Save"), "check", "primary");
      break;
    case "confirmReroll": {
      const slot = Number(ui.rerollSlot);
      const tal = h?.talentList?.[slot];
      if (!h || !tal || tal.bonusLevel < 2) {
        close();
        return;
      }
      const unlockLv = slot === 1 ? 1 : (slot - 1) * 5;
      const oldTier = tal.bonusLevel;
      const nextTier = oldTier - 1;
      title = t("Сброс таланта?", "Reroll talent?");
      body =
        '<div class="foreign-banner"><div><b>' +
        esc(H.heroName(h, lang)) +
        " · " +
        t("ур. ", "Lv. ") +
        unlockLv +
        " (" +
        t("т", "T") +
        oldTier +
        ")</b><small>" +
        esc(H.talentText(tal, lang)) +
        "</small></div></div><p>" +
        t(
          "Сброс сотрёт старый талант, сгенерировав новый случайный талант, но на 1 тир ниже (т" +
            oldTier +
            " → т" +
            nextTier +
            ").",
          "Rerolling will erase the old talent and generate a new random one, 1 tier lower (T" +
            oldTier +
            " → T" +
            nextTier +
            ").",
        ) +
        '</p><div class="dialog-actions confirm-actions">' +
        btn(
          "reroll:" + slot,
          t("Сменить (т" + oldTier + " → т" + nextTier + ")", "Reroll (T" + oldTier + " → T" + nextTier + ")"),
          "undo",
          "danger",
        ) +
        btn("close", t("Отмена", "Cancel"), "", "soft") +
        "</div>";
      break;
    }
    case "rebirth":
      title = t("Перерождение", "Rebirth");
      body = rebirthDialog(g, ui);
      break;
    case "rebirthWorkshop":
      wide = true;
      title = t("Мастерская перерождения", "Rebirth workshop");
      body = rebirthWorkshopDialog(g, ui);
      break;
    case "family":
      wide = true;
      title = t("Семья и наследники", "Family and heirs");
      body = familyDialog(g, ui);
      break;
    case "forge":
      wide = true;
      title = t("Снаряжение", "Equipment");
      body = forgeDialog(g, ui);
      break;
    case "dummy":
      title = t("Тренировочный манекен", "Training dummy");
      body = dummyDialog(g, ui);
      break;
    case "planner":
      title = t("Умный планировщик", "Smart planner");
      body = plannerDialog(g, ui);
      wide = true;
      break;
    case "groupBattle":
      title = t("Групповая битва", "Group assault");
      body = groupBattleDialog(g);
      wide = true;
      break;
    case "prepare":
      title = t("Подготовка к бою", "Battle preparations");
      body = prepareDialog(g, ui);
      wide = true;
      break;
    case "unit":
      title = t("Сведения о бойце", "Fighter details");
      body = unitDetails(g, ui.inspectedId);
      if (!body) {
        close();
        return;
      }
      break;
    case "declareWar": {
      const k = W.kingdomById(g, ui.warTarget);
      if (!k) {
        close();
        return;
      }
      title = t("Объявить войну?", "Declare war?");
      body =
        '<div class="foreign-banner">' +
        W.flagSvg(k, 34) +
        "<div><b>" +
        esc(W.kingdomTitle(g, k, lang)) +
        "</b><small>" +
        t("Городов: ", "Towns: ") +
        W.factionCities(g, k.id).length +
        " · " +
        t("Население: ", "Pop: ") +
        W.factionPop(g, k.id) +
        " · " +
        t("Армия: ", "Army: ") +
        W.factionArmyPower(g, k.id) +
        "</small></div></div><p>" +
        t(
          "Армии этого королевства начнут атаковать ваши города и отряды, торговля и отдых в их городах станут недоступны. Вы сможете штурмовать их города и сражаться с их армиями. Объявление войны обнулит положительную репутацию с этой державой и добавит −30% долга.",
          "This kingdom's armies will march against your settlements and companies; trade and resting in their towns will close. You will be able to assault their cities and engage their armies. Declaring war wipes positive standing with this realm and adds −30% war debt.",
        ) +
        '</p><div class="dialog-actions confirm-actions">' +
        btn("confirmWar:" + k.id, t("Объявить войну", "Declare war"), "swords", "danger") +
        btn("close", t("Отмена", "Cancel"), "", "soft") +
        "</div>";
      break;
    }
    case "bulkPeace":
      title = t("Предложить мир всем согласным", "Offer peace to all willing");
      body = bulkPeaceDialog(g);
      break;
    case "proposePeace": {
      const k = W.kingdomById(g, ui.warTarget);
      if (!k) {
        close();
        return;
      }
      title = t("Предложить мир?", "Offer peace?");
      body =
        '<div class="foreign-banner">' +
        W.flagSvg(k, 34) +
        "<div><b>" +
        esc(W.kingdomTitle(g, k, lang)) +
        "</b><small>" +
        t("Городов: ", "Towns: ") +
        W.factionCities(g, k.id).length +
        " · " +
        t("Население: ", "Pop: ") +
        W.factionPop(g, k.id) +
        " · " +
        t("Армия: ", "Army: ") +
        W.factionArmyPower(g, k.id) +
        "</small></div></div><p>" +
        t(
          "Вы уверены, что хотите предложить мир этому королевству? Мир будет отвергнут, если ваши города всё ещё нарушают пограничную зону в 5 клеток (при репутации ниже +100%).",
          "Are you sure you want to offer peace to this kingdom? Peace will be rejected if your settlements still violate the 5-tile border rule (below +100% standing).",
        ) +
        '</p><div class="dialog-actions confirm-actions">' +
        (W.peaceCost(g, k) ? '<b class="kd-war-txt">' + t("Выплата за мир · ", "Peace payment · ") + W.peaceCost(g, k) + t(" золота → репутация 0%", " gold → standing 0%") + "</b>" : "") +
        btn("confirmPeace:" + k.id, t("Предложить мир", "Offer peace"), "heart", "primary") +
        btn("close", t("Отмена", "Cancel"), "", "soft") +
        "</div>";
      break;
    }
    case "peaceResult": {
      const pr = ui.peaceResult;
      if (!pr) {
        close();
        return;
      }
      title = pr.accepted
        ? t("Мир заключён", "Peace accepted")
        : t("Мир отвергнут", "Peace rejected");
      body =
        "<p>" +
        esc(pr[lang]) +
        '</p><div class="dialog-actions">' +
        btn("close", t("Понятно", "OK"), "check", "primary") +
        "</div>";
      break;
    }
    case "kingdomDossier": {
      const k = W.kingdomById(g, ui.dossierId);
      if (!k) {
        close();
        return;
      }
      wide = true;
      title = t("Досье королевства", "Kingdom dossier");
      body = kingdomDossierDialog(g, k.id);
      break;
    }
    case "ghostHelp":
      title = t("Алтарь и призраки", "Altar and ghosts");
      body = ghostRules(false, g.epoch === 1 || g.epoch === 2);
      break;
    case "blockerHelp":
      title = t("Блокиратор", "Blocker");
      body = blockerRules();
      break;
    case "epochEvent": {
      if (!ui.epochEvent) {
        close();
        return;
      }
      wide = true;
      title =
        ui.epochEvent.type === "empire"
          ? t("Эпоха Империи", "Age of Empire")
          : ui.epochEvent.type === "chaosSaved"
            ? t("Эпоха Королевств", "Age of Kingdoms")
            : ui.epochEvent.type === "playerDominion"
              ? t("Правление Странников", "Wayfarer Dominion")
              : ui.epochEvent.type === "worldCollapsed"
              ? t("Гибель мира", "World Collapse")
              : ui.epochEvent.type === "allWorldsDestroyed"
                ? t("Конец времён", "End of Time")
                : t("Эпоха Хаоса", "Age of Chaos");
      body = epochEventDialog(g, ui.epochEvent);
      break;
    }
    case "confirmConsecrate": {
      const prev = W.consecratePreview(g);
      title = t("Освящение Изнанки", "Consecrate the Shadow");
      body =
        '<div class="consecrate-box">' +
        labelLine(t("Сила живых героев (ур.)", "Living hero power (Lv.)"), prev.power) +
        labelLine(
          t("Затронутых клеток Пелены", "Affected Veil tiles"),
          prev.dirtyCells.length + " / " + prev.totalCells,
        ) +
        labelLine(t("Будет очищено Пелены", "Veil to be cleansed"), prev.totalVeil.toLocaleString(lang)) +
        labelLine(t("Ожидаемая Тёмная Эссенция", "Estimated Dark Essence"), "+" + prev.essenceEst.toLocaleString(lang)) +
        "</div>" +
        (prev.totalVeil === 0
          ? '<p class="risk">' +
            (prev.willSpawn
              ? t(
                  "В радиусе действия нет клеток с Пеленой — вы потратите 24 ч и призовёте врага, ничего не очистив.",
                  "No Veil tiles are in range — you will spend 24 h and spawn a foe without cleansing anything.",
                )
              : t(
                  "На карте не осталось Пелены — ритуал потратит 24 ч впустую, новый враг не появится.",
                  "No Veil remains on the map — the ritual will spend 24 h without cleansing or spawning a foe.",
                )) +
            "</p>"
          : !prev.willSpawn
            ? "<p>" +
              t(
                "Золотой рамкой отмечены последние клетки Пелены на карте. Ритуал займёт 24 ч, полностью очистит Пелену и не породит нового монстра.",
                "The final Veil tiles on the map are outlined in gold. The ritual takes 24 h, clears all remaining Veil, and will not spawn a new monster.",
              ) +
              "</p>"
            : "<p>" +
              t(
                "Золотой рамкой на карте отмечены все клетки, которые будут очищены. Ритуал займёт 24 ч и породит 1 монстра в Изнанке силой до " +
                  prev.power +
                  ".",
                "All tiles to be cleansed are outlined in gold on the map. The ritual takes 24 h and spawns 1 Shadow monster up to strength " +
                  prev.power +
                  ".",
              ) +
              "</p>") +
        '<div class="dialog-actions confirm-actions">' +
        btn("confirmConsecrate", t("Освятить · 24 ч", "Consecrate · 24 h"), "spark", prev.totalVeil > 0 ? "primary" : "danger") +
        btn("close", t("Отмена", "Cancel"), "", "soft") +
        "</div>";
      break;
    }
    case "confirmOffer": {
      const c = cityAt(g);
      if (!c) {
        close();
        return;
      }
      title = t("Запустить Волну 1/3?", "Launch Wave 1/3?");
      body =
        waveOneForecastBox(g, c) +
        '<p class="muted">' +
        t(
          "Город «" +
            esc(W.siteName(c, lang)) +
            "» станет очагом разрыва: Страж врат пойдёт прямо на него, а портал будет выпускать стаи. Если город падёт, прогресс волн откатится к 0/3.",
          'City "' +
            esc(W.siteName(c, lang)) +
            '" becomes the rift anchor: the Rift Guardian marches straight for it and the portal spawns packs. If the city falls, wave progress resets to 0/3.',
        ) +
        "</p>" +
        '<div class="dialog-actions confirm-actions">' +
        btn("confirmOffer", t("Окропить кровью монстра · 4 ч", "Anoint with monster blood · 4 h"), "heart", "primary") +
        btn("close", t("Отмена", "Cancel"), "", "soft") +
        "</div>";
      break;
    }
    case "confirmAbandonCity": {
      const c = W.cities(g).find((s) => s.id === ui.abandonCityId);
      if (!c) {
        close();
        return;
      }
      const others = W.cities(g).filter((s) => s.id !== c.id);
      const totalRes = W.sum(c.resourseCurrent);
      const isAnchor = g.crisis?.cityId === c.id;
      title = t("Покинуть поселение?", "Abandon settlement?");
      body =
        "<p><b>" +
        esc(W.siteName(c, lang)) +
        "</b> · " +
        t("Жителей: ", "Population: ") +
        c.humans.toLocaleString(lang) +
        " · " +
        t("Ресурсов: ", "Supplies: ") +
        totalRes.toLocaleString(lang) +
        "</p><p>" +
        (others.length
          ? t(
              "Поселение будет распущено и исчезнет с карты. Все жители и запасы распределятся между оставшимися вашими городами (" +
                others.length +
                ").",
              "The settlement will be dismantled and vanish from the map. All residents and supplies will be distributed among your remaining towns (" +
                others.length +
                ").",
            )
          : t(
              "Это ваше последнее поселение. При его роспуске жители и запасы на складах будут потеряны.",
              "This is your last settlement. Abandoning it will lose its residents and stored supplies.",
            )) +
        "</p>" +
        (isAnchor
          ? '<p class="risk">' +
            t(
              "Внимание: это город-очаг вторжения! Если покинуть его, осада прекратится, Страж и порталы исчезнут, а прогресс волн откатится к 0/3.",
              "Warning: this is the invasion anchor town! Abandoning it halts the siege, removes the Guardian and portals, and resets wave progress to 0/3.",
            ) +
            "</p>"
          : "") +
        (W.governorsOf(c).length
          ? "<p>" +
            t(
              "В поселении есть управленцы (" +
                W.governorsOf(c).length +
                ") — они соберутся в отдельный отряд на этой клетке.",
              "This town has governors (" +
                W.governorsOf(c).length +
                ") — they will form a separate company on this tile.",
            ) +
            "</p>"
          : "") +
        '<div class="dialog-actions confirm-actions">' +
        btn("confirmAbandonCity:" + c.id, t("Покинуть поселение", "Abandon settlement"), "cross", "danger") +
        btn("close", t("Отмена", "Cancel"), "", "soft") +
        "</div>";
      break;
    }
    case "confirmArmySpell": {
      const req = ui.pendingArmySpell;
      const army = W.activeArmy(g);
      const members = army ? W.armyParties(g, army) : null;
      if (!req || !army || !members?.length) {
        close();
        return;
      }
      const dc = W.DARK_COSTS;
      const spellTitle =
        req.kind === "shadowPath"
          ? t("Путь теней", "Shadow Path")
          : req.kind === "enterVeil"
            ? t("Уйти в Пелену", "Enter the Veil")
            : t("Перемещение в другой город", "Teleport to city");
      const costInfo =
        req.kind === "shadowPath"
          ? dc.shadowPath
          : req.kind === "enterVeil"
            ? W.enterVeilCost(g, members)
            : dc.teleportCity;
      const destCity =
        req.kind === "teleportCity"
          ? W.cities(g).find((c) => c.id === Number(req.cityId))
          : null;
      title = t("Перемещение всей армии", "Relocate entire army");
      body =
        "<p><b>" +
        esc(W.armyName(army, lang, g)) +
        "</b> (" +
        members.length +
        " " +
        t("отр.", "companies") +
        ") · " +
        spellTitle +
        (destCity ? " → <b>" + esc(W.siteName(destCity, lang)) + "</b>" : "") +
        "</p><p>" +
        (costInfo.free
          ? t(
              "Вы уверены, что хотите переместить всю армию? Затраты заклинания: бесплатно (Дети Пелены — 0 Эссенции, +0% недоверия).",
              "Are you sure you want to move the entire army? Spell cost: free (Children of the Veil — 0 Essence, +0% distrust).",
            )
          : t(
              "Вы уверены, что хотите переместить всю армию? Затраты заклинания разовые: " +
                costInfo.essence +
                " Эссенции и +" +
                costInfo.rep +
                "% к недоверию.",
              "Are you sure you want to move the entire army? Spell cost is paid once: " +
                costInfo.essence +
                " Essence and +" +
                costInfo.rep +
                "% distrust.",
            )) +
        '</p><div class="dialog-actions confirm-actions">' +
        btn(
          "confirmArmySpell",
          t("Переместить всю армию", "Move entire army"),
          "spark",
          "primary",
        ) +
        btn("close", t("Отмена", "Cancel"), "", "soft") +
        "</div>";
      break;
    }
    case "tournament":
      wide = true;
      title = t("Королевский турнир", "Royal Tournament");
      body = tournamentDialog(g, ui);
      break;
    case "worldMap": {
      wide = true;
      const inShadow = ui.peekPlane === 0 || ui.peekPlane === 1 ? ui.peekPlane === 1 : W.isShadow(W.party(g));
      title = inShadow ? t("Карта Изнанки", "Shadow World map") : t("Карта мира", "World map");
      body = worldMapDialog(g, inShadow);
      break;
    }
    case "result": {
      const r = ui.result;
      if (r?.tournament) {
        wide = true;
        title = r.champion
          ? "🏆 " + t("Финал турнира", "Tournament Final")
          : r.status === "draw"
            ? t("Итог матча · Ничья", "Match result · Draw")
            : t("Итог турнирного матча", "Tournament match result");
        body = tournamentBattleReport(g, r);
      } else {
        title =
          r.status === "victory"
            ? t("Победа", "Victory")
            : t("Поражение", "Defeat");
        body = (ui.debt ? "<h3>" + t("Долг времени","Time debt") + "</h3>" + ui.debt : "") + battleReport(g, r);
      }
      break;
    }
    default:
      close();
      return;
  }
  const pos =
    dialog.open && dialog.dataset.view === m
      ? dialog.querySelector(".dialog-body")?.scrollTop || 0
      : 0;
  const sidePos =
    dialog.open && dialog.dataset.view === m
      ? dialog.querySelector(".ig-side-list")?.scrollTop || 0
      : 0;
  dialog.dataset.view = m;
  dialog.className = m === "worldMap" ? "wide world-map-dialog" : wide ? "wide" : "";
  const tutBanner = Tut.tutorialDialogBanner(g, ui);
  const headAndBody =
    '<div class="dialog-head"><h2 id="dialog-title">' +
    title +
    "</h2>" +
    ib("close", t("Закрыть", "Close"), "cross") +
    '</div><div class="dialog-body">' +
    tutBanner +
    body +
    "</div>";
  dialog.innerHTML =
    m === "forge"
      ? '<div class="ig-window">' + headAndBody + "</div>" + forgeCompanies(g)
      : headAndBody;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector(".dialog-body").scrollTop = pos;
  const sideList = dialog.querySelector(".ig-side-list");
  if (sideList) sideList.scrollTop = sidePos;
  if (m === "family") {
    for (const row of dialog.querySelectorAll('.parent-row[aria-pressed="true"]')) {
      const list = row.parentElement;
      list.scrollTop = row.getBoundingClientRect().top - list.getBoundingClientRect().top - 6;
    }
  }
  if (m === "worldMap") {
    const bigCanvas = dialog.querySelector("#world-map-big");
    if (bigCanvas) {
      renderWorldOverview(bigCanvas);
      bigCanvas.addEventListener("click", (ev) => {
        const r = bigCanvas.getBoundingClientRect();
        const tx = Math.max(1, Math.min(g.size, ((ev.clientX - r.left) / r.width) * g.size + 0.5));
        const ty = Math.max(1, Math.min(g.size, ((ev.clientY - r.top) / r.height) * g.size + 0.5));
        close();
        jumpCamera(tx, ty);
      });
    }
  }
  if (m === "split" && Tut.isTutorial(g)) {
    const splitWarn = Tut.blockTransferReason(g, ui.checked);
    const summarySpan = dialog.querySelector(".transfer-summary > span");
    if (splitWarn && summarySpan) {
      summarySpan.classList.add("tut-split-warn-text");
      summarySpan.setAttribute("role", "alert");
      summarySpan.textContent = "⚠ " + splitWarn;
    }
  }
  scheduleTutPaint();
}
function autoMembers() {
  const team = W.crew(g);
  const spare = team.filter((h) => h.groupId !== 1).length;
  const count = ui.transferId
    ? Math.max(1, 5 - W.crew(g, ui.transferId).length)
    : Math.min(team.length - 1, 5, spare || Math.floor(team.length / 2));
  const rank = (h) =>
    Number(J.severe(h)) * 4 +
    Number(h.groupId === 1) +
    Number(h.partyPosition === 5);
  return team
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, count)
    .map((h) => h.id);
}
function changeAltarStrength(step) {
  const amount = screen.querySelector("[data-ghost-amount]");
  if (!amount) return;
  const limit = Number(amount.max);
  const value = step === "max" ? limit : (amount.valueAsNumber || 0) + Number(step);
  amount.value = Math.min(limit, Math.max(W.GHOST_MIN, value));
  amount.dispatchEvent(new Event("input", { bubbles: true }));
}

function action(value) {
  const [key, arg, extra, extra2] = value.split(":");
  if (key === "exportSave" && g) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([S.exportSave(g)], {type:"application/json"}));
    a.download = "NewLagerNear-" + W.VERSION + "-W" + W.worldNumber(g) + "-D" + g.day + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return;
  }
  if (key === "importSave") {
    importOrigin = ui.modal === "pause" ? "pause" : "settings";
    importNote = "";
    dialog.querySelector("#save-file")?.click();
    return;
  }
  if (key === "installSave" && pendingSave) {
    if (saveBusy) return;
    const bundle = pendingSave;
    saveBusy = true;
    S.installSave(bundle).then((ok) => {
      saveBusy = false;
      if (!ok) {
        importNote = t("Не хватает места для сохранения.", "Not enough storage to import.");
        pendingSave = null;
        modal(importOrigin);
        return;
      }
      g = bundle.current;
      S.markOnboarded();
      pendingSave = null;
      close();
      ui = {view:"home",heroesOpen:false,heroSections:savedHeroSections(),guide:"basics",auto:false,speed:savedSpeed(),checked:[],cell:null,openArmies:new Set()};
      navigation(g.battle ? "battle" : "map");
    });
    return;
  }
  if (key === "toggleAudio" || key === "toggleMusic") {
    if (key === "toggleAudio") A.toggleAllAudio();
    else A.toggleMusic();
    syncAudioButtons();
    if (ui.modal === "settings") drawDialog();
    return;
  }
  if (key === "resetAudio") {
    A.resetAudioPrefs();
    syncAudioButtons();
    if (ui.modal === "settings") drawDialog();
    return;
  }
  if (key === "settingsTab") {
    ui.settingsTab = arg === "type" ? "type" : "main";
    drawDialog();
    dialog.querySelector(".dialog-body").scrollTop=0;
    return;
  }
  if (key === "resetType") {
    D.setDisplay("reset");
    refreshMap();
    drawDialog();
    return;
  }
  if (key === "settings") {
    ui.settingsTab = "main";
    pendingSave = null;
    importNote = "";
    modal("settings");
    return;
  }
  if (key === "settingsDone") {
    if (ui.view === "home") close();
    else modal("pause");
    return;
  }
  if (key === "lang") {
    setLang(arg);
    S.writeLanguage(lang);
    render();
    return;
  }
  if (key === "close") {
    close();
    scheduleCombat();
    return;
  }
  if (key === "guide") {
    if (arg) ui.guide = arg;
    modal("guide");
    return;
  }
  if (key === "tutorial") {
    enterTutorial(null);
    return;
  }
  if (key === "tut") {
    if (arg === "next" || arg === "skip") {
      if (Tut.isTutorial(g)) {
        const curId = Tut.currentStep(g)?.id;
        Tut.advanceTutorialStep(g, ui);
        if (g.tut?.done) S.markOnboarded();
        S.writeSlot(g, "tutorial");
        if (curId === "ch4_smithy" && dialog.open) close();
        if (dialog.open) drawDialog();
        else {
          redrawMap();
          scheduleTutPaint();
          scheduleCombat();
        }
      }
      return;
    }
    if (arg === "toggleCollapse") {
      ui.tutCollapsed = !ui.tutCollapsed;
      scheduleTutPaint();
      return;
    }
    if (arg === "chapters") {
      modal("tutChapters");
      return;
    }
    if (arg === "chapter") {
      const chIdx = Number(extra);
      if (Number.isInteger(chIdx)) enterTutorial(chIdx);
      return;
    }
    if (arg === "restartChapter") {
      const chIdx = Tut.currentStep(g)?.chapter ?? 0;
      enterTutorial(chIdx);
      return;
    }
    if (arg === "resetAll") {
      S.clearTutorialSlot();
      enterTutorial(0);
      return;
    }
    if (arg === "exitHome") {
      exitTutorialToHome();
      return;
    }
    if (arg === "finishStart") {
      S.markOnboarded();
      if (Tut.isTutorial(g)) S.writeSlot(g, "tutorial");
      close();
      disposeMap();
      const existing = S.readSlot() || S.readSlot("previous");
      g = existing || W.newGame();
      if (!existing) S.writeSlot(g);
      ui.full = false;
      ui.pane = null;
      ui.rates = false;
      ui.heroesOpen = false;
      ui.buildMenu = false;
      ui.roads = false;
      ui.cell = null;
      ui.auto = false;
      navigation(g.battle ? "battle" : "map");
      return;
    }
    return;
  }
  if (key === "reloadPage") {
    location.reload();
    return;
  }
  if (key === "start") {
    if (S.isStaleTab()) {
      if (saveBusy) return;
      saveBusy = true;
      S.initStorage().then(() => {
        saveBusy = false;
        g = S.readSlot() || S.readSlot("previous");
        if (!g) {
          g = W.newGame();
          persist(true);
        }
        S.markOnboarded();
        ui.full = false;
        ui.pane = null;
        ui.rates = false;
        ui.cell = null;
        ui.auto = false;
        navigation(g.battle ? "battle" : "map");
      });
      return;
    }
    S.markOnboarded();
    ui.full = false;
    ui.pane = null;
    ui.rates = false;
    if (Tut.isTutorial(g)) {
      g = S.readSlot() || S.readSlot("previous");
    }
    if (!g) {
      g = W.newGame();
      persist(true);
    } else if (!S.writeSlot(g)) {
      msg(t("Не удалось сохранить изменения.", "Could not save changes."));
    }
    ui.cell = null;
    ui.auto = false;
    navigation(g.battle ? "battle" : "map");
    return;
  }
  if (key === "reset") {
    modal("reset");
    return;
  }
  if (key === "doReset") {
    if (!S.clearSlots()) {
      msg(
        t(
          "Браузер не разрешил очистить сохранение.",
          "The browser could not clear the save.",
        ),
      );
      return;
    }
    g = null;
    ui = {
      view: "home",
      heroesOpen: false,
      heroSections: savedHeroSections(),
      modal: null,
      guide: "basics",
      auto: false,
      speed: savedSpeed(),
      rates: false,
      checked: [],
      heroId: null,
      cell: null,
      openArmies: new Set(),
    };
    close();
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (!g) return;
  switch (key) {
    case "pause":
      pendingSave = null;
      importNote = "";
      modal("pause");
      return;
    case "log":
    case "cargo":
    case "rewind":
    case "rename":
      modal(key);
      return;
    case "prepare": {
      const wasHeroes = ui.heroesOpen;
      if (wasHeroes) {
        ui.heroesOpen = false;
        syncHeroes();
      }
      const restored = restoreReturnArmyIfValid();
      if (restored) {
        persist();
        updateMap(null, false);
      }
      const e = W.engageableEnemy(g);
      const gb = e ? W.syncGroupBattle(g, e) : null;
      if (gb) {
        persist();
        modal("groupBattle");
      } else {
        modal("prepare");
      }
      return;
    }
    case "groupFight": {
      gbAutoBalanceRunId++;
      clearTimeout(gbForecastTimer);
      const e = W.engageableEnemy(g);
      const gb = e ? W.syncGroupBattle(g, e) : null;
      const next = gb ? W.nextGroupFighter(g, gb) : null;
      if (!gb || !next || next.partyId !== Number(arg)) return;
      W.chooseBattleFighter(g, next.partyId);
      gb.activePartyId = next.partyId;
      gb.activeSlice = next.slice;
      persist();
      modal("prepare");
      return;
    }
    case "gbAutoBalance": {
      const mode = arg === "bottom" ? "bottom" : "top";
      const gb = g?.groupBattle;
      if (!gb || gb.finishedDefeat) return;
      const pending = gb.members.filter((m) => m.status === "pending");
      if (pending.length < 2) return;
      const enemy = gb.isArmy
        ? (g.armies || []).find((q) => q.id === gb.enemyId)
        : g.enemies.find((q) => q.id === gb.enemyId);
      const runId = ++gbAutoBalanceRunId;
      clearTimeout(gbForecastTimer);
      const order = mode === "bottom" ? [...pending].reverse() : [...pending];
      const progBox = dialog.querySelector("[data-gb-progress]");
      const progText = dialog.querySelector("[data-gb-progress-text]");
      const progPct = dialog.querySelector("[data-gb-progress-pct]");
      const progFill = dialog.querySelector("[data-gb-progress-fill]");
      const setBusy = (busy) => {
        dialog
          .querySelectorAll(".gb-ab-btn, .gb-slider, [data-act^='groupFight:']")
          .forEach((el) => {
            el.disabled = busy;
          });
      };
      setBusy(true);
      if (progBox) progBox.hidden = false;
      const setProgress = (doneCount, totalCount, label) => {
        const pct = Math.min(100, Math.round((doneCount / Math.max(1, totalCount)) * 100));
        if (progText) progText.textContent = label;
        if (progPct) progPct.textContent = pct + "%";
        if (progFill) progFill.style.width = pct + "%";
      };
      setProgress(
        0,
        order.length,
        t("Подбор 100% долей: 0 / ", "Balancing 100% shares: 0 / ") + order.length,
      );
      (async () => {
        let pool = gb.remaining;
        const assigned = new Map();
        for (let i = 0; i < order.length; i++) {
          const m = order[i];
          if (pool <= 0) {
            assigned.set(m.partyId, 0);
            continue;
          }
          await new Promise((r) => setTimeout(r, 0));
          if (
            runId !== gbAutoBalanceRunId ||
            ui.modal !== "groupBattle" ||
            !g?.groupBattle ||
            g.groupBattle !== gb
          ) {
            return;
          }
          const pObj = g.parties.find((q) => q.id === m.partyId);
          const pLabel = pObj ? W.partyName(pObj, lang) : "#" + m.partyId;
          setProgress(
            i,
            order.length,
            t("Подбор 100% долей (", "Balancing 100% shares (") +
              (i + 1) +
              " / " +
              order.length +
              ") · " +
              pLabel,
          );
          await new Promise((r) => setTimeout(r, 0));
          if (
            runId !== gbAutoBalanceRunId ||
            ui.modal !== "groupBattle" ||
            !g?.groupBattle ||
            g.groupBattle !== gb
          ) {
            return;
          }
          const leftCount = order.length - 1 - i;
          const maxAllowed = pool;
          let take = 0;
          if (mode === "bottom" && leftCount === 0) {
            // Topmost (strongest) company receives whatever remains in bottom-up mode
            take = maxAllowed;
          } else {
            take = Math.max(
              0,
              Math.min(maxAllowed, T.findSafeGroupSlice(g, m.partyId, maxAllowed, enemy)),
            );
          }
          assigned.set(m.partyId, take);
          pool -= take;
        }
        if (
          runId !== gbAutoBalanceRunId ||
          ui.modal !== "groupBattle" ||
          !g?.groupBattle ||
          g.groupBattle !== gb
        ) {
          return;
        }
        if (pool > 0) {
          const topId = pending[0].partyId;
          assigned.set(topId, (assigned.get(topId) || 0) + pool);
        }
        W.applyGroupSlices(g, assigned);
        persist();
        setProgress(
          order.length,
          order.length,
          t("Автобаланс завершён", "Auto-balance complete"),
        );
        const next = W.nextGroupFighter(g, gb);
        for (const m of pending) {
          const row = dialog.querySelector('[data-gb-row="' + m.partyId + '"]');
          const sEl = dialog.querySelector('[data-gb-slider="' + m.partyId + '"]');
          const oEl = dialog.querySelector('[data-gb-val="' + m.partyId + '"]');
          const cell = dialog.querySelector('[data-gb-forecast="' + m.partyId + '"]');
          const actCell = row?.querySelector(".gb-col-act");
          if (row) row.classList.toggle("is-next", !!(next && next.partyId === m.partyId));
          if (sEl) sEl.value = String(m.slice);
          if (oEl) oEl.textContent = String(m.slice);
          if (cell) cell.innerHTML = groupForecastBadge(g, m.partyId, m.slice);
          if (actCell) actCell.innerHTML = groupActionCell(g, m, next);
        }
        setBusy(false);
        setTimeout(() => {
          if (runId === gbAutoBalanceRunId && progBox) progBox.hidden = true;
        }, 260);
      })();
      return;
    }
    case "groupBack":
      if (g.groupBattle) {
        g.groupBattle.activePartyId = null;
        g.groupBattle.activeSlice = 0;
        W.pruneArmies(g);
        persist();
        modal("groupBattle");
      } else {
        close();
      }
      return;
    case "home":
      if (Tut.isTutorial(g)) {
        exitTutorialToHome();
        return;
      }
      persist();
      navigation("home");
      return;
    case "nav":
      if (arg === "heroes" && ui.heroesOpen) {
        ui.heroesOpen = false;
        const restored = restoreReturnArmyIfValid();
        if (restored) {
          persist();
          updateMap(null, false);
        } else {
          syncHeroes();
        }
      } else {
        if (arg !== "heroes" && ui.heroesOpen && restoreReturnArmyIfValid()) persist();
        navigation(arg);
      }
      return;
    case "closeHeroes": {
      ui.heroesOpen = false;
      const restored = restoreReturnArmyIfValid();
      if (restored) {
        persist();
        updateMap(null, false);
      } else {
        syncHeroes();
      }
      return;
    }
    case "doRewind": {
      if (saveBusy) return;
      saveBusy = true;
      S.rewindToPrevious(g).then((prev) => {
        saveBusy = false;
        if (!prev) {
          close();
          msg(
            t(
              "Не удалось сохранить откат в браузер. Предыдущий день не удалён — сохраните поход в файл.",
              "Could not save rollback to browser storage. Your previous day was kept — consider exporting to a file.",
            ),
          );
          return;
        }
        // The mounted canvas still owns the later day's world and pending draws.
        disposeMap();
        g = prev;
        ui.cell = null;
        ui.peekPlane = null;
        ui.consecrateCells = null;
        ui.border = null;
        ui.cityId = null;
        ui.buildMenu = false;
        ui.heroId = null;
        ui.auto = false;
        navigation(g.battle ? "battle" : "map");
      });
      return;
    }
    case "confirmBuild": {
      if (ui.modal !== "confirmLand") return;
      const job = ui.pendingBuild, p = W.party(g);
      close();
      if (job.party === p.id && job.x === p.x && job.y === p.y) act(job.key, true);
      return;
    }
    case "townTab":
      ui.townTab = arg;
      if (arg !== "routes") ui.routeDraft = null;
      render();
      return;
    case "cityCapital": {
      const cid = Number(arg);
      const r = W.toggleCityCapital(g, cid);
      if (showResult(r)) {
        ui.cityId = cid;
        persist();
        render();
        if (r.firstRedirect) modal("redirectTip");
      }
      return;
    }
    case "cityHub": {
      const cid = Number(arg);
      if (showResult(W.toggleCityHub(g, cid))) {
        ui.cityId = cid;
        persist();
        render();
      }
      return;
    }
    case "cityMetropolis": {
      const cid = Number(arg);
      if (showResult(W.toggleCityMetropolis(g, cid))) {
        ui.cityId = cid;
        persist();
        render();
      }
      return;
    }
    case "blockerHelp":
      modal("blockerHelp");
      return;
    case "cityBlocker": {
      const cid = Number(arg);
      if (showResult(W.toggleCityBlocker(g, cid))) {
        ui.cityId = cid;
        persist();
        render();
      }
      return;
    }
    case "remoteRecruit": {
      const cid = Number(arg);
      const r = W.remoteRecruit(g, cid);
      if (showResult(r)) {
        ui.cityId = cid;
        ui.heroId = null;
        persist();
        render();
      }
      return;
    }
    case "routeRes": {
      const cid = Number(arg);
      const resKey = extra;
      const c = W.cities(g).find((q) => q.id === cid);
      if (!c || !W.RES.includes(resKey)) return;
      ui.routeResCity = cid;
      ui.routeRes = resKey;
      if (c.route?.targets?.length) {
        W.setCityRoute(g, cid, resKey, c.route.targets);
        persist();
      }
      render();
      return;
    }
    case "routeToggle": {
      const cid = Number(arg);
      const tid = Number(extra);
      const c = W.cities(g).find((q) => q.id === cid);
      if (!c || !tid) return;
      const resKey =
        c.route?.resource ||
        (ui.routeResCity === cid && W.RES.includes(ui.routeRes) ? ui.routeRes : null) ||
        W.RES[W.tile(g, c)];
      const next = [...(c.route?.targets || [])];
      const ix = next.indexOf(tid);
      if (ix >= 0) next.splice(ix, 1);
      else next.push(tid);
      if (W.setCityRoute(g, cid, next.length ? resKey : null, next).ok) {
        ui.routeResCity = cid;
        ui.routeRes = resKey;
        persist();
        render();
      }
      return;
    }
    case "routeClear": {
      const cid = Number(arg);
      if (showResult(W.setCityRoute(g, cid, null, []))) {
        persist();
        render();
      }
      return;
    }
    case "goldUpgrade": {
      const cid = Number(arg);
      if (showResult(W.upgradeCityWithGold(g, cid, extra))) {
        ui.cityId = cid;
        persist();
        render();
      }
      return;
    }
    case "loadCargo": {
      const amounts = Object.fromEntries([...screen.querySelectorAll("[data-load]")].map(el => [el.dataset.load, Number(el.value)]));
      if (showResult(W.loadCargo(g, Number(arg), amounts))) {
        persist();
        render();
      }
      return;
    }
    case "passiveRank":
      ui.rankFamily = ui.modal === "family" ? {
        top: dialog.querySelector(".dialog-body").scrollTop,
        lists: [...dialog.querySelectorAll(".parent-list")].map(el => el.scrollTop),
      } : null;
      ui.trainingSort = "total";
      modal("passiveRank");
      return;
    case "sortTraining":
      ui.trainingSort = arg;
      drawDialog();
      return;
    case "returnFamily":
      close();
      return;
    case "warList":
    case "bribeList":
      modal(key);
      return;
    case "cityDefense":
      ui.defenseCityId = Number(arg);
      modal("cityDefense");
      return;
    case "governors":
      ui.governorCityId = Number(arg);
      modal("governors");
      return;
    case "assignGovernor": {
      ui.pendingGovernor = { cityId: Number(arg), heroId: Number(extra) };
      modal("confirmAssignGovernor");
      return;
    }
    case "confirmAssignGovernor": {
      const cid = Number(arg) || ui.pendingGovernor?.cityId;
      const hid = Number(extra) || ui.pendingGovernor?.heroId;
      ui.pendingGovernor = null;
      close();
      if (!cid || !hid) return;
      const r = W.assignGovernor(g, cid, hid);
      if (showResult(r)) {
        persist();
        render();
      }
      return;
    }
    case "recallGovernor": {
      const r = W.recallGovernor(g, Number(arg), Number(extra));
      if (showResult(r)) {
        persist();
        render();
        if (ui.modal === "governors") drawDialog();
      }
      return;
    }
    case "border":
      ui.border = !ui.border;
      for (const el of screen.querySelectorAll('[data-act^="border:"]'))
        el.setAttribute("aria-pressed", !!ui.border);
      redrawMap();
      return;
    case "world":
      act(arg);
      return;
    case "confirmConsecrate":
      ui.consecrateCells = null;
      close();
      act("consecrate", true);
      return;
    case "confirmOffer":
      close();
      act("offer", true);
      return;
    case "abandonCity":
      ui.abandonCityId = Number(arg);
      modal("confirmAbandonCity");
      return;
    case "confirmAbandonCity": {
      const cid = Number(arg) || ui.abandonCityId;
      close();
      const r = W.abandonCity(g, cid);
      if (showResult(r)) {
        ui.cityId = W.cities(g)[0]?.id || null;
        persist();
        render();
      }
      return;
    }
    case "buildMenu":
      ui.buildMenu = arg === "1";
      updateMap();
      return;
    case "doJump":
    case "doCityJump": {
      close();
      const target = arg === "new" ? "new" : arg !== undefined && arg !== "" ? Number(arg) : "auto";
      const r =
        key === "doCityJump"
          ? W.castCityWaygate(g, target)
          : W.jumpWorld(g, target, false);
      if (!showResult(r)) {
        A.playSfx("error");
        return;
      }
      A.playSfx("veil");
      ui.lastJump = {
        looped: !!r.looped,
        landing: r.landing || "random",
        landingCounts: r.landingCounts || null,
        essenceSpent: r.essenceSpent || 0,
      };
      disposeMap();
      setCell(W.party(g), true);
      ui.cityId = null;
      ui.view = "map";
      delete g.lastDelivery;
      g.tutorial = 0;
      delete g.dawn;
      persist(true);
      render();
      worldFeedback(screen, "exit", true);
      modal("arrival");
      return;
    }
    case "veilTab":
      ui.veilTab =
        arg === "altar" || arg === "epochs" || arg === "magic"
          ? arg
          : "invasion";
      if (ui.veilTab === "epochs") ui.epochViewIdx = W.ensureEpochState(g);
      render();
      if (arg === "altar" && !g.altarHintShown && (g.altarUnlocked || g.souls > 0)) {
        g.altarHintShown = true;
        persist();
        modal("ghostHelp");
      }
      return;
    case "epochSelect": {
      const idx = Number(arg);
      if (Number.isInteger(idx) && idx >= 0 && idx <= 3) {
        ui.epochViewIdx = idx;
        render();
      }
      return;
    }
    case "openChronicle": {
      if (!g?.allWorldsDestroyed) return;
      ui.epochEvent = {
        type: "allWorldsDestroyed",
        collapsedWorld: (g.worldIndex ?? 7) + 1,
        totalDay: W.worldDayTotal(g),
      };
      modal("epochEvent");
      return;
    }
    case "newExpedition":
      modal("reset");
      return;
    case "altarTown": {
      const list = screen.querySelector(".altar-towns");
      const top = list?.scrollTop || 0;
      ui.altarCity = Number(arg);
      render();
      const next = screen.querySelector(".altar-towns");
      if (next) {
        next.scrollTop = top;
        next.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
      }
      return;
    }
    case "altarSort":
      ui.altarAscending = !ui.altarAscending;
      render();
      screen.querySelector(".altar-towns").scrollTop = 0;
      return;
    case "altarStep":
      changeAltarStrength(arg);
      return;
    case "summonGhosts": {
      const city = screen.querySelector("[data-altar-city]");
      const amount = screen.querySelector("[data-ghost-amount]");
      if (!city || !amount) return;
      const r = W.summonGhosts(g, Number(city.dataset.altarCity), amount.valueAsNumber);
      if (!showResult(r)) return;
      ui.altarCity = Number(city.dataset.altarCity);
      ui.altarAmount = null;
      render();
      if (r.epochEvent) {
        ui.epochEvent = r.epochEvent;
        delete g.pendingEpochEvent;
        modal("epochEvent");
      }
      persist();
      return;
    }
    case "focusGhost": {
      const unit = g.ghosts?.find(u => u.id === Number(arg));
      if (!unit) return;
      ui.peekPlane = W.isShadow(W.party(g)) ? 0 : null;
      ui.pane = null;
      ui.full = false;
      setCell(unit, true);
      navigation("map");
      return;
    }
    case "ghostStep": {
      const r = W.stepGhost(g, Number(arg), Number(extra), Number(extra2));
      if (!showResult(r)) return;
      setCell(r.unit);
      updateMap("ghostStep");
      if (g.pendingEpochEvent) {
        ui.epochEvent = g.pendingEpochEvent;
        delete g.pendingEpochEvent;
        modal("epochEvent");
      }
      persist();
      return;
    }
    case "openDarkMagic":
      close();
      ui.veilTab = "magic";
      navigation("magic");
      return;
    case "openPilgrimageTab":
      close();
      ui.kingdomTab = "pilgrimage";
      navigation("kingdoms");
      return;
    case "bribeSort":
      if (ui.bribeSort === arg) {
        ui.bribeDir = ui.bribeDir === "asc" ? "desc" : "asc";
      } else {
        ui.bribeSort = arg;
        ui.bribeDir = arg === "name" || arg === "cost" ? "asc" : "desc";
      }
      drawDialog();
      return;
    case "bribeFilter":
      ui.bribeFilter = arg || "all";
      drawDialog();
      return;
    case "bribeRep": {
      const r = W.bribeReputation(g, Number(arg));
      if (showResult(r)) {
        persist();
        render();
        if (ui.modal) drawDialog();
      }
      return;
    }
    case "darkSpell": {
      if (arg === "cityWaygate") {
        modal("cityWaygate");
        return;
      }
      if ((arg === "shadowPath" || arg === "enterVeil") && W.activeArmy(g)) {
        ui.pendingArmySpell = { kind: arg };
        modal("confirmArmySpell");
        return;
      }
      let r = null;
      if (arg === "shadowPath") r = W.castShadowPath(g);
      else if (arg === "enterVeil") r = W.castEnterVeilCity(g);
      if (showResult(r)) {
        if (arg === "enterVeil") ui.peekPlane = null;
        if (arg === "shadowPath" || arg === "enterVeil") {
          setCell(W.party(g), true);
          persist();
          navigation("map");
        } else {
          persist();
          render();
        }
      }
      return;
    }
    case "darkTeleport": {
      if (W.activeArmy(g)) {
        ui.pendingArmySpell = { kind: "teleportCity", cityId: Number(arg) };
        modal("confirmArmySpell");
        return;
      }
      const r = W.castTeleportCity(g, Number(arg));
      if (showResult(r)) {
        setCell(W.party(g), true);
        persist();
        navigation("map");
      }
      return;
    }
    case "confirmArmySpell": {
      const req = ui.pendingArmySpell;
      ui.pendingArmySpell = null;
      close();
      if (!req) return;
      let r = null;
      if (req.kind === "shadowPath") r = W.castShadowPath(g);
      else if (req.kind === "enterVeil") r = W.castEnterVeilCity(g);
      else if (req.kind === "teleportCity") r = W.castTeleportCity(g, req.cityId);
      if (showResult(r)) {
        if (req.kind === "enterVeil") ui.peekPlane = null;
        setCell(W.party(g), true);
        persist();
        navigation("map");
      }
      return;
    }
    case "doPilgrimage": {
      const r = W.pilgrimageConsecrate(g);
      if (showResult(r)) {
        persist();
        if (ui.view === "map" && screen.querySelector("#world-map")) updateMap();
        else render();
      }
      return;
    }
    case "openWorldMap":
      if (g && ui.view === "map") modal("worldMap");
      return;
    case "mapLayer":
    case "mapLayerOnly":
    case "mapLayersAll":
    case "mapLayersNone": {
      const next =
        key === "mapLayer"
          ? W.setMapLayer(arg)
          : key === "mapLayerOnly"
            ? W.setOnlyMapLayer(arg)
            : W.setAllMapLayers(key === "mapLayersAll");
      redrawOverview();
      if (ui.modal === "worldMap") {
        for (const cb of dialog.querySelectorAll('input[type="checkbox"][data-act^="mapLayer:"]')) {
          const key = cb.dataset.act.split(":")[1];
          cb.checked = !!next[key];
        }
        const bigCanvas = dialog.querySelector("#world-map-big");
        if (bigCanvas) renderWorldOverview(bigCanvas);
      }
      return;
    }
    case "map":
      if (arg === "dock") {
        ui.full = false;
        ui.pane = null;
        placeWindows();
        return;
      }
      if (arg === "full") {
        ui.full = !ui.full;
        ui.pane = null;
        placeWindows();
        return;
      }
      if (arg === "rich") {
        ui.rich = !ui.rich;
        placeWindows();
        refreshMap();
        return;
      }
      if (arg === "roads") {
        ui.roads = !ui.roads;
        updateMap();
        return;
      }
      if (arg === "plane") {
        const own = W.isShadow(W.party(g)) ? 1 : 0;
        const cur = ui.peekPlane ?? own;
        const next = cur === 1 ? 0 : 1;
        ui.border = null;
        ui.peekPlane = next === own ? null : next;
        updateMap();
        return;
      }
      atlasAction(arg);
      return;
    case "step":
      walk({ x: Number(arg), y: Number(extra) });
      return;
    case "crossTile":
      close();
      walk(ui.cross);
      return;
    case "selectAlly":
      close();
      selectParty(arg);
      return;
    case "selectArmy":
      close();
      selectArmy(arg);
      return;
    case "selectGhost": {
      const c = ui.cross;
      close();
      if (c) {
        ui.pane = null;
        ui.full = false;
        setCell(c);
        updateMap();
      }
      return;
    }
    case "army":
      selectArmy(arg);
      return;
    case "armyToggle": {
      const id = Number(arg);
      ui.openArmies ??= new Set();
      if (ui.openArmies.has(id)) ui.openArmies.delete(id);
      else ui.openArmies.add(id);
      updateMap();
      return;
    }
    case "armyForm": {
      const pNow = W.party(g);
      if (!pNow) return;
      const plane = pNow.plane ? 1 : 0;
      const loose = g.parties
        .filter(
          (q) =>
            q.x === pNow.x &&
            q.y === pNow.y &&
            (q.plane ? 1 : 0) === plane &&
            !W.armyOf(g, q.id),
        )
        .map((q) => q.id);
      const r = W.formArmy(g, loose);
      if (showResult(r)) {
        persist();
        updateMap();
      }
      return;
    }
    case "armyJoin": {
      const a = W.armyById(g, arg);
      const lead = a && W.armyParties(g, a)[0];
      if (!a || !lead) return;
      const plane = lead.plane ? 1 : 0;
      const loose = g.parties
        .filter(
          (q) =>
            q.x === lead.x &&
            q.y === lead.y &&
            (q.plane ? 1 : 0) === plane &&
            !W.armyOf(g, q.id),
        )
        .map((q) => q.id);
      const r = W.joinArmy(g, a.id, loose);
      if (showResult(r)) {
        persist();
        updateMap();
      }
      return;
    }
    case "armyJoinPick":
      ui.joinParty = Number(arg);
      modal("armyJoinPick");
      return;
    case "armyJoinOne": {
      if (ui.modal === "armyJoinPick") close();
      const r = W.joinArmy(g, Number(arg), Number(extra));
      if (showResult(r)) {
        persist();
        updateMap();
      }
      return;
    }
    case "armyLeave": {
      const r = W.leaveArmy(g, Number(arg));
      if (showResult(r)) {
        persist();
        updateMap();
      }
      return;
    }
    case "armyDisband": {
      const id = Number(arg);
      const r = W.disbandArmy(g, id);
      if (showResult(r)) {
        ui.openArmies.delete(id);
        persist();
        updateMap();
      }
      return;
    }
    case "armyRename":
      ui.renameArmy = Number(arg);
      modal("armyRename");
      dialog.querySelector("#army-name")?.select();
      return;
    case "nameArmy": {
      const name = document.querySelector("#army-name")?.value.trim();
      if (name && W.renameArmy(g, ui.renameArmy, name)) {
        close();
        persist();
        render();
        msg(t("Название армии сохранено.", "Army renamed."));
      }
      return;
    }
    case "partyRename":
      ui.renameParty = Number(arg);
      modal("partyRename");
      dialog.querySelector("#party-name").select();
      return;
    case "company":
      selectParty(arg);
      return;
    case "dawn":
      modal(key);
      return;
    case "unload":
      close();
      act("deliver");
      return;
    case "study":
      ui.heroId = Number(arg);
      if (["talent", "family", "skills", "gear"].includes(extra)) {
        ui.heroSections[extra] = true;
        saveHeroSections();
      }
      navigation("heroes");
      if (extra === "rebirth") return action("rebirth");
      {
        const d = document.querySelector(
          '.hero-detail details[data-topic="' + extra + '"]',
        );
        if (d) {
          d.open = true;
          d.scrollIntoView({ block: "center" });
        }
      }
      return;
    case "localTown":
      ui.townTab = "manage";
      ui.routeDraft = null;
      ui.cityId = cityAt(g)?.id;
      navigation("town");
      return;
    case "replace": {
      const swap = J.replacement(g);
      if (!swap) return;
      ui.heroId = swap.fresh.id;
      applySlot(swap.slot);
      msg(
        H.heroName(swap.fresh, lang) +
          t(" в строю · место ", " in formation · slot ") +
          swap.slot,
      );
      return;
    }
    case "kingdomTab":
      ui.kingdomTab = ["orders", "map", "pilgrimage"].includes(arg) ? arg : "list";
      if (ui.kingdomTab === "map") ui.polCam = null;
      render();
      return;
    case "kingdomFilter":
      ui.kingdomFilter = arg || "all";
      render();
      return;
    case "orderSort":
      ui.orderSort = arg;
      render();
      return;
    case "gotoTarget": {
      const target = g.enemies.find(e => e.id === Number(arg) && !e.plane);
      if (target) showSurface(target);
      return;
    }
    case "kingdomSort":
      if (ui.kingdomSort === arg) {
        ui.kingdomDir = ui.kingdomDir === "asc" ? "desc" : "asc";
      } else {
        ui.kingdomSort = arg;
        ui.kingdomDir = arg === "name" || arg === "cost" ? "asc" : "desc";
      }
      render();
      return;
    case "polZoom": {
      const polCanvas = document.querySelector("#political-map");
      if (!polCanvas) return;
      const r = polCanvas.getBoundingClientRect();
      if (arg === "seen" || arg === "all") {
        ui.polCam = W.defaultPoliticalCam(g, r.width, r.height, arg);
      } else if (ui.polCam) {
        ui.polCam.scale = Math.max(
          2,
          Math.min(48, ui.polCam.scale * (arg === "in" ? 1.35 : 0.74)),
        );
      }
      polCanvas.dispatchEvent(new Event("political-zoom"));
      return;
    }
    case "inspectKingdom":
      ui.dossierId = Number(arg);
      modal("kingdomDossier");
      return;
    case "openKingdoms":
      close();
      ui.kingdomTab = "list";
      navigation("kingdoms");
      return;
    case "gotoCity": {
      const c = (g.sites || []).find((s) => s.type === "city" && s.id === Number(arg));
      if (!c) return;
      showSurface(c);
      return;
    }
    case "focusKingdom": {
      const k = W.kingdomById(g, Number(arg));
      if (!k) return;
      const seen = W.factionCities(g, k.id)
        .filter((c) => g.seen[W.idx(c.x, c.y, g)])
        .sort((a, b) => b.humans - a.humans);
      if (!seen.length) {
        msg(
          t(
            "Города этого королевства ещё не разведаны.",
            "No cities of this kingdom have been explored yet.",
          ),
        );
        return;
      }
      showSurface(seen[0]);
      return;
    }
    case "askWar":
      ui.warTarget = Number(arg);
      modal("declareWar");
      return;
    case "confirmWar": {
      const r = W.declareWarOn(g, Number(arg));
      close();
      if (showResult(r)) {
        persist();
        render();
      }
      return;
    }
    case "askPeace":
      ui.warTarget = Number(arg);
      modal("proposePeace");
      return;
    case "askPeaceAll":
      modal("bulkPeace");
      return;
    case "confirmPeaceAll": {
      const r = W.proposePeaceAllWilling(g);
      if (r.ok) persist();
      msg(r[lang]);
      close();
      render();
      return;
    }
    case "confirmPeace": {
      const r = W.proposePeace(g, Number(arg));
      ui.peaceResult = r;
      if (r.ok) persist();
      render();
      modal("peaceResult");
      return;
    }
    case "split":
      if (W.blockingEnemy(g)) {
        msg(W.refusal("occupied")[lang]);
        return;
      }
      ui.transferId = 0;
      ui.checked =
        Tut.isTutorial(g) && Tut.currentStep(g)?.id === "ch3_split_company"
          ? Tut.tutorialSplitSelection(g)
          : autoMembers();
      modal("split");
      return;
    case "dest":
      ui.transferId = Number(arg);
      ui.checked = ui.transferId ? [] : autoMembers();
      drawDialog();
      return;
    case "fillParty":
      ui.checked = autoMembers();
      drawDialog();
      return;
    case "clearParty":
      ui.checked = [];
      drawDialog();
      return;
    case "allParty":
      ui.checked = W.crew(g).map((q) => q.id);
      drawDialog();
      return;
    case "transfer": {
      const tutSplitErr = Tut.blockTransferReason(g, ui.checked);
      if (tutSplitErr) {
        drawDialog();
        msg(tutSplitErr);
        return;
      }
      const r = W.transfer(g, ui.checked, ui.transferId);
      if (showResult(r)) {
        close();
        if (!ui.transferId) W.chooseParty(g, g.parties.at(-1).id);
        ui.heroId = null;
        setCell(W.party(g), true);
        persist();
        render();
      }
      return;
    }
    case "nameParty": {
      const name = document
        .querySelector("#party-name")
        .value.replace(/[<>\x00-\x1f\x7f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 36);
      if (name) {
        g.parties.find((q) => q.id === ui.renameParty).name = name;
        close();
        persist();
        render();
        msg(t("Название сохранено.", "Company renamed."));
      } else {
        msg(t("Введите корректное название (без символа <).", "Enter a valid name (without <)."));
      }
      return;
    }
    case "showCity": {
      const c = W.cities(g).find((s) => s.id === Number(arg));
      if (c) {
        ui.cityId = c.id;
        navigation("map");
        setCell(c, true);
        updateMap();
      }
      return;
    }
    case "showSite": {
      const s = g.sites.find((o) => o.id === Number(arg));
      if (s) {
        navigation("map");
        setCell(s, true);
        updateMap();
      }
      return;
    }
    case "inspectCity":
      ui.cityId = Number(arg);
      ui.townTab = "manage";
      ui.routeDraft = null;
      navigation("town");
      return;
    case "hero":
      ui.heroId = Number(arg);
      if (ui.modal === "prepare") {
        const switched = focusPreparedFighterForEdit();
        navigation("heroes");
        if (switched) {
          persist();
          updateMap(null, false);
        }
      } else if (ui.view === "map" && ui.heroesOpen && !ui.modal) syncHeroes();
      else render();
      showHero(screen);
      if (window.innerWidth < 760)
        document
          .querySelector(".hero-detail")
          ?.scrollIntoView({ behavior: "smooth" });
      return;
    case "openRoster": {
      const switched = focusPreparedFighterForEdit();
      if (switched) ui.heroId = null;
      navigation("heroes");
      if (switched) {
        persist();
        updateMap(null, false);
      }
      return;
    }
    case "heroOrder": {
      const team = W.crew(g),
        h = chosenHero(g, ui),
        to = team[team.indexOf(h) + Number(arg)];
      if (to) {
        const a = g.heroes.indexOf(h),
          b = g.heroes.indexOf(to);
        [g.heroes[a], g.heroes[b]] = [to, h];
        ui.heroId = h.id;
        persist();
        render();
      }
      return;
    }
    case "saveName": {
      const r = H.renameHero(
        chosenHero(g, ui),
        document.querySelector("#given").value,
        document.querySelector("#surname").value,
      );
      if (showResult(r)) {
        close();
        persist();
        if (ui.view === "map" && ui.heroesOpen) updateMap();
        else render();
      }
      return;
    }
    case "askReroll": {
      const slot = Number(arg);
      const cur = chosenHero(g, ui);
      const tal = cur?.talentList?.[slot];
      if (!tal || tal.bonusLevel < 2) {
        msg(
          t(
            "Для сброса нужен талант 2-го тира или выше.",
            "A talent must be tier 2 or higher to reroll.",
          ),
        );
        return;
      }
      ui.rerollSlot = slot;
      modal("confirmReroll");
      return;
    }
    case "reroll": {
      const r = H.rerollTalent(chosenHero(g, ui), Number(arg), () =>
        W.random(g),
      );
      if (ui.modal === "confirmReroll") close();
      if (showResult(r)) {
        persist();
        if (ui.view === "map" && ui.heroesOpen) {
          updateMap();
        } else render();
        msg(
          H.talentText(r.talent, lang) +
            " (" +
            t("т", "T") +
            r.talent.bonusLevel +
            ")",
        );
      }
      return;
    }
    case "rebirth":
      ui.rbAlloc = { str: 0, dex: 0, mag: 0, chr: 0 };
      modal("rebirth");
      return;
    case "rbStat": {
      const h = chosenHero(g, ui);
      const gain = H.rebirthGain(h);
      if (!H.ATTRIBUTES.includes(arg) || !gain) return;
      ui.rbAlloc = ui.rbAlloc || { str: 0, dex: 0, mag: 0, chr: 0 };
      const delta = Number(extra) || 0;
      const curSum = H.ATTRIBUTES.reduce((s, k) => s + (ui.rbAlloc[k] || 0), 0);
      if (delta > 0) {
        if (h[arg] + (ui.rbAlloc[arg] || 0) >= H.MANUAL_REBIRTH_CAP) return;
        if (curSum >= gain) return;
        if ((g.souls || 0) < (curSum + 1) * W.DARK_COSTS.rebirthStat.souls) return;
        ui.rbAlloc[arg] = (ui.rbAlloc[arg] || 0) + 1;
      } else if (delta < 0 && (ui.rbAlloc[arg] || 0) > 0) {
        ui.rbAlloc[arg]--;
      }
      drawDialog();
      return;
    }
    case "rbStatReset":
      ui.rbAlloc = { str: 0, dex: 0, mag: 0, chr: 0 };
      drawDialog();
      return;
    case "rebirthWorkshop":
      modal("rebirthWorkshop");
      return;
    case "workshopPick": {
      const h = g.heroes.find((q) => q.id === Number(arg));
      const p = h && g.parties.find((q) => q.id === h.partyId);
      if (!h || !p || g.battle) return;
      close();
      W.chooseParty(g, p.id);
      const parentArmy = W.armyOf(g, p.id);
      if (parentArmy) ui.openArmies.add(parentArmy.id);
      ui.heroId = h.id;
      ui.cityId = null;
      ui.view = "map";
      ui.heroesOpen = true;
      if (h.groupId === 0) ui.reserveOpen = true;
      setCell(p, true);
      persist();
      if (screen.querySelector("#world-map")) updateMap(null, true);
      else render();
      showHero(screen);
      screen
        .querySelector('.heroes-window .roster-row[aria-pressed="true"]')
        ?.scrollIntoView({ block: "nearest" });
      return;
    }
    case "confirmRebirth": {
      const h = chosenHero(g, ui);
      if (!W.canRebirth(g, h)) return;
      const res = W.rebirth(g, h.id, ui.rbAlloc);
      if (showResult(res)) {
        ui.rbAlloc = { str: 0, dex: 0, mag: 0, chr: 0 };
        close();
        W.fillRanks(g, g.selected);
        persist(true);
        if (ui.view === "map" && ui.heroesOpen) updateMap();
        else render();
        const gained = Object.entries(res.bonuses || {})
          .filter(([, v]) => v > 0)
          .map(([k, v]) => H.label(k, lang) + " +" + v)
          .join(", ");
        msg(
          t("Перерождение завершено", "Rebirth complete") +
            (gained ? " · " + gained + "." : "."),
        );
      }
      return;
    }
    case "parentA":
    case "parentB": {
      if (ui.modal !== "family") return;
      const tops = [...dialog.querySelectorAll(".parent-list")].map(el => el.scrollTop);
      if (key === "parentA" && ui.parentA !== Number(arg)) {
        ui.parentB = null;
        tops[1] = 0;
      }
      ui[key] = Number(arg);
      resetChildOpt(ui);
      drawDialog();
      dialog.querySelectorAll(".parent-list").forEach((el,i) => el.scrollTop = tops[i]);
      dialog.querySelector('[data-act="'+key+':'+Number(arg)+'"]')?.focus({preventScroll:true});
      return;
    }
    case "childSex": {
      if (ui.modal !== "family") return;
      ui.childOpt = ui.childOpt || { sex: 0, ratePoints: {}, talents: {} };
      const v = Number(arg);
      ui.childOpt.sex = v === 1 || v === 2 ? v : 0;
      drawDialog();
      return;
    }
    case "childRate": {
      if (ui.modal !== "family") return;
      ui.childOpt = ui.childOpt || { sex: 0, ratePoints: {}, talents: {} };
      ui.childOpt.ratePoints = ui.childOpt.ratePoints || {};
      const rk = arg + ":" + extra;
      const delta = Number(extra2) || 0;
      const cur = ui.childOpt.ratePoints[rk] || 0;
      const next = Math.max(0, cur + delta);
      if (next > 0) ui.childOpt.ratePoints[rk] = next;
      else delete ui.childOpt.ratePoints[rk];
      drawDialog();
      return;
    }
    case "childTalent": {
      if (ui.modal !== "family") return;
      ui.childOpt = ui.childOpt || { sex: 0, ratePoints: {}, talents: {} };
      ui.childOpt.talents = ui.childOpt.talents || {};
      const slot = Number(arg);
      const pick = Number(extra);
      if (pick === 0 || pick === 1) ui.childOpt.talents[slot] = pick;
      else delete ui.childOpt.talents[slot];
      drawDialog();
      return;
    }
    case "familySort": {
      if (ui.modal !== "family") return;
      cycleFamilySort(ui);
      drawDialog();
      dialog.querySelectorAll(".parent-list").forEach((el) => (el.scrollTop = 0));
      return;
    }
    case "familyDarkPair": {
      if (ui.modal !== "family") return;
      const tops = [...dialog.querySelectorAll(".parent-list")].map(el => el.scrollTop);
      ui.darkPair = !ui.darkPair;
      const sel = familySelection(g, ui);
      if (!sel.b) {
        ui.parentB = null;
        resetChildOpt(ui);
      }
      drawDialog();
      dialog.querySelectorAll(".parent-list").forEach((el,i) => el.scrollTop = tops[i]);
      return;
    }
    case "childReset":
      if (ui.modal !== "family") return;
      resetChildOpt(ui);
      drawDialog();
      return;
    case "makeChild": {
      if (ui.modal !== "family" || W.can(g, "family")) return;
      const { a, b } = familySelection(g, ui);
      if (!a || !b) return;
      const plan = H.inheritance(a, b);
      const summary = familyOverridesSummary(g, ui, plan, a, b);
      if ((g.souls || 0) < summary.souls) {
        msg(W.refusal("soulsLow")[lang]);
        return;
      }
      const r = H.makeChild(
        a,
        b,
        {
          id: g.nextHero,
          party: W.party(g),
          settlement: cityAt(g),
          parties: g.parties,
          campaign: g,
          overrides: summary.overrides,
          allowDarkPair: summary.darkPair,
          demonBlood: 0,
        },
        () => W.random(g),
      );
      if (showResult(r)) {
        if (summary.souls > 0) g.souls = Math.max(0, (g.souls || 0) - summary.souls);
        const totalBlood = (r.inheritedBlood || 0) + summary.blood;
        if (totalBlood > 0) {
          r.hero.demonBlood = 0;
          r.hero.monsterHuman = false;
          W.addDemonBlood(g, r.hero, totalBlood);
        }
        resetChildOpt(ui);
        ui.darkPair = false;
        g.nextHero++;
        g.heroes.push(r.hero);
        W.chooseParty(g, r.hero.partyId);
        const parentArmy = W.armyOf(g, r.hero.partyId);
        if (parentArmy) ui.openArmies.add(parentArmy.id);
        W.fillRanks(g, g.selected);
        ui.heroId = r.hero.id;
        W.note(
          g,
          "В семье появился наследник" +
            (r.hero.demonBlood > 0 ? " (кровь демонов " + r.hero.demonBlood + "%)." : "."),
          "An heir joined the family" +
            (r.hero.demonBlood > 0 ? " (demon blood " + r.hero.demonBlood + "%)." : "."),
        );
        persist(true);
        navigation("heroes");
        msg(H.heroName(r.hero, lang));
      }
      return;
    }
    case "inventory":
      if (!g.battle) { openForge(g,ui,Number(arg)); modal("forge"); }
      return;
    case "ig": {
      if(ui.modal!=="forge") return;
      const saved = [".ig-faces",".ig-strip",".ig-donors"].map(s=>[s,dialog.querySelector(s)?.scrollLeft||0]);
      const changed=handleForge(g,ui,arg,extra);
      if (changed) {
        A.playSfx("forge");
        if (Tut.isTutorial(g)) {
          Tut.syncTutorialWorld(g, ui, "forge:" + arg);
          if (Tut.currentStep(g)?.mode === "finish" && ui.modal === "forge") close();
        }
        persist();
        render();
      } else if (Tut.isTutorial(g) || !updateForgeSelection(dialog, g, ui.inventory, arg)) drawDialog();
      for (const [selector,left] of saved) {
        const row=dialog.querySelector(selector);
        if(row) row.scrollLeft=left;
      }
      if (["tab","workMode","item","slot","craft","back","donor","off","recycle","storeBulk","openStore","reforgeGroup"].includes(arg))
        dialog.querySelector(".dialog-body").scrollTop=0;
      return;
    }
    case "dummy":
      modal("dummy");
      return;
    case "launchBattle":
    case "quickBattle": {
      const e = W.engageableEnemy(g);
      if (!e || g.battle) return;
      const isArmy = !!(e.factionId > 0);
      const gb =
        g.groupBattle &&
        g.groupBattle.enemyId === e.id &&
        !!g.groupBattle.isArmy === isArmy &&
        g.groupBattle.activePartyId === g.selected &&
        g.groupBattle.activeSlice > 0
          ? g.groupBattle
          : null;
      if (gb) W.refreshGroupSnapshot(g, g.selected);
      const levelToFight = gb ? gb.activeSlice : e.level;
      const rng = () => W.random(g);
      const b = B.createBattle(g.heroes, levelToFight, {
        partyId: g.selected,
        enemyPartyId: e.id,
        kingdomArmy: isArmy,
        victories: e.victories || 0,
        enemyFactionId: e.factionId || 0,
        boss: !isArmy && !!e.boss,
        shadowBoss: !isArmy && !!e.shadowBoss,
        rng,
      });
      if (b.status === "invalid") {
        msg(B.combatRuleText(b.error, lang));
        return;
      }
      if (gb) b.groupSlice = levelToFight;
      nextTurnAt = 0;
      battleMarks(b);
      g.battle = b;
      if (key === "launchBattle" && Tut.isTutorial(g)) {
        Tut.prepareTutorialBattle(g);
      }
      ui.rates = false;
      ui.auto = false;
      if (key === "quickBattle") {
        for (let k = 0; k < 1000 && b.status === "active"; k++)
          B.takeAction(b, "auto", null, rng);
        if (b.status !== "active") {
          finishBattle();
          return;
        }
      }
      persist();
      navigation("battle");
      return;
    }
    case "inspectUnit":
      ui.inspectedId = Number(arg);
      modal("unit");
      return;
    case "lineup":
      T.plan(g).forEach((h, i) => {
        g.heroes.find((q) => q.id === h.id).partyPosition = i + 1;
      });
      persist();
      if (ui.view === "map" && ui.heroesOpen) updateMap();
      else render();
      return;
    case "openPlanner": {
      plannerRunId++;
      const sig = W.crew(g)
        .filter((h) => h.groupId === 1)
        .sort((a, b) => a.partyPosition - b.partyPosition)
        .map((h) => `${h.id}:${h.partyPosition}:${h.weapon.equipmentClass}:${h.weapon.level}:${h.armour.level}`)
        .join("|");
      const prevSt = ui.planner;
      const sameSig = prevSt && prevSt.partyId === g.selected && prevSt.sig === sig;
      ui.planner = {
        tab: prevSt?.tab || "now",
        useReserve: sameSig ? !!prevSt.useReserve : false,
        allowOffSlot: !!prevSt?.allowOffSlot,
        trials: prevSt?.trials || 10,
        partyId: g.selected,
        sig,
        combat: sameSig ? prevSt.combat : null,
        combatPick: sameSig ? (prevSt.combatPick || 0) : 0,
        running: false,
      };
      if (ui.modal === "prepare") ui.plannerReturn = "prepare";
      else ui.plannerReturn = null;
      modal("planner");
      return;
    }
    case "plannerTab": {
      if (!ui.planner || ui.planner.running) return;
      if (["now", "potential", "combat"].includes(arg)) {
        ui.planner.tab = arg;
        drawDialog();
      }
      return;
    }
    case "plannerScope": {
      if (!ui.planner || ui.planner.running) return;
      ui.planner.useReserve = arg === "1";
      drawDialog();
      return;
    }
    case "plannerPick": {
      if (!ui.planner || ui.planner.running) return;
      const idx = Number(arg);
      if (ui.planner.combat?.top3?.[idx]) {
        ui.planner.combatPick = idx;
        drawDialog();
      }
      return;
    }
    case "plannerCombatStop": {
      plannerRunId++;
      if (ui.planner) {
        if (ui.planner._search && ui.planner.combat) {
          const cur = ui.planner._search.ensureCurrent();
          ui.planner.combat.currentEntry = cur;
          ui.planner.combat.currentCeiling = cur ? cur.ceiling : 0;
          ui.planner.combat.top3 = ui.planner._search.top3.slice();
        }
        ui.planner._search = null;
        ui.planner.running = false;
        drawDialog();
      }
      return;
    }
    case "plannerCombatRun": {
      if (!ui.planner || ui.planner.running) return;
      const runId = ++plannerRunId;
      const st = ui.planner;
      st.running = true;
      st.combat = null;
      st.combatPick = 0;
      const search = T.createCombatSearch(g, { trials: st.trials });
      st._search = search;
      if (search.done) {
        st._search = null;
        st.running = false;
        drawDialog();
        return;
      }
      drawDialog();
      const yieldUi = () => new Promise((resolve) => setTimeout(resolve, 0));
      (async () => {
        while (!search.done) {
          if (runId !== plannerRunId || ui.modal !== "planner" || ui.planner !== st) return;
          const chunkStart = performance.now();
          let snap = null;
          while (!search.done && performance.now() - chunkStart < 28) {
            snap = search.step();
          }
          if (snap) {
            st.combat = {
              currentCeiling: snap.currentCeiling,
              currentEntry: snap.currentEntry,
              top3: snap.top3.slice(),
              tested: snap.index,
              total: snap.total,
              trials: search.trials,
            };
            const pct = Math.round((100 * snap.index) / Math.max(1, snap.total));
            const progBox = dialog.querySelector("[data-pl-progress]");
            const progText = dialog.querySelector("[data-pl-progress-text]");
            const progPct = dialog.querySelector("[data-pl-progress-pct]");
            const progFill = dialog.querySelector("[data-pl-progress-fill]");
            if (progBox) progBox.hidden = false;
            if (progPct) progPct.textContent = pct + "%";
            if (progFill) progFill.style.width = pct + "%";
            if (progText) {
              const bestC = snap.top3[0]?.ceiling ?? snap.currentCeiling;
              progText.textContent =
                t("Проверено расстановок: ", "Formations tested: ") +
                snap.index +
                " / " +
                snap.total +
                t(" · Лучший потолок: ур. ", " · Best ceiling: Lv. ") +
                bestC;
            }
          }
          await yieldUi();
        }
        if (runId !== plannerRunId || ui.modal !== "planner" || ui.planner !== st) return;
        st._search = null;
        st.running = false;
        st.combatPick = 0;
        drawDialog();
      })();
      return;
    }
    case "plannerApply": {
      if (!ui.planner || ui.planner.running) return;
      const st = ui.planner;
      let spec = null;
      if (st.tab === "now") {
        const res = T.planSmartNow(g, { useReserve: st.useReserve, allowOffSlot: st.allowOffSlot });
        if (res && res.changed) {
          spec = {
            partyId: g.selected,
            slots: res.slots.map((s) => ({ heroId: s.heroId, pos: s.pos })),
          };
        }
      } else if (st.tab === "potential") {
        const res = T.planSmartPotential(g, { useReserve: st.useReserve, allowOffSlot: st.allowOffSlot });
        if (res && res.changed) {
          spec = {
            partyId: g.selected,
            slots: res.slots.map((s) => ({ heroId: s.heroId, pos: s.pos, targetClass: s.targetClass })),
          };
        }
      } else if (st.tab === "combat") {
        const pick = st.combat?.top3?.[st.combatPick];
        if (pick && !pick.isCurrent) {
          spec = {
            partyId: g.selected,
            slots: pick.slots.map((s) => ({ heroId: s.heroId, pos: s.pos })),
          };
        }
      }
      if (!spec) return;
      const out = W.applySmartFormation(g, spec);
      if (!out.ok) {
        msg(out[lang] || t("Не удалось применить строй.", "Could not apply formation."));
        return;
      }
      persist();
      msg(out[lang]);
      close();
      if (ui.view === "map" && ui.heroesOpen) updateMap();
      else if (ui.modal === "prepare") drawDialog();
      else render();
      return;
    }
    case "rate":
      ui.speed = Number(arg);
      try {
        localStorage.setItem(speedKey, String(ui.speed));
      } catch {}
      ui.rates = false;
      nextTurnAt = 0;
      if (animating) updatePace();
      else render();
      return;
    case "speed":
      ui.rates = !ui.rates;
      if (animating) updatePace();
      else render();
      return;
    case "openTournament":
      ui.tourDiagId = null;
      modal("tournament");
      return;
    case "tourStart": {
      const r = W.startTournament(g);
      if (showResult(r)) {
        ui.tourDiagId = null;
        persist();
        render();
        modal("tournament");
      }
      return;
    }
    case "tourDiag": {
      const mid = Number(arg);
      ui.tourDiagId = ui.tourDiagId === mid ? null : mid;
      drawDialog();
      return;
    }
    case "tourFast": {
      const r = W.runTournamentFastMatch(g, Number(arg));
      if (!showResult(r)) return;
      persist(true);
      if (r.settled) {
        ui.result = r.report;
        ui.reopenTournament = true;
        ui.tourDiagId = null;
        render();
        modal("result");
      } else {
        battleMarks(r.battle);
        nextTurnAt = 0;
        ui.tourPaused = false;
        ui.tourForceConfirm = false;
        ui.rates = false;
        ui.auto = false;
        close();
        navigation("battle");
        msg(r[lang]);
      }
      return;
    }
    case "tourWatch": {
      const r = W.prepareTournamentMatch(g, Number(arg));
      if (!showResult(r)) return;
      battleMarks(r.battle);
      nextTurnAt = 0;
      ui.tourPaused = false;
      ui.tourForceConfirm = false;
      ui.rates = false;
      ui.auto = false;
      persist();
      close();
      navigation("battle");
      return;
    }
    case "tourPause":
      if (!g.battle?.tournament) return;
      ui.tourPaused = !ui.tourPaused;
      ui.tourForceConfirm = false;
      if (ui.tourPaused) clearTimeout(combatTimer);
      render();
      return;
    case "tourForceAsk":
      if (!g.battle?.tournament || g.battle.round < 10) return;
      ui.tourForceConfirm = true;
      clearTimeout(combatTimer);
      render();
      return;
    case "tourForceCancel":
      if (!g.battle?.tournament) return;
      ui.tourForceConfirm = false;
      render();
      return;
    case "tourForceConfirm": {
      if (!g.battle?.tournament || g.battle.round < 10) return;
      ui.tourForceConfirm = false;
      clearTimeout(combatTimer);
      const r = B.forceFinishTournamentBattle(g.battle);
      if (showResult(r)) {
        persist();
        finishBattle();
      }
      return;
    }
    case "auto":
      if (g.battle?.tournament) return;
      ui.rates = false;
      ui.auto = !ui.auto;
      if (animating) {
        const btn = screen.querySelector('[data-act="auto"]');
        btn.lastChild.textContent = ui.auto
          ? t("Остановить авто", "Stop auto")
          : t("Автобой", "Auto battle");
      } else render();
      return;
    case "combat":
      if (g.battle?.tournament) return;
      doCombat(arg);
      return;
    case "battleTarget": {
      if (g.battle?.tournament) return;
      const a = B.currentUnit(g.battle);
      if (a?.groupId === 1)
        doCombat(a.partyPosition === 5 ? "swap" : "attack", Number(arg));
      return;
    }
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (b && !b.disabled) action(b.dataset.act);
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      dialog.dataset.view === "forge" ||
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    ) {
      close();
      scheduleCombat();
    }
  }
});
dialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  close();
  scheduleCombat();
});
screen.addEventListener("wheel", e => {
  if (e.ctrlKey || e.metaKey || !e.deltaY || !e.target.matches("[data-ghost-amount], [data-ghost-range]")) return;
  e.preventDefault();
  changeAltarStrength(e.deltaY < 0 ? 100 : -100);
}, { passive: false });
document.addEventListener("input", (e) => {
  const input = e.target;
  if (input.matches("[data-ghost-amount], [data-ghost-range]")) {
    const amount = screen.querySelector("[data-ghost-amount]");
    const slider = screen.querySelector("[data-ghost-range]");
    if (input === slider) amount.value = slider.value;
    else slider.value = amount.value;
    const cityId = Number(amount.closest("[data-altar-city]").dataset.altarCity);
    ui.altarAmount = amount.valueAsNumber || 0;
    screen.querySelector("[data-altar-cost]").innerHTML = altarCost(g, cityId, ui.altarAmount);
    return;
  }
  if (input.dataset.audioVol) {
    const channel = input.dataset.audioVol;
    const wasOn = channel === "music" ? A.musicOn() : A.sfxOn();
    const wasAny = A.anyAudioOn();
    const prefKey = channel === "music" ? "musicVolume" : "sfxVolume";
    A.setAudioPref(prefKey, input.value);
    const out = input.parentElement?.querySelector("output");
    if (out) out.textContent = input.value + "%";
    const nowOn = channel === "music" ? A.musicOn() : A.sfxOn();
    const nowAny = A.anyAudioOn();
    if (wasOn !== nowOn) {
      const rowIcon = input.closest(".audio-row")?.querySelector(".ic");
      if (rowIcon) {
        const tmp = document.createElement("span");
        tmp.innerHTML = icon(nowOn ? (channel === "music" ? "music" : "sound") : "soundOff", 16);
        if (tmp.firstElementChild) rowIcon.replaceWith(tmp.firstElementChild);
      }
    }
    if (wasAny !== nowAny) {
      syncAudioButtons();
    }
    if (channel === "sfx") A.playSfx("click");
    return;
  }
  if (input.hasAttribute("data-land-threshold")) {
    landWarning.threshold = Math.round(input.value * 5);
    input.parentElement.querySelector("output").textContent = Number(input.value).toFixed(1);
    saveWarning();
    return;
  }
  if (input.dataset.load) {
    const panel = input.closest(".cargo-panel");
    const others = [...panel.querySelectorAll("[data-load]")].reduce((s, el) => s + (el === input ? 0 : Number(el.value)), 0);
    input.value = Math.min(Number(input.value), Number(panel.dataset.free) - others);
    input.nextElementSibling.textContent = input.value;
    const total = others + Number(input.value);
    const out = panel.querySelector("[data-cargo-total]");
    if (out) out.textContent = total;
    panel.querySelector("button").disabled = !out || !total;
    return;
  }
  if (input.dataset.gbSlider && g?.groupBattle) {
    const pid = Number(input.dataset.gbSlider);
    if (W.adjustGroupSlider(g, pid, input.value)) {
      const next = W.nextGroupFighter(g, g.groupBattle);
      for (const m of g.groupBattle.members) {
        if (m.status !== "pending") continue;
        const row = dialog.querySelector('[data-gb-row="' + m.partyId + '"]');
        const sEl = dialog.querySelector('[data-gb-slider="' + m.partyId + '"]');
        const oEl = dialog.querySelector('[data-gb-val="' + m.partyId + '"]');
        const actCell = row?.querySelector(".gb-col-act");
        if (row) row.classList.toggle("is-next", !!(next && next.partyId === m.partyId));
        if (sEl && sEl !== input) sEl.value = String(m.slice);
        if (oEl) oEl.textContent = String(m.slice);
        if (actCell) actCell.innerHTML = groupActionCell(g, m, next);
        if (m.slice <= 0) {
          const cell = dialog.querySelector('[data-gb-forecast="' + m.partyId + '"]');
          if (cell) cell.innerHTML = groupForecastBadge(g, m.partyId, 0);
        }
      }
      clearTimeout(gbForecastTimer);
      gbForecastTimer = setTimeout(() => {
        if (ui.modal !== "groupBattle" || !g?.groupBattle) return;
        for (const m of g.groupBattle.members) {
          if (m.status !== "pending") continue;
          const cell = dialog.querySelector('[data-gb-forecast="' + m.partyId + '"]');
          if (cell) cell.innerHTML = groupForecastBadge(g, m.partyId, m.slice);
        }
      }, 140);
    }
    return;
  }
  if (input.hasAttribute("data-planner-trials") && ui.planner) {
    ui.planner.trials = Math.max(5, Math.min(25, Math.trunc(Number(input.value) || 10)));
    const out = dialog.querySelector("[data-pl-trials-out]");
    if (out) out.textContent = String(ui.planner.trials);
    return;
  }
  if (!input.dataset.scale) return;
  D.setDisplay(input.dataset.scale, input.value);
  input.previousElementSibling.textContent = input.value + "%";
  refreshMap();
});
document.addEventListener("change", (e) => {
  const c = e.target,
    k = c.dataset.change;
  if (c.id === "save-file") {
    readFile(c.files[0]);
    c.value = "";
    return;
  }
  if (k === "musicEnabled" || k === "sfxEnabled") {
    if (k === "musicEnabled") {
      if (c.checked && !A.musicOn()) A.toggleMusic();
      else A.setAudioPref("musicEnabled", c.checked);
      syncAudioButtons();
      if (ui.modal === "settings") drawDialog();
    } else {
      if (c.checked && !A.sfxOn()) A.toggleSfx();
      else A.setAudioPref("sfxEnabled", c.checked);
      if (c.checked) A.playSfx("click");
      syncAudioButtons();
      if (ui.modal === "settings") drawDialog();
    }
    return;
  }
  if (k === "townGlint") {
    D.setDisplay("glint",c.checked);
    refreshMap();
    return;
  }
  if (k === "warnLand") {
    landWarning.enabled = c.checked;
    dialog.querySelector("[data-land-threshold]").disabled = !c.checked;
    saveWarning();
    return;
  }
  if (k === "pauseHidden") {
    pauseHidden = c.checked;
    try {
      localStorage.setItem(pauseKey, String(pauseHidden));
    } catch {}
    A.setMusicSuspended(document.hidden && pauseHidden);
    return;
  }
  if (k === "plannerOffSlot" && ui.planner) {
    ui.planner.allowOffSlot = c.checked;
    drawDialog();
    return;
  }
  if (k === "workshopReadyOnly") {
    ui.workshopReadyOnly = c.checked;
    try {
      localStorage.setItem(workshopReadyKey, String(ui.workshopReadyOnly));
    } catch {}
    drawDialog();
    return;
  }
  if (c.dataset.transferHero) {
    const id = Number(c.dataset.transferHero);
    ui.checked = ui.checked.filter((n) => n !== id);
    if (c.checked) ui.checked.push(id);
    drawDialog();
    return;
  }
  if (!k) return;
  const n = Number(c.value);
  if (k === "company") {
    selectParty(n);
    return;
  }
  if (k === "slot") {
    applySlot(n);
    return;
  }
  if (k === "city") {
    ui.cityId = n;
    ui.routeDraft = null;
    render();
    return;
  }
  if (k.startsWith("dummy-")) {
    ui.dummy = ui.dummy || { weapon: 1, armor: 0, position: 1 };
    ui.dummy[k.slice(6)] = n;
  } else ui[k] = n;
  if (ui.modal) drawDialog();
  else render();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && ui.modal === "partyRename" && !e.isComposing) {
    e.preventDefault();
    action("nameParty");
    return;
  }
  if (e.key === "Enter" && ui.modal === "armyRename" && !e.isComposing) {
    e.preventDefault();
    action("nameArmy");
    return;
  }
  if (
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.repeat ||
    /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)
  )
    return;
  if (e.key === "Escape" && !ui.modal && ui.view !== "home") {
    e.preventDefault();
    if (ui.heroesOpen) {
      action("closeHeroes");
      return;
    }
    if (ui.view === "magic") {
      navigation("map");
      return;
    }
    if (ui.full || ui.pane) {
      ui.full = false;
      ui.pane = null;
      placeWindows();
      return;
    }
    modal("pause");
    return;
  }
  if ((!ui.modal || ui.modal === "forge") && g && !g.battle && ui.view !== "home") {
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (n) {
      e.preventDefault();
      if (ui.modal === "forge") {
        const company = T.companyList(g)[Number(n[1]) - 1];
        if (company) action("ig:party:" + company.id);
      } else {
        const entry = T.rosterEntries(g)[Number(n[1]) - 1];
        if (entry?.type === "army") selectArmy(entry.army.id);
        else if (entry?.type === "party") selectParty(entry.party.id);
      }
      return;
    }
  }
  if (ui.modal || ui.heroesOpen || ui.view !== "map" || !g) return;
  const dir = {
    ArrowLeft: [-1, 0],
    KeyA: [-1, 0],
    ArrowRight: [1, 0],
    KeyD: [1, 0],
    ArrowUp: [0, -1],
    KeyW: [0, -1],
    ArrowDown: [0, 1],
    KeyS: [0, 1],
  }[e.code];
  if (dir) {
    e.preventDefault();
    const p = W.party(g),
      c = { x: p.x + dir[0], y: p.y + dir[1] };
    if (W.valid(c.x, c.y, g)) walk(c);
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) animating?.abort();
  A.setMusicSuspended(document.hidden && pauseHidden);
  scheduleCombat();
});
render();

function placeWindows() {
  const pane = document.querySelector(".map-pane");
  if (!pane) return;
  pane.querySelector('[data-act="map:dock"]').hidden = !(ui.pane || ui.full);
  pane
    .querySelector('[data-act="map:rich"]')
    .setAttribute("aria-pressed", !!ui.rich);
  pane.classList.toggle("expanded", !!ui.full);
  pane.classList.toggle("floating", !!ui.pane && !ui.full);
  pane
    .querySelector('[data-act="map:full"]')
    .setAttribute("aria-pressed", !!ui.full);
  pane
    .querySelector('[data-act="map:roads"]')
    .setAttribute("aria-pressed", !!ui.roads);
  pane
    .querySelector('[data-act="border:all"]')
    ?.setAttribute("aria-pressed", !!ui.border);
  const state = ui.full ? null : ui.pane;
  pane.classList.toggle("moved", !!state);
  if (!state) {
    pane.removeAttribute("style");
  } else {
    const maxW = innerWidth,
      maxH = innerHeight;
    if (state.width) {
      pane.style.width = Math.min(maxW, state.width) + "px";
      pane.style.height = Math.min(maxH, state.height) + "px";
    }
    pane.style.left =
      Math.max(0, Math.min(maxW - pane.offsetWidth, state.x)) + "px";
    pane.style.top =
      Math.max(0, Math.min(maxH - pane.offsetHeight, state.y)) + "px";
  }
}
window.addEventListener("resize", () => {
  placeWindows();
  scheduleTutPaint();
});
window.addEventListener("scroll", () => scheduleTutPaint(), { passive: true });
document.addEventListener(
  "scroll",
  (e) => {
    if (e.target?.classList?.contains?.("map-side")) scheduleTutPaint();
  },
  { capture: true, passive: true },
);
let drag = null,
  skipClick = false;
document.addEventListener("pointerdown", (e) => {
  if (e.button !== 0) return;
  skipClick = false;
  const member = e.target.closest('.army-member > [data-act^="company:"]')?.closest(".army-member");
  if (member && g && !g.battle) {
    const group = member.closest(".army-group");
    if (group && member.parentNode.querySelectorAll(".army-member").length > 1) {
      drag = {type:"armyMember",id:e.pointerId,x:e.clientX,y:e.clientY,entry:member,armyId:+group.dataset.armyRow};
      return;
    }
  }
  const entry =
    e.target.closest('.company-entry > [data-act^="company:"]')?.closest("[data-roster-row]") ||
    e.target.closest('.army-head > [data-act^="army:"]')?.closest("[data-roster-row]");
  if (entry && g && !g.battle && T.rosterEntries(g).length > 1) {
    drag = {type:"roster",id:e.pointerId,x:e.clientX,y:e.clientY,entry};
    return;
  }
  let hero = e.target.closest("[data-hero]"),
    grip = e.target.closest("[data-drag]"),
    win = e.target.closest(".floating");
  const rect = win?.getBoundingClientRect();
  let size =
    rect && e.clientX > rect.right - 20 && e.clientY > rect.bottom - 20;
  if (!grip && !hero?.dataset.hero && !size) return;
  if (
    hero &&
    e.pointerType === "touch" &&
    !e.target.closest(".portrait,.fighter-art")
  )
    return;
  if (hero && e.target.closest(".portrait")) e.preventDefault();
  const type = grip?.dataset.drag || (hero ? "hero" : "pane");
  if (type === "pane" && ui.full) return;
  if (type !== "hero") win = document.querySelector(".map-pane");
  let r = win?.getBoundingClientRect();
  drag = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    type,
    hero,
    size,
    win,
    init: r && {
      x: r.left,
      y: r.top,
      width: r.width,
      height: r.height,
    },
  };
});
document.addEventListener("dragstart", (e) => {
  if (e.target.closest("[data-hero]")) e.preventDefault();
});
document.addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  let d = drag,
    x = e.clientX - d.x,
    y = e.clientY - d.y;
  if (!d.started && Math.hypot(x, y) < 5) return;
  d.started = skipClick = true;
  if (d.entry) {
    d.entry.classList.add("reordering");
    d.drop?.classList.remove("insert-before","insert-after");
    const targetSel = d.type === "armyMember" ? ".army-member" : "[data-roster-row]";
    const cand = document.elementFromPoint(e.clientX,e.clientY)?.closest(targetSel);
    const srcKind = d.entry.dataset.rosterRow?.split(":")[0];
    d.drop =
      cand &&
      cand.parentNode === d.entry.parentNode &&
      (d.type === "armyMember" || cand.dataset.rosterRow?.split(":")[0] === srcKind)
        ? cand
        : null;
    const list = d.entry.closest(".map-side") || d.entry.parentElement, rect = list.getBoundingClientRect();
    if (e.clientY < rect.top+24) list.scrollTop -= 12;
    if (e.clientY > rect.bottom-24) list.scrollTop += 12;
    if (d.drop && d.drop!==d.entry) {
      d.after = !!(d.entry.compareDocumentPosition(d.drop) & Node.DOCUMENT_POSITION_FOLLOWING);
      d.drop.classList.add(d.after?"insert-after":"insert-before");
    }
    return;
  }
  if (d.hero) {
    // Scroll gradually at the viewport or heroes window edges without recentering the whole panel.
    const hBody = d.hero.closest(".heroes-body");
    if (hBody && d.hero.closest(".roster-row")) {
      const r = hBody.getBoundingClientRect();
      if (e.clientY < r.top + 48) hBody.scrollTop -= 12;
      else if (e.clientY > r.bottom - 48) hBody.scrollTop += 12;
    } else if (!dialog.open && d.hero.closest(".roster-row") && e.clientY < 48)
      window.scrollBy({ top: -12, behavior: "instant" });
    if (!d.copy) {
      const hero = g.heroes.find(h=>h.id===+d.hero.dataset.hero);
      if (hero) for (const slot of document.querySelectorAll(".fighter[data-slot]")) {
        const n = +slot.dataset.slot, w = hero.weapon.equipmentClass;
        if (n!==5) slot.classList.add(n===w || n===w+1 ? "role-fit" : "role-dim");
      }
      let copy = d.hero.querySelector(".portrait").cloneNode(true);
      copy.className = "carried";
      Object.assign(copy.style, {
        top: e.clientY + "px",
        left: e.clientX + "px",
      });
      d.copy = copy;
      (dialog.open ? dialog : document.body).append(copy);
    }
    Object.assign(d.copy.style, {
      top: e.clientY + "px",
      left: e.clientX + "px",
    });
    d.drop?.classList.remove("drop-here");
    d.drop = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("[data-slot]");
    d.drop?.classList.add("drop-here");
  } else {
    let a = d.init;
    ui.pane = d.size
      ? {
          ...a,
          width: Math.max(245, a.width + x),
          height: Math.max(125, a.height + y),
        }
      : { ...a, x: a.x + x, y: a.y + y };
    placeWindows();
  }
});
function release(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  if (d.entry) {
    d.entry.classList.remove("reordering");
    d.drop?.classList.remove("insert-before","insert-after");
    if (e.type==="pointerup" && d.started && d.drop && d.drop!==d.entry && d.entry.isConnected && d.drop.parentNode===d.entry.parentNode) {
      const root = d.entry.closest("#company-choice"), scrollBox = root?.closest(".map-side") || root, top = scrollBox?.scrollTop || 0;
      const listTop = root?.scrollTop || 0;
      const moved =
        d.type === "armyMember"
          ? T.reorderArmyMember(g, d.armyId, +d.entry.dataset.armyMember, +d.drop.dataset.armyMember)
          : T.reorderRoster(g, d.entry.dataset.rosterRow, d.drop.dataset.rosterRow);
      if (!moved) return;
      const activeArmyLeadChanged = d.type === "armyMember" && g.selectedArmy === d.armyId;
      if (activeArmyLeadChanged) ui.heroId = null;
      persist();
      if (ui.view === "map" && screen.querySelector("#world-map")) {
        updateMap(null, activeArmyLeadChanged);
        if (screen.querySelector(".map-side")) screen.querySelector(".map-side").scrollTop = top;
        if (screen.querySelector("#company-choice")) screen.querySelector("#company-choice").scrollTop = listTop;
      } else if (root) {
        const fresh = document.createElement("template");
        fresh.innerHTML = T.companies(g, ui);
        root.replaceChildren(...fresh.content.firstElementChild.childNodes);
        if (scrollBox) scrollBox.scrollTop = top;
      }
    }
    return;
  }
  if (d.hero) document.querySelectorAll(".role-fit,.role-dim").forEach(slot=>slot.classList.remove("role-fit","role-dim"));
  d.copy?.remove();
  d.drop?.classList.remove("drop-here");
  if (
    e.type === "pointerup" &&
    d.started &&
    d.hero &&
    d.drop &&
    d.drop !== d.hero
  ) {
    let from = d.hero,
      to = d.drop;
    if (+from.dataset.slot === +to.dataset.slot) return;
    if (+to.dataset.slot === 0) [from, to] = [to, from];
    ui.heroId = Number(from.dataset.hero);
    applySlot(Number(to.dataset.slot));
  }
}
document.addEventListener("pointerup", release);
document.addEventListener("pointercancel", release);
document.addEventListener(
  "toggle",
  (e) => {
    const el = e.target;
    if (el?.matches?.(".hero-detail details[data-section]")) {
      ui.heroSections[el.dataset.section] = el.open;
      saveHeroSections();
    }
    if (el?.matches?.(".reserve-list")) {
      ui.reserveOpen = el.open;
    }
  },
  true,
);
document.addEventListener(
  "click",
  (e) => {
    if (skipClick) {
      skipClick = false;
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  },
  true,
);
