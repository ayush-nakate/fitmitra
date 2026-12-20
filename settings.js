// FitMitra · settings.js: Settings, backup, calendar, tour, event wiring and app start. Load this file last.
'use strict';
/* ---------- Settings, backup, calendar ---------- */
function applyTheme(){const t=prefs.theme||'auto',d=t==='auto'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):t;document.documentElement.dataset.theme=d;if(prefs.big)document.documentElement.dataset.big='1';else delete document.documentElement.dataset.big;try{localStorage.setItem('fitmitra-big',prefs.big?'1':'0');}catch(_){}document.querySelector('meta[name=theme-color]').content=d==='light'?'#f3f6f9':'#101827';try{localStorage.setItem('fitmitra-theme',t);}catch(_){}}
function loadSchedForm(){if(!profile)return;const ds=daySched($('schedDay').value||'Monday'),main=workoutType();$('sType').innerHTML=`<option value="">Main type (${esc(prog(profile,main)?.name||'none')})</option>`+TYPE_KEYS.filter(t=>t!==main).map(t=>`<option value="${t}">${esc(plan.programmes[t].name)}</option>`).join('');$('sType').value=ds.wtype&&ds.wtype!==main&&plan.programmes[ds.wtype]?ds.wtype:'';$('sGym').checked=ds.gym;$('sUni').checked=!!ds.uni;$('sGymTime').value=ds.gymTime;$('sWake').value=ds.wake;$('sBreakfast').value=ds.breakfast;$('sLunch').value=ds.lunch;$('sDinner').value=ds.dinner;$('sSleep').value=ds.sleep;}
async function saveSched(days){const v={gym:$('sGym').checked,wtype:$('sType').value||'',uni:$('sUni').checked,gymTime:$('sGymTime').value||'17:30',wake:$('sWake').value||'07:00',breakfast:$('sBreakfast').value||'07:30',lunch:$('sLunch').value||'12:30',dinner:$('sDinner').value||'19:45',sleep:$('sSleep').value||'23:00'};
  const order=['wake','breakfast','lunch','dinner'].map(k=>toMin(v[k]));if(order.some((t,i)=>i&&t<=order[i-1])){toast('Times must go wake → breakfast → lunch → dinner.');return;}
  if(days.length>1&&!await confirmBox(`Copy these times${v.gym?' and workout type':''} to ${days.length===7?'every day':'Monday to Friday'}?`,'Copy'))return;
  const full={};for(const d of WEEK)full[d]=daySched(d);for(const d of days)full[d]={...v};profile.schedule=full;profile.gymDays=gymSchedule().days.length;profile.updatedAt=new Date().toISOString();await put('profile',profile);$('sessionPick').dataset.ready='';
  toast(days.length>1?'Schedule copied':'Day saved');renderSettings();}
function renderSchedTable(){const multi=typesUsed().length>1;$('schedTable').innerHTML=`<table class="mini"><tr><th>Day</th><th>Uni</th><th>Wake</th><th>Workout</th><th>Lunch</th><th>Dinner</th><th>Sleep</th></tr>${WEEK.map(d=>{const x=daySched(d);return `<tr><td>${d.slice(0,3)}</td><td>${x.uni?'🎒':''}</td><td>${x.wake}</td><td>${x.gym?x.gymTime+(multi?' '+esc(prog(profile,wdType(d)).short):''):'–'}</td><td>${x.lunch}</td><td>${x.dinner}</td><td>${x.sleep}</td></tr>`;}).join('')}</table>`;}
async function savePrefs(){await put('settings',{id:'prefs',...prefs});}
async function renderSettings(){if(!profile)return;const t=compute(profile,currentWeight(),false);
  $('profileSummary').innerHTML=`<p style="color:var(--text)">Height ${esc(profile.heightCm)} cm · Weight ${esc(currentWeight())} kg · Age ${esc(profile.age)}</p><p>${esc(goalName(profile.goal))} · ${esc(DIET_NAMES[profile.dietType]||profile.dietType)} · ${esc(ACTIVITY_NAMES[profile.activityLevel]||profile.activityLevel)} · ${gymOn()?esc(typesUsed().map(t=>prog(profile,t).name).join(' + '))+', ':''}${gymSchedule().days.length} workout days/week (${esc(gymSchedule().days.map(d=>d.slice(0,3)).join(', ')||'none')}) · AUD $${esc(profile.weeklyFoodBudget)}/week</p><p>Started ${shortDate(profile.startDate)} · Usual wake ${esc(profile.wakeTime)} · workout ${esc(profile.gymTime)} · sleep ${esc(profile.sleepTime)} (per-day times below)</p>${profile.limitations?`<p>Notes: ${esc(profile.limitations)}</p>`:''}<p class="tiny">Rest-day target ${t.calories} kcal · Protein ${t.protein} g · Carbs ${t.carbs} g · Fat ${t.fat} g.</p>`;
  const lb=(await get('settings','lastBackup'))?.date;const age=lb?daysBetween(lb,dateKey()):null;
  $('backupReminder').textContent=lb?`Last saved to Files: ${shortDate(lb)}${age>=3?` (${age} days ago, time for a new one)`:''}. FitMitra reminds you every 3 days.`:'Not saved to Files yet. FitMitra reminds you every 3 days.';prepareBackup();
  $('gymToggle').value=workoutType();loadSchedForm();renderSchedTable();$('themePick').value=prefs.theme||'auto';$('bigPick').checked=!!prefs.big;const ea=examActive();$('examPill').textContent=ea?'On':'Off';$('examStart').textContent=ea?'Extend':'Start exam week mode';$('examEnd').classList.toggle('hidden',!ea);$('examStatus').textContent=ea?`On since ${shortDate(ea.from)}, ends after ${weekdayOf(ea.until)} ${shortDate(ea.until)}. Extend counts from today.`:'';$('scaleMeals').checked=prefs.scaleMeals!==false;$('appInfo').textContent=`FitMitra ${APP_VERSION} · ${TZ} · Metric · AUD`;}
