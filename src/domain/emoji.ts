/**
 * Emoji automatique d'une tâche, d'après son titre :
 *  1. l'emoji choisi pour une étape de routine au même titre (préférence de Florine) ;
 *  2. un dictionnaire de mots courants (mots entiers, sans accents) ;
 *  3. la base complète d'emojis en français (chargée par l'appli quand elle est disponible) ;
 *  4. sinon 📌.
 */
import type { AppState } from "./types.ts";
import { normalizeText } from "./util.ts";

/** Emoji par défaut quand rien ne correspond au titre. */
export const DEFAULT_EMOJI = "📌";
/** Ancien défaut (avant la v23), remplacé à la lecture des données. */
const LEGACY_DEFAULT_EMOJI = "🧠";

const DICTIONARY: ReadonlyArray<readonly [readonly string[], string]> = [
  [["email", "mail", "mails", "courriel", "inbox", "boite mail"], "📧"],
  [["reunion", "meeting", "point equipe", "point d'equipe", "daily", "standup", "retro"], "🗓️"],
  [["telephone", "coup de fil", "appel"], "📞"],
  [["visio", "zoom", "teams", "meet"], "📹"],
  [["presentation", "slide", "slides", "pitch", "deck"], "📊"],
  [["code", "coder", "dev", "developpement", "bug", "debug", "refacto", "refactor", "review", "revue de code", "deploy", "pr "], "💻"],
  [["design", "maquette", "figma", "ui", "ux"], "🎨"],
  [["ecrire", "redaction", "rediger", "rapport", "compte rendu", "compte-rendu", "doc", "documentation", "article de blog"], "📝"],
  [["lire", "lecture", "livre", "article", "veille"], "📖"],
  [["projet", "planifier", "planning", "roadmap", "organiser", "prioriser"], "🗂️"],
  [["facture", "impot", "impots", "comptabilite", "budget", "banque", "finance", "compta", "virement"], "🧾"],
  [["administratif", "admin", "papier", "papiers", "dossier", "formulaire", "syndic", "assurance", "copro"], "📁"],
  [["formation", "cours", "apprendre", "apprentissage", "etudier", "revision", "reviser", "certif", "certification"], "🎓"],
  [["menage", "nettoyer", "nettoyage", "rangement", "ranger", "aspirateur", "vaisselle"], "🧹"],
  [["linge", "lessive", "repassage", "machine"], "🧺"],
  [["cuisine", "cuisiner", "repas", "recette", "diner", "dejeuner", "manger", "eplucher", "legumes", "cuire", "riz", "pates", "four"], "🍳"],
  [["courses", "supermarche", "epicerie"], "🛒"],
  [["jardin", "plante", "plantes", "arrosage", "arroser"], "🌱"],
  [["reparation", "reparer", "bricolage", "bricoler", "travaux"], "🔧"],
  [["animal", "chat", "chats", "chien", "veterinaire", "litiere"], "🐾"],
  [["famille", "enfant", "enfants", "parents"], "👪"],
  [["sport", "gym", "muscu", "musculation", "course a pied", "running", "entrainement", "salle"], "🏋️"],
  [["yoga", "meditation", "mediter", "respiration", "relaxation", "etirements"], "🧘"],
  [["medecin", "docteur", "dentiste", "pharmacie", "ordonnance", "kine"], "🩺"],
  [["dormir", "sieste", "repos", "sommeil"], "😴"],
  [["pause", "detente", "break", "cafe"], "☕"],
  [["marche", "promenade", "balade"], "🚶"],
  [["voyage", "vacances", "avion", "valise", "billet"], "✈️"],
  [["voiture", "conduire", "essence", "garage", "recharge"], "🚗"],
  [["train", "transport", "tram", "bus"], "🚆"],
  [["cadeau", "anniversaire", "fete"], "🎁"],
  [["guitare"], "🎸"],
  [["musique", "piano", "instrument", "repetition", "solfege"], "🎹"],
  [["appeler", "contacter", "relancer", "rappeler"], "☎️"],
  [["envoyer", "colis", "poste", "livraison"], "📦"],
  [["achat", "acheter", "commander", "commande"], "🛍️"],
  [["trier", "tri"], "🗃️"],
  [["echecs", "echec"], "♟️"],
  [["drag", "maquillage", "costume", "perruque"], "💄"],
];

/** Emojis du dictionnaire (le style Jeu a une icône pour chacun). */
export const DICTIONARY_EMOJIS: string[] = [...new Set(DICTIONARY.map(([, e]) => e))];

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Mots reconnus aussi en début de mot (« appel » → « appeler »). */
const PREFIX_STEMS = new Set(["appel", "admin", "copro", "muscu", "retro", "kine", "visio", "doc", "impot", "debug", "devel"]);
const COMPILED = DICTIONARY.flatMap(([keywords, emoji]) =>
  keywords.map((kw) => {
    const n = normalizeText(kw);
    // mots courts : mot entier (pluriel admis) — « repas » ne doit pas reconnaître « repasser »
    const tail = n.length >= 6 || PREFIX_STEMS.has(n) ? "" : "(s|x)?($|[^a-z0-9])";
    return { len: n.length, emoji, re: new RegExp("(^|[^a-z0-9])" + escapeRe(n) + tail) };
  }),
);

