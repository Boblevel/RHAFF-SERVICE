// RHAFF SERVICE: a single entry point for staging and final production routing.
// The original backend is imported without rewriting its business logic.
// Load the existing protected entrypoint; it catches backend import/runtime failures.
import application from './entry.js';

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
    if (!isLive) {
      if (request.method !== 'GET' || (url.pathname !== '/' && url.pathname !== '/health')) {
        return denied();
      }
    }
    return application.fetch(request, env, ctx);
  },
};
