// FitMitra · core.js: Shared helpers: constants, Sydney dates, storage (IndexedDB), targets, weekly schedule, workout types, exam mode, navigation.
'use strict';
const APP_VERSION='2.0.0', TZ='Australia/Sydney', DB_NAME='FitMitraDB', DB_VERSION=3;
const STORES=['profile','weightLogs','foodLogs','waterLogs','workoutLogs','settings','customFoods','activityLogs','bodyLogs'];
const WEEKDAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const DIET_ALLOWED={veg:['veg'],egg:['veg','egg'],'non-veg':['veg','egg','non-veg']};
const DIET_NAMES={veg:'Vegetarian',egg:'Vegetarian + eggs','non-veg':'Non-vegetarian'};
const ACTIVITY_NAMES={sedentary:'Sedentary',lightlyActive:'Lightly active',moderatelyActive:'Moderately active',veryActive:'Very active'};
let db, plan, baseFoods=[], customFoods=[], foods=[], quotes=[], profile=null, targets=null, weights=[], mealSelections={}, currentScreen='', calAdjust=0, prefs={theme:'auto',scaleMeals:true,showMr:true}, favourites=[], pickTab='fav', overrides={}, myMeals=[], sessionLogs=[], viewType=null, examRanges=[], tourStep=-1;
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const round1=n=>Math.round((+n||0)*10)/10;
const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));

