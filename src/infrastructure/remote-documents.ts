/**
 * Les deux serveurs possibles, vus sous la même forme (`RemoteDocument`, voir application/sync-engine.ts) :
 *  - la base de l'artifact quand l'appli tourne dans Claude ;
 *  - Firestore (document `users/{uid}`) dans l'appli autonome, avec un compte.
 */
import type { RemoteDocument } from "../application/sync-engine.ts";

/** API non typée des bibliothèques externes. */
type Any = any;

const exists = (snap: Any): boolean => (typeof snap.exists === "function" ? snap.exists() : !!snap.exists);
const dataOf = (snap: Any): unknown => (exists(snap) ? snap.data() : null);
const plain = (value: unknown): unknown => JSON.parse(JSON.stringify(value));

/** Base de l'artifact : pas de transaction, on relit puis on écrit (écart de quelques millisecondes). */
export function claudeDocument(doc: Any): RemoteDocument {
  return {
    listen: (onData, onError) => doc.onSnapshot((snap: Any) => onData(dataOf(snap), !(snap.metadata && snap.metadata.fromCache)), onError),
    fetch: async () => dataOf(await doc.get()),
    transact: async (decide) => {
      const decision = decide(dataOf(await doc.get()));
      if (decision.write) await doc.set(plain(decision.state));
      return decision;
    },
  };
}

/** Firestore : écoute, relecture sur le serveur, transaction. `fb` : le module Firebase chargé. */
export function firestoreDocument(fb: Any, db: Any, ref: Any): RemoteDocument {
  return {
    listen: (onData, onError) => fb.onSnapshot(ref, (snap: Any) => onData(dataOf(snap), !(snap.metadata && snap.metadata.fromCache)), onError),
    fetch: async () => dataOf(await fb.getDocFromServer(ref)),
    transact: (decide) =>
      fb.runTransaction(db, async (tx: Any) => {
        const decision = decide(dataOf(await tx.get(ref)));
        if (decision.write) tx.set(ref, plain(decision.state));
        return decision;
      }),
  };
}
