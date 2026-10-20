// Small boundary around the original handler. Unexpected module-load errors
// are reported as controlled 503 responses rather than uncaught Worker 1101s.
let handlerPromise;

function loadHandler() {
  if (!handlerPromise) {
    handlerPromise = import("./index.js").then((module) => module.default).catch((error) => {
      handlerPromise = undefined; // A transient runtime failure may recover.
      throw error;
    });
  }
  return handlerPromise;
}

function hasDiagnosticAccess(request, env) {
  const secret = String(env?.MIGRATION_TOKEN || "");
  const header = request.headers.get("Authorization") || "";
  if (secret.length < 32 || !header.startsWith("Bearer ")) return false;
  const given = header.slice(7);
  if (given.length !== secret.length) return false;
  let diff = 0;
  for (let i = 0; i < secret.length; i += 1) diff |= secret.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

export default {
  async fetch(request, env, ctx) {
    try {
      const handler = await loadHandler();
      return await handler.fetch(request, env, ctx);
    } catch (error) {
      const name = error instanceof Error ? error.name : "Error";
      const message = error instanceof Error ? error.message : String(error);
      console.error("RHAFF_RUNTIME_ERROR", name, error instanceof Error ? error.stack : message);
      const body = { ok: false, error: "backend_unavailable" };
      // Only the secret-bearing deployment workflow sees error detail.
      if (hasDiagnosticAccess(request, env)) {
        body.type = name;
        body.detail = message.slice(0, 240);
      }
      return new Response(JSON.stringify(body), {
        status: 503,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
  },
};
