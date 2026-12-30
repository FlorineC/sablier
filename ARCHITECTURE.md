# Architecture de Sablier

Sablier est écrit en **TypeScript**, sans framework d'interface. Le code est rangé en couches qui ne
dépendent que des couches en dessous :

```
src/
  domain/          la logique métier, pure : aucune dépendance au navigateur, au réseau ni à l'horloge
  application/     ce qui orchestre le domaine : le magasin (Store) et la synchronisation (SyncEngine)
  infrastructure/  ce qui parle au monde extérieur : localStorage, Firestore, Android, sons
  ui/              l'interface (DOM) : vues, fenêtres, clavier, battement du minuteur
  main.ts          le démarrage : assemble tout ce qui précède
connector/src/     le connecteur MCP pour Claude (Cloudflare Worker) — il réutilise src/domain et src/application
tests/             tests unitaires (domaine, synchro) et de bout en bout (tests/e2e)
docs/              ce que GitHub Pages publie : index.html, app.css, et app.js CONSTRUIT depuis src/
```

`docs/app.js` et `docs/tests.js` sont **générés** (`npm run build`) : on ne les modifie jamais à la main.

## Le domaine (`src/domain`)

Toutes les fonctions sont **pures** : elles reçoivent l'état et l'instant `now`, et renvoient un **nouvel
état** (l'ancien n'est jamais modifié ; si rien ne change, elles renvoient l'état d'origine). Pour écrire
une modification simplement, elles passent par `produce(state, draft => …)` (copie puis modification).

| Fichier | Contenu |
|---|---|
| `types.ts` | Le modèle : `AppState` → `TaskList[]` → `Task`, `active` (minuteur), `done`, `trash`, `later`, `routines`, `settings`. Constantes. |
| `state.ts` | État neuf, accès aux listes et aux tâches (`getList`, `locateTask`). |
| `running.ts` | Le minuteur en lecture : temps passé (`elapsedSec`), temps restant sans contrainte. |
| `timer.ts` | Le minuteur en écriture : démarrer, pause, terminer, passer, régler le temps, budgets figés. |
| `schedule.ts` | **Le planning** : quand chaque tâche commence et finit, sous les heures limites (voir plus bas). |
| `milestones.ts` | Les « fins voulues » (jalons), attachées à une place dans la file. |
| `tasks.ts`, `lists.ts`, `routines.ts` | Ajouter, modifier, réordonner, déplacer ; listes ; routines. |
| `agenda.ts` | Le planning en grosse maille (onglet Planning) : blocs par jour, écrits par Claude, sans lien avec le minuteur. |
| `history.ts` | Terminées, journal des suppressions (lu par le planificateur), réponses du connecteur. |
| `alerts.ts` | Fin du temps, passage automatique, avertissement, alarmes Android, titre de l'onglet. |
| `sync.ts` | Versions (`updatedAtMs`, `history`) et **fusion à trois voies** de deux états. |
| `normalize.ts` | Lecture tolérante de n'importe quelle version enregistrée (migrations). |
| `time.ts`, `emoji.ts`, `palette.ts`, `settings.ts`, `util.ts` | Durées et heures, emojis automatiques, couleurs, réglages, outils. |

### Le temps d'une tâche

- Une tâche a une **durée prévue** (`minutes`) et un **temps passé** (`spentSec`, à la milliseconde près, + la
  course en cours depuis `active.startedAtMs`). Sans contrainte, le temps restant = prévu − passé. À la pause,
  la course est versée entière : mettre en pause ou reprendre ne fait bouger aucun temps ni aucune heure.
- Le temps affiché est arrondi au-dessus, comme un minuteur (`shownSec`). Le planning calcule à la
  milliseconde près : les heures de fin estimées ne tremblent pas d'une seconde à l'autre.

### Le planning avec heures limites (`schedule.ts`)

Deux contraintes raccourcissent des tâches (les durées prévues, elles, ne changent jamais) : une **fin
voulue** (jalon) et une **heure prévue** sur une tâche (rendez-vous). Chaque contrainte ferme un **tronçon**.
Si un tronçon n'a pas assez de temps :

1. la **tâche en cours** reçoit sa part au prorata d'un budget `K` qui ne bouge pas pendant qu'elle tourne
   (le temps disponible baisse exactement autant que son temps passé augmente) : elle décompte donc à
   vitesse normale, et continue en dépassement au-delà ;
2. les **tâches suivantes** se partagent ce qui reste (et absorbent un dépassement de la tâche en cours) ;
3. si l'échéance ne peut plus être tenue, le tronçon est **en retard** et ses tâches gardent leur durée prévue.

