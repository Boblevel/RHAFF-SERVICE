import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createHash } from "node:crypto";

const EXPECTED = {
  core: "25aa5034e1461e856b36ecdcb8236bb76de197a06c0265a6f9e13cbb76d6a206",
  visits1: "06027878775c6edd2ec57ece1824a1f9ed99d9072f7f46f73793880533f95708",
  visits2: "761f1eb2d85fc7a643680861dd1ca4d8b176b960d7f8d0c5b92e02b587458da9",
};

function decodeSecret(name, expectedSha) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing GitHub secret: ${name}`);
  const raw = zlib.gunzipSync(Buffer.from(value, "base64"));
  const sha = createHash("sha256").update(raw).digest("hex");
  if (sha !== expectedSha) throw new Error(`${name} integrity check failed`);
  return JSON.parse(raw.toString("utf8"));
}

function decodeJoinedSecret(names, expectedSha) {
  const value = names.map((name) => {
    const part = process.env[name];
    if (!part) throw new Error(`Missing GitHub secret: ${name}`);
    return part.trim();
  }).join("");
  const raw = zlib.gunzipSync(Buffer.from(value, "base64"));
  const sha = createHash("sha256").update(raw).digest("hex");
  if (sha !== expectedSha) throw new Error(`${names.join(" + ")} integrity check failed`);
  return JSON.parse(raw.toString("utf8"));
}

function sql(value) {
  if (value === null || value === undefined || value === "") return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  return "'" + String(value).replace(/\u0000/g, "").replaceAll("'", "''") + "'";
}

function requiredText(value, fallback = "") {
  const text = String(value ?? "").trim();
  return text || fallback;
}

const core = decodeSecret("RHAFF_SUPABASE_CORE_B64_GZ", EXPECTED.core);
const visits1 = decodeJoinedSecret(["RHAFF_SUPABASE_VISITS_1A_B64_GZ", "RHAFF_SUPABASE_VISITS_1B_B64_GZ"], EXPECTED.visits1);
const visits2 = decodeJoinedSecret(["RHAFF_SUPABASE_VISITS_2A_B64_GZ", "RHAFF_SUPABASE_VISITS_2B_B64_GZ"], EXPECTED.visits2);
const visits = [...visits1, ...visits2];

if (core?.format !== "rhaff-supabase-core-v1") throw new Error("Unexpected core migration format");
if (!Array.isArray(core.auth_users) || core.auth_users.length !== 24) throw new Error("Expected 24 auth users");
if (!Array.isArray(core.auth_identities) || core.auth_identities.length !== 24) throw new Error("Expected 24 auth identities");
if (!Array.isArray(core.user_profiles) || core.user_profiles.length !== 13) throw new Error("Expected 13 user profiles");
if (!Array.isArray(core.support_messages) || core.support_messages.length !== 12) throw new Error("Expected 12 support messages");
if (visits.length !== 1093) throw new Error("Expected 1093 site visits");

const usersById = new Map(core.auth_users.map((u) => [u.id, u]));
if (usersById.size !== core.auth_users.length) throw new Error("Duplicate Supabase user id detected");
const profileById = new Map(core.user_profiles.map((p) => [p.id, p]));
const identitiesByUser = new Map();
for (const identity of core.auth_identities) {
  if (!usersById.has(identity.user_id)) throw new Error("Orphan auth identity detected");
  const list = identitiesByUser.get(identity.user_id) || [];
  list.push(identity);
  identitiesByUser.set(identity.user_id, list);
}

const coreSql = [];
coreSql.push("-- RHAFF SERVICE: Supabase -> Cloudflare D1 core import");
coreSql.push("PRAGMA foreign_keys = ON;");

for (const user of core.auth_users) {
  const profile = profileById.get(user.id) || {};
  const identities = identitiesByUser.get(user.id) || [];
  const identityData = identities[0]?.identity_data || {};
  const meta = user.raw_user_meta_data || {};
  const email = requiredText(user.email).toLowerCase();
  if (!email) throw new Error(`Missing email for user ${user.id}`);
  const fallbackName = email.split("@")[0] || "Utilisateur";
  const name = requiredText(profile.full_name || meta.full_name || meta.name || identityData.full_name || identityData.name, fallbackName);
  const image = profile.avatar_url || meta.avatar_url || meta.picture || identityData.avatar_url || identityData.picture || null;
  const emailVerified = Boolean(user.email_confirmed_at || identityData.email_verified) ? 1 : 0;
  const createdAt = requiredText(user.created_at, new Date().toISOString());
  const updatedAt = requiredText(user.updated_at, createdAt);
  coreSql.push(`INSERT OR IGNORE INTO "user" ("id","name","email","emailVerified","image","createdAt","updatedAt") VALUES (` + [user.id,name,email,emailVerified,image,createdAt,updatedAt].map(sql).join(",") + ");");
}

for (const identity of core.auth_identities) {
  const user = usersById.get(identity.user_id);
  const sourceProvider = requiredText(identity.provider).toLowerCase();
  const providerId = sourceProvider === "email" ? "credential" : sourceProvider;
  if (!["credential", "google"].includes(providerId)) throw new Error(`Unsupported provider in migration: ${sourceProvider}`);
  const accountId = providerId === "credential" ? identity.user_id : requiredText(identity.provider_id || identity.identity_data?.sub);
  if (!accountId) throw new Error(`Missing provider account id for ${identity.id}`);
  const password = providerId === "credential" ? requiredText(user?.encrypted_password) : null;
  if (providerId === "credential" && !/^\$2[aby]\$/.test(password)) throw new Error(`Credential account ${identity.id} does not contain a Supabase bcrypt hash`);
  const createdAt = requiredText(identity.created_at || user?.created_at, new Date().toISOString());
  const updatedAt = requiredText(identity.updated_at || user?.updated_at, createdAt);
  coreSql.push(`INSERT OR IGNORE INTO "account" ("id","accountId","providerId","userId","accessToken","refreshToken","idToken","accessTokenExpiresAt","refreshTokenExpiresAt","scope","password","createdAt","updatedAt") VALUES (` + [identity.id,accountId,providerId,identity.user_id,null,null,null,null,null,null,password,createdAt,updatedAt].map(sql).join(",") + ");");
}

for (const message of core.support_messages) {
  if (!usersById.has(message.user_id)) throw new Error("Orphan support message detected");
  const role = message.role === "assistant" ? "assistant" : "user";
  const content = requiredText(message.content);
  const createdAt = requiredText(message.created_at, new Date().toISOString());
  if (!content) continue;
  const values = [message.user_id,role,content,createdAt].map(sql);
  coreSql.push(`INSERT INTO app_support_messages(user_id,role,content,created_at) VALUES (${values.join(",")});`);
}
coreSql.push("INSERT OR IGNORE INTO app_webhook_events(event_id,created_at) VALUES('migration:supabase:2026-09-14:core-v1',CURRENT_TIMESTAMP);");

const visitSql=[];
for (const visit of visits) {
  const page = requiredText(visit.page, "/");
  const referrer = visit.referrer || null;
  const userAgent = visit.user_agent || null;
  const width = Number.isInteger(Number(visit.screen_width)) ? Number(visit.screen_width) : null;
  const sessionId = visit.session_id || null;
  const createdAt = requiredText(visit.created_at, new Date().toISOString());
  const values=[page,referrer,userAgent,width,sessionId,createdAt].map(sql);
  visitSql.push(`INSERT INTO app_visits(page,referrer,user_agent,screen_width,session_id,created_at) VALUES (${values.join(",")});`);
}

const outDir=process.env.RHAFF_IMPORT_OUT || "/tmp/rhaff-supabase-import";
fs.rmSync(outDir,{recursive:true,force:true});
fs.mkdirSync(outDir,{recursive:true});
fs.writeFileSync(path.join(outDir,"00-core.sql"),coreSql.join("\n")+"\n");
const chunkSize=200;
for(let i=0;i<visitSql.length;i+=chunkSize){
  const part=Math.floor(i/chunkSize)+1;
  const tag=String(part).padStart(2,"0");
  const name=`${tag}-visits.sql`;
  const marker=`INSERT OR IGNORE INTO app_webhook_events(event_id,created_at) VALUES('migration:supabase:2026-09-14:visits-${tag}-v1',CURRENT_TIMESTAMP);`;
  fs.writeFileSync(path.join(outDir,name),visitSql.slice(i,i+chunkSize).join("\n")+"\n"+marker+"\n");
}
fs.writeFileSync(path.join(outDir,"99-marker.sql"),"INSERT OR IGNORE INTO app_webhook_events(event_id,created_at) VALUES('migration:supabase:2026-09-14:complete-v1',CURRENT_TIMESTAMP);\n");
console.log(`Prepared secure D1 import: ${core.auth_users.length} users, ${core.auth_identities.length} accounts, ${core.support_messages.length} support messages, ${visits.length} visits.`);
