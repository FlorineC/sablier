/**
 * Le domaine de Sablier : la logique métier pure, partagée par l'appli et le connecteur.
 *
 * Règles du domaine :
 *  - aucune dépendance au DOM, au réseau ni à l'horloge : l'instant `now` est toujours un paramètre ;
 *  - les fonctions qui modifient l'état renvoient un NOUVEL état et laissent l'ancien intact ;
 *    si rien ne change, elles renvoient l'état d'origine (même référence) ;
 *  - invariant : la tâche en cours d'une liste est toujours en tête de sa liste.
 */
export * from "./types.ts";
export * from "./util.ts";
export * from "./time.ts";
export * from "./emoji.ts";
export * from "./settings.ts";
export * from "./state.ts";
export * from "./running.ts";
export * from "./history.ts";
export * from "./milestones.ts";
export * from "./schedule.ts";
export * from "./timer.ts";
export * from "./tasks.ts";
export * from "./lists.ts";
export * from "./routines.ts";
export * from "./agenda.ts";
export * from "./alerts.ts";
export * from "./sync.ts";
export * from "./normalize.ts";
export * from "./palette.ts";
