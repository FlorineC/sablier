# ⏳ Sablier — web + Android synchronisés, 100 % gratuit

Ce dossier contient tout le nécessaire :

| Élément | Où | Rôle |
|---|---|---|
| Appli web (PWA) | `docs/` | Ce que tu utilises dans Claude, en version autonome, installable et utilisable hors ligne |
| Synchronisation | Firebase (offre **Spark**, gratuite, sans carte bancaire) | Un compte = tes listes, minuteurs, routines et réglages sur tous tes appareils |
| Appli Android | `android/` (Capacitor) | La même appli, plus des **alarmes qui sonnent téléphone verrouillé** |
| Connecteur Claude | `connector/` (Cloudflare Workers) | Claude lit et modifie tes listes depuis n'importe où (téléphone, web, Cowork), ordinateur éteint |
| Tests | `docs/test/`, `connector/test/` | Tests unitaires et de bout en bout (chaque spécification est couverte) |

Il faut compter environ 30 minutes la première fois. Les étapes 1 à 3 suffisent pour avoir le web et le téléphone synchronisés (en appli installée depuis le navigateur). L'étape 4 ajoute la vraie appli Android avec alarmes.

---

## 1. Créer le projet Firebase (≈ 10 min)

1. Va sur <https://console.firebase.google.com> → **Créer un projet** → nom : `sablier` → tu peux désactiver Google Analytics.
2. **Authentification** : menu *Créer → Authentication → Commencer*, onglet *Mode de connexion* → **Adresse e-mail/Mot de passe** → *Activer* → *Enregistrer*.
3. **Base de données** : *Créer → Firestore Database → Créer une base de données* → emplacement en Europe (ex. `eur3` ou `europe-west9` Paris) → *mode production*.
4. **Règles de sécurité** : dans Firestore, onglet *Règles*, remplace tout par le contenu du fichier `firestore.rules` de ce dossier → *Publier*.
   Chaque compte ne peut lire et écrire que son propre document.
5. **Déclarer l'appli web** : ⚙️ *Paramètres du projet* → *Vos applications* → icône **`</>`** (Web) → nom `Sablier` → *Enregistrer* (ne coche pas Firebase Hosting).
   Firebase affiche un bloc `const firebaseConfig = { ... }`. Garde cette page ouverte.
6. **Donner cette configuration à Sablier**, au choix :
   - **A. Sans toucher au code (recommandé)** : dans l'appli (web ou Android), va dans *Réglages → Compte & synchronisation → Configurer Firebase*, colle tout le bloc copié depuis la console, puis *Enregistrer et se connecter*. Fais-le une fois sur chaque appareil.
   - **B. Dans le fichier** `docs/firebase-config.js`, pour que tous les appareils l'aient d'office : remplace `export default null;` par `export default { apiKey: "…", authDomain: "…", projectId: "…", appId: "…" };`.
     ⚠️ Ne colle pas les lignes `import …` ni `initializeApp(…)` de la console : seulement l'objet.
     ⚠️ Avec cette option, GitHub t'enverra une alerte « secret détecté » (voir la section 5). Avec l'option A, la clé n'est jamais dans le dépôt.

## 2. Mettre la version web en ligne (GitHub Pages, ≈ 5 min)

1. Crée un dépôt **public** sur GitHub (ex. `sablier`). GitHub Pages est gratuit pour les dépôts publics. Seul le code y est publié, jamais tes données.
2. Depuis ce dossier :

   ```bash
   git init && git add . && git commit -m "Sablier"
   git branch -M main
   git remote add origin https://github.com/<ton-pseudo>/sablier.git
   git push -u origin main
   ```

3. Sur GitHub : *Settings → Pages* → *Source : Deploy from a branch* → branche `main`, dossier **`/docs`** → *Save*.
   Au bout d'une minute environ, l'appli est en ligne sur `https://<ton-pseudo>.github.io/sablier/`.