**En pause**, `K` baisse d'une seconde par seconde (l'échéance approche, rien n'avance) : toutes les tâches du
tronçon, celle en pause comprise, perdent du temps au prorata de leur durée prévue. Après l'heure limite, la
tâche en pause continue de perdre du temps (dépassement) ; quand même le temps déjà passé ne tient plus avant
l'échéance (`K` ≤ 0), le tronçon passe en retard et les durées prévues reviennent.

Une tâche peut avoir un **budget figé** (`lockedBudgetSec`) : elle garde ce temps, les autres se partagent
le reste. C'est le cas quand on règle son temps à la main (−5/+5, saisie) sous une heure limite.

## L'application (`src/application`)

- **`store.ts`** — le magasin : l'état de l'appareil et le point d'entrée **unique** de toute modification
  (`commit`). Chaque modification passe par `finalizeChange` (partagée avec le connecteur) : heures prévues
  ancrées au jour de la liste, nouvelle **version datée** (strictement après celle
  dont elle part, même si l'horloge de l'appareil retarde).
- **`sync-engine.ts`** — la synchronisation. Le serveur fait foi ; l'appareil garde la dernière version
  connue du serveur (la **base**). Une version reçue remplace l'état local s'il n'a rien à envoyer, sinon
  les deux sont **fusionnés** (base, local, serveur). Chaque envoi est une **transaction** qui relit le
  serveur. Garde-fous : délai d'envoi, écoute rétablie, versions en retard ignorées, envois sans réponse
  reconnus comme les nôtres (même après une relance de l'appli : leur contenu est enregistré ; un envoi qui
  n'a jamais atteint le serveur est oublié, un envoi abandonné ne peut plus écrire). La liste ouverte est
  la même partout (celle choisie en dernier). Le moteur ne connaît ni le DOM ni
  Firebase : il reçoit ses dépendances, ce qui permet de le tester avec des appareils simulés.

## L'interface (`src/ui`)

`ui/app.ts` contient l'état d'affichage (vue ouverte, routine en cours d'édition) et les deux gestes de
base : `commit` (avec « Annuler », bandeau, célébration) et `render`. Les vues s'y **enregistrent** :
`onRender` (réafficher après un changement) et `onLiveUpdate` (minuteurs et heures, 4 fois par seconde).

| Dossier / fichier | Contenu |
|---|---|
| `views/` | Une vue par partie de l'écran : barre des listes, récapitulatif, carte « Maintenant », file, glisser-déposer, Plus tard / Terminées, routines, éditeur de routine, réglages, vue maximisée, mise en page. |
| `sheets/` | Les fenêtres, des `<dialog>` modaux : ouverture et fermeture (`sheets.ts`), fiche d'une tâche, sélecteur d'emoji, fin voulue, lancement d'une routine, raccourcis et données. |
| `actions.ts` | Les gestes partagés (démarrer, terminer, régler le temps…). |
| `live.ts` | Le battement : signaux de fin et d'avertissement, passage automatique. |
| `account.ts` | Où vivent les données : Claude, Firebase (compte), ou l'appareil seul. |

## Le connecteur (`connector/src`)

Un Worker Cloudflare : connexion OAuth (compte Firebase), puis un serveur MCP. `tools.ts` (demandes
ponctuelles) et `days.ts` (planification des journées) utilisent **la même logique** que l'appli
(`src/domain`) et la même règle d'écriture (`finalizeChange`). `index.js` reste le point d'entrée nommé dans
`wrangler.jsonc` ; le code est dans `worker.ts`.

## Construire et tester

```
npm run build            # src → docs/app.js (et docs/tests.js)
npm test                 # vérification des types + tests unitaires (domaine, minuteur, synchro)
npm run test:e2e         # l'appli dans un vrai navigateur (Playwright + axe pour l'accessibilité)
npm run test:connector   # le connecteur (ses types, avec ses propres dépendances, puis ses tests)
```

Les tests sont rattachés aux **spécifications** (`tests/specs.ts`) ; `docs/tests.html` les affiche et
relance les tests unitaires dans le navigateur. Deux suites vérifient des propriétés sur des milliers de
situations tirées au hasard (reproductibles par leur graine) :

- `tests/domain/timer-invariants.test.ts` — pause et reprise ne font rien bouger, décompte régulier,
  heures de fin stables, tronçons qui finissent à l'heure, passage automatique exact ;
- `tests/application/sync-fuzz.test.ts` — plusieurs appareils simulés (réseau coupé, réponses perdues,
  appli relancée, horloges décalées) : ils finissent identiques, rien ne revient, rien ne se perd.
