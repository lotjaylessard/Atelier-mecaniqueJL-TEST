(function(){
"use strict";
const $=id=>document.getElementById(id);
let key="",generation=0,ready=false,busy=false,dirty=false,reading=false,applied=15;
const valid=n=>[5,10,15,30,60,120].includes(Number(n))?Number(n):15;
function context(){const c=window.jlGetAppearanceContext?.();return c?.user&&c?.garage?{user_id:c.user,garage_id:c.garage}:null;}
function keyOf(c){return c?c.user_id+":"+c.garage_id:"";}
function status(s){$("jlSessionStatus").textContent=s;}
function render(){ $("jlSessionTimeout").disabled=!ready||busy;$("jlSessionSave").disabled=!ready||busy||!dirty||!navigator.onLine; }
function apply(n){n=valid(n);if(applied!==n){applied=n;window.jlSetInactivityMinutes?.(n);}}
async function read(){const c=context(),g=generation;if(!c||reading||busy||dirty||!navigator.onLine)return;reading=true;try{const {data,error}=await window.garageSupabase.from("garage_session_preferences").select("timeout_minutes").eq("user_id",c.user_id).eq("garage_id",c.garage_id).maybeSingle();if(error)throw Error(error.message);if(g!==generation||keyOf(context())!==key||dirty||busy)return;const n=valid(data?.timeout_minutes??15);apply(n);$("jlSessionTimeout").value=String(n);ready=true;status("Préférence synchronisée.");}catch(e){if(g===generation)status("Synchronisation indisponible : "+e.message);}finally{if(g===generation){reading=false;render();}}}
function refresh(){const next=keyOf(context());if(next===key){if(!ready)void read();return;}key=next;generation++;ready=false;busy=false;dirty=false;reading=false;apply(15);$("jlSessionTimeout").value="15";status(next?"Chargement…":"");render();if(next)void read();}
async function save(){const c=context(),g=generation;if(!c||keyOf(c)!==key||!ready||busy||!dirty||!navigator.onLine)return;const n=valid($("jlSessionTimeout").value);busy=true;render();status("Enregistrement…");try{const {error}=await window.garageSupabase.from("garage_session_preferences").upsert({...c,timeout_minutes:n},{onConflict:"garage_id,user_id"});if(error)throw Error(error.message);if(g!==generation||keyOf(context())!==key)return;apply(n);dirty=false;status("Délai enregistré et synchronisé.");}catch(e){if(g===generation)status("Non enregistré : "+e.message);}finally{if(g===generation){busy=false;render();}}}
function init(){if(!$("jlSessionSave"))return;$("jlSessionTimeout").onchange=()=>{dirty=true;render();};$("jlSessionSave").onclick=save;window.addEventListener("jl-appearance-context",refresh);window.addEventListener("focus",()=>void read());window.addEventListener("online",()=>{render();void read();});window.addEventListener("offline",render);setInterval(()=>{refresh();void read();},30000);refresh();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();