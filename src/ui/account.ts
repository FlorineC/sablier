/**
 * Où vivent les données : dans Claude (base de l'artifact), dans l'appli autonome avec un compte
 * Firebase (configuration collée dans l'appli, puis e-mail et mot de passe), ou seulement sur l'appareil.
 */
import type { SyncStatus } from "../application/sync-engine.ts";
import { app, go } from "./app.ts";
import { $, $input } from "./dom.ts";
import { claudeDocument, firestoreDocument } from "../infrastructure/remote-documents.ts";
import { parseFirebaseConfig } from "../infrastructure/firebase-config.ts";
import type { FirebaseConfig } from "../infrastructure/firebase-config.ts";
import { hasSavedFirebaseConfig, loadFirebaseConfig, saveFirebaseConfig } from "../infrastructure/storage.ts";
import { setLocalOnly } from "./live.ts";
import { closeSheets, isSheetOpen, openSheet } from "./sheets/sheets.ts";

type Any = any;
const win = window as unknown as Record<string, Any>;

/** État de la configuration Firebase : dans Claude, absente, invalide, prête. */
let fbStatus: "claude" | "none" | "invalid" | "ready" = "claude";
let fb: Any = null, fbAuth: Any = null, fbUser: Any = null;
/** Florine a choisi de continuer sans compte : on ne rouvre pas la connexion d'office. */
let authSkipped = false;

const AUTH_ERRORS: Record<string, string> = {
  "auth/invalid-credential": "E-mail ou mot de passe incorrect.",
  "auth/wrong-password": "E-mail ou mot de passe incorrect.",
  "auth/user-not-found": "E-mail ou mot de passe incorrect.",
  "auth/invalid-email": "Adresse e-mail invalide.",
  "auth/email-already-in-use": "Un compte existe déjà avec cet e-mail : connecte-toi.",
  "auth/weak-password": "Mot de passe trop court (6 caractères minimum).",
  "auth/missing-password": "Saisis un mot de passe.",
  "auth/network-request-failed": "Pas de connexion réseau.",
  "auth/too-many-requests": "Trop d'essais : réessaie dans quelques minutes.",
};

/** Affiche l'état de la synchro (et note si l'appli fonctionne sans serveur). */
export function showSyncStatus(status: SyncStatus, detail?: string): void {
  $("syncNote").textContent = detail ? `${status} (${detail})` : status;
  if (detail) console.warn(`Sablier : ${status} —`, detail);
  setLocalOnly(status === "local" && !app.sync.connected);
}

/** Configuration : collée dans l'appli (par appareil), sinon le fichier firebase-config.js (vide dans le dépôt). */
async function firebaseConfig(): Promise<{ cfg: FirebaseConfig | null; error?: boolean }> {
  if (win.__SABLIER_FIREBASE_CONFIG) return { cfg: win.__SABLIER_FIREBASE_CONFIG };
  const saved = loadFirebaseConfig() as FirebaseConfig | null;
  if (saved && saved.apiKey) return { cfg: saved };
  try {
    const path = "./firebase-config.js"; // fichier à côté de l'appli (pas inclus dans le paquet)
    const m = await import(path);
    const cfg = m.default || m.firebaseConfig || null;
    if (cfg && !(cfg.apiKey && cfg.projectId)) return { cfg: null, error: true };
    return { cfg };
  } catch {
    return { cfg: null, error: true };
  }
}

const openAuth = () => {
  if (isSheetOpen("authSheet")) return;
  $("authError").hidden = true;
  openSheet("authSheet");
};

async function authAction(kind: "login" | "create"): Promise<void> {
  const email = $input("authEmail").value.trim(), pw = $input("authPassword").value;
  $("authError").hidden = true;
  try {
    if (kind === "create") await fb.createUserWithEmailAndPassword(fbAuth, email, pw);
    else await fb.signInWithEmailAndPassword(fbAuth, email, pw);
  } catch (e) {
    $("authError").textContent = AUTH_ERRORS[(e as { code?: string })?.code ?? ""] || "Connexion impossible pour le moment.";
    $("authError").hidden = false;
  }
}

