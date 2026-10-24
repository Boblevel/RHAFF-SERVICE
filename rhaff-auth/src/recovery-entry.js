// RHAFF SERVICE — independent recovery health checks only.
// IMPORTANT: Do not import the production backend here: this staging Worker
// checks the Cloudflare runtime and the existing D1 binding in isolation.
// All payment, account, auth, webhook and migration endpoints remain blocked.

function reply(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export default {
  async fetch(request, env) {
    const pathname = new URL(request.url).pathname;
    if (request.method !== "GET" || (pathname !== "/" && pathname !== "/health")) {
      return reply({ error: "staging_read_only" }, 404);
    }

    if (pathname === "/") {
      return reply({ ok: true, service: "rhaff-auth-recovery", staging: true });
    }

    if (typeof env?.DB?.prepare !== "function") {
      return reply({ ok: false, database: false }, 503);
    }
    try {
      // Constant-only query: do not read customer rows or modify data.
      const row = await env.DB.prepare("SELECT 1 AS ok").first();
      const ok = row?.ok === 1;
      return reply({ ok, database: ok }, ok ? 200 : 503);
    } catch (error) {
      console.error("RHAFF_RECOVERY_D1_CHECK", error instanceof Error ? error.name : "Error");
      return reply({ ok: false, database: false }, 503);
    }
  },
};
