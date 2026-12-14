/* Version history: newest first. Update this array with each published release. */
(function(){
"use strict";
const releases=[
{"version":"1.14.0","date":"2026-12-13","title":"Stabilisation du minuteur et des sessions","items":["Minuteur V2 basé sur l’heure du serveur : conservation du temps après actualisation, fermeture du navigateur, mise en veille ou interruption Internet.","Synchronisation et contrôle du minuteur entre les appareils connectés au même compte.","Déconnexions locales sécurisées et protection contre la déconnexion automatique pendant une minuterie active.","Logo, fond d’écran et visibilité synchronisés par compte et garage.","Délai d’inactivité personnalisable de 5 minutes à 2 heures, synchronisé entre appareils (15 minutes par défaut)."]},
{version:"1.13.4",date:"2026-12-03",title:"Ordre du Dashboard synchronisé",items:["Ordre des blocs enregistré dans les paramètres du garage et partagé entre les appareils. Les choix de visibilité restent locaux."]},
{version:"1.13.3",date:"2026-12-03",title:"Impression des soumissions et factures",items:["Nom personnalisé du garage dans les en-têtes et pieds de page des documents imprimés.","Pagination améliorée sur plusieurs feuilles, avec marges réservées et répétition des en-têtes de tableaux."]},
{version:"1.13.2",date:"2026-12-03",title:"Correction de la saisie des soumissions",items:["La barre d’espace fonctionne à nouveau lors de la modification des pièces et de la main-d’œuvre dans une soumission."]},
{version:"1.13.1",date:"2026-12-03",title:"Soumissions : pièces et main-d’œuvre",items:["Tableaux distincts pour les pièces et la main-d’œuvre, avec sous-totaux et présentation uniformisée à l’impression.","Sélecteurs de pièces, services et forfaits regroupés dans une rangée compacte.","Retrait du choix Autre pour les nouvelles lignes, sans supprimer les articles historiques."]},
{version:"1.13.0",date:"2026-12-03",title:"Statuts des bons de travail et historique",items:["Statuts opérationnels des bons de travail, raison d’attente et date de suivi dans les calendriers.","Sélecteurs de dates uniformisés et contraste amélioré.","Recherche par année, mois ou date dans l’historique et tri uniformisé des soumissions archivées."]},
{version:"1.12.3",date:"2026-12-02",title:"Rentabilité historique",items:["Calcul des profits historiques à partir des coûtants disponibles, avec indication des estimations lorsque des coûtants sont manquants.","Présentation plus compacte des indicateurs de rentabilité dans les fiches clients et véhicules."]},
{version:"1.12.2",date:"2026-12-02",title:"Rentabilité et pièces jointes",items:["Affichage des profits calculables des clients et véhicules, avec indication des données historiques incomplètes.","Téléversement des fichiers avec accents et caractères spéciaux, sans modifier leur nom affiché."]},
{version:"1.12.1",date:"2026-12-02",title:"Correction de fermeture des bons de travail",items:["Correction de la génération des factures lorsque le libellé du véhicule a changé.","Conservation des validations de sécurité et des données existantes."]},
{version:"1.12.0",date:"2026-12-02",title:"Fiches clients, véhicules et notes",items:["Fiches clients et véhicules à trois onglets : informations, rentabilité et historiques uniformisés.","Historiques compacts, statuts de factures en couleur et indicateurs de rentabilité facultatifs.","Notes repensées : titres, épinglage, archives, listes de tâches, échéances et rappels sur le Dashboard.","Catégories de notes personnalisables par garage, affichage liste ou cartes et importation sans écraser les notes existantes."]},
{version:"1.11.0",date:"2026-12-02",title:"Planification des bons de travail",items:["Planifier, déplacer ou annuler un rendez-vous directement depuis un bon de travail.","Affichage dans Horaire et Dashboard, calendrier de date et avertissement de chevauchement.","Rendez-vous unique partagé avec la soumission liée."]},
{version:"1.10.2",date:"2026-12-02",title:"Correction des forfaits personnalisés",items:["Modification du coûtant des pièces et services dans les forfaits.","Quantité ou heures à zéro autorisées dans le catalogue, sans ajout de lignes à zéro aux documents.","Le coûtant des services demeure propre au catalogue; avertissement avant transfert."]},
{version:"1.10.1",date:"2026-12-01",title:"Catalogue et impression des soumissions",items:["Présentation uniformisée des pièces, services et forfaits.","Retrait de la planification interne des soumissions imprimées et PDF, sans modification de la planification dans le logiciel."]},
{version:"1.10.0",date:"2026-12-01",title:"Catalogue, forfaits et consommables",items:["Catalogue regroupant pièces, services et forfaits indépendants, avec catégories et ajout rapide aux bons de travail et soumissions.","Travaux à prévoir accessibles directement dans les BT, avec calendrier simplifié et présentation compacte.","Frais fixes de consommables configurables par garage et ajoutés automatiquement aux nouveaux documents, sans doublon lors de la conversion."]},
{version:"1.9.0",date:"2026-11-30",title:"Travaux à prévoir",items:["Carnet de recommandations par véhicule, priorités, date ou mois cible et kilométrage facultatifs.","Indicateurs et filtre dans les véhicules, accès depuis les clients et les bons de travail.","Sélection des travaux lors de la création du BT et historique des suivis réalisés ou annulés."]},
{version:"1.8.4",date:"2026-11-30",title:"Synchronisation et sauvegardes",items:["Attente du retour de la connexion avant l’envoi des modifications locales, avec maintien des protections de version.","Clarification du contenu des sauvegardes JSON et de leur vérification sans restauration automatique."]},
{version:"1.8.3",date:"2026-11-30",title:"Mises à jour plus fiables",items:["Détection des nouvelles versions et actualisation volontaire depuis le menu.","Protection des modifications non synchronisées et retrait de l’ancien cache applicatif."]},
{version:"1.8.2",date:"2026-11-30",title:"Informations des véhicules",items:["Actualisation des renseignements des véhicules dans les bons de travail et soumissions actifs liés à une fiche.","Conservation des factures payées et du kilométrage historique."]},
{version:"1.8.1",date:"2026-11-30",title:"Factures sans frais",items:["Clôture des factures à 0 $ sans mode de paiement ni encaissement fictif.","Conservation de l’historique et des contrôles des paiements."]},
{version:"1.8.0",date:"2026-11-30",title:"Interface mobile",items:["Menu rétractable et accès permanent à la minuterie sur téléphone.","Adaptation des tableaux, formulaires, fenêtres et calendriers aux petits écrans, sans refonte du bureau."]},
{version:"1.7.1",date:"2026-11-30",title:"Simplification des dépenses",items:["Retrait de la section de sous-traitance devenue redondante avec le module Fournisseurs.","Conservation des données historiques et des statistiques financières existantes."]},
{version:"1.7.0",date:"2026-11-30",title:"Statistiques financières",items:["Périodes année à ce jour (YTD), mois, année et historique complet.","Comparaison des ventes et profits avec la période précédente et affichage du solde à encaisser.","Graphique existant conservé avec affichage des pertes en rouge sous zéro."]},
{version:"1.6.3",date:"2026-11-30",title:"Lisibilité des descriptions",items:["Conservation des retours à la ligne dans les listes de bons de travail et les détails des calendriers.","Présentation plus compacte des actions de rendez-vous et aperçu des travaux sur le Dashboard."]},
{version:"1.6.2",date:"2026-11-30",title:"Conversion des soumissions",items:["Correction de la reconnaissance du véhicule lors de la création d’un bon de travail.","Conversion possible sans kilométrage connu, avec conservation des protections contre les doublons."]},
{version:"1.6.1",date:"2026-11-30",title:"Confidentialité à l’impression",items:["Retrait des informations internes de suivi des soumissions dans les impressions et PDF."]},
{version:"1.6.0",date:"2026-11-30",title:"Suivi des soumissions",items:["Enregistrement de la date du dernier suivi et nouvelle colonne Suivi dans la liste.","Filtre des soumissions à relancer après trois jours et priorisation dans le Dashboard.","Optimisation de la largeur des colonnes et suivi réservé au mode garage."]},
{version:"1.5.0",date:"2026-11-30",title:"Charge de travail quotidienne",items:["Affichage des heures de travail planifiées par journée dans Horaire et le Dashboard.","Actualisation des totaux lors des modifications de rendez-vous.","Alignement à droite des actions de modification et suppression des notes quotidiennes."]},
{version:"1.4.1",date:"2026-11-30",title:"Détection des conflits de rendez-vous",items:["Avertissement en cas de chevauchement lors du déplacement ou de la modification d’un rendez-vous.","Confirmation nécessaire avant de conserver deux rendez-vous simultanés."]},
{version:"1.4.0",date:"2026-11-30",title:"Planification rapide des rendez-vous",items:["Déplacement des rendez-vous par glisser-déposer dans Horaire et le calendrier du dashboard.","Conservation de l’heure et de la durée, avec confirmation du déplacement.","Protection des travaux terminés et des modifications simultanées."]},
{version:"1.3.0",date:"2026-11-30",title:"Pourboires sur les factures",items:["Enregistrement des pourboires volontaires sur les factures payées.","Affichage du pourboire et du total encaissé sur la facture imprimée.","Intégration aux profits et aux statistiques, sans modifier les taxes ni le solde."]},
{version:"1.2.0",date:"2026-11-30",title:"Personnalisation de l’apparence",items:["Logo agrandi et déplacé au-dessus du menu.","Choix du logo et du fond d’écran dans les paramètres, avec réglage de visibilité.","Préférences indépendantes par compte et garage, enregistrées sur l’appareil."]},
{version:"1.1.1",date:"2026-11-30",title:"Historique des mises à jour",items:["Ajout du numéro de version dans le menu latéral.","Consultation des nouveautés et des versions précédentes directement dans le logiciel."]},
{version:"1.1.0",date:"2026-11-30",title:"Fournisseurs, factures et améliorations",items:["Factures fournisseurs et notes de crédit : saisie, registre, filtres et statistiques.","Ajout de photos compressées aux factures fournisseurs, avec stockage privé par garage.","Statistiques du dashboard réparties en onglets : général, rentabilité, fournisseurs et taxes.","Calcul des intérêts sur les factures admissibles, suivi des paiements et annulation des intérêts.","Décodage NIV/VIN pour faciliter la saisie des véhicules.","Minuterie : démarrage simplifié, commandes compactes et réinitialisation.","Impression des soumissions compatible avec la numérotation par garage.","Amélioration de la lisibilité en mode clair : boutons, en-têtes, menus et minuterie."]},
{version:"1.0.0",date:"2026-11-25",title:"Base multi-garages",items:["Séparation des données et des accès des garages.","Corrections du flux soumission, bon de travail, facture, paiement et archivage.","Améliorations des tableaux, de la gestion des pièces et des services.","Protection de l’historique des paiements et corrections de synchronisation.","Calendriers personnels et planification des rendez-vous."]}
];
function node(tag,text,cls){const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;}
// Check the published release without trusting cached versioned assets.
function compareVersions(a,b){
  if(!/^\d+\.\d+\.\d+$/.test(a)||!/^\d+\.\d+\.\d+$/.test(b))return 0;
  const x=a.split(".").map(Number),y=b.split(".").map(Number);
  for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i]?1:-1;
  return 0;
}
function startUpdateCheck(anchor){
  const script=document.querySelector('script[src*="audit/release-notes.js?v="]');
  const installed=script?new URL(script.src).searchParams.get("v"):null;
  if(!installed)return;
  const button=node("button","", "jl-release-card");button.id="jlUpdateAvailable";button.type="button";button.hidden=true;
  anchor.after(button);
  let latest="",checking=false,lastCheck=0;
  async function check(){
    if(checking||document.hidden||Date.now()-lastCheck<60000||navigator.onLine===false)return;
    checking=true;lastCheck=Date.now();
    try{
      const url=new URL("audit/release-notes.js",document.baseURI);
      url.searchParams.set("check",String(Date.now()));
      const response=await fetch(url,{cache:"no-store",credentials:"same-origin"});
      if(!response.ok)return;
      const source=await response.text();
      const found=source.match(/const releases=\[\s*\{version:"(\d+\.\d+\.\d+)"/);
      if(!found||compareVersions(found[1],installed)<=0)return;
      // A release note can arrive before the corresponding HTML during deployment.
      const page=new URL("index.html",document.baseURI);page.searchParams.set("check",String(Date.now()));
      const pageResponse=await fetch(page,{cache:"no-store",credentials:"same-origin"});
      if(!pageResponse.ok||!(await pageResponse.text()).includes("audit/release-notes.js?v="+found[1]+'"'))return;
      latest=found[1];button.textContent="↻ Mise à jour "+latest+" disponible";button.hidden=false;
    }catch(_){/* Offline or deployment in progress: retry on next check. */}
    finally{checking=false;}
  }
  button.addEventListener("click",()=>{
    try{
      if(typeof hasUnconfirmedCloudChanges!=="function"||hasUnconfirmedCloudChanges()||typeof CLOUD_DATA_READY==="undefined"||!CLOUD_DATA_READY){
        alert("Attends que le garage soit synchronisé avant la mise à jour.");return;
      }
      if(!confirm("Actualiser le logiciel ? Termine ou enregistre d’abord tout formulaire en cours."))return;
      const url=new URL(location.href);url.searchParams.set("jl_version",latest);url.searchParams.set("jl_reload",String(Date.now()));location.replace(url.href);
    }catch(_){alert("Actualisation indisponible pour le moment.");}
  });
  window.addEventListener("focus",check);
  window.addEventListener("online",()=>{lastCheck=0;void check();});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)void check();});
  setInterval(check,5*60*1000);void check();
}
function init(){
const btn=document.getElementById("jlReleaseOpen");if(!btn||document.getElementById("jlReleaseDialog"))return;
const installed=new URL(document.querySelector('script[src*="audit/release-notes.js?v="]').src).searchParams.get("v");
const current=releases.find(r=>r.version===installed)||releases[0];btn.append(node("span","Version "+current.version,"jl-release-version"),node("span","Historique des mises à jour ›","jl-release-link"));btn.hidden=false;startUpdateCheck(btn);
const dialog=node("dialog",null,"jl-release-dialog");dialog.id="jlReleaseDialog";dialog.setAttribute("aria-labelledby","jlReleaseTitle");
const header=node("header",null,"jl-release-header"),heading=node("h2","Mises à jour");heading.id="jlReleaseTitle";const close=node("button","×","jl-release-close ghost");close.type="button";close.setAttribute("aria-label","Fermer");header.append(heading,close);
const body=node("div",null,"jl-release-body");body.append(node("p","Version installée : "+current.version,"jl-release-current"));
releases.filter(r=>compareVersions(r.version,current.version)<=0).forEach((r,i)=>{const section=node("details",null,"jl-release-entry");section.open=i===0;const summary=node("summary");summary.append(node("strong","v"+r.version),node("span",r.title,"jl-release-name"),node("time",r.date));summary.lastChild.dateTime=r.date;const ul=node("ul");r.items.forEach(item=>ul.append(node("li",item)));section.append(summary,ul);body.append(section);});
body.append(node("p","Historique initial reconstitué à partir des améliorations précédentes. Les numéros de version sont attribués à partir de ce suivi.","jl-release-note"));dialog.append(header,body);document.body.append(dialog);
btn.addEventListener("click",()=>{if(!dialog.open)dialog.showModal();});close.addEventListener("click",()=>dialog.close());dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});dialog.addEventListener("close",()=>btn.focus());
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();