# BELIMON 2.0

Prototype de la refonte du moteur, isolé de BELIMON V1. Ouvrir `index.html` à la racine (bouton BELIMON 2.0) ou `v2/index.html`. Les sauvegardes, préférences et fichiers d'export des deux versions sont indépendants. Les trois personnages de départ sont Anaïs (Assassin), Bethy (Guerrière) et Fanny (Mage). Célia, Daniela et Émeline restent disponibles à la capture, ainsi que les autres personnages. Les identifiants existants de compétence et de sauvegarde sont inchangés ; les 26 personnages sont capturables dès l’étage 1, dont trois choix initiaux. La troisième série comprend Mei, Na-eun, Olivia, Paloma, Quintina et Rina, avec leurs six compétences individuelles. Sabrina (Tank) partage Plat brûlant avec Quintina ; Tamara (Mage) utilise Météore Burger : Force ×1,7 et intoxication −5 % des PV max par tour, 3 tours suivants, relançable sans cumul et dissipable par Détox ou Restauration. Ursula (Sorcière) utilise Coupe-faim : Force ×1,5, retrait immédiat des bonus temporaires et blocage pendant les trois tours suivants, y compris bonus de PV manquants ; relançable sans cumul, bloqué ou dissipé par Détox. Les bonus permanents et les soins instantanés ne sont pas affectés. Valentina (Sorcière) utilise Festin maudit : Force ×1,5, Constitution −40 % pour les deux combattantes pendant les trois tours suivants, même en cas d’esquive ; chaque malus suit sa propriétaire, se dissipe séparément et se renouvelle sans cumul.

## Progression
- Niveau 1–100 : seuil du niveau suivant arrondi au multiple de 5 XP le plus proche, `niveau × (20 + 80 × (niveau − 1) / 19)` du niveau 1 à 19 (20, 50, 85… XP), puis `niveau × 100` XP dès le niveau 20 (2 000 XP). Coefficient de statistiques et de PV `(niveau + 2)/5`. Six archétypes centralisés dans `js/evolution.js`, avec identité et spécialité propres à chaque personnage. Aucun bonus morphologique.
- Steak = 5 XP, gigot = 25 XP ; aliments excédentaires non consommés après la montée d'un niveau, excédent d'XP reporté. Une montée de niveau restaure 100 % des PV d’une waifu consciente ; une waifu KO reste KO et doit passer par l’hôpital. Son énergie est inchangée. Une ancienne sauvegarde garde son niveau, ses XP, PV et statistiques au chargement, même si ses XP dépassent le nouveau seuil. Les niveaux déjà acquis grâce à ce surplus peuvent être validés un par un hors combat, gratuitement, même sans nourriture.
- Niveaux adverses tirés uniformément par tranches : étage 1 niveau 1 garanti, étages 2–9 niveaux 1–3, étages 10–19 niveaux 4–6, puis +3 niveaux tous les dix étages jusqu’au plafond de niveau 100. Butin inchangé de 2 steaks par niveau adverse. Les rencontres déjà sauvegardées gardent leur niveau et leurs PV ; le bonus de difficulté historique reste inchangé (+10 aux stats des PNJ tous les 20 étages dès 120, non transféré à la capture).
- Critique `floor(RAP/2)` plafonné à 40 %, esquive plafonnée à 30 %. Règles des douze compétences historiques conservées.
- Axes d'équilibrage futurs possibles : proportions de précision comparative des attaques lourdes, coûts de boutique/raccourci et durées de soin avec les statistiques de haut niveau. Ces mécaniques historiques n'ont pas été réécrites.

## Coffres
- Un coffre non piégé contient un seul type de butin : 60 % de chances de recevoir 2 à 4 steaks ; sinon, un tirage rare à parts égales donne 1 à 2 gigots (20 % au total) ou 1 à 2 petites potions (20 % au total). La Renaissance multiplie uniquement la nourriture.
- Indépendamment du butin principal, 25 % de chances d’obtenir un bonus permanent (+1 niveau de bonus). Les pièges restent inchangés. Le butin est crédité et sauvegardé à l’ouverture ; la roulette n'effectue aucun nouveau tirage.

## Relais volontaire
- Au combat manuel, « Changer de waifu » rappelle la titulaire vivante et fait entrer une remplaçante avant l'action adverse. Le relais ne consomme ni tour ni énergie ; la nouvelle combattante peut choisir immédiatement l'unique action du tour. Les changements sont illimités dans le même tour, sans redémarrage du chrono de 15 secondes ni de la décision adverse. Le chrono et les effets continuent pendant le choix ; à l'échéance, le sélecteur se ferme et l'action est sautée.
- Trois combattantes distinctes maximum par duel. Une combattante déjà engagée, non KO et disponible, peut revenir même lorsque le quota est atteint. Après un KO, le relais obligatoire ne consomme aucun tour supplémentaire.
- PV, EN, bonus et malus restent propres à chaque combattante. Les durées en tours et les effets par seconde (Digestion lente, Indigestion, Restauration) continuent pour les combattantes en réserve pendant le combat actif. Pause et rechargement n'écoulent pas de temps hors écran ; les pièges de tour et les effets de l'adversaire sont inchangés.
- Les effets de Voracité restent liés à leurs propriétaires lors d'un relais ; une dissipation retire le transfert correspondant. AUTO conserve son comportement sans relais volontaire.

