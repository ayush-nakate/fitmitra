// FitMitra · today.js: Today screen: targets, water, Up next card, streaks, schedule.
'use strict';
/* ---------- Today ---------- */
function planDay(k){return plan.mealPlan.days.find(d=>d.day===weekdayOf(k))||plan.mealPlan.days[0];}
function slotInfo(dayName,slot,k){const ds={...daySched(dayName)};if(k)ds.gym=dayGym(k);const g=toMin(ds.gymTime),L=toMin(ds.lunch),D=toMin(ds.dinner);
  if(slot==='Breakfast')return {n:'Breakfast',t:ds.breakfast};if(slot==='Lunch')return {n:'Lunch',t:ds.lunch};if(slot==='Dinner')return {n:'Dinner',t:ds.dinner};
  const pre=slot==='Pre-workout'||slot==='Afternoon snack';
  if(ds.gym)return pre?{n:'Pre-workout',t:fromMin(Math.min(g-15,Math.max(g-60,toMin(ds.wake)+10)))}:{n:'Post-workout',t:fromMin(g+75)};
  return pre?{n:'Afternoon snack',t:fromMin(Math.round((L+(D-L)*0.45)/15)*15)}:{n:'Evening snack',t:fromMin(Math.round((L+(D-L)*0.8)/15)*15)};}
function scheduleForWeekday(k){const saved=overrides;overrides={};try{return scheduleFor(k);}finally{overrides=saved;}}
function scheduleFor(k){const wd=weekdayOf(k),ds={...daySched(wd),gym:dayGym(k)},ev=[{n:'Wake up',t:ds.wake,kind:'wake'}];
  planDay(k).meals.forEach(m=>ev.push({...slotInfo(wd,m.slot,k),kind:'meal',slot:m.slot}));
  if(ds.gym){const t=dayType(k);ev.push({n:`${prog(profile,t).short} session`,t:ds.gymTime,kind:'workout',type:t});}
  const W=toMin(ds.wake),L=toMin(ds.lunch);ev.push({n:'Water break',t:fromMin(Math.round(((W+L)/2)/15)*15),kind:'water'},{n:'Water break',t:fromMin(L+120),kind:'water'},{n:'Sleep',t:ds.sleep,kind:'sleep'});
  return ev.sort((a,b)=>toMin(a.t)-toMin(b.t));}