const BACKUP_NAME='FitMitra-backup.json';let pendingBackup=null;
async function buildBackup(){const data={app:'FitMitra',version:1,appVersion:APP_VERSION,exportedAt:new Date().toISOString(),timezone:TZ,stores:{}};for(const s of STORES)data.stores[s]=await all(s);if(!$('backupPhotos').checked)data.stores.bodyLogs=data.stores.bodyLogs.map(({photo,...r})=>r);
  return new File([JSON.stringify(data)],BACKUP_NAME,{type:'application/json'});}
// Build the file ahead of time: iOS only opens the share sheet if share() runs straight after the tap.
async function prepareBackup(){try{pendingBackup={file:await buildBackup(),at:Date.now()};}catch(_){pendingBackup=null;}}
async function exportBackup(){let file=pendingBackup&&Date.now()-pendingBackup.at<60000?pendingBackup.file:null,fresh=!file;if(!file)file=await buildBackup();pendingBackup=null;
  let saved=false;
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:'FitMitra backup'});saved=true;}
    catch(e){if(e.name==='AbortError'){toast('Backup cancelled.');prepareBackup();return;}if(e.name==='NotAllowedError'&&fresh){pendingBackup={file,at:Date.now()};toast('Backup ready. Tap Save to Files again.');return;}}}
  if(!saved){downloadBlob(file,BACKUP_NAME);saved=true;}
  await put('settings',{id:'lastBackup',date:dateKey()});toast('Backup saved');if(currentScreen==='settings')renderSettings();else renderToday();}
async function importBackup(ev){const file=ev.target.files[0];ev.target.value='';if(!file)return;
  try{const data=JSON.parse(await file.text());if(!data||typeof data.stores!=='object'||(data.app&&data.app!=='FitMitra'))throw Error('this is not a FitMitra backup file');
    if(!await confirmBox(`Restore from ${file.name} (saved ${data.exportedAt?shortDate(dateKey(new Date(data.exportedAt))):'earlier'})? Entries are merged with what is on this phone, and the profile is replaced by the one in the file.`,'Restore'))return;
    let n=0;for(const [s,items] of Object.entries(data.stores)){if(!STORES.includes(s)||!Array.isArray(items))continue;for(const item of items){if(item&&item.id!=null){await put(s,item);n++;}}}
    await loadData();toast(`Backup imported (${n} records)`);navigate(profile?'today':'welcome');}
  catch(e){toast('Could not import backup: '+e.message);}}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);}