## Vente des waifus
- Dans Waifus, « Sélectionner » permet de cocher plusieurs cartes et de voir leur prix total en steaks ; la vente individuelle est disponible dans la fiche. Une confirmation est obligatoire.
- Prix fixe : 5 steaks par niveau, sans multiplicateur de Renaissance. Une waifu vendue est définitivement retirée ; ses éventuels soins en cours sont annulés. Les bonus et potions restent intacts.
- La dernière waifu ne peut pas être vendue, aucune vente pendant le combat et un personnage fraîchement capturé doit attendre la fin de son événement. En cas de vente de la combattante active, la meilleure disponible restante est sélectionnée.

## Bonus dépendant des PV
- Plat brûlant (Quintina) affiche le double du pourcentage de PV manquants, plafonné à +100 % (Force ×1 à ×2). Faim de loup (Paloma) affiche le pourcentage de PV manquants en supplément de sa Force ×1,3 (maximum théorique ×2,6).
- Le bonus affiché sous la combattante et dans les effets est recalculé avec la formule du moteur ; il concerne uniquement la compétence spéciale, pas les attaques ordinaires. Le compte rendu conserve le bonus réellement utilisé au moment de l’attaque.

## Comptes rendus des tours
- Sur téléphone et petit écran, deux panneaux sous les commandes affichent séparément les actions réelles de la joueuse et de l’adversaire au dernier tour résolu.
- Sur ordinateur, le journal de droite regroupe les trois derniers tours (le plus récent en haut), chacun avec les deux panneaux. Attaque, défense, soin, malus, esquive, capture et relais sont décrits à partir des résultats du moteur ; aucun recalcul de combat.
- Le rapport est sauvegardé avec le tour. Les anciens messages restent utilisables. Le dernier tour d’une défaite reste visible dans la fenêtre de résultat.

## Actualisations en ligne
- Chaque publication GitHub Pages génère automatiquement des versions selon le contenu des scripts, styles, portraits et sons. Les ressources inchangées restent en cache.
- À l’ouverture en ligne, le jeu vérifie la version disponible pendant deux secondes au maximum. Si la page est ancienne, il recharge la nouvelle version une seule fois ; il conserve les paramètres de langue et les sauvegardes. Aucun rechargement forcé en cours de partie.
- Le mode local reste utilisable sans serveur ; la version 1 est inchangée.

## Tests
Depuis la racine :
- `node --test tests/v2/{balance,cast,progression,burps,serie3,relay}.test.cjs` : profils, portraits, rencontre dès le niveau 1, six nouveaux sorts, interactions et sauvegardes.
- `node tests/v2/progression.test.cjs` : XP, six profils, plafonds, inventaire et butin.
- `CHROMIUM_PATH=/path/to/chromium node --test tests/v2/browser.test.cjs` : navigateur réel avec Playwright, test mobile et bureau, montée de niveau, langue, isolation de parties, victoire, butin et capture après l'étage 100.
- Les tests existants de BELIMON V1 restent sous `tests/tests/` ; le moteur et les assets de V1 ne sont pas modifiés.

### Revente de potions
- Deux onglets exclusifs « Acheter » et « Vendre » dans la boutique ; le portefeuille reste visible et l’onglet actif reste ouvert après la transaction. L’achat est affiché à l’ouverture de la boutique.
- À la boutique de l'étage 1, hors combat, chaque potion affiche son stock et son prix de revente fixe en steaks. Prix d'achat en steaks × 80 %, arrondi à l'entier le plus proche : petite 7, grande 12, suprême 17. Sélectionner la quantité, puis confirmer le total ; aucun gigot crédité et aucun multiplicateur de Renaissance.

### Durées des effets
- Indigestion et Digestion lente : 3 tours, lancement compris, sans cumul. Vapeur furtive protège exclusivement le tour de lancement, puis reste indisponible pendant les deux tours suivants.
- Couvercle, Détox et Clone de brume : 5 tours, lancement compris (le clone peut être détruit avant). Restauration conserve ses 3 tours de soin. Les marques et malus de fin de combat (Seconde portion et Brochette) sont inchangés.

Wendy (Sorcière) utilise Shot de tequila (Force ×1,3, 5 EN) : après la frappe, inversion partagée des dégâts et soins à 100 % pendant les trois tours suivants. L’état reste lié aux deux combattantes actives, y compris au relais, et se renouvelle sans cumul ; Détox, Coupe-faim et Restauration peuvent le dissiper pour les deux. L’épuisement n’est pas un sort et reste inchangé.