4. Dans Firebase : *Authentication → Paramètres → Domaines autorisés* → ajoute `<ton-pseudo>.github.io`.
5. Ouvre l'adresse. Si tu as choisi l'option A, va dans *Réglages → Compte & synchronisation → Configurer Firebase* et colle la configuration. La fenêtre de connexion apparaît alors : clique sur **Créer un compte** (e-mail + mot de passe), et c'est synchronisé.
   Pour la rouvrir plus tard, touche l'indicateur en haut à droite (« local ») ou va dans *Réglages → Se connecter*.
   Sur ordinateur, tu peux l'installer comme une appli : icône d'installation dans la barre d'adresse de Chrome ou Edge.

## 3. Récupérer tes données depuis Claude

1. Dans l'artifact Sablier sur Claude : *Réglages → Sauvegarde → Exporter* → **Copier**.
2. Dans ta nouvelle appli (connectée à ton compte) : *Réglages → Sauvegarde → Importer* → colle → **Importer ces données** → confirme.

## 4. L'appli Android (APK, ≈ 15 min la première fois)

Pourquoi une vraie appli plutôt que la version web installée ? Parce qu'elle **programme une alarme système à l'heure de fin** de chaque tâche en cours. Cette alarme sonne même écran verrouillé ou appli fermée. Si le passage automatique est activé, toutes les fins de tâches suivantes sont aussi programmées.

Prérequis : [Node.js 22+](https://nodejs.org) et [Android Studio](https://developer.android.com/studio) (gratuit).

```bash
npm install                 # installe Capacitor
npx cap sync android        # copie docs/ (avec ta config Firebase) dans le projet Android
npx cap open android        # ouvre Android Studio
```

Dans Android Studio :

- **Pour installer directement sur ton téléphone** : active le *mode développeur* et le *débogage USB* sur le téléphone, branche-le, puis clique sur ▶ *Run*.
- **Ou pour fabriquer un fichier APK** : *Build → Build App Bundle(s) / APK(s) → Build APK(s)* → *locate*. Le fichier est `android/app/build/outputs/apk/debug/app-debug.apk`. Envoie-le sur ton téléphone (câble, Drive…), ouvre-le et autorise « installer des applis inconnues » pour cette source.

Au premier lancement :

1. **Autorise les notifications**.
2. Dans *Réglages → Batterie* de Sablier, touche **Ne pas restreindre Sablier** (ou *Paramètres Android → Applications → Sablier → Batterie → Sans restriction*). Sans ça, certains téléphones (Samsung, Xiaomi…) retardent les alarmes et coupent la synchro en veille.

**Notification « minuteur en cours »** : tant qu'un minuteur tourne, une notification permanente (sans son) affiche la tâche et le décompte, avec *Pause* et *Terminer*. Elle garde l'appli active : si tu termines, mets en pause ou supprimes une tâche sur le PC, le téléphone se met à jour et annule son alarme. Elle disparaît quand plus rien ne tourne, et se désactive dans *Réglages*. Si tu balaies l'appli hors des applis récentes, elle disparaît aussi (la synchro s'arrête, les alarmes déjà programmées restent).

**Gradle / Java** : le projet se compile avec **Java 21**. Dans Android Studio, *Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK* : choisis **jbr-21** (pas Java 25, ni `GRADLE_LOCAL_JAVA_HOME`).

Après chaque modification du dossier `docs/`, relance `npx cap sync android` puis reconstruis l'APK.

> Pas de Play Store : la publication y est payante. Installer l'APK directement est gratuit et suffit pour un usage personnel.

## 5. Sécurité : la configuration Firebase peut-elle être publique ?

Oui. La configuration web de Firebase (`apiKey`, `projectId`…) n'est **pas un mot de passe** : elle sert seulement à désigner ton projet, et elle est de toute façon visible dans le code de n'importe quelle appli web Firebase. Ce qui protège tes données, ce sont **les règles Firestore** (étape 1.4) : chaque compte ne voit que son propre document.

### GitHub m'a envoyé une alerte « secret » : que faire ?