const VTZ=['BEGIN:VTIMEZONE','TZID:Australia/Sydney','BEGIN:STANDARD','DTSTART:19700405T030000','TZOFFSETFROM:+1100','TZOFFSETTO:+1000','RRULE:FREQ=YEARLY;BYMONTH=4;BYDAY=1SU','TZNAME:AEST','END:STANDARD','BEGIN:DAYLIGHT','DTSTART:19701004T020000','TZOFFSETFROM:+1000','TZOFFSETTO:+1100','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=1SU','TZNAME:AEDT','END:DAYLIGHT','END:VTIMEZONE'];
function downloadCalendar(){if(!profile){toast('Set up your profile first.');return;}
  const BY={Sunday:'SU',Monday:'MO',Tuesday:'TU',Wednesday:'WE',Thursday:'TH',Friday:'FR',Saturday:'SA'},start=/^\d{4}-\d{2}-\d{2}$/.test(profile.startDate)?profile.startDate:dateKey();
  // Build each weekday's events, then merge identical name/time pairs into one weekly repeating event.
  const groups=new Map();for(let i=0;i<7;i++){const k=addDays(start,i),wd=weekdayOf(k);scheduleForWeekday(k).filter(e=>e.n!=='Wake up').forEach(e=>{const n=e.n==='Sleep'?'Sleep wind-down':e.n,t=e.n==='Sleep'?fromMin(toMin(e.t)-30):e.t,g=n+'|'+t;if(!groups.has(g))groups.set(g,{n,t,days:[],first:k});groups.get(g).days.push(wd);});}
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FitMitra//Sydney Fitness Planner//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:FitMitra','X-WR-TIMEZONE:Australia/Sydney',...VTZ];let i=0;
  for(const g of groups.values()){const rule=g.days.length===7?'RRULE:FREQ=DAILY':'RRULE:FREQ=WEEKLY;BYDAY='+g.days.map(d=>BY[d]).join(',');
    L.push('BEGIN:VEVENT','UID:fitmitra-'+(i++)+'-'+start.replaceAll('-','')+'@fitmitra.local','DTSTAMP:'+stamp,'DTSTART;TZID=Australia/Sydney:'+g.first.replaceAll('-','')+'T'+g.t.replace(':','')+'00',/ session$/.test(g.n)?'DURATION:PT1H':'DURATION:PT15M',rule,'SUMMARY:'+g.n,'DESCRIPTION:FitMitra reminder. Adjust the timing to suit your routine.','BEGIN:VALARM','TRIGGER:-PT5M','ACTION:DISPLAY','DESCRIPTION:'+g.n,'END:VALARM','END:VEVENT');}
  L.push('END:VCALENDAR');downloadBlob(new Blob([L.join('\r\n')+'\r\n'],{type:'text/calendar;charset=utf-8'}),'fitmitra-schedule.ics');toast('Calendar file downloaded');}
async function checkUpdate(){if(!('serviceWorker'in navigator)){toast('Updates are automatic in this browser.');return;}
  try{const reg=await navigator.serviceWorker.getRegistration();if(!reg){toast('Offline mode is not active yet. Reload once while online.');return;}await reg.update();
    if(reg.waiting){reg.waiting.postMessage('SKIP_WAITING');toast('Updating…');}else if(reg.installing){toast('Downloading update… FitMitra will reload.');}else toast(`You have the latest version (${APP_VERSION}).`);}
  catch(e){toast('Could not check for updates while offline.');}}
async function resetApp(){if(!await confirmBox('Erase all FitMitra profile, logs and custom foods from this device? Export a backup first if you need it.','Erase everything',true))return;
  try{db.close();}catch(_){}const r=indexedDB.deleteDatabase(DB_NAME);r.onsuccess=r.onerror=r.onblocked=()=>location.reload();}

/* ---------- First-run tour ---------- */
const TOUR=[{s:'today',t:'Today',x:'Your home screen. The Up next card shows the one thing to do now, with one-tap Log, Swap and Skip. Below it are your calorie, protein and water targets and the whole day’s schedule.'},
 {s:'diet',t:'Diet',x:'Your 7-day Maharashtrian meal plan. Swap any meal, open recipes, add your own meals, and get a grocery list and Sunday batch-cook checklist built from your picks.'},
 {s:'log',t:'Log',x:'Log what you ate. Search foods, choose a portion, star favourites, re-add recent foods or copy yesterday.'},
 {s:'workout',t:'Train',x:'Your 12-week programme. Weights and targets are pre-filled and go up as you get stronger. If you do two kinds of exercise, switch between them at the top.',gym:true},
 {s:'progress',t:'Progress',x:'Your weight trend, a weekly check-in that fine-tunes your calories, measurements and photos, steps and sleep, and a weekly summary you can share.'},
 {s:'settings',t:'Settings',x:'Set different times and workout types for each day, turn on exam week mode, and save a backup to Files every few days. Replay this tour any time from Help.'}];