async function renderToday(){if(!profile)return;const now=zparts(),day=now.key,gym=isGymDay(day);
  $('todayDate').textContent=new Intl.DateTimeFormat('en-AU',{weekday:'long',day:'numeric',month:'long',timeZone:TZ}).format(new Date());
  const [fl,wl]=await Promise.all([all('foodLogs'),all('waterLogs')]);const logs=fl.filter(x=>x.date===day);const water=wl.filter(x=>x.date===day).reduce((s,x)=>s+(+x.ml||0),0);
  targets=compute(profile,currentWeight(),gym);
  const sum=k=>logs.reduce((s,x)=>s+(+x[k]||0),0);const vals={kcal:sum('kcal'),protein:sum('protein'),carbs:sum('carbs'),fat:sum('fat')};
  [['kcal',targets.calories,'kcalEaten','kcalRemaining','kcalBar','kcal'],['protein',targets.protein,'proteinEaten','proteinRemain','proteinBar','g'],['carbs',targets.carbs,'carbsEaten','carbsRemain','carbsBar','g'],['fat',targets.fat,'fatEaten','fatRemain','fatBar','g']].forEach(([key,t,a,r,b,u])=>{
    const v=vals[key];$(a).textContent=key==='kcal'?Math.round(v):round1(v)+' g';const left=Math.round(t-v);
    $(r).textContent=left>=0?`${left} ${u} left of ${t}`:`${-left} ${u} over ${t}`;const bar=$(b);bar.style.width=Math.min(100,t>0?v/t*100:0)+'%';bar.classList.toggle('over',key==='kcal'&&left<0);});
  $('waterText').textContent=`${water} / ${targets.water} ml`;$('waterBar').style.width=Math.min(100,water/targets.water*100)+'%';
  $('goalPill').textContent=goalName(targets.goal);
  $('targetNotice').innerHTML=`<div class="notice ${targets.blocked?'warning':''}">Target: <b>${targets.calories} kcal</b> · Protein ${targets.protein} g · Carbs ${targets.carbs} g · Fat ${targets.fat} g · Water ${targets.water} ml${gym?' (workout day)':''}.<br><span class="tiny">Based on ${round1(targets.weight)} kg · BMI ${targets.bmi} · BMR ${targets.bmr} · maintenance about ${targets.tdee} kcal${targets.adj?` · check-in adjustment ${targets.adj>0?'+':''}${targets.adj} kcal`:''}.</span>${targets.blocked&&profile.goal!==targets.goal?'<br>Fat-loss goal paused for safety (under 18 or BMI below 18.5); maintenance is used instead.':''}${targets.floorApplied?'<br>Raised to the minimum safe calorie floor.':''}</div>`;
  const start=/^\d{4}-\d{2}-\d{2}$/.test(profile.startDate)?profile.startDate:day,n=quotes.length||1,idx=((daysBetween(start,day)%n)+n)%n;
  $('dailyQuote').textContent=quotes[idx]||'';$('quoteIndex').textContent=`Thought ${idx+1} of ${n}`;
  const ev=scheduleFor(day),next=ev.find(e=>toMin(e.t)>now.minutes);
  $('dayType').textContent=!gymOn()?'Daily plan':gym?'Workout day':'Rest day';
  $('nextEvent').textContent=next?`Next: ${next.n} at ${next.t} (Sydney time)`:'You have finished today’s schedule. Rest well!';
  renderTodayExtras(day);renderUpNext(day,ev,now.minutes);const ea=examActive();$('examBanner').innerHTML=ea?`<div class="notice"><b>📚 Exam week mode until ${weekdayOf(ea.until)} ${shortDate(ea.until)}.</b> Lighter workouts, quick meals, and your streaks are safe on days you can't log. <button class="secondary small" data-exam="0">End it now</button></div>`:'';$('examQuick').classList.toggle('hidden',!!ea);$('schedule').innerHTML=ev.map(e=>`<li class="${e===next?'next':toMin(e.t)<=now.minutes?'done':''}"><b>${e.t}</b><span>${esc(e.n)}</span></li>`).join('');}
/* Up next: one card for what to do now, with one-tap actions */
const evKey=e=>`${e.kind}@${e.t}@${e.slot||e.n}`;
async function getDone(){const d=await get('settings','todayDone');return d&&d.date===dateKey()?d.items:[];}
async function markDone(key){const items=new Set(await getDone());items.add(key);await put('settings',{id:'todayDone',date:dateKey(),items:[...items]});}
async function streaks(){const [f,wo]=await Promise.all([all('foodLogs'),all('workoutLogs')]),fd=new Set(f.map(x=>x.date)),wd=new Set(wo.map(x=>x.date)),today=dateKey();
  const since=[profile.startDate,(profile.createdAt||'').slice(0,10),addDays(today,-400)].filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).sort()[0];let food=0,work=0;
  for(let i=0;i<=400;i++){const k=addDays(today,-i);if(k<since)break;if(fd.has(k)){food++;continue;}if(i===0||examOn(k))continue;break;}
  if(gymOn())for(let i=0;i<=400;i++){const k=addDays(today,-i);if(k<since)break;if(wd.has(k)){work++;continue;}if(i===0||!isGymDay(k)||examOn(k))continue;break;}
  return {food,work};}
