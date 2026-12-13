import {t,btn} from "./ui.mjs";
const key = "wayfarers.expedition.display";
const defaults = {all:100, labels:100, ui:100, panels:100, windows:100, combat:100, glint:false};
const prefs = {...defaults};
function clamp(n) { return Math.max(80,Math.min(160,Number(n)||100)); }
try {
  const raw = JSON.parse(localStorage.getItem(key)||"{}");
  for (const k of Object.keys(defaults)) prefs[k] = k==="glint" ? raw[k]===true : clamp(raw[k]);
} catch {}
export const glint = ()=>prefs.glint;
export const labelScale = ()=>prefs.all*prefs.labels/10000;
function apply() {
  const root = document.documentElement;
  const base = prefs.all*prefs.ui/10000;
  root.style.setProperty("--text-ui",base);
  root.style.setProperty("--text-map",labelScale());
  for(const k of ["panels","windows","combat"]) root.style.setProperty("--text-"+k,base*prefs[k]/100);
}
apply();
export function setDisplay(k,value) {
  if(k==="reset") Object.assign(prefs,defaults,{glint:prefs.glint});
  else if(Object.hasOwn(defaults,k)) prefs[k]=k==="glint" ? !!value : clamp(value);
  apply();
  try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
}
function slider(k,label) {
  return '<label class="scale-row"><span>'+label+'</span><output>'+prefs[k]+'%</output>'+
    '<input type="range" min="80" max="160" step="5" data-scale="'+k+'" value="'+prefs[k]+'"></label>';
}
export function displayControls(advanced=false) {
  if(!advanced) return '<label class="pause-option"><input type="checkbox" data-change="townGlint" '+(prefs.glint?'checked':'')+'>'+
    t("Блеск великих городов","Great town shimmer")+'</label>'+
    slider("all",t("Все игровые надписи","All game text"));
  return '<p>'+t("Масштаб каждой группы применяется поверх общего. Подписи на карте настраиваются отдельно от текста интерфейса.",
    "Group sizes multiply the global setting. Map labels are independent of interface text.")+'</p>'+
    slider("labels",t("Карта · отряды, города и монстры","Map · companies, towns and monsters"))+
    slider("ui",t("Весь интерфейс","All interface text"))+
    slider("panels",t("Панели карты и подсказки","Map panels and guidance"))+
    slider("windows",t("Диалоги и отчёты","Dialogs and reports"))+
    slider("combat",t("Экран боя","Battle screen"))+
    btn("resetType",t("Сбросить масштаб","Reset text sizes"),"undo","soft");
}
