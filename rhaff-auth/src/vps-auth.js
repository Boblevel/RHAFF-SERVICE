import { betterAuth } from "better-auth";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { getMigrations } from "better-auth/db/migration";
import bcrypt from "bcryptjs";
const waitUntil = (promise) => Promise.resolve(promise).catch(() => console.error("Background task failed"));
import { handleAppRequest, migrateAppSchema } from "./app.js";
import { accountRestricted, captureLogin, signal } from "./admin-operations.js";

const AUTH_BASE_URL = "https://auth.rhaffservice.com";
const SITE_ORIGINS = new Set([
  "https://rhaffservice.com",
  "https://www.rhaffservice.com",
]);

const encoder = new TextEncoder();
const authCache = new WeakMap();

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      ...extraHeaders,
    },
  });
}

function isAllowedOrigin(origin) {
  return !origin || SITE_ORIGINS.has(origin);
}

function addCors(response, origin) {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Frame-Options", "DENY");
  if (origin && SITE_ORIGINS.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Vary", "Origin");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function preflight(origin) {
  if (!origin || !SITE_ORIGINS.has(origin)) {
    return new Response(null, { status: 403 });
  }
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
    },
  });
}

function safeEqual(left, right) {
  const a = encoder.encode(String(left ?? ""));
  const b = encoder.encode(String(right ?? ""));
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function sendResendEmail(env, { to, subject, text, html }) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    throw new Error("Email delivery is not configured");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [to],
      subject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Email provider error", response.status, detail.slice(0, 200));
    throw new Error("Unable to send authentication email");
  }
}

async function verifyMigratedPassword({ hash, password }) {
  if (/^\$2[aby]\$/.test(String(hash || ""))) {
    return bcrypt.compare(password, hash);
  }
  return verifyPassword({ hash, password });
}

function createAuth(env) {
  if (!env.DB) throw new Error("Missing D1 binding: DB");
  if (!env.BETTER_AUTH_SECRET || env.BETTER_AUTH_SECRET.length < 32) {
    throw new Error("BETTER_AUTH_SECRET must contain at least 32 characters");
  }

  const socialProviders = {};
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    socialProviders.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    };
  }
  if (env.FACEBOOK_CLIENT_ID && env.FACEBOOK_CLIENT_SECRET) {
    socialProviders.facebook = {
      clientId: env.FACEBOOK_CLIENT_ID,
      clientSecret: env.FACEBOOK_CLIENT_SECRET,
    };
  }

  const emailReady = Boolean(env.RESEND_API_KEY && env.EMAIL_FROM);
  const requireEmailVerification =
    emailReady && String(env.REQUIRE_EMAIL_VERIFICATION ?? "false").toLowerCase() === "true";

  return betterAuth({
    appName: "Mr RHAFF SERVICE",
    baseURL: AUTH_BASE_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: env.AUTH_DB,
    trustedOrigins: [...SITE_ORIGINS],
    socialProviders,
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      requireEmailVerification,
      revokeSessionsOnPasswordReset: true,
      password: {
        hash: hashPassword,
        verify: verifyMigratedPassword,
      },
      ...(emailReady
        ? {
            sendResetPassword: async ({ user, url }) => {
              const safeUrl = escapeHtml(url);
              await waitUntil(
                sendResendEmail(env, {
                  to: user.email,
                  subject: "Réinitialisation du mot de passe — Mr RHAFF SERVICE",
                  text: `Réinitialise ton mot de passe : ${url}`,
                  html: `<p>Réinitialise ton mot de passe Mr RHAFF SERVICE :</p><p><a href="${safeUrl}">Changer mon mot de passe</a></p>`,
                }),
              );
            },
          }
        : {}),
    },
    ...(emailReady
      ? {
          emailVerification: {
            sendOnSignUp: true,
            autoSignInAfterVerification: true,
            expiresIn: 3600,
            sendVerificationEmail: async ({ user, url }) => {
              const safeUrl = escapeHtml(url);
              await waitUntil(
                sendResendEmail(env, {
                  to: user.email,
                  subject: "Confirme ton adresse e-mail — Mr RHAFF SERVICE",
                  text: `Confirme ton adresse e-mail : ${url}`,
                  html: `<p>Confirme ton adresse e-mail pour Mr RHAFF SERVICE :</p><p><a href="${safeUrl}">Confirmer mon e-mail</a></p>`,
                }),
              );
            },
          },
        }
      : {}),
    account: {
      encryptOAuthTokens: true,
    },
    databaseHooks: {
      session: { create: { before: async (session) => {
        if (accountRestricted(env, session.userId)) { signal(env, session.userId, 'blocked_login'); return false; }
      } } },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      storage: "database",
    },
    advanced: {
      useSecureCookies: true,
      ipAddress: {
        ipAddressHeaders: ["x-real-ip"],
      },
      database: {
        validateSchema: true,
      },
      backgroundTasks: {
        handler: waitUntil,
      },
    },
    experimental: {
      instrumentation: { enabled: false },
    },
    logger: {
      level: "warn",
    },
  });
}

