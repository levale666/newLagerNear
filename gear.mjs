// Item identity is global within the expedition. A zero-level slot is a
// class fallback, never a movable item. Combat snapshots are not inventory.
export const slots = ["weapon","armour"];
export const limit = 150;
export const weights = [85,10,4,1,0];
export const percents = [0,0,5,10,20,50];
const pools = {
  weapon: ["accuracy","damage","speed","guard","hunter"],
  armour: ["hp","health","guard","speed","absorb"],
};
const factors = { damage:10, hunter:20, hp:100, absorb:10 };
export const fresh = () => ({pile:[], store:[], next:1, target:0, autoLevel:0, autoTier:0, autoRules:{}, notifyTier:3});
export const step = level => Math.max(1, Math.floor(level/5)*5);
export const legacy = level => level < 4 ? Number(level > 0) : Math.round(level/5)*5;
export const nextLevel = level => level === 1 ? 5 : level+5;
export const type = i => i.equipmentClass + (i.slot === "armour" ? 3 : 0);
export const order = (a,b) => b.level-a.level || b.tier-a.tier || b.id-a.id;
export const smiths = g => g.sites.filter(c => c.type === "city" && c.resourseLevel.ore > 0);
export function limits(g) {
  const forge=smiths(g).reduce((n,c)=>Math.max(n,step(c.resourseLevel.ore)),0);
  const heroes=g.heroes.reduce((n,h)=>Math.max(n,step(h.level)),1);
  return {forge,heroes,max:Math.min(forge,heroes)};
}
export const maximum = g => limits(g).max;
// Keep the manual target when the strongest hero is reborn or a smithy is lost.
export const productionTarget = (g,cap=maximum(g)) => Math.min(g.forge.target || cap,cap);
export const alertTiers = [0,3,4,5];
export const inTown = g => {
  const p = g.parties.find(q => q.id === g.selected);
  return !g.battle && !!p && g.sites.some(c => c.type === "city" && c.x === p.x && c.y === p.y);
};
export function stages(max) {
  const result=[];
  for (let n=1; n<=max; n=nextLevel(n)) result.push(n);
  return result;
}
export function item(g,kind,level,tier=1,bonuses=[]) {
  return {id:g.forge.next++, slot:kind>3?"armour":"weapon",equipmentClass:(kind-1)%3+1,
    level,tier,bonuses,locked:false,...(tier===5 ? {uniqueSkill:null} : {})};
}
export function migrate(g) {
  g.forge = fresh();
  for (const h of g.heroes) {
    for (const slot of slots) {
      const old=h[slot], level=legacy(old.level);
      h[slot] = level ? item(g,old.equipmentClass+(slot==="armour"?3:0),level)
        : {level:0,equipmentClass:slot==="weapon" ? old.equipmentClass : 0};
    }
  }
  // Keep an unfinished pre-patch battle on its original combat stats until settlement.
}
export function chooseTier(rng, chances=weights) {
  let n = rng()*chances.reduce((a,b)=>a+b,0);
  for (let i=0;i<chances.length;i++) if ((n-=chances[i])<0) return i+1;
  return 1;
}
function makeRolled(g, kind, level, tier, rng) {
  const draw = n => Math.floor(rng()*n);
  const result=item(g,kind,level,tier);
  const pool=pools[result.slot].slice(), low=Math.max(1,Math.floor(level/2));
  while (result.bonuses.length<tier-1) {
    const key=pool.splice(draw(pool.length),1)[0];
    const value=(low+draw(level-low+1))*(factors[key] || 1);
    const target=key==="guard" ? draw(3)+1 : key==="hunter" ? draw(6)+1 : 0;
    result.bonuses.push({key,value,target});
  }
  return result;
}
export function rollItem(g,level,rng,chances=weights) {
  const draw = n => Math.floor(rng()*n);
  return makeRolled(g,draw(6)+1,level,chooseTier(rng,chances),rng);
}
// Render and resolve effects without mutating the saved roll or its target.
export function scaled(i,b,h) {
  if (!b) return 0;
  const level=effective(i,h);
  return level<i.level ? Math.max(1,Math.floor(b.value*level/i.level)) : b.value;
}
export const value = (i,key,h,target=0) =>
  scaled(i,i.bonuses?.find(b => b.key===key && (!target || b.target===target)),h);
