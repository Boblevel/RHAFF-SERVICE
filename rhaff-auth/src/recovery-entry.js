// RHAFF SERVICE recovery guard: diagnostic-only access to the existing backend.
// Never expose authentication, payment, migration or application routes while
// this Worker is attached to the production D1 database during staging.
import productionHandler from "./entry.js";

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (request.method !== "GET" || (pathname !== "/" && pathname !== "/health")) {
      return new Response(JSON.stringify({ error: "staging_read_only" }), {
        status: 404,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        },
      });
    }
    return productionHandler.fetch(request, env, ctx);
  },
};
