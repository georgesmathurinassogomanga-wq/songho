# Rapport de Projet : Programmation du Jeu Songho (Songo)

**Auteur** : NYUMEA PEHA DARYL G.  
**Matricule** : 24H2571  
**Université** : Université de Yaoundé 1  
**Niveau** : Licence 2  
**Pays** : Cameroun  

---

## Introduction

Ce rapport présente la formalisation et la programmation du jeu traditionnel **Songho** (aussi orthographié *Songo*), un jeu de semailles de la famille du Mankala / Awalé, dans sa variante camerounaise de type **Ewondo / Bulu**. Le projet est divisé en deux versions distinctes :
1. **Version 1 (Locale)** : Deux joueurs s'affrontent sur le même écran et le même navigateur.
2. **Version 2 (Distante)** : Deux joueurs jouent depuis des navigateurs distants connectés par réseau, communiquant par requêtes asynchrones **AJAX**.

---

## 1. Moteur de Jeu Commun (Core Engine)

Pour garantir la cohérence des règles, éviter les divergences et permettre une maintenance aisée, la logique métier du jeu a été entièrement isolée de l'interface graphique (DOM) et des protocoles de communication. Le moteur est programmé en JavaScript pur (compatible ES6) et s'exécute aussi bien côté client (navigateur) que côté serveur (via Node.js).

### 1.1 Modèle de Données et Invariant
L'état de la partie est représenté par une structure JSON minimale :
- **board** : Contient deux tableaux de 7 entiers (`north` et `south`), représentant les 7 cases de chaque joueur. Au départ, chaque case contient 5 graines (total 70 graines).
- **scores** : Enregistre les graines capturées par chaque camp (`north` et `south`).
- **currentPlayer** : Représente le joueur actif (`"south"` ou `"north"`).
- **status** / **reason** : Gère l'état de la partie (`"playing"` ou `"ended"`) et le motif de fin (`"score_40"`, `"low_board"`, `"solidarity_impossible"`).
- **history** : Enregistre l'ensemble des coups et les détails physiques de chaque semaille.

**Invariant Obligatoire** : 
$$\text{Score Nord} + \text{Score Sud} + \sum \text{Cases Nord} + \sum \text{Cases Sud} = 70$$
Cet invariant est vérifié programmatiquement après chaque coup appliqué.

### 1.2 Cycle de Semaille et Représentation Physique
Pour éviter toute ambiguïté, le moteur utilise des coordonnées physiques internes. Le cycle de distribution s'effectue dans le sens anti-horaire :
`N0 -> N1 -> N2 -> N3 -> N4 -> N5 -> N6 -> S6 -> S5 -> S4 -> S3 -> S2 -> S1 -> S0 -> N0...`
- La case d'attaque de Nord est **N6** ; sa première case adverse est **S6**.
- La case d'attaque de Sud est **S0** ; sa première case adverse est **N0**.

---

## 2. Version 1 : Jeu Local (Même Navigateur)

### 2.1 Fonctionnement du jeu
Dans cette version, les deux joueurs sont assis devant le même écran. Le joueur Sud commence. Le jeu met en évidence les cases jouables du joueur actif. Lorsqu'une case valide est cliquée :
1. Les graines en sont extraites et distribuées une à une dans les cases suivantes.
2. Les captures éventuelles sont calculées, appliquées et ajoutées au score du joueur.
3. Les conditions de fin de partie sont testées.
4. Le tour passe à l'autre joueur.

### 2.2 Principe de Conception
L'architecture de la version locale repose sur la programmation événementielle pure en JavaScript. L'interface graphique écoute les actions de l'utilisateur sur le DOM, appelle les fonctions du moteur partagé, puis anime et redessine le plateau à partir du nouvel état renvoyé. Un système audio Web Audio synthétise les sons de clic sur le bois sans dépendre d'actifs externes.

