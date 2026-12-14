"use strict";
/* S06-F07 : panneau sous Menu relié aux sessions Supabase.
 * Activé uniquement avec ?s06_wo_pilot=1 sur TEST.
 * LECTURE SEULE : aucune écriture, aucun démarrage/heartbeat.
 * L'ancien miroir gère les modes hors pilote.
 */
(() => {
  if(new URLSearchParams(location.search).get("s06_legacy_timer")==="1")return;
  const box=document.getElementById("s06SidebarTimer");
  const status=document.getElementById("s06TimerStatus");
  const number=document.getElementById("s06TimerWorkOrder");
  const vehicle=document.getElementById("s06TimerVehicle");
  const desc=document.querySelector("#s06TimerDescription span");
  const time=document.getElementById("s06TimerTime");
  const hint=box?.querySelector(".s06-timer-hint");
  const toggle=document.getElementById("s06SidebarToggle");
  const stop=document.getElementById("s06SidebarStop");
  const reset=document.createElement("button");reset.type="button";reset.id="s06SidebarReset";reset.title="Supprimer la minuterie";reset.setAttribute("aria-label","Supprimer la minuterie");reset.textContent="×";reset.style.cssText="flex:0 0 30px;min-width:30px;padding:0;color:#ef4444;border-color:#ef4444;font-size:20px";reset.hidden=true;stop?.insertAdjacentElement("afterend",reset);
  // Les commandes du pilote restent désactivées sans confirmation de
  // la session du même BT. Ne pas appeler la minuterie locale historique.
  for(const btn of [toggle,stop,reset])if(btn){btn.style.flex="0 0 36px";btn.style.width="36px";btn.style.minWidth="36px";btn.style.height="34px";btn.style.padding="0";btn.style.fontSize="18px";btn.style.lineHeight="1";}
  if(stop?.parentElement)stop.parentElement.style.justifyContent="center";
  if(toggle)toggle.disabled=true;
  if(stop)stop.disabled=true;
  if(!box||!status||!number||!vehicle||!desc||!time)return;
  if(hint)hint.textContent="Temps confirmé par Supabase toutes les 10 s; affichage fluide indicatif.";
  const isV2=r=>Number(r?.engine_version)===2;
  const pad=n=>String(n).padStart(2,"0");
  const formatted=ms=>{
    const total=Math.floor(Math.max(0,Number(ms)||0)/1000);
    return pad(Math.floor(total/3600))+":"+pad(Math.floor(total/60)%60)+":"+pad(total%60);
  };
  let current=null,receivedAt=0,busy=false,uid=null,garage=null,refreshAgain=false;
  let lastRenderedId=null,lastRenderedMs=0,actionPending=false;
  let verifiedAt=0, readHealthy=false;
  window.jlTimerV2HasActiveWork=()=>!!(isV2(current)&&current.status==="running"&&readHealthy&&navigator.onLine&&Date.now()-verifiedAt<30000);
  let pendingAction=null,pendingFrozenMs=0;
  const reconnectKey="s06-sidebar-reconnect-v1";
  const warnAfterMs=12000;
  const recoverAfterMs=60000; // même limite que la fonction Supabase TEST
  const details=box.querySelector(".s06-timer-details");
  const clearCached=()=>{try{sessionStorage.removeItem(reconnectKey);}catch(_){}};
  const hide=()=>{
    current=null;lastRenderedId=null;lastRenderedMs=0;
    clearCached();box.hidden=true;
    delete box.dataset.pendingRestore;
  };
  function rememberVerified(){
    // À conserver uniquement pour un affichage d'attente au même onglet.
    // Jamais considéré comme une preuve que la minuterie continue de tourner.
    if(!current||!uid||!garage)return;
    try{sessionStorage.setItem(reconnectKey,JSON.stringify({
      at:Date.now(),user:uid,garage,id:current.id,
      ms:Number(current.confirmed_ms),status:current.status
    }));}catch(_){}
  }
  function metadata(id){
    try{
      const wo=(typeof WORKORDERS!=="undefined"&&Array.isArray(WORKORDERS))
        ?WORKORDERS.find(w=>w&&String(w.id)===String(id)):null;
      if(!wo||wo.status!=="en_cours")return null;
      return {id:String(wo.id),number:String(wo.number||"—"),
        vehicle:String(wo.vehicleLabel||"—"),
        description:String(wo.description||wo.desc||"—")};
    }catch(_ignored){return null;}
  }
  function paint(){
    // L'ancienne boucle masquait le panneau chaque 250 ms AVANT que
    // Supabase soit prêt : cause du délai visible après rafraîchissement.
    if(!current){
      reset.hidden=true;reset.disabled=true;
      if(box.dataset.pendingRestore==="1"){
        box.hidden=false;
        if(toggle)toggle.disabled=true;
        if(stop)stop.disabled=true;
      }else box.hidden=true;
      return;
    }
    const meta=metadata(current.work_order_id);
    if(!meta){box.hidden=true;return;}
    box.hidden=false;
    if(details)details.hidden=false;
    delete box.dataset.pendingRestore;
    const heartbeatAt=Date.parse(current.last_heartbeat_at||"");
    const gapMs=Number.isFinite(heartbeatAt)?(isV2(current)?(window.jlTimerServerNow?.()??Date.now()):Date.now())-heartbeatAt:Infinity;
    const stale=!isV2(current)&&current.status==="running"&&gapMs>recoverAfterMs;
    const delayed=!isV2(current)&&current.status==="running"&&gapMs>warnAfterMs&&!stale;
    if(hint)hint.textContent=actionPending?
      "Commande envoyée. Confirmation de Supabase en cours…":
      delayed||stale?"Dernier temps confirmé par Supabase. Vérification de connexion en cours…":
      isV2(current)?"Chronométrage serveur; affichage indicatif.":"Temps confirmé par Supabase environ toutes les 5 s; affichage fluide indicatif.";
    box.dataset.status=stale?"paused":current.status;
    status.textContent=!navigator.onLine?"⚠ Hors ligne":!readHealthy?"⚠ À vérifier":actionPending?
      (pendingAction==="pause"?"◌ Pause demandée…":
       pendingAction==="start"?"◌ Reprise demandée…":
       pendingAction==="recover"?"◌ Récupération…":"◌ Ouverture du BT…"):
      stale?"⚠ À récupérer":
      delayed?"◌ Confirmation retardée":
      current.status==="running"?"● En cours":"● En pause";
    if(toggle){
      toggle.textContent=actionPending?"…":stale?"⚠":current.status==="running"?"Ⅱ":"▶";
      toggle.title=actionPending?"Enregistrement…":stale?"Récupérer":current.status==="running"?"Pause":"Reprendre";toggle.setAttribute("aria-label",toggle.title);
      toggle.disabled=actionPending||!navigator.onLine||!readHealthy;
    }
    reset.hidden=false;reset.disabled=actionPending||stale||!navigator.onLine||!readHealthy;
    if(stop){
      stop.textContent="■";stop.title="Terminer";stop.setAttribute("aria-label","Terminer");
      // Impossible de terminer une session interrompue avant récupération.
      stop.disabled=actionPending||stale||!navigator.onLine||!readHealthy;
    }
    number.textContent=meta.number;
    vehicle.textContent=meta.vehicle;
    desc.textContent=meta.description;
    const wrapper=document.getElementById("s06TimerDescription");
    if(wrapper)wrapper.title=meta.description;
    // Reprendre depuis l'heure du DERNIER heartbeat, pas depuis l'heure
    // de la dernière lecture réseau. Évite le recul après un F5 à 14:05.
    // Au-delà de 12 s sans accusé, on fige et on prévient.
    const extra=current.status==="running"?(isV2(current)?(Number.isFinite(gapMs)?Math.max(0,gapMs):0):(!stale&&!delayed&&navigator.onLine?Math.min(warnAfterMs,Math.max(0,gapMs)):0)):0;
    // Quand le BT actif est ouvert, recopier son affichage indicatif.
    // La session doit correspondre : aucune copie depuis un autre BT.
    const pilot=document.getElementById("s06WoPilot");
    const pilotClock=pilot?.querySelector("#s06Clock");
    const activeWo=document.getElementById("woEditId")?.value;
    const sameSession=pilot?.dataset.sessionId===String(current.id)&&
      String(activeWo)===String(current.work_order_id)&&
      document.getElementById("page-workorders")?.style.display!=="none"&&
      document.getElementById("woDetailCard")?.style.display!=="none";
    const pilotMatches=sameSession&&pilotClock&&
      /^\d{2,}:\d{2}:\d{2}$/.test(pilotClock.textContent.trim());
    const pilotSeconds=pilotMatches?
      pilotClock.textContent.trim().split(":").reduce((v,n)=>v*60+Number(n),0):null;
    // Le rafraîchissement réseau (toutes les 8 s) ne doit pas faire reculer
    // l'affichage indicatif pendant une session en marche. Seule la réponse
    // officielle de pause fixe la durée exacte, même si elle diffère.
    const candidateMs=!isV2(current)&&pilotSeconds!==null?pilotSeconds*1000:
      Number(current.confirmed_ms)+extra;
    if(lastRenderedId!==String(current.id)){
      lastRenderedId=String(current.id);
      lastRenderedMs=0;
    }
    const running=current.status==="running"&&(isV2(current)||(!stale&&!delayed&&navigator.onLine));
    const shownMs=actionPending&&pendingAction==="pause"?
      pendingFrozenMs:
      current.status==="running"?Math.max(lastRenderedMs,running?candidateMs:Number(current.confirmed_ms)):Number(current.confirmed_ms);
    lastRenderedMs=shownMs;
    time.textContent=formatted(shownMs);
  }
  async function refresh(){
    if(busy){refreshAgain=true;return;}
    if(!navigator.onLine){
      readHealthy=false;
      if(current){
        receivedAt=Date.now();
        paint();status.textContent="⚠ Hors ligne";
      }else hide();
      return;
    }
    let ready=false;
    try{ready=typeof CLOUD_DATA_READY!=="undefined"&&CLOUD_DATA_READY&&
      typeof ACTIVE_GARAGE_ID==="string"&&!!ACTIVE_GARAGE_ID;}catch(_ignored){}
    if(!ready)return;
    busy=true;
    try{
      const client=window.garageSupabase;
      if(!client?.auth?.getUser||typeof client.from!=="function")return;
      const {data:auth,error:authError}=await client.auth.getUser();
      if(authError||!auth?.user?.id)throw Error("Compte absent");
      if(uid&&uid!==auth.user.id){hide();throw Error("Compte changé");}
      // Écarter toute durée mise en cache par un autre compte/garage.
      if(box.dataset.pendingRestore==="1"){
        try{
          const cached=JSON.parse(sessionStorage.getItem(reconnectKey)||"null");
          if(cached&&(cached.user!==auth.user.id||cached.garage!==ACTIVE_GARAGE_ID))
            hide();
        }catch(_){hide();}
      }
      uid=auth.user.id;garage=ACTIVE_GARAGE_ID;
      const {data,error}=await client.from("garage_timer_sessions")
        .select("id,user_id,garage_id,work_order_id,status,confirmed_ms,last_heartbeat_at,revision,updated_at,engine_version")
        .eq("user_id",uid).order("updated_at",{ascending:false}).limit(100);
      if(error||!Array.isArray(data)||data.some(r=>r.user_id!==uid))
        throw Error("Lecture Supabase invalide");
      const rows=data.filter(r=>r.garage_id===garage&&
        ["running","paused"].includes(r.status)&&
        Number.isFinite(Number(r.confirmed_ms))&&
        (r.status==="running"||Number(r.confirmed_ms)>0)&&
        !!metadata(r.work_order_id));
      // Priorité : session active > dernière session interrompue ou en pause.
      // Les résultats sont déjà classés updated_at décroissant côté Supabase.
      current=rows.find(r=>r.status==="running")||rows[0]||null;
      verifiedAt=Date.now();readHealthy=true;
      receivedAt=Date.now();
      if(current){
        rememberVerified();
      }else{
        // Une réponse serveur authentifiée vide termine la reconnexion.
        // Sinon le témoin « Vérification… » resterait affiché indéfiniment.
        hide();
      }
      paint();
    }catch(_err){
      readHealthy=false;
      // Ne pas continuer à afficher comme « en cours » un état cloud invérifiable.
      if(current){
        receivedAt=Date.now();paint();
        status.textContent="⚠ À vérifier";
      }else if(box.dataset.pendingRestore==="1"){
        // Aucune réponse serveur : conserver un témoin de reconnexion, jamais
        // le convertir en compteur actif ni activer les boutons.
        if(status)status.textContent="⚠ Connexion non confirmée";
        if(hint)hint.textContent="Dernier temps connu — état Supabase à vérifier.";
      }else hide();
    }finally{busy=false;if(refreshAgain){refreshAgain=false;void refresh();}}
  }
  function triggerPilotAction(action){
    const selected=current&&metadata(current.work_order_id);
    if(!selected||actionPending)return;
    pendingAction=action;
    pendingFrozenMs=lastRenderedMs||Number(current.confirmed_ms);
    actionPending=true;paint();
    // Libérer le verrou après la synchronisation serveur ou, en cas de
    // confirmation annulée, après le délai maximal de l'interface.
    let watcher=null, released=false;
    const requestedId=String(current.id);
    const release=()=>{
      if(released)return;
      released=true;
      actionPending=false;
      pendingAction=null;
      paint();
      void refresh();
    };
    const timeout=setTimeout(()=>{cleanup();release();if(hint)hint.textContent="Commande non confirmée. Vérifie la session avant de réessayer.";},35000);
    const handleAck=event=>{
      const d=event.detail;
      if(!d||String(d.sessionId)!==requestedId||d.action!==action)return;
      cleanup();release();
    };
    function cleanup(){
      clearTimeout(timeout);
      if(watcher!==null)clearInterval(watcher);
      window.removeEventListener("s06-timer-ack",handleAck);
    }
    window.addEventListener("s06-timer-ack",handleAck);
    // Toujours ouvrir le BT. Le pilote revérifie le compte, la session
    // et la révision auprès du serveur avant toute mutation.
    if(typeof openWorkOrderFromDashboard==="function")
      openWorkOrderFromDashboard(selected.id);
    let attempts=0;
    watcher=setInterval(()=>{
      if(released){clearInterval(watcher);return;}
      if(++attempts>60){
        clearInterval(watcher);
        cleanup();
        release();
        return;
      }
      const pilot=document.getElementById("s06WoPilot");
      const currentWo=document.getElementById("woEditId")?.value;
      // La lecture de la session est asynchrone : le pilote valide lui-même
      // son identité Supabase. Ne pas attendre son data-session-id ici.
      if(!pilot||String(currentWo)!==selected.id||pilot.dataset.sessionId!==requestedId)return;
      if(action==="finish"){
        // Terminer depuis le menu : le pilote vérifie la session,
        // met en pause si nécessaire puis ouvre le formulaire du BT.
        clearInterval(watcher);
        pilot.dispatchEvent(new CustomEvent("s06-sidebar-finish-request",{
          detail:{sessionId:requestedId,woId:selected.id}
        }));
        return;
      }
      const button=pilot.querySelector("#"+(
        action==="recover"?"s06Recover":
        action==="pause"?"s06Pause":action==="reset"?"s06Reset":"s06Start"));
      if(!button||button.disabled||button.hidden){
        return;
      }
      clearInterval(watcher);
      button.click();
    },200);
  }
  toggle?.addEventListener("click",()=>{
    const stamp=Date.parse(current?.last_heartbeat_at||"");
    const stale=!isV2(current)&&current?.status==="running"&&Number.isFinite(stamp)&&
      Date.now()-stamp>recoverAfterMs;
    triggerPilotAction(stale?"recover":current?.status==="running"?"pause":"start");
  });
  stop?.addEventListener("click",()=>triggerPilotAction("finish"));
  reset.addEventListener("click",()=>triggerPilotAction("reset"));
  number.addEventListener("click",()=>{
    const meta=current&&metadata(current.work_order_id);
    if(!meta)return;
    if(typeof openWorkOrderFromDashboard==="function")
      openWorkOrderFromDashboard(meta.id);
  });
  // Au retour de veille, la page peut ne recevoir aucun tick durant plusieurs
  // secondes. Réévaluer l'âge du dernier heartbeat IMMÉDIATEMENT, puis relire.
  // Aucun calcul local ne transforme une session en « paused » côté serveur.
  let lastWakeProbe=0;
  function probeWake(){
    const now=Date.now();
    if(now-lastWakeProbe<500)return;
    lastWakeProbe=now;
    if(current&&!isV2(current)&&current.status==="running"){
      const stamp=Date.parse(current.last_heartbeat_at||"");
      if(Number.isFinite(stamp)&&now-stamp>=recoverAfterMs){
        status.textContent="⚠ À récupérer";
        if(toggle){toggle.textContent="⚠";toggle.title="Récupérer";toggle.setAttribute("aria-label","Récupérer");toggle.disabled=actionPending||!navigator.onLine||!readHealthy;}
        if(stop)stop.disabled=true;
        if(hint)hint.textContent="Interruption détectée après la veille. Vérification Supabase…";
      }else if(Number.isFinite(stamp)&&now-stamp>warnAfterMs){
        status.textContent="◌ Confirmation retardée";
      }
    }
    paint();
    refresh();
  }
  window.addEventListener("focus",probeWake);
  window.addEventListener("pageshow",probeWake);
  document.addEventListener("visibilitychange",()=>{
    if(document.visibilityState==="visible")probeWake();
  });
  window.addEventListener("online",probeWake);
  // À chaque confirmation de transition, actualiser sans attendre le prochain cycle.
  window.addEventListener("s06-timer-updated",refresh);
  setInterval(paint,250);
  setInterval(refresh,8000);
  // Ne pas attendre le prochain cycle de 8 s lorsque l'application finit
  // de charger les données du garage après connexion.
  const boot=setInterval(()=>{
    let ready=false;
    try{ready=!!CLOUD_DATA_READY&&!!ACTIVE_GARAGE_ID;}catch(_){}
    if(ready){
      clearInterval(boot);
      refresh();
    }
  },300);
  refresh();
})();