function renderAccount(user: Any): void {
  $("accountEmail").textContent = user ? user.email : fbStatus === "none" ? "Synchro non configurée" : fbStatus === "invalid" ? "Configuration Firebase invalide" : "Non connectée";
  $("signOut").hidden = !user;
  $("signIn").hidden = !!user || fbStatus !== "ready";
  $("fbSetup").textContent = fbStatus === "ready" ? "Changer la configuration" : "Configurer Firebase";
}

async function initFirebase(cfg: FirebaseConfig): Promise<void> {
  try {
    const path = "./vendor/firebase.js";
    fb = win.__SABLIER_FIREBASE_MOCK || (await import(path));
  } catch {
    showSyncStatus("local");
    return;
  }
  let db: Any;
  try {
    const firebaseApp = fb.initializeApp(cfg);
    fbAuth = fb.getAuth(firebaseApp);
    db = fb.getFirestore(firebaseApp);
  } catch {
    fbStatus = "invalid";
    renderAccount(null);
    showSyncStatus("local");
    return;
  }
  fbStatus = "ready";
  fb.onAuthStateChanged(fbAuth, (user: Any) => {
    fbUser = user;
    renderAccount(user);
    if (user) {
      if (isSheetOpen("authSheet")) closeSheets();
      app.sync.connect(firestoreDocument(fb, db, fb.doc(db, "users", user.uid)), "fb:" + user.uid);
    } else {
      app.sync.disconnect();
      showSyncStatus("local");
      if (!authSkipped) openAuth();
    }
  });
}

/** Se connecte au serveur disponible : base de l'artifact dans Claude, sinon Firebase, sinon rien. */
export async function connectToServer(): Promise<void> {
  const claude = win.claude;
  if (claude && typeof claude.use === "function") {
    let db: Any = null;
    try {
      db = await claude.use("db");
    } catch {
      db = null;
    }
    if (db) {
      try {
        app.sync.connect(claudeDocument(db.doc("app/state")), "claude");
        return;
      } catch {
        // repli local
      }
    }
  }
  // Hors de Claude : la section « Compte & synchronisation » est toujours visible.
  $("accountGroup").hidden = false;
  const { cfg, error } = await firebaseConfig();
  if (cfg) {
    await initFirebase(cfg);
    return;
  }
  fbStatus = error ? "invalid" : "none";
  renderAccount(null);
  showSyncStatus("local");
}

export function initAccount(): void {
  // Coller la configuration Firebase dans l'appli (pas besoin de modifier le code).
  $("fbSetup").addEventListener("click", () => {
    closeSheets();
    $input("fbConfigText").value = "";
    $("fbConfigError").hidden = true;
    $("fbConfigClear").hidden = !hasSavedFirebaseConfig();
    openSheet("fbConfigSheet");
  });
  $("fbConfigClose").addEventListener("click", closeSheets);
  $("fbConfigSave").addEventListener("click", async () => {
    const cfg = parseFirebaseConfig($input("fbConfigText").value);
    if (!cfg) {
      $("fbConfigError").hidden = false;
      return;
    }
    saveFirebaseConfig(cfg);
    closeSheets();
    if (fb && fbAuth) {
      location.reload(); // une autre configuration était active
      return;
    }
    authSkipped = false;
    await initFirebase(cfg);
  });
  $("fbConfigClear").addEventListener("click", () => {
    saveFirebaseConfig(null);
    location.reload();
  });
  $("syncNote").addEventListener("click", () => {
    if (fbStatus === "ready" && !fbUser) {
      authSkipped = false;
      openAuth();
    } else if (fbStatus !== "claude") go("settings");
  });
  $<HTMLFormElement>("authForm").addEventListener("submit", (e) => {
    e.preventDefault();
    void authAction("login");
  });
  $("authCreate").addEventListener("click", () => {
    if ($<HTMLFormElement>("authForm").reportValidity()) void authAction("create");
  });
  $("authSkip").addEventListener("click", closeSheets);
  $("authClose").addEventListener("click", closeSheets);
  // Fermée sans se connecter (bouton, Échap, clic à côté) : on continue sans compte.
  $("authSheet").addEventListener("close", () => {
    if (!fbUser) authSkipped = true;
  });
  $("signOut").addEventListener("click", () => {
    authSkipped = true;
    if (fb && fbAuth) fb.signOut(fbAuth);
  });
  $("signIn").addEventListener("click", () => {
    authSkipped = false;
    openAuth();
  });
}
