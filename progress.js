// FitMitra · progress.js: Progress screen: body measurements and photos, weight, check-in, weekly summary, charts.
'use strict';
/* Body */
const BODY=[['bWaist','waist','Waist'],['bChest','chest','Chest'],['bArm','arm','Arm'],['bHips','hips','Hips'],['bThigh','thigh','Thigh']];
function compressPhoto(file){return new Promise((res,rej)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const m=900,sc=Math.min(1,m/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*sc);c.height=Math.round(img.height*sc);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',0.72));};img.onerror=()=>{URL.revokeObjectURL(url);rej(Error('Could not read that photo.'));};img.src=url;});}
async function saveBody(){const k=$('bodyDate').value||dateKey(),old=await get('bodyLogs','b-'+k)||{id:'b-'+k,date:k},rec={...old};let any=false;
  for(const [id,key] of BODY){const v=$(id).value;if(v!==''){const n=round1(+v);if(!(n>0&&n<300)){toast('Check the measurements (cm).');return;}rec[key]=n;any=true;}}
  const f=$('bPhoto').files[0];if(f){try{rec.photo=await compressPhoto(f);any=true;}catch(e){toast(e.message);return;}}
  if(!any){toast('Enter a measurement or choose a photo.');return;}rec.updatedAt=new Date().toISOString();await put('bodyLogs',rec);BODY.forEach(([id])=>$(id).value='');$('bPhoto').value='';toast('Saved');renderBody();}
async function renderBody(){if(!$('bodyDate').value)$('bodyDate').value=dateKey();$('bodyDate').max=dateKey();const l=(await all('bodyLogs')).sort(sortByDate);
  const first=k=>l.find(x=>x[k]!=null),last=k=>[...l].reverse().find(x=>x[k]!=null),rows=BODY.filter(([,k])=>last(k));
  $('bodySummary').innerHTML=rows.length?`<table class="mini"><tr><th></th><th>First</th><th>Latest</th><th>Change</th></tr>${rows.map(([,k,lab])=>{const a=first(k),b=last(k),d=round1(b[k]-a[k]);return `<tr><td>${lab}</td><td>${a[k]} cm</td><td>${b[k]} cm <span class="tiny">${shortDate(b.date)}</span></td><td>${d>0?'+':''}${d} cm</td></tr>`;}).join('')}</table>`:'';
  const ph=l.filter(x=>x.photo);
  $('photoCompare').innerHTML=ph.length>1?`<p class="tiny">First vs latest photo</p><div class="cmp"><figure><img src="${ph[0].photo}" alt="Progress photo ${shortDate(ph[0].date)}"><figcaption>${shortDate(ph[0].date)}</figcaption></figure><figure><img src="${ph[ph.length-1].photo}" alt="Progress photo ${shortDate(ph[ph.length-1].date)}"><figcaption>${shortDate(ph[ph.length-1].date)}</figcaption></figure></div>`:ph.length?`<div class="photos"><figure><img src="${ph[0].photo}" alt="Progress photo"><figcaption>${shortDate(ph[0].date)}</figcaption></figure></div><p class="tiny">Add another photo later to compare.</p>`:'';
  $('bodyHistory').innerHTML=[...l].reverse().slice(0,8).map(x=>`<div class="fooditem row"><span>${shortDate(x.date)}: ${BODY.filter(([,k])=>x[k]!=null).map(([,k,lab])=>`${lab} ${x[k]}`).join(' · ')||''}${x.photo?' · 📷':''}</span><button class="danger small" data-delbody="${esc(x.id)}">Delete</button></div>`).join('');}
async function deleteBody(id){if(!await confirmBox('Delete this entry and its photo?','Delete',true))return;await del('bodyLogs',id);renderBody();}
/* ---------- Progress ---------- */
async function saveWeightLog(w){const k=dateKey();const old=weights.filter(x=>x.date===k);for(const o of old)await del('weightLogs',o.id);const e={id:'w-'+k,date:k,weightKg:round1(w),createdAt:new Date().toISOString()};await put('weightLogs',e);weights=weights.filter(x=>x.date!==k).concat(e).sort(sortByDate);}
async function saveWeight(){const w=+$('weightEntry').value;if(!(w>=25&&w<=300)){toast('Enter a weight between 25 and 300 kg.');return;}await saveWeightLog(w);$('weightEntry').value='';toast('Weight saved. Targets updated.');renderProgress();}
async function deleteWeight(id){if(!await confirmBox('Delete this weight entry?','Delete',true))return;await del('weightLogs',id);weights=weights.filter(x=>x.id!==id);renderProgress();}
async function renderProgress(){renderWeekSummary();renderCheckin();renderActivity();renderBody();
  $('weightHistory').innerHTML=weights.slice(-10).reverse().map(x=>`<div class="fooditem row"><span>${shortDate(x.date)}: <b>${x.weightKg} kg</b></span><button class="danger small" data-delweight="${esc(x.id)}">Delete</button></div>`).join('')||'<p>No weight entries yet.</p>';
  if(weights.length>1){const first=weights[0],last=weights[weights.length-1],d=round1(last.weightKg-first.weightKg),days=Math.max(1,daysBetween(first.date,last.date));$('weightSummary').textContent=`${d>0?'+':''}${d} kg since ${shortDate(first.date)} (about ${round1(d/days*7)} kg per week). Targets use your latest weight.`;}else $('weightSummary').textContent='Log your weight once or twice a week, at the same time of day.';
  drawLine('weightChart',weights.slice(-30).map(x=>({label:shortDate(x.date),value:x.weightKg})),'kg');
  const f=await all('foodLogs'),today=dateKey(),days=[];for(let i=6;i>=0;i--){const k=addDays(today,-i);days.push({label:weekdayOf(k).slice(0,3),value:Math.round(f.filter(x=>x.date===k).reduce((s,x)=>s+(+x.kcal||0),0))});}
  const t=compute(profile,currentWeight(),false);drawBars('calorieChart',days,t.calories);
  const logged=days.filter(x=>x.value>0),within=logged.filter(x=>Math.abs(x.value-t.calories)<=Math.max(150,t.calories*0.1)).length;
  $('adherenceText').textContent=logged.length?`Logged ${logged.length} of 7 days; ${within} within about 10% of your ${t.calories} kcal rest-day target. This is a simple logging estimate, not a clinical measure.`:'Log food to see your weekly adherence.';}
function cssVar(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim();}
function setupCanvas(c){const dpr=window.devicePixelRatio||1,w=c.clientWidth||600,h=c.clientHeight||180;c.width=w*dpr;c.height=h*dpr;const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.font='12px -apple-system,sans-serif';return {ctx,w,h};}
const GOAL_RANGE={cut:[-1.0,-0.4],recomposition:[-0.4,0.1],maintenance:[-0.25,0.25],leanBulk:[0.1,0.35]};
function avgWeight(from,to){const l=weights.filter(x=>x.date>=from&&x.date<=to);return l.length?{avg:l.reduce((a,x)=>a+x.weightKg,0)/l.length,n:l.length}:null;}
async function checkinData(){const today=dateKey(),cur=avgWeight(addDays(today,-6),today),prev=avgWeight(addDays(today,-13),addDays(today,-7)),t=compute(profile,currentWeight(),false),goal=t.goal,[lo,hi]=GOAL_RANGE[goal]||[-0.25,0.25],last=await get('settings','lastCheckin');
  if(!cur||!prev)return {ready:false,last,goal,lo,hi};const pct=(cur.avg-prev.avg)/prev.avg*100;let suggest=0;
  if(pct<lo)suggest=pct<lo-0.3?150:100;else if(pct>hi)suggest=pct>hi+0.3?-150:-100;if(t.blocked&&suggest<0)suggest=0;
  if(calAdjust+suggest>500)suggest=500-calAdjust;if(calAdjust+suggest<-500)suggest=-500-calAdjust;
  return {ready:true,cur,prev,pct,lo,hi,goal,suggest,last};}
async function weekStats(){const today=dateKey(),days=[...Array(7)].map((_,i)=>addDays(today,i-6)),[f,w,a,wo]=await Promise.all([all('foodLogs'),all('waterLogs'),all('activityLogs'),all('workoutLogs')]);
  const t=compute(profile,currentWeight(),false),avg=x=>x.length?x.reduce((a,b)=>a+b,0)/x.length:null;
  const fd=days.map(k=>f.filter(x=>x.date===k)).filter(l=>l.length),kc=avg(fd.map(l=>l.reduce((a,x)=>a+(+x.kcal||0),0))),pr=avg(fd.map(l=>l.reduce((a,x)=>a+(+x.protein||0),0)));
  const gymDone=new Set(wo.filter(x=>days.includes(x.date)).map(x=>x.date)).size,gymPlan=days.filter(k=>isGymDay(k)).length;
  const wd=days.map(k=>w.filter(x=>x.date===k).reduce((a,x)=>a+(+x.ml||0),0)).filter(v=>v>0),aa=a.filter(x=>days.includes(x.date));
  const cur=avgWeight(days[0],today),prev=avgWeight(addDays(today,-13),addDays(today,-7));
  return {from:days[0],to:today,t,logged:fd.length,kc,pr,gymDone,gymPlan,water:avg(wd),steps:avg(aa.filter(x=>x.steps).map(x=>x.steps)),sleep:avg(aa.filter(x=>x.sleepHours).map(x=>x.sleepHours)),cur,prev};}
function statRows(s){return [['Food logged',`${s.logged}/7 days`],['Calories',s.kc?`${Math.round(s.kc)} avg (target ${s.t.calories})`:'–'],['Protein',s.pr?`${Math.round(s.pr)} g avg (target ${s.t.protein} g)`:'–'],...(gymOn()?[['Workouts',`${s.gymDone} of ${s.gymPlan} planned`]]:[]),
  ['Weight',s.cur?`${round1(s.cur.avg)} kg avg${s.prev?` (${s.cur.avg-s.prev.avg>=0?'+':''}${round1(s.cur.avg-s.prev.avg)} kg vs last week)`:''}`:'–'],['Water',s.water?`${Math.round(s.water)} ml avg`:'–'],['Steps',s.steps?`${Math.round(s.steps).toLocaleString('en-AU')} avg`:'–'],['Sleep',s.sleep?`${round1(s.sleep)} h avg`:'–']];}
async function renderWeekSummary(){const s=await weekStats();$('weekSummary').innerHTML=`<p class="tiny">${shortDate(s.from)} – ${shortDate(s.to)}</p><table class="mini">${statRows(s).map(([a,b])=>`<tr><td>${a}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</table>`;}
async function shareWeek(){const s=await weekStats(),c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d'),bg=cssVar('--bg')||'#101827',ink=cssVar('--text')||'#fff',mut=cssVar('--muted'),acc=cssVar('--accent');
  x.fillStyle=bg;x.fillRect(0,0,1080,1350);x.fillStyle=acc;x.font='bold 64px -apple-system,sans-serif';x.fillText('🌿 FitMitra',80,150);x.fillStyle=ink;x.font='bold 52px -apple-system,sans-serif';x.fillText('My week',80,250);
  x.fillStyle=mut;x.font='36px -apple-system,sans-serif';x.fillText(`${shortDate(s.from)} – ${shortDate(s.to)}`,80,310);
  statRows(s).forEach(([a,b],i)=>{const y=430+i*112;x.fillStyle=mut;x.font='34px -apple-system,sans-serif';x.fillText(a,80,y);x.fillStyle=ink;x.font='bold 42px -apple-system,sans-serif';x.fillText(b,80,y+50);});
  const blob=await new Promise(r=>c.toBlob(r,'image/png')),file=new File([blob],'fitmitra-week.png',{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});return;}catch(e){if(e.name==='AbortError')return;}}downloadBlob(file,'fitmitra-week.png');}
async function renderCheckin(){const c=await checkinData(),today=dateKey();$('adjustPill').textContent=calAdjust?`${calAdjust>0?'+':''}${calAdjust} kcal`:'No adjustment';
  const f=await all('foodLogs'),days=[...Array(7)].map((_,i)=>addDays(today,-i)),kc=days.map(k=>f.filter(x=>x.date===k).reduce((a,x)=>a+(+x.kcal||0),0)).filter(v=>v>0),act=(await all('activityLogs')).filter(x=>x.date>=days[6]);
  const avg=(arr)=>arr.length?arr.reduce((a,b)=>a+b,0)/arr.length:null,st=avg(act.filter(x=>x.steps).map(x=>x.steps)),sl=avg(act.filter(x=>x.sleepHours).map(x=>x.sleepHours));
  const extra=`<p class="tiny">Last 7 days: ${kc.length?`${Math.round(avg(kc))} kcal average on ${kc.length} logged days`:'no food logged'}${st?` · ${Math.round(st).toLocaleString('en-AU')} steps/day`:''}${sl?` · ${round1(sl)} h sleep`:''}.</p>`;
  const reset=calAdjust?`<button class="secondary small" data-checkin="reset">Reset adjustment</button>`:'';
  if(!c.ready){$('checkin').innerHTML=`<p>Log your weight at least once in each of the last two weeks (ideally 2–3 mornings a week) to unlock the check-in. It compares weekly averages, so daily water swings don't mislead you.</p>${extra}<div class="actions">${reset}</div>`;return;}
  const range=`${c.lo>0?'+':''}${c.lo}% to ${c.hi>0?'+':''}${c.hi}%`,pctTxt=`${c.pct>0?'+':''}${c.pct.toFixed(2)}%`,doneThisWeek=c.last&&daysBetween(c.last.date,today)<7;
  $('checkin').innerHTML=`<p style="color:var(--text)">Average weight <b>${round1(c.cur.avg)} kg</b> this week vs ${round1(c.prev.avg)} kg last week: <b>${pctTxt}</b> per week.</p><p>For ${goalName(c.goal).toLowerCase()} the healthy pace is ${range} of body weight per week.</p>
   <div class="notice ${c.suggest?'warning':''}">${c.suggest?`Suggestion: ${c.suggest>0?'add':'remove'} <b>${Math.abs(c.suggest)} kcal</b> a day (${c.suggest>0?'you are below':'you are above'} the target pace).`:'You are on pace. Keep your calories as they are.'}${doneThisWeek?` Checked in on ${shortDate(c.last.date)}.`:''}</div>${extra}
   <div class="actions">${c.suggest?`<button data-checkin="apply" data-amt="${c.suggest}">Apply ${c.suggest>0?'+':''}${c.suggest} kcal</button><button class="secondary" data-checkin="keep">Keep as is</button>`:`<button class="secondary" data-checkin="keep">Mark checked in</button>`}${reset}</div>`;}
async function applyCheckin(kind){const btn=document.querySelector(`[data-checkin="${kind}"]`);if(kind==='apply')calAdjust+=+btn.dataset.amt;if(kind==='reset')calAdjust=0;
  await put('settings',{id:'calorieAdjust',value:calAdjust});if(kind!=='reset')await put('settings',{id:'lastCheckin',date:dateKey()});
  targets=compute(profile,currentWeight(),isGymDay(dateKey()));toast(kind==='apply'?`Targets now ${targets.calories} kcal on rest days`:kind==='reset'?'Adjustment removed':'Check-in saved');renderProgress();}
async function renderTodayExtras(day){const a=(await all('activityLogs')).find(x=>x.date===day);$('todayActivity').textContent=a&&(a.steps||a.sleepHours)?`${a.steps?a.steps.toLocaleString('en-AU')+' steps':'Steps not logged'} · ${a.sleepHours?a.sleepHours+' h sleep':'sleep not logged'}`:'Not logged yet today.';
  const last=await get('settings','lastCheckin'),due=(!last||daysBetween(last.date,day)>=7)&&weights.some(x=>x.date<=addDays(day,-7))&&weights.some(x=>x.date>addDays(day,-7));
  const lb=(await get('settings','lastBackup'))?.date,age=lb?daysBetween(lb,day):daysBetween((profile.createdAt||'').slice(0,10)||day,day),bdue=lb?age>=3:age>=1;
  if(bdue)prepareBackup();const sun=weekdayOf(day)==='Sunday';$('checkinBanner').innerHTML=(sun?`<div class="notice"><b>Your week in review is ready.</b> <button class="small" data-go="progress">See it</button></div>`:'')+(due?`<div class="notice"><b>Weekly check-in is ready.</b> See if your calories need adjusting. <button class="small" data-go="progress">Open</button></div>`:'')+(bdue?`<div class="notice warning"><b>${lb?`Last backup was ${age} days ago.`:'You have not backed up yet.'}</b> iOS can clear web app storage, so save a copy to your FitMitra folder in Files. <button class="small" data-act="backup">Save to Files</button></div>`:'');}
async function saveActivity(){const k=$('actDate').value||dateKey(),stp=$('actSteps').value,slp=$('actSleep').value;if(stp===''&&slp===''){toast('Enter steps or sleep.');return;}
  const steps=stp===''?null:Math.round(+stp),sleep=slp===''?null:round1(+slp);if(steps!=null&&!(steps>=0&&steps<=100000)){toast('Steps must be 0 to 100,000.');return;}if(sleep!=null&&!(sleep>=0&&sleep<=16)){toast('Sleep must be 0 to 16 hours.');return;}
  const old=await get('activityLogs','a-'+k)||{};await put('activityLogs',{id:'a-'+k,date:k,steps:steps??old.steps??null,sleepHours:sleep??old.sleepHours??null,updatedAt:new Date().toISOString()});
  $('actSteps').value='';$('actSleep').value='';toast('Saved');renderActivity();renderCheckin();}
async function renderActivity(){if(!$('actDate').value)$('actDate').value=dateKey();$('actDate').max=dateKey();const today=dateKey(),list=await all('activityLogs'),days=[...Array(14)].map((_,i)=>addDays(today,i-13));
  const row=k=>list.find(x=>x.date===k)||{};drawBars('stepsChart',days.map(k=>({label:shortDate(k).split(' ')[0],value:row(k).steps||0})),8000);drawBars('sleepChart',days.map(k=>({label:shortDate(k).split(' ')[0],value:row(k).sleepHours||0})),8);
  const l7=days.slice(-7).map(row),st=l7.filter(x=>x.steps),sl=l7.filter(x=>x.sleepHours);
  $('actSummary').textContent=st.length||sl.length?`7-day average: ${st.length?Math.round(st.reduce((a,x)=>a+x.steps,0)/st.length).toLocaleString('en-AU')+' steps':'no steps'} · ${sl.length?round1(sl.reduce((a,x)=>a+x.sleepHours,0)/sl.length)+' h sleep':'no sleep'}. Goals: 8,000+ steps and 7–9 h sleep (dashed lines).`:'Goals: 8,000+ steps and 7–9 h sleep.';}
function drawLine(id,data,unit){const {ctx,w,h}=setupCanvas($(id)),L=44,R=12,T=14,B=26;
  if(!data.length){ctx.fillStyle=cssVar('--muted');ctx.fillText('No entries yet',L,h/2);return;}
  const vals=data.map(x=>x.value);let min=Math.min(...vals),max=Math.max(...vals);if(max-min<1){min-=1;max+=1;}const pad=(max-min)*.1;min-=pad;max+=pad;
  const X=i=>L+(data.length===1?(w-L-R)/2:i*(w-L-R)/(data.length-1)),Y=v=>T+(max-v)/(max-min)*(h-T-B);
  ctx.strokeStyle=cssVar('--line');ctx.fillStyle=cssVar('--muted');ctx.lineWidth=1;[max,(max+min)/2,min].forEach(v=>{ctx.beginPath();ctx.moveTo(L,Y(v));ctx.lineTo(w-R,Y(v));ctx.stroke();ctx.fillText(round1(v)+'',4,Y(v)+4);});
  ctx.strokeStyle=cssVar('--accent');ctx.lineWidth=2.5;ctx.beginPath();data.forEach((d,i)=>i?ctx.lineTo(X(i),Y(d.value)):ctx.moveTo(X(i),Y(d.value)));ctx.stroke();
  ctx.fillStyle=cssVar('--accent');data.forEach((d,i)=>{ctx.beginPath();ctx.arc(X(i),Y(d.value),3.5,0,7);ctx.fill();});
  ctx.fillStyle=cssVar('--muted');const step=Math.ceil(data.length/Math.max(1,Math.floor((w-L)/60)));data.forEach((d,i)=>{if(i%step===0||i===data.length-1){const tw=ctx.measureText(d.label).width;ctx.fillText(d.label,Math.min(w-tw-2,Math.max(L-10,X(i)-tw/2)),h-8);}});}
function drawBars(id,data,target){const {ctx,w,h}=setupCanvas($(id)),L=44,R=12,T=14,B=26,max=Math.max(target*1.25,...data.map(d=>d.value)),Y=v=>T+(1-v/max)*(h-T-B),bw=(w-L-R)/data.length;
  ctx.fillStyle=cssVar('--muted');[0,target].forEach(v=>ctx.fillText(String(v),4,Y(v)+4));
  data.forEach((d,i)=>{const x=L+i*bw+bw*.18;ctx.fillStyle=d.value>target*1.1&&id==='calorieChart'?cssVar('--warn'):cssVar('--accent');if(d.value>0)ctx.fillRect(x,Y(d.value),bw*.64,Y(0)-Y(d.value));ctx.fillStyle=cssVar('--muted');const tw=ctx.measureText(d.label).width;if(tw<bw+4||i%2===0)ctx.fillText(d.label,L+i*bw+(bw-tw)/2,h-8);});
  ctx.strokeStyle=cssVar('--accent2');ctx.setLineDash([5,4]);ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(L,Y(target));ctx.lineTo(w-R,Y(target));ctx.stroke();ctx.setLineDash([]);}
