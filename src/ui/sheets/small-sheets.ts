/** Petites fenêtres : raccourcis et gestes, exporter / importer les données. */
import * as D from "../../domain/index.ts";
import { commit, go, state } from "../app.ts";
import { $, esc, plural } from "../dom.ts";
import { showToast } from "../feedback.ts";
import { askConfirm, closeSheets, openSheet } from "./sheets.ts";

const SHORTCUTS: Array<[group: string, rows: Array<[keys: string, what: string]>]> = [
  ["Clavier", [
    ["N", "Nouvelle tâche (champ d'ajout)"], ["Entrée", "Ajouter la tâche en bas de la liste"], ["Maj+Entrée", "Ajouter la tâche en haut de la liste"],
    ["Espace", "Démarrer / mettre en pause"], ["T", "Terminer la tâche en cours"], ["S", "Passer (envoyer en fin de liste)"],
    ["L", "Mettre la tâche en cours « Plus tard »"], ["E", "Modifier la tâche en cours"], ["+ / −", "Ajouter / retirer 5 minutes"],
    ["H", "Heure de fin voulue"], ["F", "Vue maximisée"], ["[ / ]", "Liste précédente / suivante"],
    ["1 à 6", "Onglets : Liste, Planning, Plus tard, Terminées, Routines, Réglages"], ["?", "Cette page"], ["Échap", "Fermer une fenêtre, quitter la vue maximisée, annuler une saisie"],
  ]],
  ["Gestes", [
    ["Toucher l'horloge", "Taper le temps restant (25, 19:30, 1:02:03)"], ["Toucher l'emoji", "Choisir un autre emoji"],
    ["Glisser l'emoji", "Réordonner ; le déposer sur la carte « Maintenant » en fait la tâche en cours"],
    ["Glisser un jalon « Fin voulue »", "Le placer entre deux tâches ; le toucher pour changer l'heure"],
    ["Vue maximisée : glisser vers la gauche", "Terminer la tâche (Annuler dans le bandeau)"],
  ]],
];

export function openShortcuts(): void {
  closeSheets();
  openSheet("shortcutsSheet");
  $("scClose").focus();
}

function openData(mode: "export" | "import"): void {
  closeSheets();
  const exp = mode === "export";
  const text = $<HTMLTextAreaElement>("dataText");
  $("dataTitle").textContent = exp ? "Exporter mes données" : "Importer des données";
  $("dataHelp").textContent = exp ? "Copie ce texte." : "Colle une sauvegarde : elle remplace les données de cet appareil.";
  text.value = exp ? JSON.stringify(state(), null, 1) : "";
  text.readOnly = exp;
  $("dataCopy").hidden = !exp;
  $("dataApply").hidden = exp;
  $("dataError").hidden = true;
  openSheet("dataSheet");
  if (!exp) text.focus();
}

export function initSmallSheets(): void {
  $("shortcutsBody").innerHTML = SHORTCUTS.map(
    ([g, rows]) => `<h4>${g}</h4><dl>${rows.map(([k, d]) => `<div><dt>${k.split(" / ").map((x) => (g === "Clavier" ? `<kbd>${esc(x)}</kbd>` : esc(x))).join(" / ")}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl>`,
  ).join("");
  $("openShortcuts").addEventListener("click", openShortcuts);
  $("scClose").addEventListener("click", closeSheets);
  $("exportData").addEventListener("click", () => openData("export"));
  $("importData").addEventListener("click", () => openData("import"));
  $("dataClose").addEventListener("click", closeSheets);
  $("dataCopy").addEventListener("click", async () => {
    const ta = $<HTMLTextAreaElement>("dataText");
    try {
      await navigator.clipboard.writeText(ta.value);
      showToast("Données copiées");
    } catch {
      ta.focus();
      ta.select();
      showToast("Sélectionné : copie-le avec Ctrl+C / Copier");
    }
  });
  $("dataApply").addEventListener("click", () => {
    const next = D.importData($<HTMLTextAreaElement>("dataText").value);
    if (!next) {
      $("dataError").hidden = false;
      return;
    }
    const n = next.lists.reduce((a, l) => a + l.tasks.length, 0);
    askConfirm(`Remplacer toutes les données par la sauvegarde (${plural(next.lists.length, "liste")}, ${plural(n, "tâche")}) ?`, "Importer", () => {
      commit(next, { undoable: true, toast: "Données importées" });
      go("list");
    });
  });
}
