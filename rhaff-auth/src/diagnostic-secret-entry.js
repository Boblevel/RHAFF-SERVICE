// RHAFF SERVICE: temporary read-only isolation of real secret bindings.
// This entrypoint deliberately does not import entry.js, index.js, app.js,
// Better Auth, SasPay or any other business module.
const REQUIRED = Object.freeze([
  'BETTER_AUTH_SECRET',
  'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET',
  'FACEBOOK_CLIENT_ID', 'FACEBOOK_CLIENT_SECRET',
  'SASPAY_SECRET_KEY', 'SASPAY_WEBHOOK_SECRET',
  'GROQ_API_KEY',
]);

function respond(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (request.method !== 'GET' || !['/', '/health'].includes(pathname)) {
      return respond({ error: 'staging_read_only' }, 404);
    }
    // Never print, hash, echo or persist secret values. Only count bindings.
    const secretCount = REQUIRED.reduce((n, name) =>
      n + (typeof env?.[name] === 'string' && env[name].length > 0 ? 1 : 0), 0);
    if (pathname === '/') {
      return respond({ ok: true, mode: 'minimal_with_real_secrets', secrets_configured: secretCount === REQUIRED.length });
    }
    if (secretCount !== REQUIRED.length || !env?.DB) {
      return respond({ ok: false, error: 'bindings_missing' }, 503);
    }
    try {
      const row = await env.DB.prepare('SELECT 1 AS probe').first();
      return respond({ ok: row?.probe === 1, database: row?.probe === 1,
        secrets_configured: true }, row?.probe === 1 ? 200 : 503);
    } catch {
      return respond({ ok: false, error: 'database_unavailable' }, 503);
    }
  },
};