const tourSteps=()=>TOUR.filter(x=>!x.gym||gymOn());
function startTour(){tourStep=0;showTourStep();}
function showTourStep(){const steps=tourSteps(),st=steps[tourStep];$('tourBox')?.remove();if(!st){endTour();return;}navigate(st.s);
  const m=document.createElement('div');m.id='tourBox';m.className='tour';m.setAttribute('role','dialog');m.setAttribute('aria-labelledby','tourTitle');
  m.innerHTML=`<div class="card"><p class="tiny">Quick tour · ${tourStep+1} of ${steps.length}</p><h3 id="tourTitle">${esc(st.t)}</h3><p style="color:var(--text)">${esc(st.x)}</p><div class="actions"><button data-tour="next">${tourStep===steps.length-1?'Finish':'Next'}</button>${tourStep?'<button class="secondary" data-tour="back">Back</button>':''}<button class="secondary" data-tour="skip">Skip tour</button></div></div>`;
  document.body.appendChild(m);document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('tourHi',b.dataset.screen===st.s));m.querySelector('[data-tour=next]').focus();}
async function endTour(){tourStep=-1;$('tourBox')?.remove();document.querySelectorAll('.tourHi').forEach(b=>b.classList.remove('tourHi'));await put('settings',{id:'tourDone',value:true,at:new Date().toISOString()});navigate('today');}
async function maybeTour(){if(profile&&!(await get('settings','tourDone')))startTour();}