/* ---------- Dates, always in Sydney time ---------- */
function zparts(d=new Date()){const o=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(x=>[x.type,x.value]));return {key:`${o.year}-${o.month}-${o.day}`,minutes:(+o.hour%24)*60+(+o.minute)};}
const dateKey=(d=new Date())=>zparts(d).key;
const keyToUTC=k=>new Date(k+'T00:00:00Z');
const addDays=(k,n)=>{const d=keyToUTC(k);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const weekdayOf=k=>WEEKDAYS[keyToUTC(k).getUTCDay()];
const daysBetween=(a,b)=>Math.round((keyToUTC(b)-keyToUTC(a))/86400000);
const toMin=t=>{const [h,m]=(t||'00:00').split(':').map(Number);return h*60+(m||0);};
const fromMin=m=>{m=Math.max(0,Math.min(23*60+59,Math.round(m)));return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
const shortDate=k=>new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',timeZone:'UTC'}).format(keyToUTC(k));

/* ---------- Small UI helpers (no alert/confirm, which iOS standalone apps handle poorly) ---------- */
let toastTimer;
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2600);}
function confirmBox(msg,okLabel='Confirm',danger=false){return new Promise(res=>{const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="card" role="alertdialog" aria-modal="true" aria-label="Please confirm"><p style="color:var(--text)">${esc(msg)}</p><div class="actions"><button class="${danger?'danger':''}" data-a="ok">${esc(okLabel)}</button><button class="secondary" data-a="no">Cancel</button></div></div>`;m.addEventListener('click',e=>{const a=e.target.dataset.a||(e.target===m?'no':null);if(!a)return;m.remove();res(a==='ok');});document.body.appendChild(m);m.querySelector('[data-a=ok]').focus();});}

/* ---------- IndexedDB ---------- */
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;STORES.forEach(s=>{if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'});});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Close other FitMitra tabs and try again.'));});}
function put(store,obj){return new Promise((res,rej)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).put(obj);tx.oncomplete=()=>res(obj);tx.onerror=()=>rej(tx.error);});}
function all(store){return new Promise((res,rej)=>{const r=db.transaction(store,'readonly').objectStore(store).getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>rej(r.error);});}
function del(store,id){return new Promise((res,rej)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).delete(id);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error);});}
function get(store,id){return new Promise((res,rej)=>{const r=db.transaction(store,'readonly').objectStore(store).get(id);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}

async function loadJSON(){const [p,f,q]=await Promise.all(['plan.json','foods.json','quotes.json'].map(u=>fetch(u)));if(!p.ok||!f.ok||!q.ok)throw Error('Could not load the app data files.');plan=await p.json();baseFoods=await f.json();quotes=await q.json();}
async function loadData(){const [p,c,w,s,adj,pr,fav,ov,mm,ex]=await Promise.all([get('profile','main'),all('customFoods'),all('weightLogs'),get('settings','mealSelections'),get('settings','calorieAdjust'),get('settings','prefs'),get('settings','favourites'),get('settings','dayOverrides'),get('settings','myMeals'),get('settings','examMode')]);examRanges=(ex&&ex.ranges)||[];overrides=(ov&&ov.value)||{};myMeals=(mm&&mm.value)||[];profile=p||null;customFoods=c;foods=baseFoods.concat(customFoods);weights=w.sort(sortByDate);mealSelections=(s&&s.value)||{};calAdjust=+(adj&&adj.value)||0;prefs=Object.assign({theme:'auto',scaleMeals:true,showMr:true},pr||{});favourites=(fav&&fav.value)||[];applyTheme();targets=profile?compute(profile,currentWeight(),isGymDay(dateKey())):null;}
function sortByDate(a,b){return a.date.localeCompare(b.date)||String(a.createdAt||'').localeCompare(String(b.createdAt||''));}

/* ---------- Targets ---------- */
function currentWeight(){return weights.length?weights[weights.length-1].weightKg:profile.weightKg;}
const WEEK=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const DEFAULT_GYM={1:['Monday'],2:['Monday','Thursday'],3:['Monday','Wednesday','Friday'],4:['Monday','Tuesday','Thursday','Friday'],5:['Monday','Tuesday','Thursday','Friday','Saturday'],6:['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']};
function planMealTime(day,slot){const d=plan.mealPlan.days.find(x=>x.day===day),m=d&&d.meals.find(x=>x.slot===slot);return m?m.time:({Breakfast:'07:30',Lunch:'12:30',Dinner:'19:45'})[slot];}
function defaultDay(p,day){return {gym:(DEFAULT_GYM[p.gymDays]||(p.gymDays===0?[]:DEFAULT_GYM[4])).includes(day),gymTime:p.gymTime||'17:30',wake:p.wakeTime||'07:00',breakfast:planMealTime(day,'Breakfast'),lunch:planMealTime(day,'Lunch'),dinner:planMealTime(day,'Dinner'),sleep:p.sleepTime||'23:00'};}
function workoutType(p=profile){return (p&&p.workoutType)||(p&&p.useGym===false?'none':'gym');}
function gymOn(p=profile){return !!p&&workoutType(p)!=='none';}
function prog(p=profile,t=workoutType(p)){if(t==='none'||workoutType(p)==='none')return null;const b=plan.programmes[t]||plan.programmes.gym;if(b.sessionsFrom==='gym')return {...b,progression:plan.gym.progression,deload:plan.gym.deload,blocks:plan.gym.blocks,recovery:plan.gym.recovery,sessions:plan.gym.defaultSplit};return b;}
const TYPE_KEYS=['gym','home','yoga','pilates','aerobics','running','cycling'];
// Each weekday can have its own workout type (e.g. gym on weekdays, yoga on Sunday). Empty means the main type.
function wdType(day,p=profile){const w=daySched(day,p).wtype;return w&&plan.programmes[w]?w:workoutType(p);}
function dayType(k){const o=overrides[k];return o&&o.type&&plan.programmes[o.type]?o.type:wdType(weekdayOf(k));}
function typesUsed(){if(!gymOn())return [];const u=new Set(WEEK.filter(d=>daySched(d).gym).map(d=>wdType(d)));u.add(workoutType());return TYPE_KEYS.filter(t=>u.has(t));}
// The type the Train screen is showing: the one picked there, otherwise today's (or the next workout day's).
function curType(){const u=typesUsed();if(viewType&&u.includes(viewType))return viewType;const k=dateKey();return isGymDay(k)?dayType(k):dayType(nextGymDay(k));}
function tprog(){return prog(profile,curType());}
/* Exam week mode: lighter workouts, quick meals, streaks protected */
const SLOW_RECIPES=['thalipeeth','bhakri','misal','egg_curry'];
function examOn(k=dateKey()){return examRanges.some(r=>k>=r.from&&k<=r.until);}
function examActive(){const k=dateKey();return examRanges.find(r=>k>=r.from&&k<=r.until)||null;}
function examDayName(day){for(let i=0;i<7;i++){const k=addDays(dateKey(),i);if(weekdayOf(k)===day)return examOn(k);}return false;}
async function setExam(days){const k=dateKey(),cut=addDays(k,-400);examRanges=examRanges.filter(r=>r.until>=cut);const cur=examActive();
  if(days>0){if(cur)cur.until=addDays(k,days-1);else examRanges.push({from:k,until:addDays(k,days-1)});}
  else if(cur){cur.until=addDays(k,-1);examRanges=examRanges.filter(r=>r.from<=r.until);}
  await put('settings',{id:'examMode',ranges:examRanges});const a=examActive();
  toast(a?`Exam week mode on until ${weekdayOf(a.until)} ${shortDate(a.until)}. Good luck!`:'Exam week mode off. Your usual plan is back.');
  $('sessionPick').dataset.ready='';navigate(currentScreen||'today');}
function blockIdx(){const wk=programmeWeek();return wk<=4?0:wk<=8?1:2;}
function daySched(day,p=profile){const d=Object.assign(defaultDay(p,day),(p.schedule||{})[day]||{});if(!gymOn(p))d.gym=false;return d;}
function applyGymUI(){const on=gymOn()||!profile;document.querySelectorAll('.gymOnly').forEach(e=>{if(!e.closest('#profileForm'))e.classList.toggle('hidden',!on);});const tp=profile&&gymOn()?tprog():null,str=!!tp&&tp.mode==='strength';document.querySelectorAll('.strengthOnly').forEach(e=>e.classList.toggle('hidden',!str));}
function syncGymForm(){const on=$('useGym').value!=='none';document.querySelectorAll('#profileForm .gymOnly').forEach(e=>e.classList.toggle('hidden',!on));$('useGymHint').textContent=!['gym','home'].includes($('useGym').value)&&$('goal').value==='recomposition'?'Without strength training, recomposition works as a gentle fat-loss target. Gym or home workouts give the best recomposition results.':'Your 12-week plan and progression follow this choice. You can change it later in Settings.';}
function gymSchedule(){const days=WEEK.filter(d=>daySched(d).gym),n=days.length,u=typesUsed();
  const note=!n?'No workout days set. Add them in Settings → Weekly schedule.':u.length>1?`Each type keeps its own rotation and picks up where you left off: ${u.map(t=>`${prog(profile,t).short} on ${days.filter(d=>wdType(d)===t).map(d=>d.slice(0,3)).join(', ')||'extra days only'}`).join('; ')}.`:`Sessions rotate in order (${(prog()?prog().sessions:[]).map(x=>x.focus).join(', ')}), picking up where you left off.`;
  return {days,note};}
function dayGym(k){if(!gymOn())return false;const o=overrides[k];return o&&typeof o.gym==='boolean'?o.gym:daySched(weekdayOf(k)).gym;}
function isGymDay(k){return !!profile&&dayGym(k);}
async function saveOverrides(){const cut=addDays(dateKey(),-30);for(const k of Object.keys(overrides))if(k<cut)delete overrides[k];await put('settings',{id:'dayOverrides',value:overrides});}
function bmr(p,w){const base=10*w+6.25*p.heightCm-5*p.age;return base+(p.gender==='male'?5:p.gender==='female'?-161:-78);}
function bmi(w,h){return w/((h/100)**2);}
function compute(p,w=p.weightKg,isGym=false){
  const B=bmi(w,p.heightCm),blocked=p.age<plan.safety.minimumAdultAge||B<plan.safety.minimumAdultBmi;
  let goal=p.goal;if(blocked&&(goal==='cut'||goal==='recomposition'))goal='maintenance';
  const B0=bmr(p,w),T=B0*plan.activityFactors[p.activityLevel];
  const floor=plan.calorieFloors[p.gender]||1500;
  const adj=blocked&&calAdjust<0?0:calAdjust,raw=Math.round(T+plan.goals[goal]+adj);const kcal=Math.max(floor,raw);
  // Above BMI 30, base protein on the weight at BMI 25 so the target stays realistic
  const proteinWeight=B>30?25*(p.heightCm/100)**2:w;
  const pp=prog(p),protein=Math.round(proteinWeight*(pp?pp.protein:1.6));
  const fat=Math.ceil(proteinWeight*plan.macros.fatMinimumGramsPerKg);
  const carbs=Math.max(0,Math.floor((kcal-protein*4-fat*9)/4));
  const water=Math.round(w*plan.hydration.mlPerKg/50)*50+(isGym?(pp?pp.water:plan.hydration.gymDayExtraMl):0);
  return {bmi:round1(B),bmr:Math.round(B0),tdee:Math.round(T),calories:kcal,protein,fat,carbs,water,blocked,goal,weight:w,isGym,adj,floorApplied:raw<floor};
}
function goalName(g){return ({cut:'Fat loss',recomposition:'Recomposition',leanBulk:'Lean bulk',maintenance:'Maintenance'})[g]||g;}

/* ---------- Navigation ---------- */
function showScreen(id){const changed=currentScreen!==id;currentScreen=id;applyGymUI();document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id===id));document.querySelectorAll('.nav button').forEach(b=>{const on=b.dataset.screen===id;b.classList.toggle('active',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');});window.scrollTo(0,0);
  // Move screen-reader focus to the new screen's heading (not during the tour, which keeps focus on its buttons).
  const h=$(id)?.querySelector('h2');if(changed&&h&&tourStep<0&&document.activeElement&&document.activeElement.closest('.nav')){h.tabIndex=-1;h.focus({preventScroll:true});}}
function navigate(id){if(!profile&&id!=='onboarding'&&id!=='welcome'){showOnboarding();return;}if(id==='workout'&&!gymOn())id='today';showScreen(id);({today:renderToday,diet:renderDiet,log:renderLog,workout:renderGym,progress:renderProgress,settings:renderSettings})[id]?.();}
function showOnboarding(edit=false){showScreen('onboarding');$('formError').classList.add('hidden');$('cancelEdit').classList.toggle('hidden',!(edit&&profile));$('onboardTitle').textContent=edit&&profile?'Edit your profile':'Set up your profile';
  if(edit&&profile){['heightCm','age','gender','activityLevel','dietType','weeklyFoodBudget','goal','startDate','wakeTime','sleepTime','gymTime','limitations'].forEach(k=>{if(profile[k]!=null)$(k).value=profile[k];});$('weightKg').value=currentWeight();$('useGym').value=workoutType();$('gymDays').value=String(Math.min(6,Math.max(1,gymSchedule().days.length||4)));}
  else if(!$('startDate').value)$('startDate').value=dateKey();syncGymForm();}
async function saveProfile(e){e.preventDefault();
  const p={id:'main',workoutType:$('useGym').value,useGym:$('useGym').value!=='none',heightCm:+$('heightCm').value,weightKg:+$('weightKg').value,age:Math.round(+$('age').value),gender:$('gender').value,activityLevel:$('activityLevel').value,dietType:$('dietType').value,weeklyFoodBudget:Math.max(0,+$('weeklyFoodBudget').value||0),gymDays:+$('gymDays').value,goal:$('goal').value,startDate:$('startDate').value,wakeTime:$('wakeTime').value||'07:00',sleepTime:$('sleepTime').value||'23:00',gymTime:$('gymTime').value||'17:30',limitations:$('limitations').value.trim(),createdAt:profile?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  const errs=[];if(!(p.heightCm>=100&&p.heightCm<=230))errs.push('height between 100 and 230 cm');if(!(p.weightKg>=25&&p.weightKg<=300))errs.push('weight between 25 and 300 kg');if(!(p.age>=13&&p.age<=100))errs.push('age between 13 and 100');if(!/^\d{4}-\d{2}-\d{2}$/.test(p.startDate))errs.push('a programme start date');
  if(errs.length){$('formError').textContent='Please enter '+errs.join(', ')+'.';$('formError').classList.remove('hidden');$('formError').scrollIntoView({block:'center'});return;}
  const first=!profile;if(profile){const old=profile,sch={};const oldCount=WEEK.filter(d=>daySched(d,old).gym).length;
    for(const d of WEEK){const cur=daySched(d,old),nd={...cur};if(p.gymDays!==oldCount)nd.gym=(DEFAULT_GYM[p.gymDays]||[]).includes(d);
      if(cur.wake===(old.wakeTime||'07:00'))nd.wake=p.wakeTime;if(cur.sleep===(old.sleepTime||'23:00'))nd.sleep=p.sleepTime;if(cur.gymTime===(old.gymTime||'17:30'))nd.gymTime=p.gymTime;sch[d]=nd;}
    p.schedule=sch;}
  profile=p;await put('profile',profile);$('sessionPick').dataset.ready='';
  if(first||round1(p.weightKg)!==round1(currentWeight()))await saveWeightLog(p.weightKg);
  await put('settings',{id:'lastCalculation',date:dateKey()});
  try{await navigator.storage?.persist?.();}catch(_){}
  toast(first?'Profile saved. Welcome to FitMitra!':'Profile updated.');navigate('today');if(first)maybeTour();}
