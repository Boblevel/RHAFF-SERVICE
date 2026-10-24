// RHAFF SERVICE: a single entry point for staging and final production routing.
// The original backend is imported without rewriting its business logic.
// Load the existing protected entrypoint; it catches backend import/runtime failures.
// Defer imports until AFTER the staging route guard. A failure to load the
// original backend is handled as a controlled 503 rather than an uncaught 1101.
let applicationPromise;
async function getApplication() {
  if (!applicationPromise) {
    applicationPromise = import('./entry.js')
      .then(module => module.default)
      .catch(error => {
        applicationPromise = undefined;
        throw error;
      });
  }
  return applicationPromise;
}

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
    try {
      const application = await getApplication();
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