export const effective = (i,h) => i.tier && h ? Math.min(i.level,step(h.level)) : i.level;
export function stats(i,slot,h) {
  const level=effective(i,h), weapon=slot==="weapon", k=i.equipmentClass;
  const raw=weapon ? 100+10*level : [0,1000,500,300][k]*level;
  const weight=weapon ? level : Math.trunc([0,5,2.5,1][k]*level);
  const speed=i.tier>1 ? i.tier*Math.floor(level/5) : 0;
  const percent=percents[i.tier] || 0;
  return {level,raw,weight,speed,percent,base:Math.floor(raw*(100+percent)/100),
    initiative:speed+value(i,"speed",h)-weight};
}
export function extraDamage(attacker,target) {
  const weapon=attacker.weapon;
  const b=weapon.bonuses?.find(b => b.key==="hunter");
  const hit=b && target && (b.target===target.weapon.equipmentClass ||
    (target.armour.level>0 && b.target===target.armour.equipmentClass+3));
  return value(weapon,"damage",attacker)+(hit ? scaled(weapon,b,attacker) : 0);
}
export const salvage = i => i.tier===1 ? 0 : Math.floor(i.level/5)*i.tier;
export function autoRulesOf(f) {
  if (f.autoRules && typeof f.autoRules === "object") {
    const out = {};
    for (const [k, v] of Object.entries(f.autoRules)) {
      const lvl = Number(k), tier = Number(v);
      if (Number.isSafeInteger(lvl) && lvl > 0 && step(lvl) === lvl && Number.isInteger(tier) && tier >= 1 && tier <= 5)
        out[lvl] = tier;
    }
    return out;
  }
  const out = {};
  if (f.autoLevel && f.autoTier) for (const lvl of stages(f.autoLevel)) out[lvl] = f.autoTier;
  return out;
}
export const autoTierFor = (f, level) => autoRulesOf(f)[level] || 0;
export function setAutoRule(f, level, tier) {
  const rules = autoRulesOf(f);
  if (tier > 0) rules[level] = tier;
  else delete rules[level];
  f.autoRules = rules;
  f.autoLevel = 0;
  f.autoTier = 0;
}
export const matches = (f,i) => {
  if (i.locked) return false;
  const lim = autoTierFor(f, i.level);
  return lim > 0 && i.tier <= lim;
};
export function recycle(g,list,selected) {
  if (g.battle || ![g.forge.store,g.forge.pile].includes(list)) return 0;
  const set = new Set(selected);
  let total=0;
  for (let j=list.length-1;j>=0;j--) {
    if (!list[j].locked && set.has(list[j])) {
      total+=salvage(list[j]);
      list.splice(j,1);
    }
  }
  g.gold+=total;
  return total;
}
function overflow(f,i) {
  if (matches(f,i)) return i;
  if (f.pile.length<=limit) return null;
  return f.pile.reduce((worst,v) => !v.locked && (!worst || order(v,worst)>0) ? v : worst,null);
}
export function deposit(g,i) {
  const f=g.forge;
  f.pile.push(i);
  const removed=overflow(f,i);
  if (removed) recycle(g,f.pile,[removed]);
  return removed;
}
export function progress(c,target) {
  const forge=c.resourseLevel.ore;
  const level=Math.min(target || Infinity,step(forge));
  const cost=level*100/forge;
  const points=c.work || 0;
  return {level,cost,points,days:Math.max(1,Math.ceil((cost-points-1e-9)/24))};
}
export function produce(g,c,rng) {
  const {level,cost,points}=progress(c,productionTarget(g));
  const made=Math.floor((points+24+1e-9)/cost);
  c.work=Math.max(0,points+24-made*cost);
  let recycled=0, gold=0;
  for(let j=0;j<made;j++) {
    const removed=deposit(g,rollItem(g,level,rng));
    if (removed) {
      recycled++;
      gold+=salvage(removed);
    }
  }
  return {made,level,recycled,gold};
}

export function owned(g) {
  return [...g.forge.pile,...g.forge.store,...g.heroes.flatMap(h => slots.map(s=>h[s]).filter(i=>i.id))];
}
export const owner = (g,i) => g.heroes.find(h => h[i.slot]===i);
export const listOf = (g,i) => [g.forge.pile,g.forge.store].find(list => list.includes(i));
function remove(list,i) { list.splice(list.indexOf(i),1); }
export function storeItem(g,i) {
  if (g.battle || !g.forge.pile.includes(i)) return false;
  remove(g.forge.pile,i);
  g.forge.store.push(i);
  return true;
}
export function equip(g,h,i) {
  const list=listOf(g,i);
  if (!list || !g.heroes.includes(h) || h.partyId!==g.selected || !inTown(g)) return false;
  remove(list,i);
  if (h[i.slot].id) g.forge.store.push(h[i.slot]);
  h[i.slot]=i;
  return true;
}
export function unequip(g,h,slot) {
  if (!g.heroes.includes(h) || h.partyId!==g.selected || !inTown(g) || !h[slot]?.id) return false;
  const i=h[slot];
  g.forge.store.push(i);
  h[slot]={level:0,equipmentClass:slot==="weapon"?i.equipmentClass:0};
  return true;
}
export const upgradePrice = i => nextLevel(i.level)*10*i.tier;
export const mergePrice = i => i.level*10*i.tier;
export const reforgePrice = (level,tier) => level*25*tier;
export const craftable = i => i?.tier >= 2;
export function canWork(g,i) {
  if (!craftable(i)) return false;
  const h=owner(g,i);
  return !g.battle && (h ? h.partyId===g.selected && inTown(g) : !!listOf(g,i));
}
export function upgrade(g,i) {
  if (!canWork(g,i) || nextLevel(i.level)>maximum(g) || g.gold<upgradePrice(i)) return false;
  g.gold-=upgradePrice(i);
  i.level=nextLevel(i.level);
  return true;
}
export const compatible = (i,d) => i!==d && craftable(i) && !d.locked &&
  i.tier===d.tier && i.level===d.level && type(i)===type(d);