function getAuth(env) {
  let auth = authCache.get(env);
  if (!auth) {
    auth = createAuth(env);
    authCache.set(env, auth);
  }
  return auth;
}

async function migrate(request, env) {
  const authorization = request.headers.get("Authorization") || "";
  const supplied = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";

  if (!env.MIGRATION_TOKEN || !safeEqual(supplied, env.MIGRATION_TOKEN)) {
    return json({ error: "not_found" }, 404);
  }

  let stage = "better_auth";
  try {
    const auth = getAuth(env);
    const { runMigrations } = await getMigrations(auth.options);
    await runMigrations();
    stage = "app_schema";
    await migrateAppSchema(env);
    return json({ ok: true, migration: "applied", app_schema: true });
  } catch (error) {
    // Only reachable with the migration bearer token. Never log credentials.
    const name = error instanceof Error ? error.name : "Error";
    const message = error instanceof Error ? error.message : String(error);
    console.error("RHAFF migration failed", stage, name, message);
    return json({ ok: false, error: "migration_failed", stage, name,
      detail: message.slice(0, 240) }, 500);
  }
}

async function health(env) {
  if (!env.DB) {
    return json({ ok: false, database: false }, 503);
  }

  try {
    const row = await env.DB.prepare("SELECT 1 AS ok").first();
    const appTable = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='app_wallets'",
    ).first();
    const healthy = row?.ok === 1;
    return json({
      ok: healthy,
      database: healthy,
      app_schema: appTable?.name === "app_wallets",
      storage: Boolean(env.PRODUCT_IMAGES),
      payment: Boolean(env.SASPAY_SECRET_KEY && env.SASPAY_WEBHOOK_SECRET),
      assistant: Boolean(env.GROQ_API_KEY),
      admin_images: Boolean(env.ADMIN_EMAILS),
      auth_url: AUTH_BASE_URL,
      email_password: true,
      google: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
      facebook: Boolean(env.FACEBOOK_CLIENT_ID && env.FACEBOOK_CLIENT_SECRET),
      email_delivery: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
    }, healthy ? 200 : 503);
  } catch (error) {
    console.error("D1 health check failed", error instanceof Error ? error.message : error);
    return json({ ok: false, database: false }, 503);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") return preflight(origin);

    if (url.pathname === "/health" && request.method === "GET") {
      return addCors(await health(env), origin);
    }

    if (url.pathname === "/__admin/migrate" && request.method === "POST") {
      return addCors(await migrate(request, env), origin);
    }

    if (url.pathname === "/" && request.method === "GET") {
      return addCors(json({ ok: true, service: "rhaff-auth" }), origin);
    }

    const isWebhook = ["/api/webhooks/saspay","/api/webhooks/alphapay"].includes(url.pathname);
    const isMedia = url.pathname.startsWith("/media/");
    const isAppApi = url.pathname.startsWith("/api/app/") || url.pathname.startsWith("/api/payments/");

    if (isWebhook || isMedia || isAppApi) {
      // Browser mutations must originate from the site. Provider webhooks remain signature-verified.
      if(isAppApi && request.method !== 'GET' && request.method !== 'HEAD' && (!origin || !SITE_ORIGINS.has(origin))) return json({error:'origin_not_allowed'},403);
      if (!isWebhook && !isMedia && !isAllowedOrigin(origin)) {
        return json({ error: "origin_not_allowed" }, 403);
      }
      const auth = getAuth(env);
      const response = await handleAppRequest(request, env, auth);
      return addCors(response, origin);
    }

    if (!url.pathname.startsWith("/api/auth/")) {
      return addCors(json({ error: "not_found" }, 404), origin);
    }

    if (!isAllowedOrigin(origin)) {
      return json({ error: "origin_not_allowed" }, 403);
    }

    try {
      const auth = getAuth(env);
      const loginCopy = request.method === 'POST' && url.pathname === '/api/auth/sign-in/email' ? request.clone() : null;
      const response = await auth.handler(request);
      if (loginCopy) await captureLogin(env, loginCopy, response);
      return addCors(response, origin);
    } catch (error) {
      console.error("Auth request failed", error instanceof Error ? error.message : error);
      return addCors(json({ error: "auth_unavailable" }, 503), origin);
    }
  },
};
