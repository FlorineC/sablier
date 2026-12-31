/** Pages du connecteur (servies par le Worker) : connexion et autorisation, messages, vérification. */
export const escape = (v: unknown): string => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const CSS = `
:root{color-scheme:light dark;--bg:#F1F4F1;--card:#fff;--ink:#1d2621;--muted:#5d6b63;--accent:#2F6F52;--border:#d5ddd8;--danger:#B03A3A}
@media (prefers-color-scheme:dark){:root{--bg:#101512;--card:#171d1a;--ink:#e6ece8;--muted:#9fb0a6;--accent:#6FCB9A;--border:#28322c;--danger:#F08A80}}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--ink);font:16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;padding:20px}
main{width:100%;max-width:420px;background:var(--card);border:1px solid var(--border);border-radius:20px;padding:24px}
h1{font-size:20px;margin:0 0 6px}p{margin:8px 0;color:var(--muted)}strong{color:var(--ink)}
label{display:block;font-weight:700;font-size:14px;margin:14px 0 6px}
input{width:100%;min-height:48px;border:1px solid var(--border);border-radius:12px;padding:0 12px;font-size:16px;background:transparent;color:inherit}
input:focus{outline:3px solid var(--accent);outline-offset:1px}
.row{display:flex;gap:10px;margin-top:18px}
/* « Autoriser » est le premier dans le HTML, car Entrée déclenche le premier bouton ; il reste affiché à droite. */
.choice{flex-direction:row-reverse}button{flex:1;min-height:48px;border-radius:999px;border:0;font-weight:800;font-size:15px;cursor:pointer}
.ok{background:var(--accent);color:#fff}.no{background:transparent;border:1px solid var(--border);color:var(--ink)}
.err{color:var(--danger);font-weight:700}.warn{color:var(--danger)}ul{margin:6px 0 0;padding-left:20px;color:var(--muted)}`;

/** Ce que la bibliothèque OAuth dit de l'application qui demande l'accès. */
export interface ConsentDetails {
  clientName?: string;
  clientDomain?: string;
  redirectHost: string;
  redirectIsLoopback: boolean;
  scope?: string[];
}

export function loginPage({ details, handle, error, email }: { details: ConsentDetails; handle: string; error?: string; email?: string }): string {
  const name = escape(details.clientName || "Une application");
  const origin = details.clientDomain ? `Publiée par <strong>${escape(details.clientDomain)}</strong>.` : "Cette application s'est enregistrée elle-même : son nom n'est pas vérifié.";
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Connecter Sablier</title><style>${CSS}</style></head><body><main>
<h1>⏳ Connecter Sablier à ${name}</h1>
<p>${origin} L'accès sera envoyé à <strong>${escape(details.redirectHost)}</strong>.</p>
${details.redirectIsLoopback ? '<p class="warn"><strong>Cet accès part vers une application sur cet ordinateur.</strong> Continue seulement si tu viens de lancer la connexion depuis elle.</p>' : ""}
<p>${name} pourra :</p>
<ul><li>lire tes listes, tâches, routines et ton historique ;</li><li>ajouter, modifier, réordonner, terminer ou supprimer des tâches ;</li><li>démarrer ou mettre en pause tes minuteurs.</li></ul>
<form method="post" autocomplete="on">
<input type="hidden" name="handle" value="${escape(handle)}">
<label for="email">E-mail de ton compte Sablier</label>
<input id="email" name="email" type="email" autocomplete="username" required value="${escape(email || "")}">
<label for="password">Mot de passe</label>
<input id="password" name="password" type="password" autocomplete="current-password" required>
${error ? `<p class="err" role="alert">${escape(error)}</p>` : ""}
<div class="row choice"><button class="ok" name="decision" value="approve">Autoriser</button><button class="no" name="decision" value="deny" formnovalidate>Refuser</button></div>
</form>
<p style="font-size:13px">Ton mot de passe sert seulement à te connecter à Firebase ; il n'est pas conservé.</p>
</main></body></html>`;
}

export function messagePage(title: string, text: string, status = 400): Response {
  return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title><style>${CSS}</style></head><body><main><h1>${escape(title)}</h1><p>${escape(text)}</p></main></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "X-Frame-Options": "DENY", "Content-Security-Policy": "frame-ancestors 'none'" } });
}

export interface Check {
  ok: boolean;
  label: string;
  detail: string;
}

export function checkPage(checks: Check[]): Response {
  const allOk = checks.every((c) => c.ok);
  const rows = checks.map((c) => `<li class="${c.ok ? "ok" : "ko"}"><strong>${c.ok ? "✓" : "✗"} ${escape(c.label)}</strong><br>${escape(c.detail)}</li>`).join("");
  return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vérification du connecteur</title><style>${CSS}
ul.checks{list-style:none;padding:0}ul.checks li{border:1px solid #ccc;border-radius:10px;padding:10px 12px;margin:8px 0}ul.checks li.ok{border-color:#2e7d32}ul.checks li.ko{border-color:#b3261e;background:#fdeceb}</style></head><body><main>
<h1>Vérification du connecteur Sablier</h1><p>${allOk ? "Tout est en ordre : connecte Sablier depuis Claude." : "Corrige ce qui est marqué ✗, redéploie (npx wrangler deploy), puis recharge cette page."}</p><ul class="checks">${rows}</ul></main></body></html>`,
    { status: allOk ? 200 : 500, headers: { "Content-Type": "text/html; charset=utf-8", "X-Frame-Options": "DENY", "Content-Security-Policy": "frame-ancestors 'none'", "Cache-Control": "no-store" } });
}
