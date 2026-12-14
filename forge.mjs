import * as I from "./gear.mjs";
import * as W from "./world.mjs";
import * as H from "./hero.mjs";
import * as B from "./combat.mjs";
import { companyList, level as companyLevel } from "./tactics.mjs";
import {t,lang,esc,btn,icon,portrait} from "./ui.mjs";

const lv=n=>t("ур. ","Lv. ")+n;
const tierMark=n=>n===1?"T1":n===5?t("Все","All"):"≤T"+n;
const title=k=>k>3 ? H.armourName(k-3,lang) : H.weaponName(k,lang);
const tier=n=>t(["","Белый","Зелёный","Синий","Фиолетовый","Легендарный"],
  ["","Common","Uncommon","Rare","Epic","Legendary"])[n];
const plus=n=>n>0?"+"+n:String(n);
const gold=n=>icon("coins",16)+" "+n;
const name=h=>esc(H.heroName(h,lang));
const chip=(action,text,active=false,disabled=false,cls="")=>`<button class="ig-chip${cls?" "+cls:""}" data-act="ig:${action}" aria-pressed="${active}" ${disabled?"disabled":""}>${text}</button>`;
const button=(action,label,ic="",enabled=true,cls="soft")=>btn("ig:"+action,label,ic,cls,enabled?"":"disabled");
const options=(action,list,current,label)=>list.map(n=>chip(action+":"+n,label(n),current===n)).join("");
const levels=list=>[...new Set(list)].sort((a,b)=>b-a);
const gearArt=[
  "",
  '<path fill="#b1d6ef" d="M21 37 46 9 59 5 55 18 27 43Z"/><path fill="#53709a" d="M25 40 59 5 55 18 27 43Z"/><path d="M23 37 52 10" stroke="white"/><path fill="#754025" d="m7 52 14-15 6 6-15 14Z"/><path fill="#edbc59" d="M10 31 17 32 32 47 33 54 27 51 25 45 19 39 13 37ZM4 54 10 50 14 57 8 61Z"/><path fill="currentColor" d="m19 39 3-3 6 5-5 4Z"/>',
  '<path stroke="#eee4b8" fill="none" d="M9 7 55 54"/><path fill="#ae6430" stroke="#f3c672" d="M8 5Q4 13 12 21T18 43L27 49Q36 42 45 51T58 54Q48 52 44 44L30 40 23 33 19 20Q8 12 8 5Z"/><path stroke="#ffe29c" stroke-width="3" d="m7 57 45-45"/><path fill="#d0e6fd" d="m43 13 15-7-7 15-1-8Z"/><path fill="currentColor" d="m6 60 2-10 8-6-2 6 6-2-6 9Z"/>',
  '<path stroke="#824624" stroke-width="6" d="M6 59 44 21"/><path stroke="#f3cb77" stroke-width="2" d="M5 57 43 19"/><path fill="#d3983f" d="m28 31 7-7-4-10 6-9-1 12 11 10 12-1-10 6-10-3-6 7Z"/><path fill="currentColor" stroke="#fae8c0" d="m41 9 15-5-3 15-9 2-5-5Z"/><path fill="#fff" d="m44 12 9-5-4 9Z"/>',
  '<path fill="#637da1" d="M18 8 27 5 32 12 38 5 47 8 59 22 49 28 47 55 32 60 17 55 15 28 5 22Z"/><path fill="#b8d8ef" d="M14 18 28 19 32 26 37 19 50 18 46 35 32 42 18 35Z"/><path fill="#465679" d="M32 26 46 21 44 33 32 42Z"/><path stroke="#ffd179" fill="none" stroke-width="3" d="M18 40 32 46 46 40M17 49 32 55 47 49M18 8 32 19 47 8"/><path fill="currentColor" d="m32 23 5 6-5 7-5-7Z"/>',
  '<path fill="#9d542c" d="M17 5 27 7 32 20 38 7 47 5 51 17 45 28 49 54 35 59 32 54 29 59 15 54 19 28 13 17Z"/><path fill="#603423" d="m17 5 15 15 15-15-3 16-12 10-12-10Z"/><path stroke="#df9f50" fill="none" stroke-width="3" d="m20 9 12 19 12-19M18 28l28 12m0-12L18 40M16 46h32"/><rect fill="currentColor" x="27" y="40" width="10" height="10"/>',
  '<path fill="#4b4389" d="M22 6 32 3 42 6 45 15 54 20 61 42 49 46 42 31 51 58 13 58 22 31 15 46 3 42 10 20 19 15Z"/><path fill="#151635" d="m22 16 4-7 6-2 6 2 4 7-10 9Z"/><path d="M19 15 32 28 45 15M20 37h24M25 58l7-21 7 21M5 38l11 4m32 0 11-4" fill="none" stroke="#efbe6b" stroke-width="2"/><path fill="currentColor" d="m32 22 5 6-5 7-5-7Z"/>'
];
function art(k) {
  return '<svg class="ig-art" aria-hidden="true" viewBox="0 0 64 64" stroke="#151e2c" stroke-linejoin="round">'+gearArt[k]+'</svg>';
}
function bonusLabel(b) {
  const labels={
    accuracy:t("Меткость","Accuracy"),damage:t("Чистый урон","Flat damage"),speed:t("Инициатива","Initiative"),
    hp:"HP",health:"HP",absorb:t("Поглощение","Absorption"),
    guard:t("Защита","Evasion")+" · "+(b.target===3?t("Магия","Magic"):title(b.target)),
    hunter:t("Урон против","Damage vs")+" · "+title(b.target)
  };
  return labels[b.key]+" "+plus(b.value)+(["accuracy","health","guard"].includes(b.key)?"%":"");
}
function lock(i) {
  return chip("lock:"+i.id,icon("lock",16)+ (i.locked?t("Снять замок","Unlock"):t("Защитить","Lock")),i.locked);
}
function card(i,h=null,slot=i.slot,detail=false) {
  const v=I.stats(i,slot,h), k=i.equipmentClass+(slot==="armour"?3:0);
  const label=i.equipmentClass ? title(k) : t("Без доспеха","Unarmoured");
  return `<span class="ig-card tier-${i.tier||0}">
    <span class="ig-title">${i.equipmentClass?art(k):icon("shield",28)}
      <span><strong>${label} · ${lv(i.level)}</strong>
      <small>${i.tier ? t("Тир ","Tier ")+i.tier+" · "+tier(i.tier) : t("Без предмета","Empty slot")}</small></span>
      ${i.locked?icon("lock",17):""}</span>
    ${v.level<i.level?'<small class="ig-scaled">'+t("На герое · ","Effective · ")+lv(v.level)+'</small>':""}
    <span class="ig-base">${slot==="weapon"?t("База урона ","Base dmg "):"HP "}<b>${v.base}</b> · ${t("Иниц. ","Init. ")}<b>${plus(v.initiative)}</b></span>
    ${detail && i.level ? '<small>'+(v.percent?v.raw+" +"+v.percent+"%":"")+
      (v.percent?" · ":"")+t("Вес ","Weight ")+v.weight+(v.speed?" · "+t("Иниц. тира +","Tier init. +")+v.speed:"")+'</small>' : ""}
    ${(i.bonuses||[]).map(b=>'<span class="ig-mod">'+bonusLabel({...b,value:I.scaled(i,b,h)})+'</span>').join("")}
    ${i.tier===5?'<small>'+t("Особый навык · пока пусто","Unique skill · empty")+'</small>':""}
  </span>`;
}
export function loadout(g,h,battle=false) {
  return '<div class="ig-slots">'+I.slots.map(s=>card(h[s],h,s,true)).join("")+'</div>'+
    (!battle && (I.maximum(g) || I.inTown(g)) ? btn("inventory:"+h.id,t("Инвентарь","Inventory"),"bag","soft full"):"");
}
const tabNames=()=>({pile:t("Кузня","Smithy"),store:t("Хранилище","Storage"),work:t("Ковка","Crafting"),reforge:t("Перековка","Reforge")});
const selectedHero=(g,u)=>I.inTown(g) && (W.crew(g).find(h=>h.id===u.hero)||W.crew(g)[0]);
const find=(g,id)=>I.owned(g).find(i=>i.id===id);
function filtered(g,u,h) {
  if (u.tab==="reforge") return [];
  const list=u.tab==="work"?[...g.forge.pile,...g.forge.store,...(h?I.slots.map(s=>h[s]).filter(i=>i.id):[])]:g.forge[u.tab];
  return list.filter(i=>(u.tab!=="work" || I.craftable(i)) &&
    (!u.kind || i.slot===u.kind || I.type(i)===Number(u.kind))).sort(I.order);
}
function reforgeGroups(g,kindFilter="") {
  const map=new Map();
  // Prefer Smithy pile items before Storage items when pre-selecting 3 sacrifices.
  for (const q of [...g.forge.pile,...g.forge.store]) {
    if (q.locked || q.tier<1 || q.tier>=5) continue;
    if (kindFilter && q.slot!==kindFilter && I.type(q)!==Number(kindFilter)) continue;
    const kind=I.type(q), key=`${kind}-${q.level}-${q.tier}`;
    if (!map.has(key)) map.set(key,{key,kind,level:q.level,tier:q.tier,items:[]});
    map.get(key).items.push(q);
  }
  return [...map.values()].filter(gr=>gr.items.length>=3)
    .sort((a,b)=>b.tier-a.tier || b.level-a.level || a.kind-b.kind);
}
function reforgePicksFor(u,group) {
  if (!group) return [];
  const validIds=new Set(group.items.map(q=>q.id));
  const keep=(u.reforgeGroup===group.key && Array.isArray(u.reforgePicks))
    ? u.reforgePicks.filter(id=>validIds.has(id))
    : [];
  if (u.reforgeGroup!==group.key || !Array.isArray(u.reforgePicks)) {
    const auto=group.items.slice(0,3).map(q=>q.id);
    u.reforgeGroup=group.key;
    u.reforgePicks=auto;
    return auto;
  }
  u.reforgePicks=keep;
  return keep;
}
export function openForge(g,ui,hero) {
  const h=W.crew(g).find(x=>x.id===hero)||W.crew(g).find(x=>x.groupId===1&&x.partyPosition!==5)||W.crew(g)[0];
  ui.inventory={tab:hero||!I.maximum(g)?"store":"pile",hero:h.id,kind:"",level:0,selected:0,picks:[]};
}
function reset(u,selected=0) {
  Object.assign(u,{selected,donor:0,picks:[],confirm:""});
}
const heroClass=h=>H.roleName(h.weapon.equipmentClass,lang);
const wrongArmour=(weapon,armour)=>armour.level>0 && armour.equipmentClass!==weapon.equipmentClass;
function roster(g,u,h) {
  if (!h) return '<p class="ig-note">'+t("Для смены снаряжения войдите в любое поселение.","Enter any town to change equipment.")+'</p>';
  const list=W.crew(g).sort((a,b)=>b.groupId-a.groupId||a.partyPosition-b.partyPosition);
  const faces=list.map(q=>`<button data-act="ig:hero:${q.id}" aria-pressed="${q===h}" title="${name(q)} · ${heroClass(q)} · ${lv(q.level)}"><span>${portrait(q)}<small>${q.groupId===1?q.partyPosition===5?"⚑":q.partyPosition:t("Р","R")}</small></span>${heroClass(q)}</button>`).join("");
  return `<div class="ig-roster"><div class="ig-faces">${faces}</div>
    <span><b>${name(h)}</b> · ${lv(h.level)}<br><strong>${heroClass(h)}</strong><small>${t("Доступный ранг ","Available rank ")}${I.step(h.level)}</small></span>
    <div class="ig-worn">${I.slots.filter(s=>u.tab!=="work"||I.craftable(h[s])).map(s=>{
      const i=h[s],k=i.equipmentClass+(s==="weapon"?0:3);
      return chip("slot:"+s,(i.equipmentClass?art(k):icon("shield"))+
        (i.equipmentClass?title(k)+" · "+lv(i.level):t("Без брони","No armour"))+
        (s==="armour" && wrongArmour(h.weapon,i)?'<b class="ig-mismatch">'+t("Нет комплекта","No set bonus")+'</b>':""),u.selected===i.id && !!i.id,false,"ig-worn-chip tier-"+(i.tier||0));
    }).join("")}</div></div>`;
}
function production(g,u) {
  const f=g.forge, towns=I.smiths(g), {max,forge,heroes}=I.limits(g);
  const steps=I.stages(max), target=I.productionTarget(g,max);
  const ceiling=forge===heroes?"":forge<heroes
    ?t("Предел по кузнице","Smithy limit"):t("Предел по героям","Hero limit");
  const limitText=ceiling ? ceiling+" · "+lv(max) : t("Максимум · ","Maximum · ")+lv(max);
  const saved=f.target>max ? t("Сохранена цель ","Saved target ")+lv(f.target) : "";
  const info=towns
    .map(c=>({c,...I.progress(c,target),blocked:g.enemies.some(e=>W.distance(e,c)<=1)}))
    .sort((a,b)=>b.c.resourseLevel.ore-a.c.resourseLevel.ore || a.c.id-b.c.id);
  const days=info.filter(p=>!p.blocked).map(p=>p.days);
  const due = n => n===1 ? t("Завтра","Tomorrow") : t("Через "+n+" дн.","In "+n+" days");
  const next=days.length?due(Math.min(...days)):t("Все кузницы в осаде","All smithies besieged");
  const rulesMap=I.autoRulesOf(f);
  const ruleEntries=Object.entries(rulesMap).map(([k,v])=>[Number(k),v]).sort((a,b)=>a[0]-b[0]);
  const rules=!ruleEntries.length ? t("выкл.","off") :
    ruleEntries.length<=2 ? ruleEntries.map(([l,r])=>lv(l)+": "+tierMark(r)).join(", ") :
    ruleEntries.length+" "+t("прав.","rules");
  const visible=levels([...steps,...f.pile.map(i=>i.level),...ruleEntries.map(e=>e[0])].filter(Boolean)).reverse();
  const ruleLevel=visible.includes(u.ruleLevel) ? u.ruleLevel : (ruleEntries[0]?.[0] ?? visible[0] ?? 1);
  const activeTier=rulesMap[ruleLevel] || 0;
  const doomed=f.pile.filter(i=>I.matches(f,i)), gain=doomed.reduce((n,i)=>n+I.salvage(i),0);
  const num=v=>Number(v.toFixed(2));
  return `<div class="ig-production">
    <div class="ig-bar"><b>${t("Цель","Target")}</b>
      <div class="ig-strip">${options("target",[0,...steps],f.target?target:0,n=>n?lv(n):t("Авто","Auto"))}</div>
      ${chip("progress",next+" ▾",u.progress)}
      ${chip("rules",t("Автоутилизация · ","Auto-recycle · ")+rules+" ▾",u.rules)}
    </div>
    <div class="ig-limits">
      <small>${limitText}${saved?" · "+saved:""}</small>
      <div class="ig-line" role="group" aria-label="${t("Уведомления о предметах","Item alerts")}">
        <small>${t("Уведомления","Alerts")}</small>
        ${options("notifyTier",I.alertTiers,f.notifyTier??3,n=>n ? t("от Т"+n,"T"+n+"+") : t("Выкл.","Off"))}
      </div>
    </div>
    ${u.progress?`<div class="ig-progress">${info.map(({c,level,cost,points,blocked,days})=>
      `<button type="button" class="ig-town-card" data-act="showCity:${c.id}" title="${t("Показать поселение на карте","Show settlement on the map")}"><b class="ig-town-name">${esc(W.siteName(c,lang))}</b><span class="ig-smithy-line">${t("Кузница ","Smithy ")}${c.resourseLevel.ore} → ${lv(level)}</span>
      <progress max="${cost}" value="${points}"></progress>
      <small>${t("Запас ","Points ")}${num(points)} · ${t("Цена ","Cost ")}${num(cost)}<br>${blocked?t("Осада","Under siege"):t("+24 в день · ","+24 daily · ")+due(days)+" × "+Math.floor((points+24*days+1e-9)/cost)}</small></button>`).join("")}</div>`:""}
    ${u.rules?`<div class="ig-rules">
      <div class="ig-line">${t("Ранг","Rank")}${visible.map(lvl=>{
        const r=rulesMap[lvl]||0;
        return chip("ruleLevel:"+lvl,lv(lvl)+(r?" · "+tierMark(r):""),lvl===ruleLevel,false,r?"ig-has-rule":"");
      }).join("")}</div>
      <div class="ig-line">${t("Для ","For ")}${lv(ruleLevel)}${[0,1,2,3,4,5].map(n=>
        chip("ruleTier:"+n,n===0?t("Выкл.","Off"):n===5?t("Все (≤T5)","All (≤T5)"):n===1?"T1":"≤T"+n,activeTier===n)).join("")}</div>
      <div class="ig-line"><small>${t("У каждого ранга своё правило. Действует на новые вещи без замка.","Each rank keeps its own rule. Applies to new unlocked items.")}</small>
      ${button(u.confirm==="bulk"?"bulk":"ask:bulk",(u.confirm==="bulk"?t("Утилизировать","Recycle"):t("Применить","Apply"))+" · "+doomed.length+" · "+gold(gain),"",!!doomed.length,u.confirm==="bulk"?"danger":"soft")}
      ${u.confirm==="bulk"?button("cancel",t("Отмена","Cancel")):""}</div></div>`:""}
  </div>`;
}

