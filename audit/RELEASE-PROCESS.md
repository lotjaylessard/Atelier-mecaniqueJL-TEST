# Maintenance des versions et historique utilisateur

À chaque publication en production qui modifie le fonctionnement visible de l'application :
- Mettre à jour audit/release-notes.js : ajouter une entrée en tête de releases, avec la version, la date réelle de publication, un titre court et quelques points résumés en français.
- Utiliser MAJEUR.MINEUR.CORRECTIF : correctif pour corrections et petits ajustements, mineur pour fonctionnalités significatives, majeur pour refonte ou changement majeur.
- Regrouper les modifications d'une même livraison; ne pas incrémenter à chaque commit de développement.
- Préserver les anciennes entrées. Ne pas inclure de données clients, de détails internes, de secrets ou de références à un garage particulier.
- Mettre à jour les paramètres de cache ?v= des deux ressources release-notes dans index.html avec la nouvelle version.
- Valider sur TEST avant de publier sur PROD; conserver la configuration Supabase propre à chaque environnement et ne jamais copier les données TEST.
- Le module est global et doit rester accessible à tous les garages.
