# Menu commun BELIMON

Benjy demande cinq étapes : langue → version V1/V2 → menu de jeu (créer, charger, paramètres, quitter) → écran de création ou liste de sauvegardes → jeu.

Approche retenue : lanceur à deux écrans partagé par les deux pages existantes ; conserver URLs, scripts, assets et bases séparées. Pas de déplacement d'assets, ni de migration de sauvegarde. Sélection d'une langue obligatoire à l'entrée directe, puis choix de version ; la langue choisie traverse les versions. Les liens de sélection indiquent la version et la langue dans l'URL afin qu'une actualisation retourne au bon menu. Quitter ramène au choix de version. Les commandes de réglages ouvrent le panneau existant ; le guide et les sauvegardes/export/import restent accessibles. Dans les deux éditions, l'écran de création et la liste de parties sont des écrans distincts ; retour au menu depuis chacun et depuis le jeu. Aucun changement de règles, de portraits ou d'assets.
