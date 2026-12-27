/** Serveur MCP minimal (JSON-RPC 2.0 sur HTTP « Streamable HTTP », réponses JSON, sans état). */
import type { Store } from "./firebase.ts";
import { TOOLS as GENERAL_TOOLS, INSTRUCTIONS, runTool, ToolError } from "./tools.ts";
import { DAY_TOOLS, DAY_TOOL_NAMES, runDayTool, DayError } from "./days.ts";

export const TOOLS = [...DAY_TOOLS, ...GENERAL_TOOLS];

export const SUPPORTED_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const SERVER_INFO = { name: "sablier", title: "Sablier", version: "1.0.0" };

type RpcId = string | number | null;
/** Message JSON-RPC reçu (non vérifié). */
type RpcMessage = any;
export interface McpContext {
  store: Store;
  /** Fuseau de Florine. */
  tz: string;
  /** Horloge (remplaçable en test). */
  now?: () => number;
}

const ok = (id: RpcId, result: unknown) => ({ jsonrpc: "2.0", id, result });
const err = (id: RpcId | undefined, code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

export async function handleRpc(msg: RpcMessage, ctx: McpContext) {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") return err(msg && msg.id, -32600, "Requête JSON-RPC invalide");
  const isNotification = !("id" in msg);
  const { id, method, params = {} } = msg;
  if (isNotification) return null; // notifications/initialized, notifications/cancelled…
  switch (method) {
    case "initialize": {
      const wanted = params.protocolVersion;
      return ok(id, {
        protocolVersion: SUPPORTED_VERSIONS.includes(wanted) ? wanted : SUPPORTED_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      });
    }
    case "ping": return ok(id, {});
    case "tools/list": return ok(id, { tools: TOOLS });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === params.name);
      if (!tool) return err(id, -32602, `Outil inconnu : ${params.name}`);
      const opts = { now: ctx.now ? ctx.now() : Date.now(), tz: ctx.tz };
      if (DAY_TOOL_NAMES.has(params.name)) {
        try {
          const result = await runDayTool(params.name, params.arguments || {}, ctx.store, opts);
          return ok(id, { content: [{ type: "text", text: JSON.stringify(result) }], isError: false });
        } catch (caught) {
          const e = caught as { code?: string; message?: string } | null;
          const error = caught instanceof DayError ? { code: caught.code, message: caught.message, ...caught.extra }
            : e && e.code ? { code: "unavailable", message: e.message } : { code: "internal", message: `Erreur interne : ${e && e.message}` };
          return ok(id, { content: [{ type: "text", text: JSON.stringify({ error }) }], isError: true });
        }
      }
      try {
        const text = await runTool(params.name, params.arguments || {}, ctx.store, opts);
        return ok(id, { content: [{ type: "text", text }], isError: false });
      } catch (caught) {
        const e = caught as Error & { code?: string };
        const message = e instanceof ToolError || (e && e.code) ? e.message : `Erreur interne : ${e && e.message}`;
        return ok(id, { content: [{ type: "text", text: message }], isError: true });
      }
    }
    case "resources/list": return ok(id, { resources: [] });
    case "prompts/list": return ok(id, { prompts: [] });
    default: return err(id, -32601, `Méthode non prise en charge : ${method}`);
  }
}

// Point d'entrée HTTP du point de terminaison MCP.
export async function handleMcpHttp(request: Request, ctx: McpContext): Promise<Response> {
  if (request.method === "GET" || request.method === "DELETE") {
    return new Response(null, { status: 405, headers: { Allow: "POST" } });
  }
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  let body: RpcMessage;
  try { body = await request.json(); } catch { return Response.json(err(null, -32700, "JSON invalide"), { status: 400 }); }
  const batch = Array.isArray(body);
  const replies = (await Promise.all((batch ? body : [body]).map((m: RpcMessage) => handleRpc(m, ctx)))).filter(Boolean);
  if (!replies.length) return new Response(null, { status: 202 });
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const v = request.headers.get("mcp-protocol-version");
  if (v) headers["MCP-Protocol-Version"] = v;
  return new Response(JSON.stringify(batch ? replies : replies[0]), { headers });
}