GitHub repère automatiquement tout ce qui ressemble à une clé Google (`AIza…`). Pour une clé **web Firebase**, c'est une fausse alerte : Firebase indique lui-même que ces clés ne sont pas secrètes. Il n'y a pas d'urgence, mais fais ceci :

1. **Restreins la clé** à tes adresses (voir « Limiter la clé à tes adresses » ci-dessous). C'est la vraie protection contre l'usage de ta clé par d'autres sites.
2. **Retire la clé du dépôt** : remets `export default null;` dans `docs/firebase-config.js`, commit, push. Utilise ensuite l'option A (coller la configuration dans l'appli, une fois par appareil).
3. **Ferme l'alerte** sur GitHub : onglet *Security → Secret scanning* → l'alerte → *Close as* → **False positive**, ou *Won't fix* avec le commentaire « clé web Firebase publique par conception, restreinte aux domaines autorisés ».

La clé reste visible dans l'historique Git, mais une fois restreinte, ça n'a pas d'importance. Si tu préfères repartir de zéro, crée une nouvelle clé restreinte dans Google Cloud, colle-la dans l'appli et supprime l'ancienne.

### Pour aller plus loin (facultatif, gratuit)

- **Réserver l'appli à toi** : dans `firestore.rules`, active l'option commentée avec ton e-mail, puis republie les règles. Un inconnu pourrait encore créer un compte, mais il ne pourrait rien enregistrer.
- **Limiter la clé à tes adresses** : Google Cloud Console → *API et services → Identifiants* → ta clé « Browser key » → *Restrictions relatives aux applications : Sites Web* → ajoute `https://<ton-pseudo>.github.io/*`, `https://localhost/*` (l'adresse interne de l'appli Android) et `https://<ton-projet>.firebaseapp.com/*`. Après un changement, l'effet peut prendre quelques minutes ; si la connexion échoue ensuite avec « requests-from-referer-blocked », c'est qu'une adresse manque.
- **Bloquer les nouvelles inscriptions** une fois ton compte créé : *Authentication → Paramètres → Actions de l'utilisateur*, si l'option est proposée dans ton projet.

## 6. Coût : 0 €

- **Firebase Spark** : gratuit, sans carte bancaire. Les quotas sont très larges pour un usage perso : environ 50 000 lectures et 20 000 écritures par jour, 1 Go de stockage. Une journée chargée de Sablier représente quelques centaines d'écritures.
- **GitHub Pages** : gratuit pour un dépôt public.
- **Capacitor, Android Studio** : gratuits.
- **Cloudflare Workers** (connecteur Claude, facultatif) : offre gratuite, 100 000 requêtes par jour, sans carte bancaire.

## 6 bis. Connecteur Claude : Claude lit et modifie tes listes (≈ 15 min, gratuit)

Le dossier `connector/` est un petit serveur **MCP** hébergé gratuitement sur **Cloudflare Workers** (100 000 requêtes/jour, sans carte bancaire). Une fois ajouté comme connecteur dans Claude, Claude peut voir tes listes, ajouter, insérer, réordonner, terminer ou supprimer des tâches, poser une heure de fin voulue, démarrer ou mettre en pause un minuteur, gérer tes routines et lire ton historique — depuis l'appli Claude sur ton téléphone, claude.ai ou Cowork, **sans que ton ordinateur soit allumé**. Les changements apparaissent dans Sablier en une seconde (la notification « minuteur en cours » et les alarmes du téléphone suivent).

Il utilise la même logique que l'appli (`docs/core.js`) et écrit dans ton document Firestore **avec ton propre jeton** : tes règles Firestore s'appliquent, il ne peut toucher qu'à tes données. Chaque écriture est une transaction : elle ne peut pas écraser une modification faite au même moment sur ton téléphone.

