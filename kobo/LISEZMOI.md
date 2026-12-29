# Sablier sur liseuse (plugin KOReader)

Un écran Sablier plein écran dans KOReader, sur le modèle de l'appli : la liste ouverte en haut (touche
son nom pour en changer), la carte « Maintenant » avec le temps restant en grand et de gros boutons
Démarrer / Pause, Terminer, Passer, la file « Ensuite » avec les heures, et en bas Ajouter, Actualiser, ···. Tout passe par le connecteur Sablier (il faut qu'il
soit déployé avec cette version : `maj.cmd` s'en charge).

## Installer

1. Lance `maj.cmd` avec la Kobo branchée en USB : il copie le plugin tout seul dans
   `.adds\koreader\plugins\sablier.koplugin`. Sinon, copie toi-même le dossier `kobo\sablier.koplugin`
   du dépôt à cet endroit sur la liseuse.
2. (Facultatif) Dans `sablier.koplugin\config.lua` sur la liseuse, mets l'adresse de ton connecteur
   (la même que dans Claude, sans `/mcp`) : tu n'auras pas à la taper sur la liseuse.
3. Éjecte la Kobo, ouvre KOReader : menu **Outils** (icône clé) > **Sablier**.

## Première ouverture

1. Si l'adresse n'est pas dans `config.lua`, tape-la (le `https://` et la fin `/mcp` sont corrigés tout seuls).
2. La liseuse affiche un **code à 6 chiffres** et une adresse (`…/kobo`). Sur ton ordinateur ou ton
   téléphone, ouvre cette adresse, tape le code, connecte-toi avec ton compte Sablier.
3. La liseuse reçoit sa clé et ouvre Sablier. C'est fait une fois pour toutes.

« Déconnecter » (en bas de l'écran Sablier) retire l'accès de cette liseuse.

## À savoir

- L'écran s'actualise toutes les minutes tant qu'il est ouvert, et après chaque action. Il montre l'heure
  de fin plutôt qu'un minuteur qui défile (l'encre électronique se rafraîchit lentement).
- Ajouter : « Linge 20m » donne une tâche « Linge » de 20 minutes, comme dans l'appli.
- La Wi-Fi est activée au besoin par KOReader.

## Tests (développement)

```bash
node ../../scripts/run-ts.mjs test/fixtures.ts   # vues de l'API calculées par le vrai code
pip install lupa && python test/run.py           # le plugin, avec KOReader et le connecteur simulés
```
L'API elle-même est testée avec le connecteur (`npm run test:connector`, et le vrai Worker dans
`connector/test/e2e.mjs`).
