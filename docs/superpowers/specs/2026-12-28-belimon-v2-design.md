# BELIMON 2.0 — Refonte des niveaux

Validations de Benjy, 27–28 décembre 2026 : conserver la V1 et ses sauvegardes ; proposer BELIMON 2.0 depuis le même site ; conserver tour, combats, compétences, collection, boutique, soins, coffres et nourriture ; supprimer rangs et morphologies, portraits uniques et cadres 3:4. Six archétypes statistiques homogènes, compétences individuelles. Pas de renaissance ni de refonte d'illustrations dans cette livraison.

## Règles
- Niveaux 1–100 ; coût du niveau suivant : niveau actuel ×100 XP ; coefficient stat et PV (niveau+2)/5 ; arrondi à l'entier. XP excédentaire reportée, niveau 100 plafonné.
- Steak 5 XP, gigot 25 XP. Conservation du traitement atomique et d'une montée par validation, restitution des aliments entiers inutiles ; pas de consommation au niveau 100. Préserver la proportion de PV et les KO lors des niveaux.
- Niveau adverse = min(étage,100). Conserver le bonus de difficulté PNJ historique +10 dès l'étage 120 puis tous les 20 étages ; jamais transféré à la capture. Conserver six personnages avancés accessibles à partir de l'étage 21 comme V1. Butin de victoire : 2 steaks × niveau adverse. Coffres, pièges, potions, bonus permanents et autres règles inchangés.
- Critique = min(40%, floor(RAP/2)), esquive = min(30%, floor(RAP/2)). Les autres formules, y compris les compétences spéciales, sont préservées à ce stade.
- Six profils Feedeemon : assassin 20/30/10,110 PV ; guerrier 30/10/20,120 PV ; tank 20/10/30,160 PV ; mage 40/10/10,100 PV ; sorcière 10/30/20,100 PV ; soigneuse 20/20/20,130 PV. Garder les identifiants historiques des personnages et compétences, découpler archétype de la compétence. Affectations temporaires des six personnages supplémentaires par rôle : vampire guerrier, spectre assassin, némésis et maudite tank, envoûteuse et exorciste sorcière ; modifiables dans un seul registre. Les six starters historiques sont gardés provisoirement en attendant le nouveau roster.

## Approches
Copier le code de V1 dans v2/ et partager les assets en lecture seule : isolation maximale, aucun risque pour les anciennes parties. Éviter la bifurcation conditionnelle dans le moteur V1. Contrôler que seul le lien de menu change dans V1. Namespaces de sauvegarde, exports, paramètres et langue indépendants. Garder les portraits historiques communs fixes en attendant les nouvelles illustrations ; cadres 3:4 sans recadrage destructif.