### 2.3 Algorithmes Majeurs
* **Semaille Normale (`sowNormal`)** : Si le nombre de graines est compris entre $1$ et $13$, elles sont semées une par une dans les cases suivantes du cycle (à l'exclusion de la case source).
* **Grenier (`sowGranary`)** : Si la case contient plus de $13$ graines :
  1. Un tour complet (13 cases) est effectué en y déposant une graine.
  2. Les graines restantes sont semées *uniquement* dans le camp adverse.
  3. Si la dernière graine tombe sur la première case adverse (protégée), elle est capturée seule et n'est pas ajoutée au plateau.
* **Captures normales et en chaîne (`resolveCaptures`)** : 
  1. Si la dernière graine tombe chez l'adversaire (sauf dans sa première case protégée) et que la case finale contient 2, 3 ou 4 graines, ces graines sont capturées.
  2. L'algorithme remonte ensuite le camp adverse vers sa première case. Chaque case consécutive contenant 2, 3 ou 4 graines est également capturée.
  3. Si la capture viderait entièrement le camp adverse (affamer l'adversaire), toute la chaîne de capture est annulée.
* **Solidarité (`getSolidarityMoves`)** : Si le camp adverse est vide avant le coup du joueur actif :
  1. Le joueur doit obligatoirement jouer un coup qui lui donne au moins 7 graines si possible.
  2. Sinon, il doit donner le maximum de graines possible.
  3. Si le seul coup possible est depuis sa case d'attaque avec 1 ou 2 graines (coup interdit en temps normal), ces graines sont directement transférées au score de l'adversaire (don forcé).
  4. Si aucun coup ne peut donner de graines, la partie s'arrête (`solidarity_impossible`).

### 2.4 Organisation du Code
Le code est réparti selon les fichiers recommandés :
- `shared/js/core/constants.js` : Paramètres globaux du Songo.
- `shared/js/core/coordinates.js` : Définition des chemins et utilitaires de positions.
- `shared/js/core/state.js` : Initialisation et contrôle de l'invariant.
- `shared/js/core/sowing.js` : Algorithmes de semailles (normale et grenier).
- `shared/js/core/capture.js` : Calcul des captures et anti-affamement.
- `shared/js/core/legal-moves.js` : Gestion des coups légaux et de la solidarité.
- `shared/js/core/end-game.js` : Calcul des fins de partie.
- `shared/js/core/engine.js` : Point d'entrée principal (`applyMove`).
- `shared/js/core/tests.js` : Suite automatisée des 17 cas de tests.
- `v1_local/js/ui.js` : Gestion des effets visuels (packing des billes par spirale d'or) et Web Audio.
- `v1_local/js/main.js` : Liaison événementielle et contrôleur principal.

---

## 3. Version 2 : Jeu Distant (Sites Distants avec AJAX)

### 3.1 Fonctionnement du jeu
Chaque joueur charge l'application sur son propre navigateur. L'écran d'accueil permet de :
- **Créer un salon** : Génère un code unique à 4 chiffres (ex: `1234`). Le créateur prend automatiquement le rôle **Sud**.
- **Rejoindre un salon** : En saisissant le code à 4 chiffres. Le joueur prend le rôle **Nord** (s'il est libre) ou rejoint en tant que **Spectateur**.
Pour améliorer l'expérience utilisateur, l'affichage du joueur Nord est automatiquement pivoté à 180° pour que son propre camp apparaisse en bas de son écran.

### 3.2 Principe de Conception
Cette version utilise un serveur centralisé programmé en **Python** qui maintient l'état du jeu en mémoire. Les clients (navigateurs) ne communiquent jamais directement entre eux, mais interrogent le serveur à intervalles réguliers (toutes les 1,5 secondes) par des requêtes **AJAX** (via l'API standard `fetch`).

### 3.3 Algorithme Réseau (AJAX Polling & Synchronisation)
1. **Création / Connexion** : Un joueur envoie une requête `POST /api/create` ou `/api/join`. Le serveur lui renvoie un `playerToken` unique (UUID) et son rôle.
2. **Polling de l'État** : Le client appelle `GET /api/state` en boucle. Il compare le `moveNumber` du serveur avec son `moveNumber` local.
3. **Animation Distante** : Si le `moveNumber` du serveur est supérieur, cela signifie qu'un coup a été joué. Si le coup a été joué par l'adversaire, le client récupère les détails du coup dans l'historique et déclenche l'animation pas-à-pas de semaille sur son écran local avant de mettre à jour son état de jeu. Cela garantit un rendu visuel fluide et synchrone.
4. **Validation et Résolution du Coup** : Quand un joueur clique sur sa case, le client envoie `POST /api/move`. Le serveur Python reçoit la requête, résout le joueur via son token, et utilise un subprocess **Node.js** pour évaluer la fonction JavaScript `applyMove` de notre moteur de jeu partagé. Cela garantit une conformité de 100% avec les règles de la Version 1 sans avoir à dupliquer le code en Python.

### 3.4 Organisation du Code
- `v2_remote/server.py` : Serveur web multithread en Python standard. Gère les routes statiques et l'API JSON.
- `v2_remote/node_wrapper.js` : Passerelle JS pour exécuter `applyMove` sous Node.js à la demande du serveur Python.
- `v2_remote/public/js/core/...` : Copie conforme du moteur de jeu partagé.
- `v2_remote/public/js/api.js` : Encapsulation des requêtes HTTP asynchrones (AJAX).
- `v2_remote/public/js/ui.js` : Affichage graphique réseau (avec rotation automatique).
- `v2_remote/public/js/main.js` : Logique de boucle de polling et gestion des tours en réseau.

---

## Conclusion

Ce projet implémente rigoureusement le jeu de Songho traditionnel en respectant l'ensemble des contraintes académiques :
- Le moteur de jeu est totalement découplé des entrées-sorties graphiques et réseau, ce qui a permis de le réutiliser à 100% sur les versions locales, réseau client, et réseau serveur.
- La Version 1 offre une expérience de jeu fluide sur le même écran avec des animations de distribution et des bruitages synthétisés.
- La Version 2 résout le jeu distant de manière robuste par AJAX Polling, avec synchronisation complète des animations et gestion de salons d'attente par code d'invitation.
- Les 17 tests obligatoires du cahier des charges s'exécutent avec succès, garantissant une conformité mathématique aux règles du jeu.
