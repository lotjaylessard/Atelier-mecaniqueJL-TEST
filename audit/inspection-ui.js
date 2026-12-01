(function(){"use strict";
const C=window.JLInspectionCore;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
const btn=(text,fn)=>{const b=el("button",text,"ghost");b.type="button";b.onclick=fn;return b;};
const sel=(options,value)=>{const e=el("select");for(const [v,l] of options)e.add(new Option(l,v));e.value=value;return e;};
const label=(text,input)=>{const l=el("label",text);l.append(input);return l;};
const ctx=()=>({g:ACTIVE_GARAGE_ID,u:SUPABASE_USER?.id});
const valid=c=>jlFutureContext()&&c.g===ACTIVE_GARAGE_ID&&c.u===SUPABASE_USER?.id;
const defaults=new Set(C.templates({}).map(t=>t.id));
function settings(){
 const host=document.getElementById("jlInspectionSettingsBody");if(!host)return;host.replaceChildren();const c=ctx();if(!valid(c))return;
 const custom=()=>C.templates(SETTINGS).filter(t=>!defaults.has(t.id));const list=el("div"),form=el("div");host.append(list,btn("+ Nouveau modèle",()=>edit()),form);
 function persist(next){if(!valid(c))return false;try{const s=JSON.parse(localStorage.getItem(STORAGE.settings)||"{}");s.inspectionTemplates=next;localStorage.setItem(STORAGE.settings,JSON.stringify(s));SETTINGS.inspectionTemplates=next;scheduleCloudSync();return true;}catch(e){alert("Sauvegarde impossible.");return false;}}
 function render(){list.replaceChildren();for(const t of C.templates(SETTINGS)){const row=el("div","","jl-inspection-row");row.append(el("span",t.name+" · "+C.count(t)+" points"),btn("Dupliquer",()=>edit(t,true)));if(!defaults.has(t.id))row.append(btn("Modifier",()=>edit(t)),btn("Supprimer",()=>{if(confirm("Supprimer le modèle ? Les inspections existantes seront conservées.")&&persist(custom().filter(x=>x.id!==t.id)))render();}));list.append(row);}}
 function edit(t,copy=false){form.replaceChildren();const n=el("input");n.maxLength=80;n.value=t?t.name+(copy?" (copie)":""):"";form.append(label("Nom du modèle",n));const profile=sel([["deep","Bibliothèque complète"],...C.templates({}).filter(x=>x.id!=="deep").map(x=>[x.id,x.name])],t?.profile||(t&&defaults.has(t.id)?t.id:"deep"));form.append(label("Niveau de détail",profile));const checks=C.groups.map(g=>{const x=el("input");x.type="checkbox";x.checked=!!t?.groups.includes(g.id);form.append(label(g.label,x));return [g.id,x];});form.append(btn("Enregistrer le modèle",()=>{const name=n.value.trim(),groups=checks.filter(x=>x[1].checked).map(x=>x[0]);const id=t&&!copy?t.id:crypto.randomUUID(),next={id,name,groups,profile:profile.value};if(!name||!C.count(next))return alert("Nom et catégories applicables requis.");if(persist([...custom().filter(x=>x.id!==id),next])){form.replaceChildren();render();}}),btn("Annuler",()=>form.replaceChildren()));}render();
}
function mount(host,wo){
 if(!host||!wo)return;host.replaceChildren();const c=ctx(),id=String(wo.id),live=()=>WORKORDERS.find(w=>String(w.id)===id),rows=()=>Array.isArray(live()?.inspections)?live().inspections:[],readable=()=>valid(c)&&!!live(),allowed=()=>readable()&&!wo.__fromHistory&&!wo.__fromInvoice&&woCanEditNotes(live())&&!isWorkOrderLocked(live());if(!readable())return;
 function persist(next){if(!allowed())return false;const w=live(),old=w.inspections;w.inspections=next;try{saveWorkOrders();return true;}catch(e){w.inspections=old;alert("Sauvegarde impossible.");return false;}}
 const panel=el("section","","card jl-task-card"),header=el("div","","jl-task-header"),heading=el("h3","Tâches de travail"),counter=el("span","","jl-task-counter"),body=el("div");header.append(heading,counter);panel.append(header,body);host.append(panel);
 function render(){
 const list=rows(),done=list.filter(r=>r.status==="done").length;counter.textContent=done+"/"+list.length+" terminées";body.replaceChildren();
 if(!list.length)body.append(el("p","Aucune tâche de travail.","muted jl-task-empty"));
 for(const r of list){const row=el("div","","jl-task-row"),info=el("div","","jl-task-info"),name=el("strong",r.title),stats=C.stats(r),total=Object.values(stats).reduce((a,b)=>a+b,0),checked=total-stats[C.states[0]],state=r.status==="done"?"Terminée":checked?"En cours":"À faire",badge=el("span",state,"jl-task-badge");badge.dataset.state=r.status==="done"?"done":checked?"active":"todo";info.append(name,el("span",checked+"/"+total+" points vérifiés","muted"));const actions=el("div","","jl-task-actions");actions.append(btn("Ouvrir",()=>open(r.id)));if(allowed()&&r.status==="draft"){const remove=btn("×",()=>{if(!allowed()||!rows().some(x=>x.id===r.id&&x.status==="draft"))return;if(confirm("Supprimer cette tâche et ses mesures ? Cette action est irréversible.")&&persist(rows().filter(x=>x.id!==r.id)))render();});remove.classList.add("jl-inspection-delete");remove.title="Supprimer la tâche";remove.setAttribute("aria-label","Supprimer "+r.title);actions.append(remove);}else{const space=el("span","","jl-task-action-space");actions.append(space);}row.append(info,badge,actions);body.append(row);}
 if(allowed()){const models=C.templates(SETTINGS),picker=sel([["","Choisir une tâche…"],...models.map(t=>[t.id,t.name+" ("+C.count(t)+" points)"] )],"");const bar=el("div","","jl-task-add");const add=btn("+ Ajouter",()=>{const t=models.find(t=>t.id===picker.value);if(!t||!allowed())return;const r=C.create(t,live(),jlWoNoteAuthor(),crypto.randomUUID(),new Date().toISOString());if(persist([...rows(),r])){render();open(r.id);}});add.disabled=true;picker.onchange=()=>add.disabled=!picker.value;bar.append(picker,add);body.append(bar);}
 }
 function open(id){
 const current=()=>rows().find(r=>r.id===id),r=current();if(!readable()||!r)return;
 const page=document.getElementById("page-jl-inspection");if(!page)return;
 showPage("page-jl-inspection");page.replaceChildren();
 const head=el("div","","jl-inspection-row"),title=el("h2",r.title),progress=el("div","","jl-inspection-progress"),status=el("span","","muted");
 const idForReturn=String(wo.id);
 const back=()=>{page.replaceChildren();if(!readable()){showPage("page-workorders");return;}if(wo.__fromHistory){showPage("page-history");return;}if(wo.__fromInvoice){showPage("page-invoice-list");return;}openWorkOrderFromDashboard(idForReturn);};
 head.append(btn("← Retour au BT",back),title,status);page.append(head,el("p",r.vehicleLabel+" · "+r.km+" km","muted"),progress);
 const tabs=el("div","","jl-inspection-tabs"),content=el("div","","card jl-inspection-content");page.append(tabs,content);
 const editable=()=>allowed()&&current()?.status==="draft";
 let active=r.groups[0]?.id||"notes";
 function refresh(){const x=current();if(!x)return;const s=C.stats(x),total=Object.values(s).reduce((a,b)=>a+b,0),done=total-s[C.states[0]];progress.replaceChildren(el("strong",done+"/"+total+" vérifiés"),el("span",s["Bon"]+" bons · "+s["À surveiller"]+" à surveiller · "+s["À réparer"]+" à réparer","muted"));const bar=el("progress");bar.max=total||1;bar.value=done;progress.append(bar);for(const b of tabs.children){const g=x.groups.find(g=>g.id===b.dataset.group);if(g)b.textContent=g.label+" "+g.items.filter(i=>i.state!==C.states[0]).length+"/"+g.items.length;}}
 function update(fn){if(!editable())return false;const n=JSON.parse(JSON.stringify(current()));fn(n);n.updatedAt=new Date().toISOString();if(!persist(rows().map(x=>x.id===id?n:x))){status.textContent="Non enregistré";return false;}status.textContent="Enregistré localement";refresh();return true;}
 function input(value,fn,tag="input"){const x=el(tag);x.value=value??"";x.maxLength=tag==="textarea"?3000:120;x.disabled=!editable();let previous=x.value;x.onchange=()=>{if(update(n=>fn(n,x.value)))previous=x.value;else x.value=previous;};return x;}
 const groups=()=>current().groups;
 function renderTabs(){tabs.replaceChildren();for(const g of [...groups(),{id:"notes",label:"Notes / conclusion"}]){const b=btn(g.label,()=>{active=g.id;render();});b.dataset.group=g.id;b.classList.toggle("active",active===g.id);tabs.append(b);}refresh();}
 function stateButtons(item,set){const group=el("div","","jl-inspection-states");const buttons=C.states.map((s,i)=>{const b=btn(["—","✓","!","✕","N/A"][i],()=>{if(set(s))paint(s);});b.title=s;b.setAttribute("aria-label",s);b.disabled=!editable();b.dataset.state=String(i);group.append(b);return b;});function paint(s){buttons.forEach((b,i)=>{b.classList.toggle("selected",C.states[i]===s);b.setAttribute("aria-pressed",String(C.states[i]===s));});}paint(item.state);return {group,paint};}
 function fieldControl(f,item,it){let x;if(f.options){x=sel([["","—"],...f.options.map(v=>[v,v])],item.values[f.key]||"");x.disabled=!editable();let previous=x.value;x.onchange=()=>{if(update(n=>it(n).values[f.key]=x.value))previous=x.value;else x.value=previous;};}else{x=input(item.values[f.key],(n,v)=>it(n).values[f.key]=v);if(f.unit)x.inputMode="decimal";}x.setAttribute("aria-label",item.label+" — "+f.label);return x;}
 function render(){if(!readable()||!current()){back();return;}renderTabs();content.replaceChildren();
 if(active==="notes"){content.append(el("h3","Notes et conclusion"),label("Conclusion générale",input(current().notes,(n,v)=>n.notes=v,"textarea")));for(const g of groups())for(const i of g.items)if(["À surveiller","À réparer"].includes(i.state)){const line=el("div","","jl-inspection-row");line.append(el("strong",i.label),el("span",i.state+" — "+(i.note||"Aucune note")));content.append(line);}if(editable())content.append(btn("Terminer l’inspection",()=>{if(confirm("Terminer ? Les points non vérifiés resteront identifiés.")&&update(n=>{n.status="done";n.completedAt=new Date().toISOString();}))render();}));return;}
 const g=groups().find(x=>x.id===active);if(!g)return;
 const grp=n=>n.groups.find(x=>x.id===g.id),controls=[];
 const top=el("div","","jl-inspection-row");top.append(el("h3",g.label));if(editable())top.append(btn("✓ Restants bons",()=>{if(confirm("Confirme que tous les points restants ont été réellement vérifiés et sont bons.")&&update(n=>{for(const i of grp(n).items)if(i.state===C.states[0])i.state=C.states[1];}))for(const [id,paint] of controls)paint(grp(current()).items.find(i=>i.id===id).state);}));content.append(top);
 const legend=el("div","— N/I · ✓ Bon · ! Surveiller · ✕ Réparer · N/A","muted jl-inspection-legend");content.append(legend);
 const wheelGroup=["tires","brakes"].includes(g.id);
 const wheelItems=wheelGroup?g.items.filter(i=>i.position):[];
 const dual=g.id==="tires"&&wheelItems.some(i=>["ARGI","ARDI"].includes(i.position));
 const wheelPositions=dual?["AVG","AVD","ARG","ARGI","ARD","ARDI"]:["AVG","AVD","ARG","ARD"];
 if(g.id==="tires"&&editable()&&!dual){top.append(btn("+ Roues jumelées",()=>{if(update(n=>{const section=grp(n);for(const [base,p] of [["ARG","ARGI"],["ARD","ARDI"]]){if(section.items.some(i=>i.position===p))continue;const source=section.items.find(i=>i.id===base+"-tire")||C.groups.find(g=>g.id==="tires").items.find(i=>i.id===base+"-tire");if(!source)continue;const item=JSON.parse(JSON.stringify(source));item.id=p+"-tire";item.position=p;item.label="Pneu intérieur arrière "+(p==="ARGI"?"gauche":"droit");item.values={};item.note="";item.recommendation="";item.state=C.states[0];section.items.push(item);}}))render();}));}
 const wheelLabel=p=>dual?({ARG:"ARG ext.",ARGI:"ARG int.",ARD:"ARD ext.",ARDI:"ARD int."}[p]||p):p;
 const fieldSpec=(item,key,label,unit)=>item.fields.find(f=>f.key===key)||{key,label,unit};
 const wheelDetails=new Map();
 if(wheelItems.length){
 const scroll=el("div","","jl-inspection-scroll"),table=el("table","","jl-inspection-table jl-inspection-wheel-table"),head=el("tr");
 const tire=g.id==="tires";
 head.append(el("th","Roue"),el("th",tire?"Pneu / jante / flanc / valve":"Plaquettes / disque"),el("th",tire?"Prof. (32e)":"Ép. (mm)"),el("th",tire?"PSI":"Rotor"),el("th","État"),el("th",""));table.append(head);
 for(const p of wheelPositions){const items=wheelItems.filter(i=>i.position===p);if(!items.length)continue;
 const primary=items.find(i=>i.id===p+(tire?"-tire":"-pads"))||items[0],it=n=>grp(n).items.find(i=>i.id===primary.id);
 const tr=el("tr"),measure=el("td"),second=el("td"),states=el("td"),action=el("td");
 tr.append(el("td",wheelLabel(p)),el("td",tire?"Pneu / jante / flanc / valve":"Frein"),measure,second,states,action);
 const field1=fieldSpec(primary,tire?"depth":"liningMin",tire?"Profondeur":"Épaisseur minimale",tire?"32e":"mm");
 measure.append(fieldControl(field1,primary,it));
 if(tire)second.append(fieldControl(fieldSpec(primary,"pressure","Pression","PSI"),primary,it));
 else {const rotor=items.find(i=>i.id===p+"-rotor");const rotorItem=rotor||primary,rotorIt=n=>grp(n).items.find(i=>i.id===rotorItem.id);
 const f={key:"rotorCondition",label:"État visuel du rotor",unit:"",options:["Bon","À surveiller","À réparer","Non inspecté","N/A"]};second.append(fieldControl(f,rotorItem,rotorIt));}
 const sc=stateButtons(primary,v=>update(n=>it(n).state=v));states.append(sc.group);controls.push([primary.id,sc.paint]);
 const detailRow=el("tr"),cell=el("td");cell.colSpan=6;detailRow.hidden=true;detailRow.className="jl-inspection-wheel-detail";detailRow.append(cell);
 const toggle=btn("▸",()=>{detailRow.hidden=!detailRow.hidden;toggle.textContent=detailRow.hidden?"▸":"▾";toggle.setAttribute("aria-expanded",String(!detailRow.hidden));});toggle.title="Détails et notes — "+p;toggle.setAttribute("aria-label",toggle.title);toggle.setAttribute("aria-expanded","false");action.append(toggle);
 for(const item of items){const block=el("div","","jl-inspection-wheel-extra");if(item!==primary){const rr=el("div","","jl-inspection-row"),ss=stateButtons(item,v=>update(n=>grp(n).items.find(i=>i.id===item.id).state=v));rr.append(el("strong",item.label),ss.group);controls.push([item.id,ss.paint]);block.append(rr);}detail(item,block);cell.append(block);}
 table.append(tr,detailRow);
 }scroll.append(table);content.append(scroll);}
 const matrix=["suspension","steering","drivetrain"].includes(g.id);
 const positioned=matrix?g.items.filter(i=>i.position):[];
 const simpleItems=g.items.filter(i=>!positioned.includes(i)&&!wheelItems.includes(i));
 if(positioned.length){const table=el("table","","jl-inspection-table"),head=el("tr");head.append(el("th","Composante"),...["AVG","AVD","ARG","ARD"].map(p=>el("th",p)));table.append(head);const keys=[...new Set(positioned.map(i=>i.id.slice(4)))];for(const key of keys){const row=el("tr"),sample=positioned.find(i=>i.id.slice(4)===key);row.append(el("td",sample.label.replace(/ — (AVG|AVD|ARG|ARD)$/,"")));for(const p of ["AVG","AVD","ARG","ARD"]){const td=el("td"),item=positioned.find(i=>i.id===p+"-"+key);if(item){const x=sel(C.states.map((s,i)=>[s,["—","✓","!","✕","N/A"][i]]),item.state);x.className="jl-inspection-matrix";x.disabled=!editable();x.setAttribute("aria-label",item.label);const paint=s=>{x.value=s;x.dataset.state=String(C.states.indexOf(s));};paint(item.state);controls.push([item.id,paint]);x.onchange=()=>{const s=x.value;if(update(n=>grp(n).items.find(i=>i.id===item.id).state=s)){paint(s);render();}};td.append(x);}else td.textContent="·";row.append(td);}table.append(row);}content.append(table);}
 function detail(item,container){const it=n=>grp(n).items.find(x=>x.id===item.id);const extra=el("details","","jl-inspection-extra");extra.append(el("summary","Détails / notes"));const fields=el("div","","jl-inspection-fields");for(const f of item.fields){fields.append(label(f.label+(f.unit?" ("+f.unit+")":""),fieldControl(f,item,it)));}extra.append(fields,label("Observation",input(item.note,(n,v)=>it(n).note=v,"textarea")),label("Recommandation",input(item.recommendation,(n,v)=>it(n).recommendation=v,"textarea")));container.append(extra);}
 for(const item of simpleItems){const box=el("div","","jl-inspection-item"),row=el("div","","jl-inspection-row"),it=n=>grp(n).items.find(x=>x.id===item.id);const s=stateButtons(item,v=>update(n=>it(n).state=v));controls.push([item.id,s.paint]);const toggle=btn("▸",()=>{extra.hidden=!extra.hidden;toggle.textContent=extra.hidden?"▸":"▾";toggle.setAttribute("aria-expanded",String(!extra.hidden));});toggle.title="Détails et notes";toggle.setAttribute("aria-label","Détails et notes — "+item.label);toggle.setAttribute("aria-expanded","false");row.append(el("strong",item.label),s.group,toggle);box.append(row);const extra=el("div","","jl-inspection-inline-extra");extra.hidden=true;detail(item,extra);extra.querySelector("details").open=true;box.append(extra);content.append(box);}
 if(positioned.length){const notes=el("details","","jl-inspection-extra");notes.append(el("summary","Notes par composante / position"));for(const item of positioned){const it=n=>grp(n).items.find(x=>x.id===item.id);notes.append(label(item.label,input(item.note,(n,v)=>it(n).note=v,"textarea")));}content.append(notes);}
 const sectionNotes=el("details","","jl-inspection-extra");sectionNotes.append(el("summary","Notes de section"),input(g.notes,(n,v)=>grp(n).notes=v,"textarea"));content.append(sectionNotes);
 if(editable()){const library=C.groups.find(x=>x.id===g.id)?.items||[],available=library.filter(i=>!g.items.some(j=>j.id===i.id));if(available.length){const more=el("details","","jl-inspection-extra"),p=sel(available.map(i=>[i.id,i.label]),available[0].id);more.append(el("summary","+ Vérification supplémentaire"),p,btn("Ajouter",()=>{const item=available.find(i=>i.id===p.value);if(item&&update(n=>grp(n).items.push({...JSON.parse(JSON.stringify(item)),state:C.states[0],values:{},note:"",recommendation:""})))render();}));content.append(more);}}
 }
 render();
 }

 render();
}
window.jlInspectionMount=mount;window.jlInspectionSettings=settings;
window.jlInspectionNewPicker=function(){const host=document.getElementById("jlInspectionNewWO");if(!host)return;host.replaceChildren();const d=el("details");d.append(el("summary","Tâches de travail (facultatif)"));for(const t of C.templates(SETTINGS)){const x=el("input");x.type="checkbox";x.value=t.id;x.className="jl-inspection-new-choice";d.append(label(t.name+" ("+C.count(t)+" points)",x));}host.append(d);};
window.jlInspectionSeed=function(wo,modelIds){const selected=new Set(modelIds||[]);const models=C.templates(SETTINGS).filter(t=>selected.has(t.id));return models.map(t=>C.create(t,wo,jlWoNoteAuthor(),crypto.randomUUID(),new Date().toISOString()));};
})();