/* ---------- Events ---------- */
function bind(){
  $('setupBtn').onclick=()=>showOnboarding();$('profileForm').addEventListener('submit',saveProfile);$('cancelEdit').onclick=()=>navigate('settings');
  $('nav').addEventListener('click',e=>{const b=e.target.closest('button[data-screen]');if(b)navigate(b.dataset.screen);});
  document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.go)navigate(d.go);else if(d.water)addWater(+d.water);else if(d.logfood)logFood(d.logfood);else if(d.delfood)deleteFood(d.delfood);else if(d.delcustom)deleteCustom(d.delcustom);else if(d.logmeal)logPlanMeal(b);else if(d.delworkout)del('workoutLogs',d.delworkout).then(()=>{renderWorkoutHistory();if(gymOn())renderSession();});else if(d.saveex)saveSessionEx(+d.saveex);else if(d.fav)toggleFav(d.fav);else if(d.relog)relog(d.relog);else if(d.pick){pickTab=d.pick;renderQuickPicks();}else if(d.checkin)applyCheckin(d.checkin);else if(d.delbody)deleteBody(d.delbody);else if(d.recipe)showRecipe(b);else if(d.delmy)delMyMeal(d.delmy);else if(d.act==='backup')exportBackup();else if(d.up)upAction(b);else if(d.exam!==undefined)setExam(+d.exam);else if(d.tour){if(d.tour==='next'){tourStep++;showTourStep();}else if(d.tour==='back'){tourStep=Math.max(0,tourStep-1);showTourStep();}else endTour();}else if(d.delweight)deleteWeight(d.delweight);});
  document.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.meal)setMeal(d.meal,t.value);else if(d.gtick){toggleTick('groceryTicks',d.gtick,t.checked).then(renderGrocery);}else if(d.ptick){toggleTick('prepTicks',d.ptick,t.checked).then(renderPrep);}});
  $('undoWater').onclick=undoWater;$('mealDay').onchange=renderMeals;$('foodSearch').oninput=renderFoodSearch;$('showAllFoods').onchange=renderFoodSearch;$('quickAddBtn').onclick=quickAdd;$('customSaveBtn').onclick=addCustomFood;
  $('saveWorkoutBtn').onclick=saveWorkout;$('saveWeightBtn').onclick=saveWeight;$('weightEntry').onkeydown=e=>{if(e.key==='Enter')saveWeight();};
  $('themePick').onchange=async e=>{prefs.theme=e.target.value;applyTheme();await savePrefs();if(currentScreen==='progress')renderProgress();};$('scaleMeals').onchange=async e=>{prefs.scaleMeals=e.target.checked;await savePrefs();renderMeals();renderGrocery();renderPrep();};$('sessionPick').onchange=renderSession;$('saveActBtn').onclick=saveActivity;$('copyYesterdayBtn').onclick=copyYesterday;matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',()=>{if((prefs.theme||'auto')==='auto')applyTheme();});
  $('restSkip').onclick=()=>{restEnd=0;clearInterval(restTimer);restTimer=null;$('restBar').classList.add('hidden');};$('restPlus').onclick=()=>{if(!restTimer){restEnd=Date.now();restTimer=setInterval(tickRest,250);$('restBar').classList.remove('done');}restEnd+=15000;tickRest();};$('liftPick').onchange=renderStrength;$('myAddBtn').onclick=addMyMeal;$('shareWeekBtn').onclick=shareWeek;$('showMr').onchange=async e=>{prefs.showMr=e.target.checked;await savePrefs();renderMeals();};$('saveBodyBtn').onclick=saveBody;$('groceryReset').onclick=async()=>{await put('settings',{id:'groceryTicks',week:weekStart(),items:[]});renderGrocery();};$('prepReset').onclick=async()=>{await put('settings',{id:'prepTicks',week:weekStart(),items:[]});renderPrep();};
  $('schedDay').innerHTML=WEEK.map(d=>`<option>${d}</option>`).join('');$('schedDay').onchange=loadSchedForm;$('schedSave').onclick=()=>saveSched([$('schedDay').value]);$('schedWeekdays').onclick=()=>saveSched(WEEK.slice(0,5));$('schedAll').onclick=()=>saveSched(WEEK);
  $('useGym').onchange=syncGymForm;$('goal').addEventListener('change',syncGymForm);$('gymToggle').onchange=async e=>{viewType=null;profile.workoutType=e.target.value;profile.useGym=e.target.value!=='none';profile.updatedAt=new Date().toISOString();await put('profile',profile);$('sessionPick').dataset.ready='';targets=compute(profile,currentWeight(),isGymDay(dateKey()));applyGymUI();toast(e.target.value==='none'?'Workouts hidden. Your logs are kept.':`Switched to ${prog().name}. Your 12-week plan now follows it.`);renderSettings();};
  $('typePick').onchange=e=>{viewType=e.target.value;$('sessionPick').dataset.ready='';renderGym();};
  $('examStart').onclick=()=>setExam(+$('examLen').value||7);$('examEnd').onclick=()=>setExam(0);$('tourBtn').onclick=startTour;
  $('bigPick').onchange=async e=>{prefs.big=e.target.checked;applyTheme();await savePrefs();};
  document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const m=[...document.querySelectorAll('.modal')].pop();if(m){(m.querySelector('[data-a=no],[data-a=close]')||m).click();return;}if($('tourBox'))endTour();});
  $('editProfileBtn').onclick=()=>showOnboarding(true);$('exportBtn').onclick=exportBackup;$('importBtn').onclick=()=>$('importFile').click();$('importFile').onchange=importBackup;$('calendarBtn').onclick=downloadCalendar;$('updateBtn').onclick=checkUpdate;$('resetBtn').onclick=resetApp;
  const badge=()=>{$('offlineBadge').textContent=navigator.onLine?'Online':'Offline';};badge();addEventListener('online',badge);addEventListener('offline',badge);
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(currentScreen==='progress')renderProgress();},200);});
  // Refresh "today" when the app comes back to the foreground on a new day or later time.
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&profile&&currentScreen==='today')renderToday();});
  setInterval(()=>{if(!document.hidden&&profile&&currentScreen==='today')renderToday();},60000);
  if(navigator.standalone||matchMedia('(display-mode: standalone)').matches)$('installSteps').classList.add('hidden');
}
function registerSW(){if(!('serviceWorker'in navigator)||!location.protocol.startsWith('http'))return;let reloading=false;const hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloading||!hadController)return;reloading=true;location.reload();});
  navigator.serviceWorker.register('./service-worker.js').then(reg=>{if(reg.waiting&&navigator.serviceWorker.controller)reg.waiting.postMessage('SKIP_WAITING');
    reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)w.postMessage('SKIP_WAITING');});});}).catch(()=>{});}
async function startApp(){try{bind();await loadJSON();db=await openDB();await loadData();registerSW();if(profile){navigate('today');maybeTour();}else showScreen('welcome');}
  catch(e){console.error(e);document.querySelector('main').innerHTML='<div class="card"><h2>FitMitra could not start</h2><p>'+esc(e.message)+'</p><p>Make sure index.html, plan.json, foods.json and quotes.json are in the same folder and the site is opened over HTTPS. Private browsing can also block storage.</p><button onclick="location.reload()">Try again</button></div>';}}
startApp();
