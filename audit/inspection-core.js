/* Inspection V1: definitions and immutable snapshots. */
(function(root){"use strict";
const states=["Non inspecté","Bon","À surveiller","À réparer","Non applicable"];
const positions=["AVG","AVD","ARG","ARD"];
const f=(key,label,unit="",options=null)=>({key,label,unit,options});
const simple=s=>s.split("|").map((label,i)=>({id:"i"+i,label,fields:[]}));
const corners=rows=>positions.flatMap(p=>rows.map(([id,label,fields=[]])=>({id:p+"-"+id,label:label+" — "+p,position:p,fields})));
const group=(id,label,items)=>({id,label,items});
const groups=[
group("tires","Pneus et roues",corners([["tire","Pneu",[f("inner","Intérieur","32e"),f("center","Centre","32e"),f("outer","Extérieur","32e"),f("before","Pression avant","PSI"),f("after","Pression après","PSI"),f("specified","Pression prescrite","PSI"),f("wear","Usure","",["Normale","Intérieure","Extérieure","Centrale","En facettes","Irrégulière"]),f("size","Dimension"),f("dot","DOT")]],["rim","Jante"],["valve","Valve / TPMS"],["sidewall","Flanc"]]).concat(simple("Roue de secours|Alignement|Équilibrage"))),
group("brakes","Freinage",corners([["pads","Plaquettes",[f("inner","Intérieure","mm"),f("outer","Extérieure","mm")]],["rotor","Disque",[f("thickness","Épaisseur","mm"),f("minimum","Minimum fabricant","mm")]],["drum","Tambour / garnitures",[f("diameter","Diamètre intérieur","mm"),f("maximum","Maximum fabricant","mm"),f("lining","Garniture","mm")]],["caliper","Étrier"],["slides","Coulisseaux"],["piston","Piston / soufflet"],["hose","Flexible"],["hardware","Quincaillerie"],["cylinder","Cylindre de roue"]]).concat(simple("Conduites rigides|Maître-cylindre|Servofrein|ABS|Frein de stationnement"))),
group("suspension","Suspension",corners([["spring","Ressort"],["shock","Amortisseur"],["mount","Coupelle / support"],["upper","Bras supérieur"],["lower","Bras inférieur"],["bush","Bagues de suspension"],["ballupper","Rotule supérieure"],["balllower","Rotule inférieure"],["link","Biellette stabilisatrice"]]).concat(simple("Barre stabilisatrice avant|Bagues stabilisatrices avant|Barre stabilisatrice arrière|Bagues stabilisatrices arrière"))),
group("steering","Direction",corners([["inner","Rotule de direction intérieure"],["outer","Rotule de direction extérieure"]]).concat(simple("Crémaillère / boîte de direction|Soufflet de crémaillère gauche|Soufflet de crémaillère droit|Colonne de direction|Jeu de direction"))),
group("drivetrain","Roulements et transmission",corners([["bearing","Roulement de roue"],["axle","Cardan"],["innerboot","Soufflet intérieur"],["outerboot","Soufflet extérieur"]]).concat(simple("Arbre avant|Arbre arrière|Joints universels avant|Joints universels arrière|Support central|Supports transmission|Boîte de transfert|Différentiel avant|Différentiel arrière"))),
group("fluids","Fluides et lubrifiants",["Huile moteur","Liquide de refroidissement","Liquide de frein","Huile de transmission","Différentiel avant","Différentiel arrière","Boîte de transfert","Direction assistée","Lave-glace","AdBlue / DEF"].map((label,i)=>({id:"fluid"+i,label,fields:[f("level","Niveau","",["Normal","Bas","Très bas","Trop haut","Non vérifié"]),...(i<8?[f("color","Couleur","",["Clair","Ambré","Brun","Brun foncé","Noir","Rouge","Rose","Vert","Bleu","Laiteux","Autre","Non vérifiée"]),f("odor","Odeur","",["Normale","Brûlée","Anormale","Non vérifiée"]),f("leak","Étanchéité","",["Aucune fuite visible","Suintement","Fuite","Fuite importante","Non vérifiée"]),f("contamination","Contamination","",["Aucune","Eau / émulsion","Particules métalliques","Autre","Non vérifiée"])]:[]),...(i===1?[f("freeze","Protection antigel","°C")]:i===2?[f("water","Humidité mesurée","%")]:i===3?[f("temp","Température de contrôle","°C")]:[])]}))),
group("engine","Compartiment moteur",simple("Courroie accessoires|Tendeur|Poulies|Durites|Filtre à air|Filtre habitacle|Support moteur gauche|Support moteur droit|Support moteur arrière|Bornes batterie|Fixation batterie").concat([{id:"battery",label:"Batterie",fields:[f("voltage","Tension au repos","V"),f("rated","CCA nominal","A"),f("tested","CCA mesuré","A"),f("health","État de santé","%")]},{id:"charge",label:"Système de charge",fields:[f("voltage","Tension","V")]}])),
group("underbody","Fuites et dessous du véhicule",simple("Carter moteur|Couvercle de soupapes|Couvercle de distribution|Transmission|Différentiel avant|Différentiel arrière|Boîte de transfert|Direction assistée|Refroidissement|Circuit de freinage|Réservoir carburant|Sangles réservoir|Conduites carburant|Berceau avant|Berceau arrière|Longerons|Plancher|Bas de caisse|Points de levage|Protections sous véhicule")),
group("exhaust","Échappement",simple("Collecteur|Flexible|Catalyseur|Résonateur|Silencieux|Tuyaux|Supports|Pare-chaleur|Fuites")),
group("lights","Électricité et éclairage",simple("Phares bas gauche|Phares bas droit|Phares hauts gauche|Phares hauts droit|Feu de jour gauche|Feu de jour droit|Clignotant AVG|Clignotant AVD|Clignotant ARG|Clignotant ARD|Position avant gauche|Position avant droite|Feu arrière gauche|Feu arrière droit|Stop gauche|Stop droit|Troisième stop|Recul gauche|Recul droit|Éclairage plaque|Antibrouillard gauche|Antibrouillard droit|Feux de détresse|Klaxon|Témoins tableau de bord")),
group("cabin","Habitacle et visibilité",simple("Pare-brise|Vitres|Rétroviseur gauche|Rétroviseur droit|Essuie-glace AVG|Essuie-glace AVD|Essuie-glace arrière|Lave-glace|Ceintures|Sièges|Tapis|Chauffage|Ventilation").concat([{id:"ac",label:"Climatisation",fields:[f("temp","Température de sortie","°C")]}])),
group("body","Carrosserie et corrosion",simple("Capot|Aile AVG|Aile AVD|Porte AVG|Porte AVD|Porte ARG|Porte ARD|Aile ARG|Aile ARD|Toit|Hayon / coffre|Pare-chocs avant|Pare-chocs arrière|Corrosion visible")),
group("road","Essai routier et diagnostic",simple("Fonctionnement moteur|Transmission|Freinage|Direction|Alignement / tirage|Vibrations|Bruits suspension|Témoins|Codes OBD-II"))
];
const all=groups.map(g=>g.id);
const defaults=[{id:"quick",name:"Inspection rapide",groups:["tires","fluids","lights","underbody"]},{id:"oil",name:"Changement d’huile",groups:["fluids","engine","tires","brakes","underbody"]},{id:"brakes",name:"Inspection des freins",groups:["brakes"]},{id:"tires",name:"Pneus et roues",groups:["tires"]},{id:"suspension",name:"Suspension et direction",groups:["suspension","steering","drivetrain"]},{id:"full",name:"Inspection complète",groups:all.filter(x=>x!=="road")},{id:"prebuy",name:"Inspection préachat",groups:all}];
const clone=x=>JSON.parse(JSON.stringify(x));
const by=(g,ids)=>groups.find(x=>x.id===g).items.filter(i=>ids.includes(i.id));
const pos=(suffixes,ps=positions)=>ps.flatMap(p=>suffixes.map(s=>p+"-"+s));
const pick=(g,ids)=>by(g,ids);
const combined=(id,label,fields=[])=>({id,label,fields});
const general={
tires:pick("tires",pos(["tire"])).map(i=>({...i,label:"Pneu, jante, flanc et valve — "+i.position})),
brakes:[...pick("brakes",pos(["pads","rotor","caliper"])).map(i=>i.id.endsWith("-caliper")?{...i,label:"Étrier, coulisseaux et flexible — "+i.position}:i),...pick("brakes",["i0","i4"])],
suspension:pick("suspension",pos(["spring","shock","lower"])).map(i=>i.id.endsWith("-lower")?{...i,label:"Bras, bagues, rotules et biellette — "+i.position}:i),
steering:[...pick("steering",pos(["outer"],["AVG","AVD"])).map(i=>({...i,label:"Rotules de direction intérieure/extérieure — "+i.position})),...pick("steering",["i0"])],
drivetrain:pick("drivetrain",pos(["bearing"])),
fluids:pick("fluids",["fluid0","fluid1","fluid2","fluid3","fluid4","fluid5","fluid6","fluid7"]),
engine:[...pick("engine",["i0","i3","i4","i5","battery"]).map(i=>i.id==="i0"?{...i,label:"Courroie, tendeur et poulies"}:i)],
underbody:[combined("general-leaks","Fuites moteur et transmission"),combined("general-drivetrain","Cardans, soufflets et arbres"),combined("general-structure","Structure et corrosion"),combined("general-fuel","Réservoir et conduites de carburant")],
exhaust:[combined("general-exhaust","Échappement, supports et fuites")],
lights:[combined("general-front","Éclairage avant"),combined("general-rear","Éclairage arrière"),combined("general-signal","Clignotants, détresse et klaxon")],
cabin:[combined("general-glass","Vitrage et rétroviseurs"),combined("general-wipers","Essuie-glaces et lave-glace")]
};
const rapid={tires:general.tires,brakes:pick("brakes",pos(["pads"])),fluids:pick("fluids",["fluid0","fluid1","fluid2","fluid8"]),underbody:general.underbody.slice(0,1),lights:general.lights,cabin:general.cabin};
const oil={...rapid,engine:general.engine,suspension:pick("suspension",pos(["spring","shock"])),fluids:pick("fluids",["fluid0","fluid1","fluid2","fluid3","fluid7","fluid8"])};
const brake={brakes:[...pick("brakes",pos(["pads","rotor","drum","caliper","hose"])),...pick("brakes",["i0","i4"])],fluids:pick("fluids",["fluid2"])};
const susp={suspension:[...pick("suspension",pos(["spring","shock","lower","balllower","link"])),...pick("suspension",["i1","i3"])],steering:general.steering,drivetrain:general.drivetrain};
const prebuy={...general,body:groups.find(g=>g.id==="body").items,road:groups.find(g=>g.id==="road").items,brakes:brake.brakes,suspension:susp.suspension,drivetrain:[...general.drivetrain,...pick("drivetrain",pos(["axle","innerboot","outerboot"],["AVG","AVD"]))]};
const profiles={quick:rapid,oil,brakes:brake,tires:{tires:groups[0].items},suspension:susp,full:general,prebuy};
const models=defaults.map(t=>({...t,name:t.id==="full"?"Inspection générale (1 h)":t.name,groups:Object.keys(profiles[t.id])})).concat({id:"deep",name:"Inspection approfondie",groups:all});
function templates(settings){return models.concat(Array.isArray(settings?.inspectionTemplates)?settings.inspectionTemplates.filter(t=>t&&typeof t.id==="string"&&typeof t.name==="string"&&Array.isArray(t.groups)&&t.groups.some(x=>all.includes(x))):[]).map(clone);}
function definition(t){const profile=profiles[t.profile||t.id];return groups.filter(g=>t.groups.includes(g.id)).map(g=>({...g,items:profile?(profile[g.id]||[]):g.items})).filter(g=>g.items.length);}
function count(t){return definition(t).reduce((n,g)=>n+g.items.length,0);}
function create(template,wo,author,id,now){if(!template?.name||!Array.isArray(template.groups)||!wo?.id||!id)throw Error("Inspection invalide");const selected=definition(template);if(!selected.length)throw Error("Sélectionne une catégorie.");return {schema:1,id,templateId:template.id,title:template.name,woId:String(wo.id),clientId:String(wo.clientId??""),vehicleId:String(wo.vehicleId??""),vehicleLabel:String(wo.vehicleLabel??""),km:String(wo.vehicleKm??""),author:author||null,createdAt:now,updatedAt:now,status:"draft",notes:"",groups:selected.map(g=>({...clone(g),notes:"",items:g.items.map(i=>({...clone(i),state:states[0],values:{},note:"",recommendation:""}))}))};}
function stats(r){let counts=Object.fromEntries(states.map(s=>[s,0]));for(const g of r.groups)for(const i of g.items)counts[states.includes(i.state)?i.state:states[0]]++;return counts;}
root.JLInspectionCore={groups:clone(groups),states,templates,create,stats,count,definition};if(typeof module!=="undefined"&&module.exports)module.exports=root.JLInspectionCore;
})(typeof window!=="undefined"?window:globalThis);