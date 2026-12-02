'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
function extract(a,b){const i=html.indexOf(a),j=html.indexOf(b,i);if(i<0||j<=i)throw Error('Missing '+a);return html.slice(i,j);}
const code=extract('let jlAppointmentBusy=false;','function jlScheduleDayRender(){')+extract('function jlSchedulePlannedMinutes(rows){','async function jlScheduleLoad(){')+extract('function jlCalendarRender(){','function jlCalendarInit(){');
const fixture=`
let ACTIVE_GARAGE_ID='g1',CLOUD_DATA_READY=true, dashboardQuoteCheckAt=1, writes=0, rejectCAS=false;
let stored={id:'q1',garage_id:'g1',status:'sent',version:3,content:{approvalConfirmedAt:'yes',clientName:'A',appointment:{date:'2026-11-13',time:'09:15',durationMinutes:90,extra:'keep'}}};
const blocker={id:'q3',status:'sent',content:{approvalConfirmedAt:'yes',clientName:'Conflict client',appointment:{date:'2026-11-19',time:'10:00',durationMinutes:60}}};
let allowOverlap=false,confirmCalls=0;window.confirm=()=>{confirmCalls++;return allowOverlap};
const completed={id:'q2',status:'converted',content:{approvalConfirmedAt:'yes',clientName:'B',appointment:{date:'2026-11-13',time:'10:00',durationMinutes:60}}};
let jlScheduleQuotes=[structuredClone(stored),completed],jlScheduleSelected='',jlCalendarQuotes=[structuredClone(stored),completed];
function jlCalendarStart(){return new Date(2026,10,8)}
function jlCalendarISO(d){return jlScheduleISO(d)}
function jlCalendarOpenDay(){} function jlCalendarNotesFor(){return []} function jlCalendarEventsFor(){return []}
function jlCalendarFamilyWallFor(){return []} function jlCalendarMicrosoftFor(){return []} function jlCalendarGoogleFor(){return []}
const jlScheduleVisibility={work:true,note:true,workshop:true,private:true};
function jlQuoteCompleted(q){return q.id==='q2'}
function jlStandaloneBookings(){return []}
function jlFutureContext(){return true}
function jlQuoteLinkedWorkOrder(){return null}
function $(id){return document.getElementById(id)}
function jlScheduleMonthStart(){return new Date(2026,10,1)}
function jlScheduleISO(d){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function jlScheduleJobsFor(d){return jlScheduleQuotes.filter(q=>q.content.appointment.date===d)}
function jlScheduleNotesFor(){return []} function jlScheduleEventsFor(){return []}
function jlScheduleFamilyWallFor(){return []} function jlScheduleMicrosoftFor(){return []} function jlScheduleGoogleFor(){return []}
function jlScheduleDayRender(){} function jlScheduleDayOpen(){} function jlDashboardOpenQuote(){}
async function jlScheduleLoad(){jlScheduleQuotes=[structuredClone(stored),completed];jlScheduleRender()}
async function dashboardRefreshPendingQuotes(){jlCalendarQuotes=[structuredClone(stored),completed];jlCalendarRender()}
window.garageSupabase={auth:{getUser:async()=>({data:{user:{id:'u'}}})},from(table){
 if(table!=='garage_quotes')throw Error('Wrong table');let patch=null;const filters={};
 return {select(){return this},in(){return this},order(){return this},async range(){return {data:[structuredClone(stored),completed,blocker]}},eq(k,v){filters[k]=v;return this},update(p){patch=p;return this},async maybeSingle(){
 if(filters.id!==stored.id||filters.garage_id!==stored.garage_id)return {data:null};
 if(!patch)return {data:structuredClone(stored)};
 if(rejectCAS||filters.version!==stored.version||filters.status!==stored.status)return {data:null};
 stored={...stored,...patch};writes++;return {data:{id:stored.id,version:stored.version}};
 }};
}};
`;
const checks=`
(async()=>{const assert=(v,m)=>{if(!v)throw Error(m)};
const day=n=>[...document.querySelectorAll('.jl-schedule-day')].find(x=>x.querySelector('.jl-schedule-day-button')?.firstChild?.textContent===String(n));
const source=()=>day(13).querySelector('.jl-schedule-mini.work');
const box=()=>document.getElementById('jlAppointmentDialog');
const emit=(el,type,dt)=>el.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:dt}));
const move=n=>{const dt=new DataTransfer();emit(source(),'dragstart',dt);emit(day(n),'dragover',dt);assert(day(n).classList.contains('jl-schedule-drop-target'),'highlight');emit(day(n),'drop',dt);assert(!day(n).classList.contains('jl-schedule-drop-target'),'highlight cleared');};
jlScheduleRender();
assert(source().draggable,'active draggable');
assert(day(13).querySelector('.jl-planned-hours').textContent==='2 h 30','monthly planned total');
assert(!day(12).querySelector('.jl-planned-hours'),'empty day no total');
assert(jlSchedulePlannedMinutes([stored,completed,blocker,{content:{appointment:{durationMinutes:15}}}])===225,'all appointments including hidden');
assert(jlSchedulePlannedMinutes([{content:{appointment:{}}}])===60,'legacy duration fallback');
assert(!day(13).querySelectorAll('.jl-schedule-mini.work')[1].draggable,'completed not draggable');
const dt=new DataTransfer();emit(source(),'dragstart',dt);emit(day(13),'drop',dt);emit(source(),'dragend',dt);assert(!box(),'same day ignored');
move(16);assert(box().querySelector('#jlAppointmentDate').value==='2026-11-16','date');
assert(box().querySelector('#jlAppointmentTime').value==='09:15','time');
assert(box().querySelector('#jlAppointmentDuration').value==='90','duration');
box().querySelector('#jlAppointmentClose').click();assert(writes===0,'close no write');
move(17);rejectCAS=true;await jlAppointmentPersist(false);assert(writes===0&&!box().hidden,'CAS rejected');rejectCAS=false;box().querySelector('#jlAppointmentClose').click();
move(18);stored.content.appointment.time='09:30';await jlAppointmentPersist(false);assert(writes===0&&!box().hidden,'stale appointment rejected');stored.content.appointment.time='09:15';box().querySelector('#jlAppointmentClose').click();
jlCalendarRender();
const week=[...document.querySelectorAll('.jl-calendar-day')];
assert(week[5].querySelector('.jl-planned-hours').textContent==='2 h 30','weekly planned total');
const weeklySource=week[5].querySelector('.jl-calendar-appointment');
assert(weeklySource.draggable&&!week[5].querySelectorAll('.jl-calendar-appointment')[1].draggable,'weekly draggable guard');
const weeklyDT=new DataTransfer();emit(weeklySource,'dragstart',weeklyDT);emit(week[6],'dragover',weeklyDT);assert(week[6].classList.contains('jl-schedule-drop-target'),'weekly highlight');emit(week[6],'drop',weeklyDT);
assert(box().querySelector('#jlAppointmentDate').value==='2026-11-14','weekly destination');box().querySelector('#jlAppointmentClose').click();assert(writes===0,'weekly cancel');
move(19);await jlAppointmentPersist(false);assert(writes===0&&confirmCalls===1&&!box().hidden,'overlap declined');assert(box().querySelector('#jlAppointmentConflict').textContent.includes('Conflict client'),'conflict identified');
assert(jlAppointmentConflicts([blocker],'q1','2026-11-19','09:00',60).length===0,'adjacent allowed');
assert(jlAppointmentConflicts([blocker],'q3','2026-11-19','10:00',60).length===0,'self ignored');
assert(jlAppointmentConflicts([completed],'q1','2026-11-13','10:00',60).length===0,'completed ignored');
assert(jlAppointmentConflicts([{id:'night',content:{approvalConfirmedAt:'yes',appointment:{date:'2026-11-18',time:'23:30',durationMinutes:120}}}],'q1','2026-11-19','00:30',30).length===1,'overnight overlap');
allowOverlap=true;await jlAppointmentPersist(false);assert(writes===1&&stored.version===4&&confirmCalls===2,'single versioned write after confirmation');
assert(stored.content.appointment.date==='2026-11-19'&&stored.content.appointment.time==='09:15'&&stored.content.appointment.durationMinutes===90&&stored.content.appointment.extra==='keep','preserved metadata');
assert(day(19).querySelector('.jl-schedule-mini.work')&&day(13).querySelectorAll('.jl-schedule-mini.work').length===1,'calendar refresh');
assert(day(19).querySelector('.jl-planned-hours').textContent==='1 h 30'&&day(13).querySelector('.jl-planned-hours').textContent==='1 h','monthly total refreshed');
assert(document.querySelectorAll('.jl-calendar-day')[5].querySelector('.jl-planned-hours').textContent==='1 h','weekly total refreshed');
document.querySelector('#result').textContent='PASS';
})().catch(e=>document.querySelector('#result').textContent='FAIL: '+e.message);
`;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'jl-drag-'));
try{
 const file=path.join(dir,'test.html');
 fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><div id="jlScheduleMonth"></div><div id="jlScheduleMonthGrid"></div><div id="jlCalendarWeek"></div><output id="result">PENDING</output><script>'+fixture+code+checks+'</script>');
 const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>p&&fs.existsSync(p));
 if(!chrome)throw Error('Chromium unavailable');
 const r=spawnSync(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--virtual-time-budget=2000','--dump-dom','file://'+file],{encoding:'utf8',timeout:30000,maxBuffer:3e6});
 const result=r.stdout?.match(/<output id="result">([^<]*)<\/output>/)?.[1];
 if(result!=='PASS')throw Error(result||r.stderr||'No result');
 console.log('PASS: Chromium drag/drop, highlight, completed, same day, close, CAS, stale data, metadata, refresh, overlap detection, adjacent, overnight and confirmation (mock database)');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
