// RHAFF SERVICE: staging gate + full backend, with a static module graph.
// Wrangler must bundle the application at deploy time; no request-scoped
// dynamic-import Promise is stored between Cloudflare Worker invocations.
import application from './index.js';

const PRODUCTION_HOST = 'auth.rhaffservice.com';

function denied() {
  return new Response(JSON.stringify({ error: 'staging_read_only' }), {
    status: 404,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Two conditions must be true to enable any account/payment endpoint:
    // (1) production mode explicitly enabled in the Worker configuration;
    // (2) request served on the exact original authenticated domain.
    const isLive = env?.RHAFF_RECOVERY_MODE === 'live' && url.hostname === PRODUCTION_HOST;
    if (isLive && url.pathname === "/__admin/migrate") return denied();
    if (!isLive) {
      const isMigration = url.hostname === PRODUCTION_HOST && request.method === 'POST' && url.pathname === '/__admin/migrate';
      if (!isMigration && (request.method !== 'GET' || (url.pathname !== '/' && url.pathname !== '/health'))) {
        return denied();
      }
    }
    try {
      return await application.fetch(request, env, ctx);
    } catch (error) {
      // Never include error messages or credentials in a public response.
      console.error('RHAFF_ENTRY_LOAD_FAILED', error instanceof Error ? error.name : 'Error');
      return new Response(JSON.stringify({ ok: false, error: 'backend_unavailable' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
  },
};