function relTime(t,now){const d=toMin(t)-now;return d>5?(d<60?`in ${d} min`:`in ${Math.floor(d/60)} h ${d%60?d%60+' min':''}`.trim()):d>=-5?'now':`${-d} min ago`;}
async function renderUpNext(day,ev,nowMin){const done=new Set(await getDone());sessionLogs=await all('workoutLogs');const trained=sessionLogs.some(x=>x.date===day);
  const isDone=e=>done.has(evKey(e))||(e.kind==='workout'&&trained);
  const pending=ev.filter(e=>e.kind!=='wake'&&!isDone(e)&&toMin(e.t)>=nowMin-90),e=pending[0],then=pending[1],st=await streaks();
  const sk=`<div class="streaks"><span class="pill">🔥 ${st.food} day${st.food===1?'':'s'} of food logging</span>${gymOn()?`<span class="pill">💪 ${st.work} workout${st.work===1?'':'s'} in a row</span>`:''}${examActive()?'<span class="pill">📚 Streaks protected</span>':''}</div>`;
  if(!e){$('upNext').innerHTML=`<h3>Up next</h3><p class="big">All done for today. Rest well!</p>${sk}`;return;}
  const K=esc(evKey(e));let detail='',btns='';
  if(e.kind==='meal'){const pd=planDay(day),dIdx=plan.mealPlan.days.indexOf(pd),ch=mealChoices(pd).find(c=>c.m.slot===e.slot);
    if(ch){const {f}=mealFactor(pd),o=scaledOption(ch.o,f);detail=`<b>${esc(o.dish)}</b>${prefs.showMr&&o.mr?`<span class="mr" lang="mr">${esc(o.mr)}</span>`:''}<br><small>${esc(o.portion)} · ${o.kcal} kcal · P ${o.protein} g</small>`;
      btns=`<button data-up="log" data-key="${K}" data-day="${dIdx}" data-slot="${ch.i}" data-opt="${esc(ch.idx)}">Log it</button>${ch.opts.length>1?`<button class="secondary" data-up="swap" data-mkey="${esc(ch.key)}">Swap</button>`:''}<button class="secondary" data-up="skip" data-key="${K}">Skip</button>`;}
    else btns=`<button data-up="skip" data-key="${K}">Done</button>`;}
  else if(e.kind==='workout'){const pr=prog(profile,e.type),si=sessionForDate(day,e.type);detail=`${si>=0?`<b>${esc(pr.sessions[si].focus)}</b> · `:''}${examOn(day)?'Exam week: a short, light session.':`Week ${Math.min(12,Math.max(1,programmeWeek()))} of 12.`}`;
    btns=`<button data-up="start" data-type="${esc(e.type)}">Start workout</button><button class="secondary" data-up="skip" data-key="${K}">Not today</button>`;}
  else if(e.kind==='water'){detail='A glass of water keeps you on track.';btns=`<button data-up="water" data-key="${K}">+250 ml</button><button class="secondary" data-up="skip" data-key="${K}">Skip</button>`;}
  else if(e.kind==='sleep'){detail='Wind down: screens off, lights low. 7–9 hours helps recovery.';btns=`<button data-up="skip" data-key="${K}">Good night</button>`;}
  $('upNext').innerHTML=`<div class="row"><h3>Up next</h3><span class="pill today">${relTime(e.t,nowMin)}</span></div><p class="big"><b>${esc(e.t)}</b> · ${esc(e.n)}</p><p style="color:var(--text)">${detail}</p><div class="actions">${btns}</div>${then?`<p class="tiny">Then: ${esc(then.n)} at ${esc(then.t)}</p>`:''}${sk}`;}
async function upAction(b){const d=b.dataset;
  if(d.up==='log'){await logPlanMeal(b);await markDone(d.key);}
  else if(d.up==='swap'){const ch=mealChoices(planDay(dateKey())).find(c=>c.key===d.mkey);if(!ch)return;const i=ch.opts.findIndex(x=>x.j===ch.idx),nx=ch.opts[(i+1)%ch.opts.length].j;mealSelections[d.mkey]=nx;await put('settings',{id:'mealSelections',value:mealSelections});toast(`Swapped to ${ch.opts[(i+1)%ch.opts.length].o.dish}`);}
  else if(d.up==='skip'){await markDone(d.key);if(/^workout/.test(d.key))toast('No problem. Your next session waits for your next workout day.');}
  else if(d.up==='water'){await markDone(d.key);await addWater(250);return;}
  else if(d.up==='start'){viewType=d.type||null;$('sessionPick').dataset.ready='';navigate('workout');return;}
  renderToday();}
async function addWater(ml){await put('waterLogs',{id:uid(),date:dateKey(),ml,at:new Date().toISOString()});toast(`+${ml} ml water`);renderToday();}
async function undoWater(){const l=(await all('waterLogs')).filter(x=>x.date===dateKey()).sort((a,b)=>String(a.at).localeCompare(String(b.at)));if(!l.length){toast('No water logged today.');return;}await del('waterLogs',l[l.length-1].id);toast(`Removed ${l[l.length-1].ml} ml`);renderToday();}