export function merge(g,i,d,indices) {
  if (!d || !maximum(g) || !canWork(g,i) || !listOf(g,d) || !compatible(i,d) ||
    g.gold<mergePrice(i) || indices.length!==i.tier-1) return false;
  const pool=[...i.bonuses,...d.bonuses];
  const chosen=indices.map(n=>pool[n]);
  if (chosen.some(b=>!b) || new Set(chosen.map(b=>b.key)).size!==chosen.length) return false;
  g.gold-=mergePrice(i);
  i.bonuses=chosen.map(b=>({...b}));
  remove(listOf(g,d),d);
  return true;
}
export function reforge(g,ids,rng) {
  if (g.battle || !maximum(g) || !Array.isArray(ids) || new Set(ids).size!==3) return null;
  const pool=[...g.forge.pile,...g.forge.store];
  const chosen=ids.map(id=>pool.find(q=>q.id===id));
  if (chosen.some(q=>!q || q.locked)) return null;
  const first=chosen[0], kind=type(first);
  if (first.tier<1 || first.tier>=5) return null;
  if (chosen.some(q=>type(q)!==kind || q.level!==first.level || q.tier!==first.tier)) return null;
  const price=reforgePrice(first.level,first.tier);
  if (g.gold<price) return null;
  g.gold-=price;
  for (const q of chosen) remove(listOf(g,q),q);
  const created=makeRolled(g,kind,first.level,first.tier+1,rng);
  g.forge.store.push(created);
  return created;
}

export function validInventory(g) {
  const f=g.forge;
  const positive=n=>Number.isSafeInteger(n)&&n>0;
  const stage=n=>positive(n)&&n<=100000 && step(n)===n;
  if (!f || !positive(f.next) || !Array.isArray(f.pile) || !Array.isArray(f.store) ||
    f.pile.length>limit || ![f.target,f.autoLevel].every(n=>n===0 || stage(n)) ||
    !alertTiers.includes(f.notifyTier ?? 3) ||
    !Number.isInteger(f.autoTier) || f.autoTier<0 || f.autoTier>5 ||
    (f.autoRules !== undefined && (!f.autoRules || typeof f.autoRules !== "object" || Array.isArray(f.autoRules) ||
      Object.entries(f.autoRules).some(([k,v]) => !/^\d+$/.test(k) || !stage(Number(k)) || !Number.isInteger(v) || v<1 || v>5))) ||
    g.sites.some(c=>c.type==="city" && (!Number.isFinite(c.work??0) || (c.work??0)<0 ||
      (c.work??0)>100 || c.resourseLevel.ore>100000))) return false;
  const ids=new Set();
  const check=(i,slot)=>{
    if (!i || !positive(i.id) || i.id>=f.next || ids.has(i.id) || !slots.includes(i.slot) ||
        (slot && slot!==i.slot) || !stage(i.level) || !positive(i.tier) || i.tier>5 ||
        !positive(i.equipmentClass) || i.equipmentClass>3 || typeof i.locked!=="boolean" ||
        !Array.isArray(i.bonuses) || i.bonuses.length!==i.tier-1 ||
        new Set(i.bonuses.map(b=>b.key)).size!==i.bonuses.length) return false;
    ids.add(i.id);
    return i.bonuses.every(({key,value,target})=>{
      const factor=factors[key]||1;
      return pools[i.slot].includes(key) && positive(value) && value%factor===0 && value<=factor*i.level &&
        (key==="guard" || key==="hunter" ? positive(target) && target<=(key==="guard"?3:6) : target===0);
    });
  };
  return [...f.pile,...f.store].every(i=>check(i)) && g.heroes.every(h=>slots.every(s=>
    h[s].level ? check(h[s],s) : !h[s].id && !h[s].tier && !h[s].bonuses));
}
