/* Version history: newest first. Update this array with each published release. */
(function(){
"use strict";
const releases=[
{version:"1.4.1",date:"2026-11-30",title:"Détection des conflits de rendez-vous",items:["Avertissement en cas de chevauchement lors du déplacement ou de la modification d’un rendez-vous.","Confirmation nécessaire avant de conserver deux rendez-vous simultanés."]},
{version:"1.4.0",date:"2026-11-30",title:"Planification rapide des rendez-vous",items:["Déplacement des rendez-vous par glisser-déposer dans Horaire et le calendrier du dashboard.","Conservation de l’heure et de la durée, avec confirmation du déplacement.","Protection des travaux terminés et des modifications simultanées."]},
{version:"1.3.0",date:"2026-11-30",title:"Pourboires sur les factures",items:["Enregistrement des pourboires volontaires sur les factures payées.","Affichage du pourboire et du total encaissé sur la facture imprimée.","Intégration aux profits et aux statistiques, sans modifier les taxes ni le solde."]},
{version:"1.2.0",date:"2026-11-30",title:"Personnalisation de l’apparence",items:["Logo agrandi et déplacé au-dessus du menu.","Choix du logo et du fond d’écran dans les paramètres, avec réglage de visibilité.","Préférences indépendantes par compte et garage, enregistrées sur l’appareil."]},
{version:"1.1.1",date:"2026-11-30",title:"Historique des mises à jour",items:["Ajout du numéro de version dans le menu latéral.","Consultation des nouveautés et des versions précédentes directement dans le logiciel."]},
{version:"1.1.0",date:"2026-11-30",title:"Fournisseurs, factures et améliorations",items:["Factures fournisseurs et notes de crédit : saisie, registre, filtres et statistiques.","Ajout de photos compressées aux factures fournisseurs, avec stockage privé par garage.","Statistiques du dashboard réparties en onglets : général, rentabilité, fournisseurs et taxes.","Calcul des intérêts sur les factures admissibles, suivi des paiements et annulation des intérêts.","Décodage NIV/VIN pour faciliter la saisie des véhicules.","Minuterie : démarrage simplifié, commandes compactes et réinitialisation.","Impression des soumissions compatible avec la numérotation par garage.","Amélioration de la lisibilité en mode clair : boutons, en-têtes, menus et minuterie."]},
{version:"1.0.0",date:"2026-11-25",title:"Base multi-garages",items:["Séparation des données et des accès des garages.","Corrections du flux soumission, bon de travail, facture, paiement et archivage.","Améliorations des tableaux, de la gestion des pièces et des services.","Protection de l’historique des paiements et corrections de synchronisation.","Calendriers personnels et planification des rendez-vous."]}
];
function node(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
function init(){
const btn=document.getElementById("jlReleaseOpen");if(!btn||document.getElementById("jlReleaseDialog"))return;
const current=releases[0];btn.append(node("span","Version "+current.version,"jl-release-version"),node("span","Historique des mises à jour ›","jl-release-link"));btn.hidden=false;
const dialog=node("dialog",null,"jl-release-dialog");dialog.id="jlReleaseDialog";dialog.setAttribute("aria-labelledby","jlReleaseTitle");
const header=node("header",null,"jl-release-header"),heading=node("h2","Mises à jour");heading.id="jlReleaseTitle";const close=node("button","×","jl-release-close ghost");close.type="button";close.setAttribute("aria-label","Fermer");header.append(heading,close);
const body=node("div",null,"jl-release-body");body.append(node("p","Version installée : "+current.version,"jl-release-current"));
releases.forEach((r,i)=>{const section=node("details",null,"jl-release-entry");section.open=i===0;const summary=node("summary");summary.append(node("strong","v"+r.version),node("span",r.title,"jl-release-name"),node("time",r.date));summary.lastChild.dateTime=r.date;const ul=node("ul");r.items.forEach(item=>ul.append(node("li",item)));section.append(summary,ul);body.append(section);});
body.append(node("p","Historique initial reconstitué à partir des améliorations précédentes. Les numéros de version sont attribués à partir de ce suivi.","jl-release-note"));dialog.append(header,body);document.body.append(dialog);
btn.addEventListener("click",()=>{if(!dialog.open)dialog.showModal();});close.addEventListener("click",()=>dialog.close());dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});dialog.addEventListener("close",()=>btn.focus());
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();