function compare(g,h,i) {
  const others=W.crew(g).filter(q=>q!==h && q.groupId===h.groupId);
  const measure=q=>[B.baseDamage(q,[q,...others]), H.maxHealth(q,[q,...others]), B.initiative(q)];
  const next={...h,[i.slot]:i};
  const before=measure(h), after=measure(next);
  const labels=[t("Урон","Damage"),"HP",t("Инициатива","Initiative")];
  const changes=before.map((v,n)=>[labels[n],after[n]-v]);
  const accDiff=(I.value(next.weapon,"accuracy",next)+B.setAccuracy(next))-(I.value(h.weapon,"accuracy",h)+B.setAccuracy(h));
  if (accDiff) changes.push([t("Меткость","Accuracy"),accDiff,"%"]);
  const current=h[i.slot];
  const unique=new Map([...(current.bonuses||[]),...i.bonuses].map(b=>[b.key+b.target,b]));
  for (const b of unique.values()) {
    if(!["guard","hunter","absorb"].includes(b.key)) continue;
    const diff=I.value(i,b.key,h,b.target)-I.value(current,b.key,h,b.target);
    if (diff) changes.push([bonusLabel({...b,value:0}).replace(/ 0%?$/,""),diff,b.key==="guard"?"%":""]);
  }
  return '<b>'+t("Изменения у героя","Hero stat changes")+'</b><div class="ig-deltas">'+changes.map(([label,d,unit])=>
    '<span class="'+(d>0?"gain":d<0?"loss":"")+'">'+label+' <b>'+plus(d)+(unit||"")+'</b></span>').join("")+'</div>';
}
const needsConfirmation=(h,i)=>h && i && i.equipmentClass!==h.weapon.equipmentClass;
function equipWarning(h,i) {
  const weapon=i.slot==="weapon"?i:h.weapon, armour=i.slot==="armour"?i:h.armour;
  const role=H.roleName(weapon.equipmentClass,lang);
  const setText=weapon.equipmentClass===3
    ? t(" → +100% к урону, +15% к меткости"," → +100% damage, +15% accuracy")
    : t(" → +50% к урону"," → +50% damage");
  const change=i.slot==="weapon" ? t("Смена класса","Class change")+" · "+heroClass(h)+" → "+role : "";
  const mismatch=wrongArmour(weapon,armour)
    ? t("Доспех другого класса. Бонус комплекта не действует.","Armour mismatch. No set bonus.")+"<br>"+role+" + "+H.armourName(weapon.equipmentClass,lang)+setText
    : "";
  return '<div class="ig-warning" role="status">'+[change,mismatch].filter(Boolean).join("<br>")+'</div>';
}
function selection(g,u,h,i) {
  const worn=I.owner(g,i), pile=g.forge.pile.includes(i);
  const compared=h&&!worn;
  const deleting=u.confirm==="delete", warn=compared && needsConfirmation(h,i);
  const switching=warn && u.confirm==="equip";
  const confirmLabel=i.slot==="weapon"?t("Сменить класс и надеть","Change class and equip"):t("Надеть без бонуса комплекта","Equip without set bonus");
  return `<div class="ig-inspect">
    <div class="ig-compare">
    ${compared?'<div><small>'+t("Сейчас на герое","Equipped")+'</small>'+card(h[i.slot],h,i.slot,true)+'</div>':""}
    <div><small>${worn?t("Надето","Equipped"):t("Выбрано","Selected")}</small>${card(i,h,i.slot,true)}</div>
    <div class="ig-controls">${compared?compare(g,h,i):""}
      ${h && I.effective(i,h)<i.level?'<small>'+t("Показаны бонусы на доступном ранге героя. С ростом уровня они усилятся.","Bonuses reflect the hero’s available rank and grow as the hero levels up.")+'</small>':""}
      ${warn?equipWarning(h,i):""}
      <div class="ig-line">
      ${switching?button("cancel",t("Отмена","Cancel"))+button("equip",confirmLabel,"check",true,"primary"):
        deleting?button("delete",t("Подтвердить удаление","Confirm removal")+" · "+gold(I.salvage(i)),"",!i.locked,"danger")+button("cancel",t("Отмена","Cancel")):
        (worn?button("off",t("Снять","Unequip"),"bag"):h?button(warn?"ask:equip":"equip",t("Надеть","Equip"),"check",true,"primary"):"")+
        (pile?button("store",t("В хранилище","Store"),"bag"):"")+
        (I.craftable(i)&&I.maximum(g)?button("craft",t("Ковка","Craft"),"hammer"):"")+lock(i)+
        (worn?"":button("ask:delete",t("Удалить","Delete")+" · "+gold(I.salvage(i)),"",!i.locked,"danger"))}
      </div></div></div></div>`;
}
function crafting(g,u,i) {
  const cost=I.upgradePrice(i), next=I.nextLevel(i.level);
  const {max:cap,forge,heroes}=I.limits(g), wearer=I.owner(g,i);
  const requirements=[];
  if (next>forge) requirements.push(t("Кузница ","Smithy ")+lv(next));
  if (next>heroes) requirements.push(t("Герой ","Hero ")+lv(next));
  const candidates=[...g.forge.pile,...g.forge.store].filter(d=>I.compatible(i,d));
  const d=candidates.find(q=>q.id===u.donor), price=I.mergePrice(i);
  const future={...i,level:next};
  const picks=d?[...i.bonuses,...d.bonuses]:[];
  const v=I.stats(future,i.slot,wearer);
  return `<div class="ig-work">
    <div>${card(i,wearer,i.slot,true)}
    <div class="ig-line">${lock(i)}${button("back",t("Другой предмет","Change item"))}</div>
    <h4>${t("Повысить уровень","Raise level")} · ${i.level} → ${next}</h4>
    <p>${i.slot==="weapon"?t("Урон ","Damage "):"HP "}${v.base} · ${t("Инициатива ","Initiative ")}${plus(v.initiative)}</p>
    <small>${next>cap?t("Требуется · ","Requires · ")+requirements.join(" + "):wearer && v.level<next?t("Бонусы на герое уменьшатся до его доступного ранга.","Bonuses scale down to the wearer’s available rank."):t("Случайные бонусы сохранятся.","Rolled bonuses stay unchanged.")}</small>
    ${button("upgrade",t("Повысить","Upgrade")+" · "+gold(cost),"hammer",next<=cap&&g.gold>=cost,"primary")}
    </div><div><h3>${t("Слияние","Merge")}</h3>
    ${!candidates.length?t("Нет донора. Нужен незаблокированный предмет того же вида, уровня и тира в кузне или хранилище.",
        "No donor. Unlock an item of the same type, level and tier in the smithy or storage."):
      `<small>${t("Донор исчезнет. Выберите предмет.","The donor will be consumed. Choose one.")}</small>
      <div class="ig-donors">${candidates.map(q=>itemButton(g,q,d===q,true,"donor")).join("")}</div>
      ${d?`<h4>${t("Оставить бонусы","Keep bonuses")} · ${u.picks.length}/${i.tier-1}</h4>
        ${wearer && I.effective(i,wearer)<i.level?'<small>'+t("Для слияния показаны полные бонусы предметов.","Merge choices show full item bonuses.")+'</small>':""}
        <div class="ig-choices">${[i,d].map((q,n)=>'<div><small>'+(n?t("Донор","Donor"):t("Основа","Base item"))+'</small>'+
          q.bonuses.map((b,j)=>{
            const k=n*i.bonuses.length+j;
            return chip("pick:"+k,bonusLabel(b),u.picks.includes(k),
              u.picks.length>=i.tier-1 && !u.picks.some(x=>picks[x].key===b.key));
          }).join("")+"</div>").join("")}</div>
        <div class="ig-line">${button(u.confirm==="merge"?"merge":"ask:merge",
          (u.confirm==="merge"?t("Подтвердить слияние","Confirm merge"):t("Объединить","Merge"))+" · "+gold(price),"hammer",u.picks.length===i.tier-1&&g.gold>=price,"primary")}
          ${u.confirm==="merge"?button("cancel",t("Отмена","Cancel")):""}</div>`:""}`}
    </div></div>`;
}
function itemButton(g,i,on,source,action="item") {
  const origin=source?(g.forge.store.includes(i)?t("Хранилище","Storage"):g.forge.pile.includes(i)?t("Кузня","Smithy"):t("Надето","Equipped")):"";
  return `<button class="ig-item" aria-pressed="${on}" data-act="ig:${action}:${i.id}">${origin?"<small>"+origin+"</small>":""}${card(i,source?I.owner(g,i):null)}</button>`;
}
function storageBatch(list,rule) {
  const candidates=list.filter(i=>I.matches(rule,i));
  const items=candidates.filter(i=>!rule.keep.has(i.id));
  return {candidates,items,gain:items.reduce((sum,i)=>sum+I.salvage(i),0)};
}
function storagePanel(u,list) {
  const rule=u.recycle, {candidates,items,gain}=storageBatch(list,rule);
  const confirming=u.confirm==="storeBulk";
  const rulesMap=I.autoRulesOf(rule);
  const steps=levels([...list.map(i=>i.level),...Object.keys(rulesMap).map(Number)]).reverse();
  const ruleLevel=steps.includes(rule.ruleLevel) ? rule.ruleLevel : (steps[0] || 1);
  const activeTier=rulesMap[ruleLevel] || 0;
  const hasAny=Object.keys(rulesMap).length>0;
  return `<div class="ig-rules">
    <div class="ig-line">${t("Ранг","Rank")}${steps.map(lvl=>{
      const r=rulesMap[lvl]||0;
      return chip("storeLevel:"+lvl,lv(lvl)+(r?" · "+tierMark(r):""),lvl===ruleLevel,false,r?"ig-has-rule":"");
    }).join("")}</div>
    <div class="ig-line">${t("Для ","For ")}${lv(ruleLevel)}${[0,1,2,3,4,5].map(n=>
      chip("storeTier:"+n,n===0?t("Выкл.","Off"):n===5?t("Все (≤T5)","All (≤T5)"):n===1?"T1":"≤T"+n,activeTier===n)).join("")}</div>
    <div class="ig-line">
      ${confirming?button("cancel",t("Отмена","Cancel")):""}
      ${button(confirming?"storeBulk":"ask:storeBulk",(confirming?t("Подтвердить утилизацию","Confirm recycling"):t("Утилизировать","Recycle"))+" · "+items.length+" · "+gold(gain),"",!!items.length,confirming?"danger":"soft")}
      <small>${confirming?t("Выбранные вещи исчезнут навсегда.","Selected items will be permanently removed."):
        t("У каждого ранга своё правило. Нажмите на предмет ниже, чтобы оставить его.","Each rank keeps its own rule. Click an item below to keep it.")}</small>
    </div>
  </div>
  <div class="ig-grid">${candidates.map(i=>{
    const on=!rule.keep.has(i.id);
    return `<button class="ig-item ig-batch" aria-pressed="${on}" data-act="ig:keep:${i.id}">
      <b>${on?t("✓ В утиль","✓ Recycle"):t("Останется","Keeping")}</b>${card(i)}</button>`;
  }).join("")}</div>
  ${candidates.length?"":'<p class="ig-empty">'+(hasAny?t("Нет вещей без замка по этим условиям.","No unlocked items match these filters."):t("Выберите ранг и тир выше, чтобы отметить вещи на утилизацию.","Choose a rank and tier above to mark items for recycling."))+'</p>'}`;
}
function reforgePanel(g,u) {
  const groups=reforgeGroups(g,u.kind);
  const current=groups.find(gr=>gr.key===u.reforgeGroup) || groups[0] || null;
  const picks=reforgePicksFor(u,current);
  const created=u.forged ? find(g,u.forged) : null;
  const resultBox=created ? `<div class="ig-inspect ig-forged">
    <div class="ig-forged-head"><b>${t("Перековка завершена · добавлено в Хранилище","Reforge complete · added to Storage")}</b>
      <div class="ig-line">${lock(created)}${button("openStore:"+created.id,t("Открыть в Хранилище","Open in Storage"),"bag")}</div></div>
    ${card(created,null,created.slot,true)}</div>` : "";
  if (!groups.length) return `${resultBox}<div class="ig-rules"><small>${t(
    "Объедините 3 незаблокированных предмета одного вида, ранга и тира (Т1–Т4) в 1 предмет следующего тира. Результат попадает в Хранилище.",
    "Combine 3 unlocked items of the same type, rank and tier (T1–T4) into 1 item of the next tier. The result is placed in Storage."
  )}</small></div><p class="ig-empty">${t("Пока нет троек для перековки.","No sets of 3 available to reforge.")}</p>`;
  const price=I.reforgePrice(current.level,current.tier), nextTier=current.tier+1;
  const canPay=g.gold>=price && picks.length===3;
  const needConfirm=current.tier>=3, confirming=needConfirm && u.confirm==="reforge";
  return `${resultBox}
  <div class="ig-reforge-groups">${groups.map(gr=>{
    const p=I.reforgePrice(gr.level,gr.tier);
    return `<button class="ig-chip ig-reforge-group tier-${gr.tier+1}" data-act="ig:reforgeGroup:${gr.key}" aria-pressed="${gr===current}">
      <b>${title(gr.kind)} · ${lv(gr.level)}</b>
      <span>T${gr.tier} → T${gr.tier+1} · ×${gr.items.length} · ${gold(p)}</span>
    </button>`;
  }).join("")}</div>
  <div class="ig-rules ig-reforge-box">
    <div class="ig-line">
      <b>3 × ${title(current.kind)} · ${lv(current.level)} · T${current.tier} (${tier(current.tier)}) → 1 × T${nextTier} (${tier(nextTier)})</b>
    </div>
    <div class="ig-line">
      ${confirming?button("cancel",t("Отмена","Cancel")):""}
      ${button(needConfirm && !confirming?"ask:reforge":"reforge",
        (confirming?t("Подтвердить перековку","Confirm reforge"):t("Перековать","Reforge"))+" · "+gold(price),
        "hammer",canPay,confirming?"danger":"primary")}
      <small>${picks.length===3
        ? (g.gold<price ? t("Не хватает золота.","Not enough gold.") : t("Выбрано 3 из 3. Новая вещь получит случайные бонусы тира ","3 of 3 selected. New item rolls random bonuses of tier ")+nextTier+t(" и попадёт в Хранилище."," and goes to Storage."))
        : t("Выберите ровно 3 предмета ниже (выбрано ","Choose exactly 3 items below (selected ")+picks.length+"/3)."}</small>
    </div>
  </div>
  <div class="ig-grid">${current.items.map(q=>{
    const on=picks.includes(q.id);
    const origin=g.forge.store.includes(q)?t("Хранилище","Storage"):t("Кузня","Smithy");
    return `<button class="ig-item ig-batch" aria-pressed="${on}" data-act="ig:reforgePick:${q.id}">
      <b>${on?t("✓ В перековку","✓ Selected"):t("Останется","Keeping")} · ${origin}</b>${card(q)}</button>`;
  }).join("")}</div>`;
}
export function forgeDialog(g,ui) {
  const u=ui.inventory, f=g.forge, h=selectedHero(g,u), i=find(g,u.selected);
  const tabs=tabNames(), max=I.maximum(g);
  const reforgeCount=max ? reforgeGroups(g).length : 0;
  const list=filtered(g,u,h), steps=levels(list.map(q=>q.level));
  if(!steps.includes(u.level)) u.level=0;
  const shown=list.filter(q=>!u.level||q.level===u.level);
  const work=u.tab==="work", reforge=u.tab==="reforge", batch=u.tab==="store" && u.recycle;
  const tabLabel=k=>tabs[k]+(k==="pile"?" · "+f.pile.length+"/150":k==="store"?" · "+f.store.length:k==="reforge"&&reforgeCount?" · "+reforgeCount:"");
  const toolbar=`<div class="ig-top"><div class="ig-line">${(max?["pile","store","work","reforge"]:["store"]).map(k=>chip("tab:"+k,tabLabel(k),u.tab===k)).join("")}</div>
    <b>${gold(g.gold)}</b></div>`;
  const storeBar=u.tab==="store"?`<div class="ig-store-bar"><small>${t("Содержимое хранилища переходит в следующий мир.","Storage travels to the next world.")}</small>${f.store.length?chip("recycle",batch?t("Выйти без утилизации","Exit without recycling"):t("Утилизация","Recycle"),!!batch):""}</div>`:"";
  const hint=work?t("Для улучшения или слияния выберите предмет тира 2 или выше.","Choose a tier 2 or higher item to upgrade or merge."):
    u.tab==="pile"?t("Через Врата пройдут только надетые вещи и хранилище. Сверх 150 вещей слабейшие без замка уйдут в утиль.","Only equipped and stored items cross the gate. Above 150 items the weakest unlocked ones are recycled."):
    "";
  const kinds=[t("Все","All"),t("Оружие","Weapons"),t("Броня","Armour"),...[1,2,3,4,5,6].map(title)];
  const filters=`<div class="ig-line ig-filters">${["","weapon","armour","1","2","3","4","5","6"].map((k,n)=>chip("kind:"+k,kinds[n],u.kind===k)).join("")}</div>`;
  if(batch) return `<div class="ig">${toolbar}${storeBar}${filters}${storagePanel(u,list)}</div>`;
  if(reforge) return `<div class="ig">${toolbar}${filters}${reforgePanel(g,u)}</div>`;
  return `<div class="ig">
    ${toolbar}
    ${u.tab==="pile"?production(g,u):storeBar}
    ${roster(g,u,h)}
    ${work && I.craftable(i)?crafting(g,u,i):`
    ${i?selection(g,u,h,i):""}
    ${filters}
    ${steps.length>1?'<div class="ig-line">'+options("level",[0,...steps],u.level,n=>n?lv(n):t("Все уровни","All levels"))+'</div>':""}
    ${hint?'<div class="ig-hint">'+hint+'</div>':""}
    <div class="ig-grid">${shown.map(q=>itemButton(g,q,i===q,work)).join("")}</div>
    ${shown.length?"":'<p class="ig-empty">'+(u.kind?t("Нет предметов по фильтру.","No matching items."):u.tab==="pile"?t("Пока пусто. Кузницы работают каждое утро вне осады.","Empty for now. Smithies work at dawn unless besieged."):t("Пока нет предметов.","No items yet."))+'</p>'}`}
  </div>`;
}