/** Une ligne de la base d'emojis : [emoji, nom, mots-clés, groupe]. */
export type EmojiRow = [emoji: string, name: string, keywords: string, group: number];
interface IndexedEmoji {
  emoji: string;
  label: string;
  labelWords: string[];
  tagWords: string[];
}
let emojiIndex: IndexedEmoji[] | null = null;
const STOP_WORDS = new Set(
  "les des une un le la de du et en au aux pour par sur avec dans mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs ce cet cette ces qui que quoi faire fait refaire aller passer prendre mettre voir petit petite grand grande gros bien tout tous toute toutes tache taches chose choses truc trucs the and for with".split(" "),
);

/** Charge la base complète (ou `null` pour l'oublier). Les drapeaux (groupe 9) sont ignorés. */
export function registerEmojiData(data: EmojiRow[] | null): void {
  emojiIndex = Array.isArray(data)
    ? data.filter((r) => Array.isArray(r) && r[3] !== 9).map((r) => ({
        emoji: r[0],
        label: normalizeText(r[1]).replace(/[^a-z0-9' ]+/g, " ").trim(),
        labelWords: normalizeText(r[1]).split(/[^a-z0-9]+/).filter(Boolean),
        tagWords: normalizeText(r[2]).split(/[^a-z0-9]+/).filter(Boolean),
      }))
    : null;
}

const singular = (w: string) => (w.length > 4 && /[sx]$/.test(w) ? w.slice(0, -1) : w);

/** Base complète : nom exact > mot du nom > mot-clé > début de mot (le mot le plus long gagne à égalité). */
function searchIndex(norm: string): string | null {
  if (!emojiIndex) return null;
  const words = [...new Set(norm.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w)))];
  let best: { score: number; len: number; emoji: string } | null = null;
  for (const word of words) {
    const forms = [...new Set([word, singular(word)])];
    for (const row of emojiIndex) {
      let score = 99;
      for (const w of forms) {
        const eq = (x: string) => x === w || singular(x) === w;
        if (row.label === w) score = Math.min(score, 0);
        else if (row.labelWords.some(eq)) score = Math.min(score, 1 + row.labelWords.length * 0.01);
        else if (row.tagWords.some(eq)) score = Math.min(score, 2);
        else if (w.length >= 5 && row.labelWords.some((x) => x.startsWith(w))) score = Math.min(score, 3);
        else if (w.length >= 5 && row.tagWords.some((x) => x.startsWith(w))) score = Math.min(score, 4);
      }
      if (score < 99 && (!best || score < best.score || (score === best.score && word.length > best.len))) best = { score, len: word.length, emoji: row.emoji };
    }
  }
  return best ? best.emoji : null;
}

/** Emoji suggéré d'après le titre seul (dictionnaire, puis base complète, puis 📌). */
export function suggestEmoji(title: unknown): string {
  const norm = normalizeText(title);
  if (!norm.trim()) return DEFAULT_EMOJI;
  let best: (typeof COMPILED)[number] | null = null;
  for (const k of COMPILED) if (k.re.test(norm) && (!best || k.len > best.len)) best = k;
  if (best) return best.emoji;
  return searchIndex(norm) || DEFAULT_EMOJI;
}

/** Titre comparable : casse, accents, apostrophes et parenthèses ignorés. */
const titleKey = (t: unknown) => normalizeText(t).replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();

/** Emoji choisi par Florine pour une étape de routine au même titre (« Douche (rapide) » = « Douche »). */
export function personalEmoji(state: Pick<AppState, "routines"> | null, title: unknown): string | null {
  const key = titleKey(title);
  if (!key || !state) return null;
  for (const r of state.routines || []) for (const it of r.items || []) if (it.emoji && titleKey(it.title) === key) return it.emoji;
  return null;
}

/** Emoji d'une nouvelle tâche : celui des routines s'il existe, sinon la suggestion. */
export const emojiFor = (state: Pick<AppState, "routines"> | null, title: unknown): string => personalEmoji(state, title) || suggestEmoji(title);

/** Données anciennes : 🧠 était le défaut ; il est remplacé, sauf si le titre parle vraiment de cerveau. */
export const migrateEmoji = (emoji: string, title: string): string => (emoji === LEGACY_DEFAULT_EMOJI ? suggestEmoji(title) : emoji);

/** Recherche dans le sélecteur : nom exact, début du nom, début d'un mot, mot-clé, puis contient. */
export function searchEmoji(data: EmojiRow[], query: unknown): EmojiRow[] {
  const q = normalizeText(query).trim();
  if (!q) return data.slice();
  const scored: Array<[number, number, EmojiRow]> = [];
  data.forEach((row, i) => {
    const label = normalizeText(row[1]), tags = normalizeText(row[2]);
    const words = label.split(/\s+/), tagWords = tags.split(/\s+/);
    let score = -1;
    if (label === q) score = 0;
    else if (label.startsWith(q)) score = 1;
    else if (words.some((w) => w.startsWith(q))) score = 2;
    else if (tagWords.some((w) => w.startsWith(q))) score = 3;
    else if (label.includes(q) || tags.includes(q)) score = 4;
    if (score >= 0) scored.push([score, i, row]);
  });
  return scored.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
}
