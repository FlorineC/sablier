/** Tests du domaine — Alarmes et notifications Android (S, N). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import { parseFirebaseConfig } from "../../src/infrastructure/firebase-config.ts";
import { T0, sec, min, L, withTasks, twoLists } from "./helpers.ts";

spec("N1", "alarmes : fin de la tâche en cours de chaque liste qui tourne", () => {
  let { s, l1, l2 } = twoLists();
  expect(C.upcomingAlarms(s, T0)).toEqual([]);
  s = C.startTask(s, l1, null, T0);
  s = C.startTask(s, l2, null, T0 + min(1));
  const al = C.upcomingAlarms(s, T0 + min(2));
  expect(al.map((a) => [a.listName, a.title, (a.atMs - T0) / 60000])).toEqual([["Ma liste", "A", 10], ["Cuisine", "Cuire", 6]]);
  expect(al[0].id).toBe(C.upcomingAlarms(s, T0 + min(3))[0].id); // identifiant stable
  expect(Number.isInteger(al[0].id) && al[0].id > 0).toBe(true);
});

spec("N1", "alarmes : rien pour une liste en pause ou une tâche déjà dépassée", () => {
  let s = withTasks({ title: "A", minutes: 1 }, "B");
  s = C.startTask(s, L(s), null, T0);
  expect(C.upcomingAlarms(s, T0 + min(2))).toEqual([]);
  s = C.pauseTask(s, L(s), T0 + sec(10));
  expect(C.upcomingAlarms(s, T0 + sec(20))).toEqual([]);
});

spec("N1", "alarmes : avec le passage automatique, une alarme par tâche à venir", () => {
  let s = C.updateSettings(withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 5 }, { title: "C", minutes: 5 }), { autoAdvance: true });
  s = C.startTask(s, L(s), null, T0);
  const al = C.upcomingAlarms(s, T0 + min(4));
  expect(al.map((a) => [a.title, (a.atMs - T0) / 60000])).toEqual([["A", 10], ["B", 15], ["C", 20]]);
  expect(new Set(al.map((a) => a.id)).size).toBe(3);
});

spec("S1", "configuration Firebase collée depuis la console", () => {
  const snippet = `// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
const firebaseConfig = {
  apiKey: "AIzaSyB-test_123",
  authDomain: "mon-sablier.firebaseapp.com",
  projectId: "mon-sablier",
  storageBucket: "mon-sablier.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
const app = initializeApp(firebaseConfig);`;
  expect(parseFirebaseConfig(snippet)).toEqual({
    apiKey: "AIzaSyB-test_123", authDomain: "mon-sablier.firebaseapp.com", projectId: "mon-sablier",
    storageBucket: "mon-sablier.firebasestorage.app", messagingSenderId: "1234567890", appId: "1:1234567890:web:abcdef",
  });
  expect(parseFirebaseConfig('{"apiKey":"k","projectId":"p","appId":"a"}')).toEqual({ apiKey: "k", projectId: "p", appId: "a" });
  expect(parseFirebaseConfig("apiKey: 'k', projectId: 'p'")).toEqual({ apiKey: "k", projectId: "p" });
  expect(parseFirebaseConfig("bonjour")).toBeNull();
  expect(parseFirebaseConfig('{ apiKey: "k" }')).toBeNull(); // projectId manquant
});

spec("N2", "alarmes seulement pour les tâches démarrées sur cet appareil", () => {
  let { s, l1, l2 } = twoLists();
  s = C.startTask(s, l1, null, T0);
  s = C.startTask(s, l2, null, T0);
  s = C.markStartedBy(s, l1, "tel");
  s = C.markStartedBy(s, l2, "pc");
  expect(C.upcomingAlarms(s, T0, { deviceId: "tel", onlyMine: true }).map((a) => a.listName)).toEqual(["Ma liste"]);
  expect(C.upcomingAlarms(s, T0).length).toBe(2);
  // l'enchaînement automatique garde l'appareil qui a démarré
  s = C.completeTask(s, l1, T0 + min(1));
  expect(C.getList(s, l1)!.active!.startedBy).toBe("tel");
  const re = C.normalizeState(JSON.parse(JSON.stringify(s)));
  expect(C.getList(re, l1)!.active!.startedBy).toBe("tel");
});

spec("N3", "notification « minuteur en cours » : tâche qui finit le plus tôt, fin exacte", () => {
  let { s, l1, l2 } = twoLists();
  expect(C.ongoingInfo(s, T0)).toBe(null);
  s = C.startTask(s, l1, null, T0);
  s = C.startTask(s, l2, null, T0 + min(1));
  const o = C.ongoingInfo(s, T0 + min(2))!;
  expect(o.listId).toBe(l2);
  expect(o.title.endsWith("Cuire")).toBe(true);
  expect(o.text).toBe("Cuisine · +1 autre liste");
  expect(o.endAtMs).toBe(T0 + min(6));
  expect(C.ongoingInfo(s, T0 + min(3))!.endAtMs).toBe(o.endAtMs); // stable dans le temps
  s = C.pauseTask(s, l2, T0 + min(3));
  expect(C.ongoingInfo(s, T0 + min(3))!.listId).toBe(l1);
  expect(C.ongoingInfo(s, T0 + min(3))!.text).toBe("Ma liste");
  s = C.pauseTask(s, l1, T0 + min(3));
  expect(C.ongoingInfo(s, T0 + min(3))).toBe(null);
});