export function forgeCompanies(g) {
  const list = companyList(g);
  return `<aside class="ig-side-window" aria-label="${t("Отряды", "Companies")}">
    <div class="ig-side-head"><h3>${icon("flag", 17)} ${t("Отряды", "Companies")} · ${list.length}</h3><small>1–9</small></div>
    <div class="ig-side-list">${list.map((p, idx) => {
      const members = W.crew(g, p.id);
      const site = W.siteAt(g, p);
      const town = site?.type === "city" ? site : null;
      return `<button class="ig-squad" data-act="ig:party:${p.id}" aria-pressed="${p.id === g.selected}">
        <span class="ig-squad-top"><strong>${idx + 1} · ${esc(W.partyName(p, lang))}</strong><span>${lv(companyLevel(g, p))}</span></span>
        <span class="ig-squad-meta"><span>${icon("people", 14)} ${members.length}</span>${town
          ? `<span class="ig-squad-town">${icon("castle", 14)} ${esc(W.siteName(town, lang))}</span>`
          : `<span class="ig-squad-field">${t("В пути", "In the field")}</span>`}</span>
      </button>`;
    }).join("")}</div>
  </aside>`;
}

export function handleForge(g,ui,cmd,arg) {
  const u=ui.inventory, f=g.forge, h=selectedHero(g,u), i=find(g,u.selected), n=Number(arg);
  if (g.battle || ui.modal!=="forge") return;
  const confirm=u.confirm;
  u.confirm="";
  let changed=false;
  switch(cmd) {
    case "tab":
      if (arg!=="store" && !I.maximum(g)) return;
      u.tab=arg; u.level=0; u.kind=""; u.recycle=null; u.forged=0; reset(u); break;
    case "openStore":
      u.tab="store"; u.level=0; u.kind=""; u.recycle=null; u.forged=0; reset(u,n); break;
    case "reforgeGroup":
      u.reforgeGroup=arg; delete u.reforgePicks; u.forged=0; break;
    case "reforgePick": {
      const groups=reforgeGroups(g,u.kind);
      const current=groups.find(gr=>gr.key===u.reforgeGroup) || groups[0];
      if (!current || !current.items.some(q=>q.id===n)) return;
      const picks=reforgePicksFor(u,current).slice();
      const idx=picks.indexOf(n);
      if (idx>=0) picks.splice(idx,1);
      else if (picks.length<3) picks.push(n);
      u.reforgePicks=picks;
      break;
    }
    case "reforge": {
      const groups=reforgeGroups(g,u.kind);
      const current=groups.find(gr=>gr.key===u.reforgeGroup) || groups[0];
      if (!current) return;
      if (current.tier>=3 && confirm!=="reforge") { u.confirm="reforge"; break; }
      const picks=reforgePicksFor(u,current);
      if (picks.length!==3) return;
      const created=I.reforge(g,picks,()=>W.random(g));
      if (created) {
        u.forged=created.id;
        delete u.reforgePicks;
        changed=true;
      }
      break;
    }
    case "recycle": {
      if(u.tab!=="store" || !f.store.length) return;
      const minLvl=f.store.reduce((min,q)=>Math.min(min,q.level),Infinity);
      u.recycle=u.recycle?null:{ruleLevel:u.level||minLvl,autoRules:{},autoLevel:0,autoTier:0,keep:new Set()};
      reset(u); break;
    }
    case "storeLevel":
      if(!u.recycle) return;
      if(Number.isSafeInteger(n) && n>0 && I.step(n)===n) u.recycle.ruleLevel=n;
      break;
    case "storeTier": {
      if(!u.recycle || !Number.isInteger(n) || n<0 || n>5) return;
      const list=filtered(g,u,h);
      const steps=levels([...list.map(q=>q.level),...Object.keys(I.autoRulesOf(u.recycle)).map(Number)]).reverse();
      const lvl=steps.includes(u.recycle.ruleLevel) ? u.recycle.ruleLevel : (steps[0] || 1);
      u.recycle.ruleLevel=lvl;
      I.setAutoRule(u.recycle,lvl,n);
      break;
    }
    case "keep":
      if(!u.recycle) return;
      if(!u.recycle.keep.delete(n)) u.recycle.keep.add(n);
      break;
    case "storeBulk": {
      if(confirm!=="storeBulk" || u.tab!=="store" || !u.recycle) return;
      const {items}=storageBatch(filtered(g,u,h),u.recycle);
      if(!items.length) return;
      I.recycle(g,f.store,items);
      u.recycle=null; reset(u); changed=true; break;
    }
    case "kind": u.kind=arg; u.level=0; reset(u); break;
    case "level": u.level=n; reset(u); break;
    case "hero":
      if(!h || !W.crew(g).some(q=>q.id===n)) return;
      u.hero=n;
      if(i && I.owner(g,i)) reset(u);
      break;
    case "party": {
      const p=g.parties.find(q=>q.id===n);
      if(!p || p.id===g.selected) return;
      g.selected=p.id;
      const next=W.crew(g).find(x=>x.groupId===1 && x.partyPosition!==5) || W.crew(g)[0];
      u.hero=next ? next.id : 0;
      if(i && I.owner(g,i)) reset(u);
      else u.confirm="";
      changed=true;
      break;
    }
    case "slot":
      if(!h || (u.tab==="work" && !I.craftable(h[arg]))) return;
      if(h[arg].id) reset(u,u.selected===h[arg].id?0:h[arg].id);
      else {
        if(u.tab==="work" || !f[u.tab].some(q=>q.slot===arg))
          u.tab=I.maximum(g)&&f.pile.some(q=>q.slot===arg)?"pile":"store";
        u.kind=arg; u.level=0; reset(u);
      }
      break;
    case "item":
      if(u.tab==="work" && !I.craftable(find(g,n))) return;
      reset(u,u.selected===n?0:n); break;
    case "rules": case "progress": u[cmd]=!u[cmd]; break;
    case "target":
      if(n!==0 && (!Number.isInteger(n) || I.step(n)!==n || n>I.maximum(g))) return;
      f.target=n; changed=true; break;
    case "notifyTier":
      if(!I.alertTiers.includes(n)) return;
      f.notifyTier=n; changed=true; break;
    case "ruleLevel":
      if(Number.isSafeInteger(n) && n>0 && I.step(n)===n) u.ruleLevel=n;
      break;
    case "ruleTier": {
      if(!Number.isInteger(n) || n<0 || n>5) return;
      const rulesMap=I.autoRulesOf(f);
      const visible=levels([...I.stages(I.maximum(g)),...f.pile.map(q=>q.level),...Object.keys(rulesMap).map(Number)].filter(Boolean)).reverse();
      const firstRule=Object.keys(rulesMap).map(Number).sort((a,b)=>a-b)[0];
      const lvl=visible.includes(u.ruleLevel) ? u.ruleLevel : (firstRule ?? visible[0] ?? 1);
      u.ruleLevel=lvl;
      I.setAutoRule(f,lvl,n);
      changed=true; break;
    }
    case "ask": u.confirm=arg; break;
    case "cancel": break;
    case "bulk":
      if(confirm!=="bulk") return;
      I.recycle(g,f.pile,f.pile.filter(q=>I.matches(f,q)));
      reset(u); changed=true; break;
    case "lock": {
      const q=find(g,n);
      if (!q) return;
      q.locked=!q.locked; changed=true; break;
    }
    case "equip":
      if(needsConfirmation(h,i) && confirm!=="equip") { u.confirm="equip"; break; }
      if(h && i && I.equip(g,h,i)) { reset(u); changed=true; }
      break;
    case "off":
      if(h && i && h[i.slot]===i && I.unequip(g,h,i.slot)) { u.tab="store"; u.kind=""; u.level=0; reset(u,i.id); changed=true; }
      break;
    case "store": if(I.storeItem(g,i)) { reset(u); changed=true; } break;
    case "delete":
      if (confirm==="delete" && i && !i.locked && I.listOf(g,i)) {
        I.recycle(g,I.listOf(g,i),[i]); reset(u); changed=true;
      }
      break;
    case "craft": if(I.craftable(i) && I.maximum(g)) u.tab="work"; break;
    case "back": reset(u); break;
    case "upgrade":
      if(i && I.upgrade(g,i)) { reset(u,i.id); changed=true; }
      break;
    case "donor": u.donor=n; u.picks=[]; break;
    case "pick": {
      const d=find(g,u.donor);
      if (!i || !d) return;
      const pool=[...i.bonuses,...d.bonuses], on=u.picks.includes(n);
      u.picks=u.picks.filter(j=>pool[j].key!==pool[n].key);
      if(!on && u.picks.length<i.tier-1) u.picks.push(n);
      break;
    }
    case "merge":
      if(confirm==="merge" && i && I.merge(g,i,find(g,u.donor),u.picks)) { reset(u,i.id); changed=true; }
      break;
  }
  const cur = selectedHero(g, u);
  if(changed && cur) H.syncHealth(W.crew(g));
  return changed;
}