Prérequis : [Node.js 22+](https://nodejs.org), un compte [Cloudflare](https://dash.cloudflare.com/sign-up) (gratuit), et un abonnement Claude qui propose les **connecteurs personnalisés** (vérifie que *Paramètres → Connecteurs → Ajouter un connecteur personnalisé* existe chez toi).

1. **Installer et se connecter à Cloudflare**

   ```bash
   cd connector
   npm install
   npx wrangler login              # ouvre le navigateur pour autoriser wrangler
   npx wrangler kv namespace create OAUTH_KV
   ```

   La dernière commande affiche un `id` : colle-le dans `connector/wrangler.jsonc` à la place de `REMPLACE_PAR_L_ID_DU_KV`.

2. **Renseigner Firebase** dans `connector/wrangler.jsonc` : `FIREBASE_API_KEY` et `FIREBASE_PROJECT_ID`, les mêmes valeurs que `apiKey` et `projectId` de ta configuration Firebase (elles sont publiques).
   - Si tu as limité ta clé d'API à des **sites web** (référents HTTP, étape 5), mets dans `SABLIER_REFERER` l'adresse de ton site GitHub Pages (ex. `"https://ton-pseudo.github.io/"`) : elle doit faire partie des référents autorisés.
   - Si tu l'as limitée à des **API**, autorise aussi *Identity Toolkit API*, *Token Service API* et *Cloud Firestore API*.

3. **Déployer**

   ```bash
   npx wrangler deploy
   ```

   L'adresse affichée ressemble à `https://sablier-connecteur.ton-compte.workers.dev`. Ouvre-la dans un navigateur : tu dois voir « Connecteur Sablier ».

4. **Ajouter le connecteur dans Claude** : *Paramètres → Connecteurs → Ajouter un connecteur personnalisé*.
   - Nom : `Sablier`
   - URL : l'adresse du Worker **suivie de `/mcp`** (ex. `https://sablier-connecteur.ton-compte.workers.dev/mcp`)
   - *Se connecter* ouvre la page du connecteur : saisis l'e-mail et le mot de passe de ton compte Sablier, puis *Autoriser*.

**Outils pour la planification quotidienne** (spécification « Sablier MCP ») : `list_routines`, `get_routine`, `get_day`, `write_day` (`replace` la nuit, `replace_pending` pour replanifier sans toucher à ce qui est fait), `add_tasks` et `get_history`. Une journée est une liste datée (« Sam. 5 déc. ») ; ses tâches peuvent porter des notes (lien, mot de passe…), une heure prévue et leur source (routine, ClickUp, CinéPride…). Les tâches supprimées ou mises « Plus tard » sont gardées 90 jours dans un journal pour que Claude sache quoi reporter. La journée du jour devient la liste ouverte dans l'appli ; les journées passées vides disparaissent toutes seules.

C'est fait. Dans une conversation, vérifie que Sablier est activé dans le menu des outils, puis demande par exemple : « Qu'est-ce qu'il me reste sur Boulot ? », « Ajoute "Appeler la banque 15 min" après Emails », « Je dois partir à 18 h : pose une heure de fin et dis-moi si ça tient », « Lance ma routine du matin pour finir à 9 h ».

**Sécurité**
- Ton mot de passe ne sert qu'à la connexion à Firebase et n'est pas conservé. Le connecteur garde un jeton Firebase, **chiffré** dans le stockage KV, déchiffrable seulement avec le jeton d'accès de Claude.
- L'accès expire après 90 jours sans utilisation. Pour le couper tout de suite : retire le connecteur dans Claude, ou change ton mot de passe Sablier (les jetons Firebase deviennent invalides).

**Mettre à jour** : après une nouvelle version de Sablier (le connecteur utilise `docs/core.js`), relance `npx wrangler deploy` depuis `connector/`.

**Tests** : `npm test` (outils, Firestore, MCP) et `node test/e2e.mjs` (le vrai Worker dans `wrangler dev`, avec Firebase simulé : découverte OAuth, inscription du client, connexion, jetons, appels d'outils).

## 7. Lancer les tests

```bash
npm test                                   # tests unitaires (logique métier)
npx playwright install chromium            # une seule fois
npm run test:e2e                           # tests de bout en bout dans un vrai navigateur
```

La liste des spécifications et leur statut est aussi visible dans l'appli : *Réglages → Spécifications & résultats des tests*.

## 8. Comment ça marche (pour modifier le code)

- `docs/core.js` : toute la logique métier (pure, testée). Les minuteurs sont calculés à partir d'horodatages. Synchro : le serveur fait foi ; chaque appareil garde la dernière version du serveur qu'il connaît, relit le serveur avant chaque envoi (transaction) et, si les deux côtés ont changé, fusionne liste par liste (`mergeStates`) au lieu d'écraser. Un appareil qui sort de veille relit le serveur avant de signaler ou d'écrire.
- `docs/app.js` : l'interface. La synchronisation choisit automatiquement :
  - la base de l'artifact quand l'appli tourne dans Claude ;
  - Firestore (`users/{uid}`) quand `firebase-config.js` est rempli ;
  - le stockage local sinon.
- `docs/notify.js` : les alarmes Android (plugin `@capacitor/local-notifications`, permission `USE_EXACT_ALARM`).
- `docs/sw.js` + `manifest.webmanifest` : l'installation et le hors-ligne de la version web.
- `docs/vendor/firebase.js` : le SDK Firebase 13 regroupé localement (pas de CDN), pour que tout fonctionne hors ligne et dans l'appli Android.
- `docs/app.css` : les styles. Réglages → Apparence → Style choisit entre Moderne, Rétro (le thème de base de Retroma : papier, cadres en creux, boutons biseautés) et Néobrutaliste ; Couleur (16 teintes de Retroma) et Harmonie (8 harmonies de Retroma) donnent la palette, calculée en OKLCH par `palette()` dans `core.js` et vérifiée AA. Chaque style ne redéfinit que des variables et l'habillage des boutons/cartes/champs, en fin de fichier (`:root[data-style=…]`).

## Dépannage

- **Je ne vois pas où créer mon compte** : va dans *Réglages → Compte & synchronisation*. Si c'est écrit « non configurée » ou « configuration invalide », colle la configuration avec *Configurer Firebase*. La cause la plus fréquente est un `firebase-config.js` qui contient aussi les lignes `import` de la console.
- **« Connexion impossible »** : vérifie que la méthode *E-mail/Mot de passe* est activée (étape 1.2).
- **Connecteur : « La clé d'API Firebase refuse le connecteur »** : ta clé est limitée aux sites web ; renseigne `SABLIER_REFERER` (étape 6 bis.2) et redéploie.
- **Connecteur : « Accès refusé par les règles Firestore »** : vérifie les règles (étape 1.4) ; le connecteur se connecte avec ton compte, comme l'appli.
- **Connecteur : « Session Sablier expirée »** : mot de passe changé ou accès expiré ; dans Claude, déconnecte puis reconnecte le connecteur.
- **Je ne vois pas les connecteurs personnalisés dans Claude** : ils dépendent de l'abonnement Claude ; le connecteur déployé ne coûte rien et peut attendre.
- **Les données ne se synchronisent pas** : vérifie les règles Firestore (étape 1.4). Il faut être connectée au **même compte** sur les deux appareils.
- **L'alarme arrive en retard** : réglage batterie « Sans restriction » (étape 4).
- **Le téléphone sonne pour une tâche terminée sur le PC** : vérifie que la notification « minuteur en cours » est active (Réglages) et que la batterie n'est pas restreinte. Si l'appli a été fermée (balayée), le téléphone ne peut pas savoir : c'est la limite sans serveur de notifications push. Le réglage *Alarmes sur ce téléphone → Tâches lancées ici* évite de sonner pour les tâches lancées ailleurs.
- **« Gradle JVM version 25 incompatible » / « Undefined java.home »** : Gradle JDK = jbr-21 (étape 4).
- **Deux sons quand l'appli est ouverte** : c'est normal, le son de l'appli et la notification système se déclenchent tous les deux.
