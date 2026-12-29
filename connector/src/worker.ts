// Connecteur MCP « Sablier » pour Claude, sur Cloudflare Workers.
//  - /authorize : page de connexion (compte Sablier = Firebase e-mail/mot de passe) et autorisation ;
//  - /token, /register, /.well-known/* : serveur OAuth 2.1 (bibliothèque de Cloudflare) ;
//  - /mcp : le serveur MCP, protégé par jeton ; il lit et écrit le document Firestore de l'utilisatrice ;
//  - /kobo, /kobo/api/* : Sablier sur liseuse (plugin KOReader), voir kobo.ts.
import { OAuthProvider, AuthorizationError, CimdFetchError } from "@cloudflare/workers-oauth-provider";
import * as C from "../../src/domain/index.ts";
import emojiData from "../../docs/vendor/emoji-fr.json";
import { firebaseConfig, signIn, idTokenFor, firestoreStore, FirebaseError, selfCheck } from "./firebase.ts";
import type { AccountProps, Env, SignedIn } from "./firebase.ts";
import type { EmojiRow } from "../../src/domain/emoji.ts";
import { handleMcpHttp } from "./mcp.ts";
import { handleKobo } from "./kobo.ts";
import type { Kv } from "./kobo.ts";
import { loginPage, messagePage, checkPage } from "./page.ts";

C.registerEmojiData(emojiData as EmojiRow[]);

/** Bibliothèque OAuth de Cloudflare (API non typée ici). */
type OAuth = any;

const pageHeaders = (h: Headers) => { h.set("Content-Type", "text/html; charset=utf-8"); return h; };

async function authorize(request: Request, env: Env): Promise<Response> {
  const oauth = env.OAUTH_PROVIDER;
  try {
    if (request.method === "GET") {
      const authReq = await oauth.parseAuthRequest(request);
      const details = await oauth.describeConsent(authReq);
      const consent = await oauth.beginConsent(authReq);
      return new Response(loginPage({ details, handle: consent.handle }), { headers: pageHeaders(consent.headers) });
    }
    if (request.method !== "POST") return messagePage("Méthode non prise en charge", "", 405);
    const form = await request.formData();
    const handle = String(form.get("handle") || "");
    if (form.get("decision") !== "approve") {
      const denied = await oauth.denyConsent(request, handle);
      return new Response(null, { status: 302, headers: denied.headers });
    }
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    let user: SignedIn;
    try {
      user = await signIn(firebaseConfig(env), email, password);
    } catch (e) {
      if (!(e instanceof FirebaseError)) throw e;
      // On réaffiche la page avec la même poignée (elle n'est consommée qu'à l'approbation).
      const details = await describeFromHandle(oauth, request);
      const h = new Headers({ "X-Frame-Options": "DENY", "Content-Security-Policy": "frame-ancestors 'none'" });
      return new Response(loginPage({ details, handle, error: e.message, email }), { status: 401, headers: pageHeaders(h) });
    }
    const approved = await oauth.approveConsent(request, handle, {});
    const { redirectTo } = await oauth.completeAuthorization({
      request: approved.request,
      userId: user.uid,
      metadata: { email: user.email },
      scope: approved.request.scope,
      props: { uid: user.uid, email: user.email, refreshToken: user.refreshToken },
    });
    approved.headers.set("Location", redirectTo);
    return new Response(null, { status: 302, headers: approved.headers });
  } catch (error) {
    if (error instanceof AuthorizationError && error.redirectTo) return Response.redirect(error.redirectTo, 302);
    if (error instanceof AuthorizationError) return messagePage("Connexion impossible", `${error.description || error.message}. Relance la connexion depuis Claude.`);
    if (error instanceof CimdFetchError) return messagePage("Application non vérifiée", "Les informations de l'application n'ont pas pu être vérifiées.");
    throw error;
  }
}
// Détails à réafficher après un mot de passe refusé (sans consommer la poignée).
async function describeFromHandle(oauth: OAuth, request: Request) {
  const url = new URL(request.url);
  const params = url.searchParams;
  try {
    if (params.get("client_id")) return await oauth.describeConsent(await oauth.parseAuthRequest(new Request(url, { method: "GET" })));
  } catch { /* repli ci-dessous */ }
  return { clientName: "Claude", redirectHost: "", redirectIsLoopback: false, scope: [] };
}

const apiHandler = {
  async fetch(request: Request, env: Env, ctx: { props?: AccountProps }) {
    const props = ctx.props || ({} as Partial<AccountProps>);
    if (!props.uid || !props.refreshToken) return new Response("Jeton sans compte Sablier", { status: 401 });
    const cfg = firebaseConfig(env);
    const store = firestoreStore(cfg, props.uid, () => idTokenFor(cfg, props as AccountProps));
    return handleMcpHttp(request, { store, tz: env.TZ_NAME || "Europe/Paris" });
  },
};

const defaultHandler = {
  async fetch(request: Request, env: Env, ctx?: { waitUntil(p: Promise<unknown>): void }) {
    const url = new URL(request.url);
    if (url.pathname === "/authorize") return authorize(request, env);
    if (url.pathname === "/") return messagePage("Connecteur Sablier", "Ajoute l'adresse " + url.origin + "/mcp comme connecteur personnalisé dans Claude. En cas de souci de connexion : " + url.origin + "/verification", 200);
    if (url.pathname === "/verification") return checkPage(await selfCheck(env, url.origin));
    const cfg = firebaseConfig(env);
    const kobo = await handleKobo(request, {
      kv: env.OAUTH_KV as Kv,
      signIn: (email, password) => signIn(cfg, email, password),
      storeFor: (account) => firestoreStore(cfg, account.uid, () => idTokenFor(cfg, account)),
      now: () => Date.now(),
      tz: env.TZ_NAME || "Europe/Paris",
      waitUntil: ctx ? (p) => ctx.waitUntil(p) : undefined,
    });
    if (kobo) return kobo;
    return new Response("Not found", { status: 404 });
  },
};

// Le fournisseur OAuth est construit à la première requête : l'adresse publique (resource)
// est celle du Worker, connue seulement à ce moment-là.
const providers = new Map<string, OAuth>();
function providerFor(origin: string, env: Env): OAuth {
  if (!providers.has(origin)) {
    providers.set(origin, new OAuthProvider({
      apiRoute: "/mcp",
      apiHandler,
      defaultHandler,
      authorizeEndpoint: "/authorize",
      tokenEndpoint: "/token",
      clientRegistrationEndpoint: "/register",
      scopesSupported: ["sablier", "offline_access"],
      requiredScopes: ["sablier"],
      resourceMetadata: { resource: `${origin}/mcp`, authorization_servers: [origin], resource_name: "Sablier" },
      clientIdMetadataDocumentEnabled: env.CIMD !== "off",
      refreshTokenIdleTTL: 90 * 24 * 3600,
    }));
  }
  return providers.get(origin);
}

export default {
  fetch(request: Request, env: Env, ctx: unknown) {
    return providerFor(new URL(request.url).origin, env).fetch(request, env, ctx);
  },
};
