import { BASE_PRODUCTS } from './catalog-seed.js';
import {autoMaterial} from './v4-operations.js';

const ORIGINS = new Set(['https://rhaffservice.com','https://www.rhaffservice.com']);
const CATEGORIES = new Set(['comptes','vpn','ia','formation','streaming','social']);
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
const MAX = 200;
const BASE = new Map(BASE_PRODUCTS.map(p => {if(p.id!== 'vpn-premium')return [p.id,p];const {vpnOptions,price,wa,...rest}=p;return [p.id,{...rest,free:true,directUrl:"https://apkpure.com/p/com.barkatunnel.app",short:"Téléchargez gratuitement Barka Tunnel. Les abonnements VPN restent payants.",desc:"Application Barka Tunnel pour Android. Téléchargement gratuit ; les abonnements VPN sont disponibles dans l’application.",tags:["Téléchargement Android","Abonnements disponibles dans l’application"]}];}));
const FEATURE_ICONS_V13=new Set(["fa-box","fa-server","fa-network-wired","fa-gears","fa-bolt","fa-shield-halved","fa-shield-check","fa-graduation-cap","fa-user-shield","fa-wand-magic-sparkles","fa-film","fa-mobile-screen-button","fa-box-archive","fa-unlock","fa-infinity","fa-robot","fa-earth-africa","fa-cloud","fa-check","fa-star","fa-clock","fa-credit-card","fa-download","fa-headset","fa-code","fa-lock","fa-key","fa-user","fa-users","fa-envelope","fa-globe","fa-laptop","fa-desktop","fa-music","fa-video","fa-play","fa-paper-plane","fa-bag-shopping","fa-cart-shopping","fa-circle-info","fa-tag","fa-gift","fa-wifi","fa-gauge-high","fa-book","fa-image","fa-file","fa-file-pdf","fa-crown","fa-heart","fa-database","fa-calendar","fa-comments","fa-link","fa-rocket","fa-list-check","fa-money-bill-wave","fa-trophy","fa-circle-check","fa-palette","fa-pen-nib","fa-gamepad","fa-tv","fa-bell","fa-handshake","fa-arrow-trend-up","fa-ban","fa-book-open","fa-briefcase","fa-chart-column","fa-chart-line","fa-clapperboard","fa-coins","fa-comment-dots","fa-folder","fa-futbol","fa-gear","fa-laptop-code","fa-lightbulb","fa-magnifying-glass","fa-mobile-screen","fa-money-bill-trend-up","fa-phone","fa-satellite-dish","fa-share-nodes","fa-toolbox","fa-user-secret","fa-wrench"]);
const fields = ['name','short','desc'];
const kind = p => p.free ? 'free' : p.waSelect ? 'quote' : p.vpnOptions ? 'options' : 'fixed';
const fail = (error,status=400) => Response.json({error},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const ok = (data,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const text = (x,n,empty=false) => typeof x==='string' && x.length<=n && (empty||x.trim()) && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(x) ? x.trim() : null;
const money = x => Number.isSafeInteger(x)&&x>=1&&x<=5_000_000;

const ORIGINAL_REVIEW_ARCHIVES=[{"author":"Kofi Mensah","service":"APPLICATION NETFLIX CRACKER","rating":5,"comment":"L'Application Netflix Cracker fonctionne \u00e0 merveille sur mon t\u00e9l\u00e9phone Android et sur ma Smart TV ! Re\u00e7ue en moins de 10 minutes. Je recommande \u00e0 tous mes amis.","created_at":"2026-07-01T10:22:00Z","product_id":"netflix","country":"CI"},{"author":"Aminata Diallo","service":"FORMATION VPN ET VPS","rating":5,"comment":"La Formation VPN et VPS m'a tout appris de A \u00e0 Z. Maintenant je revends des abonnements et je g\u00e9n\u00e8re des revenus chaque mois. Merci Mr RHAFF !","created_at":"2026-07-04T14:10:00Z","product_id":"vpn-formation","country":"BF"},{"author":"Moussa Coulibaly","service":"FORMATION TRADING COMPLET","rating":5,"comment":"La Formation Trading Complet est vraiment bien expliqu\u00e9e, m\u00eame pour un d\u00e9butant comme moi. Les strat\u00e9gies sur le Forex m'ont permis de d\u00e9marrer sereinement.","created_at":"2026-07-08T09:05:00Z","product_id":"formation-trading","country":"CI"},{"author":"Fatoumata Ou\u00e9draogo","service":"FORMATION CR\u00c9ATION SITE WEB PRO","rating":5,"comment":"J'ai command\u00e9 la Formation Cr\u00e9ation Site Web Pro et j'ai cr\u00e9\u00e9 mon propre site boutique en 3 semaines. Qualit\u00e9 du contenu au top, vraiment professionnel !","created_at":"2026-07-11T16:33:00Z","product_id":"formation-web","country":"BF"},{"author":"Ibrahim Traor\u00e9","service":"INSTALLATION IPTV ILLIMIT\u00c9","rating":5,"comment":"Installation IPTV Illimit\u00e9 avec les matchs en direct, seulement 4000 XOF ! C'est le meilleur rapport qualit\u00e9-prix que j'ai trouv\u00e9. Fonctionne parfaitement sur ma Smart TV et mon PC.","created_at":"2026-07-15T11:48:00Z","product_id":"iptv","country":"CI"},{"author":"Mariama Sanogo","service":"DEPLOYEMENT BOT WHATSAPP","rating":5,"comment":"Le D\u00e9ploiement Bot WhatsApp a r\u00e9volutionn\u00e9 ma boutique ! J'automatise mes r\u00e9ponses et je gagne du temps. Service impeccable, livraison rapide !","created_at":"2026-07-18T08:17:00Z","product_id":"whatsapp-bot","country":"BF"},{"author":"S\u00e9kou Bamba","service":"CONNEXION ILLIMIT\u00c9","rating":5,"comment":"Connexion Illimit\u00e9e impeccable ! Stable m\u00eame aux heures de pointe sur Orange comme sur Moov-Africa. J'ai pris l'abonnement 1 mois et je suis tr\u00e8s satisfait du rapport qualit\u00e9-prix.","created_at":"2026-07-22T15:22:00Z","product_id":"vpn-premium","country":"SN"},{"author":"Awa Kon\u00e9","service":"ABONNEMENT D'OUTILS ET DIVERS","rating":5,"comment":"L'Abonnement d'Outils et Divers est exactement ce qu'il me fallait pour mon agence ! J'ai pu choisir directement ce dont j'avais besoin en contactant le support sur WhatsApp. Vraiment pratique.","created_at":"2026-07-27T10:44:00Z","product_id":"ia-tools-pro","country":"GN"}];
// Only the existing archive records are restored; deletion is final after the one-time migration.
function restoreReviewArchives(db,restoreExisting){
 const imported=Boolean(db.prepare("SELECT 1 FROM app_v4_settings WHERE key='review_archive_imported'").get());let count=0;
 const find=db.prepare("SELECT r.id,COALESCE(e.legacy,0) legacy FROM app_reviews r LEFT JOIN app_review_extras e ON e.review_id=r.id WHERE r.author=? AND r.comment=? AND COALESCE(r.service,'')=?");
 for(const r of ORIGINAL_REVIEW_ARCHIVES){
  const existing=find.get(r.author,r.comment,r.service||'');
  if(existing){if(existing.legacy&&restoreExisting){db.prepare('UPDATE app_review_extras SET product_id=COALESCE(product_id,?),country=COALESCE(country,?) WHERE review_id=?').run(r.product_id,r.country,existing.id);db.prepare('DELETE FROM app_hidden_reviews WHERE review_id=?').run(existing.id);}continue;}
  if(imported)continue; // Never resurrect deleted archive rows.
  const id=Number(db.prepare('INSERT INTO app_reviews(user_id,author,service,rating,comment,created_at) VALUES(NULL,?,?,?,?,?)').run(r.author,r.service,r.rating,r.comment,r.created_at).lastInsertRowid);
  db.prepare('INSERT INTO app_review_extras(review_id,country,product_id,legacy) VALUES(?,?,?,1)').run(id,r.country,r.product_id);
  db.prepare("INSERT OR IGNORE INTO app_v8_seen(scope,item,through_id) VALUES('reviews',?,1)").run(String(id));count++;
 }
 if(!imported)db.prepare("INSERT INTO app_v4_settings(key,value) VALUES('review_archive_imported','1')").run();
 return count;
}

export async function migrateAdmin(env) {
  const existingReviewSchema=Boolean(env.AUTH_DB?.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='app_review_extras'").get());
  for (const sql of [
    'CREATE TABLE IF NOT EXISTS app_catalog_deleted(product_id TEXT PRIMARY KEY,deleted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
    'CREATE TABLE IF NOT EXISTS app_catalog_versions (revision INTEGER PRIMARY KEY, changes_json TEXT NOT NULL, actor_id TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
    'CREATE TABLE IF NOT EXISTS app_admin_audit (id INTEGER PRIMARY KEY AUTOINCREMENT, actor_id TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
    'CREATE TABLE IF NOT EXISTS app_hidden_reviews (review_id INTEGER PRIMARY KEY)',
    'CREATE TABLE IF NOT EXISTS app_pending_reviews(review_id INTEGER PRIMARY KEY,FOREIGN KEY(review_id) REFERENCES app_reviews(id) ON DELETE CASCADE)',
    'CREATE TRIGGER IF NOT EXISTS trg_review_pending_delete AFTER DELETE ON app_reviews BEGIN DELETE FROM app_pending_reviews WHERE review_id=OLD.id; END',
    'CREATE TABLE IF NOT EXISTS app_review_extras(review_id INTEGER PRIMARY KEY,country TEXT,product_id TEXT,photo BLOB,legacy INTEGER NOT NULL DEFAULT 0 CHECK(legacy IN (0,1)),FOREIGN KEY(review_id) REFERENCES app_reviews(id) ON DELETE CASCADE)',
    'CREATE INDEX IF NOT EXISTS idx_review_product ON app_review_extras(product_id)',
    'CREATE TRIGGER IF NOT EXISTS trg_review_extras_delete AFTER DELETE ON app_reviews BEGIN DELETE FROM app_review_extras WHERE review_id=OLD.id; DELETE FROM app_hidden_reviews WHERE review_id=OLD.id; END',
    'CREATE TABLE IF NOT EXISTS app_v4_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL)',
    'CREATE TABLE IF NOT EXISTS app_v4_deleted(user_id TEXT PRIMARY KEY,deleted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)',
    'CREATE TABLE IF NOT EXISTS app_v7_hidden_orders(order_id INTEGER PRIMARY KEY)',
    "CREATE TABLE IF NOT EXISTS app_v7_tickets(user_id TEXT PRIMARY KEY,state TEXT NOT NULL CHECK(state IN ('human','bot')),revision INTEGER NOT NULL DEFAULT 0)",
    'CREATE TABLE IF NOT EXISTS app_v7_agent_messages(message_id INTEGER PRIMARY KEY)',
    'CREATE TABLE IF NOT EXISTS app_v8_seen(scope TEXT NOT NULL,item TEXT NOT NULL,through_id INTEGER NOT NULL,PRIMARY KEY(scope,item))',
    'CREATE TABLE IF NOT EXISTS app_v8_joined(user_id TEXT PRIMARY KEY)',
    "CREATE TABLE IF NOT EXISTS app_v13_withdrawal_details(withdrawal_id INTEGER PRIMARY KEY,request_id TEXT UNIQUE,fee INTEGER,net INTEGER,recipient TEXT,phone TEXT,method TEXT,resolved_at TEXT,actor_id TEXT,resolution TEXT)",
    "CREATE TABLE IF NOT EXISTS app_v13_display_names(user_id TEXT PRIMARY KEY,display_name TEXT NOT NULL)"
  ]) await env.DB.prepare(sql).run();
  if(env.AUTH_DB){const db=env.AUTH_DB;db.exec('BEGIN IMMEDIATE');try{
    if(!db.prepare("SELECT 1 FROM app_v4_settings WHERE key='catalog_v12_options'").get()){
      const row=db.prepare('SELECT revision,changes_json FROM app_catalog_versions ORDER BY revision DESC LIMIT 1').get();
      if(row){const changes=JSON.parse(row.changes_json),e=changes.find(p=>p.id==='ia-tools-pro'&&p.kind==='quote');if(e){const before=JSON.stringify(e);const added=["Suno Pro", "Gamma Pro", "Perplexity AI Pro", "Google AI Pro", "Crunchyroll", "Spotify Premium"];for(const label of added)if(!e.options.some(o=>o.label===label))e.options.push({label});if(e.options.length>30)throw Error('V12 : le catalogue sur devis dépasse 30 options');if(JSON.stringify(e)!==before)db.prepare('INSERT INTO app_catalog_versions(revision,changes_json,actor_id) VALUES(?,?,?)').run(row.revision+1,JSON.stringify(changes),'migration-v12');}}
      db.prepare("INSERT INTO app_v4_settings(key,value) VALUES('catalog_v12_options','1')").run();
    }
    if(!db.prepare("SELECT 1 FROM app_v4_settings WHERE key='review_archive_restore_v2'").get()){
      if(existingReviewSchema)restoreReviewArchives(db,true);
      db.prepare("INSERT INTO app_v4_settings(key,value) VALUES('review_archive_restore_v2','1')").run();
    }db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}}
}

function normalize(raw,original) {
  if (!raw || typeof raw!=='object' || Array.isArray(raw) || typeof raw.id!=='string' || !ID.test(raw.id) || ['constructor','prototype'].includes(raw.id)) throw Error('Identifiant invalide');
  const mode=raw.kind;
  if (original ? mode!==kind(original)&&!(kind(original)==='fixed'&&mode==='options') : !['fixed','options'].includes(mode)) throw Error('Type de produit invalide');
  const p={id:raw.id,kind:mode,active:raw.active===true};
  if(raw.position!==undefined){if(!Number.isSafeInteger(raw.position)||raw.position<1||raw.position>MAX)throw Error('Position invalide');p.position=raw.position;}
  if (typeof raw.active!=='boolean'||!CATEGORIES.has(raw.cat)) throw Error('Catégorie ou visibilité invalide');
  p.cat=raw.cat;
  for (const f of fields) { const v=text(raw[f],f==='desc'?4000:f==='short'?500:150,f!=='name'); if(v===null)throw Error('Texte invalide : '+f); p[f]=v; }
  if(raw.features!==undefined){if(!Array.isArray(raw.features)||raw.features.length>12)throw Error('Étiquettes invalides');p.features=raw.features.map(f=>{const label=text(f?.label,100);if(!label||!FEATURE_ICONS_V13.has(f?.icon))throw Error('Étiquette ou icône invalide');return {icon:f.icon,label};});}
  if(raw.productIcon!==undefined){if(!FEATURE_ICONS_V13.has(raw.productIcon))throw Error('Icône invalide');p.productIcon=raw.productIcon;}
  if(mode==='fixed'){if(!money(raw.price))throw Error('Prix invalide');p.price=raw.price;}
  if(mode==='options'||mode==='quote'){
    if(!Array.isArray(raw.options)||raw.options.length<1||raw.options.length>30)throw Error('Options invalides');
    const labels=new Set();p.options=raw.options.map(o=>{const label=text(o?.label,80);if(!label||labels.has(label))throw Error('Option invalide ou doublon');labels.add(label);if(mode==='options'&&!money(o.price))throw Error('Prix option invalide');return mode==='options'?{label,price:o.price}:{label};});
  }
  return p;
}
function editable(p){const k=kind(p);return {id:p.id,kind:k,active:true,cat:p.cat,name:p.name,short:p.short||'',desc:p.desc||'',...(k==='fixed'?{price:p.price}:k==='options'?{options:p.vpnOptions.map(({label,price})=>({label,price}))}:k==='quote'?{options:p.waSelect.map(label=>({label}))}:{})};}
function merge(e){
  const base=BASE.get(e.id);const initial=base?editable(base):null;
  if(!e.active)return null;
  const p={...(base||{id:e.id,icon:'fa-box',badge:'new',grad:'linear-gradient(135deg,#0f172a,#475569)',tags:[]}),name:e.name,short:e.short,desc:e.desc,cat:e.cat};
  if(e.features!==undefined)p.features=e.features;
  if(e.productIcon!==undefined)p.icon=e.productIcon;
  p.adminFields=fields.filter(f=>e.id==='vpn-premium'||!initial||initial[f]!==e[f]);
  if(e.kind==='fixed'){p.price=e.price;if(!initial||initial.price!==e.price||initial.name!==e.name)p.wa=`Bonjour, je souhaite commander ${e.name} (${e.price} XOF).`;}
  if(e.kind==='options'){
    delete p.free;delete p.directUrl;delete p.waSelect;
    if(!initial||JSON.stringify(initial.options)!==JSON.stringify(e.options)||initial.name!==e.name){p.vpnOptions=e.options.map(o=>({...o,wa:`Bonjour, je souhaite commander ${e.name} — ${o.label} (${o.price} XOF).`}));p.price=e.options[0].price;p.wa=`Bonjour, je souhaite commander ${e.name}.`;}
  }
  if(e.kind==='quote')p.waSelect=e.options.map(o=>o.label);
  return p;
}
export async function loadCatalog(env){
  const row=await env.DB.prepare('SELECT revision,changes_json FROM app_catalog_versions ORDER BY revision DESC LIMIT 1').first();
  const changes=(row?JSON.parse(row.changes_json):[]).map(e=>{if(e.id!=='vpn-premium'||e.kind==='free')return e;const {price,options,...rest}=e;return {...rest,kind:'free',short:"Téléchargez gratuitement Barka Tunnel. Les abonnements VPN restent payants.",desc:"Application Barka Tunnel pour Android. Téléchargement gratuit ; les abonnements VPN sont disponibles dans l’application."};});
  const entries=new Map([...BASE.values()].map(p=>[p.id,editable(p)]));
  for(const e of changes) entries.set(e.id,normalize(e,BASE.get(e.id)));
  const deleted=new Set((await env.DB.prepare('SELECT product_id FROM app_catalog_deleted').all()).results.map(r=>r.product_id));for(const id of deleted)entries.delete(id);
  const ordered=[...entries.values()].map((e,i)=>({...e,position:e.position??i+1})).sort((a,b)=>a.position-b.position);
  return {revision:row?Number(row.revision):0,entries:ordered,changes,products:ordered.map(merge).filter(Boolean)};
}
export async function paymentCatalog(env){
  const {revision,products}=await loadCatalog(env);
  const catalog=Object.create(null);
  for(const p of products){if(p.free||p.waSelect)continue;catalog[p.id]={name:p.name,...(p.vpnOptions?{options:Object.fromEntries(p.vpnOptions.map(o=>[o.label,o.price]))}:{price:p.price})};}
  return {revision,catalog};
}
async function gate(request,env,auth){
  let session;try{session=await auth.api.getSession({headers:request.headers});}catch{return null;}
  const email=String(session?.user?.email||'').trim().toLowerCase();
  const allowed=String(env.ADMIN_EMAILS||'').split(',').map(v=>v.trim().toLowerCase()).filter(Boolean);
  return session?.user?.id&&session.user.emailVerified&&allowed.includes(email)?session.user:null;
}
async function body(request){const raw=await request.text();if(raw.length>300000)throw Error('Requête trop volumineuse');return JSON.parse(raw);}
const TABLES={
  users:'SELECT u.id,u.name,u.email,u.emailVerified,u.createdAt,COALESCE(w.balance,0) balance FROM "user" u LEFT JOIN app_wallets w ON w.user_id=u.id WHERE NOT EXISTS(SELECT 1 FROM app_v4_deleted d WHERE d.user_id=u.id) ORDER BY u.createdAt DESC,u.id',
  orders:'SELECT o.id,o.ref,o.user_id,o.product_name,o.amount,o.status,COALESCE(p.provider,o.payment_source) payment_source,o.created_at FROM app_orders o LEFT JOIN app_payments p ON p.reference=o.ref ORDER BY o.id DESC',
  payments:'SELECT reference,user_id,product_name,amount,payment_kind,provider,status,created_at,finalized_at FROM app_payments WHERE rowid>COALESCE((SELECT CAST(value AS INTEGER) FROM app_v4_settings WHERE key=\'payments_floor\'),0) ORDER BY created_at DESC,reference',
  withdrawals:"SELECT w.id,w.user_id,u.name AS client_name,w.amount,w.status,w.created_at,d.fee,d.net,d.recipient,d.phone,d.method,d.resolved_at,d.resolution,CASE WHEN w.status<>'requested' OR EXISTS(SELECT 1 FROM app_v8_seen s WHERE s.scope='withdrawals' AND s.item=CAST(w.id AS TEXT)) THEN 1 ELSE 0 END seen FROM app_withdrawals w LEFT JOIN app_v13_withdrawal_details d ON d.withdrawal_id=w.id LEFT JOIN \"user\" u ON u.id=w.user_id ORDER BY w.id DESC",
  reviews:"SELECT r.id,r.author,r.service,r.rating,r.comment,r.created_at,e.country,e.product_id,COALESCE(e.legacy,0) legacy,CASE WHEN e.photo IS NOT NULL THEN 1 ELSE 0 END photo,CASE WHEN h.review_id IS NULL THEN 0 ELSE 1 END hidden,EXISTS(SELECT 1 FROM app_pending_reviews q WHERE q.review_id=r.id) pending,CASE WHEN r.id<=COALESCE((SELECT CAST(value AS INTEGER) FROM app_v4_settings WHERE key='reviews_seen'),0) OR EXISTS(SELECT 1 FROM app_v8_seen s WHERE s.scope='reviews' AND s.item=CAST(r.id AS TEXT)) THEN 1 ELSE 0 END seen FROM app_reviews r LEFT JOIN app_hidden_reviews h ON h.review_id=r.id LEFT JOIN app_review_extras e ON e.review_id=r.id ORDER BY r.id DESC",
  support:'SELECT id,user_id,role,content,created_at FROM app_support_messages ORDER BY id DESC',
  audit:'SELECT actor_id,action,target,created_at FROM app_admin_audit WHERE id>COALESCE((SELECT CAST(value AS INTEGER) FROM app_v4_settings WHERE key=\'audit_floor\'),0) UNION ALL SELECT actor_id,\'catalog_update\',CAST(revision AS TEXT),created_at FROM app_catalog_versions WHERE revision>COALESCE((SELECT CAST(value AS INTEGER) FROM app_v4_settings WHERE key=\'catalog_floor\'),0) ORDER BY created_at DESC'
};
async function dashboard(env){
  const queries={users:'SELECT COUNT(*) n FROM "user" WHERE id NOT IN (SELECT user_id FROM app_v4_deleted)',orders:'SELECT COUNT(*) n FROM app_orders',sales:'SELECT COALESCE(SUM(amount),0) n FROM app_orders WHERE status IN (\'paid\',\'delivered\')',paidOrders:'SELECT COUNT(*) n FROM app_orders WHERE status=\'paid\'',pendingPayments:"SELECT COUNT(*) n FROM app_payments WHERE status IN ('creating','pending') AND rowid>COALESCE((SELECT CAST(value AS INTEGER) FROM app_v4_settings WHERE key='payments_floor'),0)",wallets:'SELECT COALESCE(SUM(balance),0) n FROM app_wallets',withdrawals:'SELECT COUNT(*) n FROM app_withdrawals WHERE status=\'requested\'',visits:'SELECT COUNT(*) n FROM app_visits WHERE created_at>=datetime(\'now\',\'-30 days\')'};
  queries.openTickets="SELECT COUNT(*) n FROM app_v7_tickets t JOIN \"user\" u ON u.id=t.user_id WHERE t.state='human' AND NOT EXISTS(SELECT 1 FROM app_v4_deleted d WHERE d.user_id=t.user_id)";
  queries.newReviews="SELECT COUNT(*) n FROM app_reviews WHERE id>COALESCE((SELECT CAST(value AS INTEGER) FROM app_v4_settings WHERE key='reviews_seen'),0)";
  queries.unreadOrders="SELECT COUNT(*) n FROM app_orders o WHERE o.status IN ('paid','delivered') AND NOT EXISTS(SELECT 1 FROM app_v7_hidden_orders h WHERE h.order_id=o.id) AND NOT EXISTS(SELECT 1 FROM app_v8_seen s WHERE s.scope='orders' AND s.item=CAST(o.id AS TEXT))";
  queries.unreadWithdrawals="SELECT COUNT(*) n FROM app_withdrawals w WHERE w.status='requested' AND NOT EXISTS(SELECT 1 FROM app_v8_seen s WHERE s.scope='withdrawals' AND s.item=CAST(w.id AS TEXT))";
  queries.unreadReviews="SELECT COUNT(*) n FROM app_reviews r WHERE r.id>COALESCE((SELECT CAST(value AS INTEGER) FROM app_v4_settings WHERE key='reviews_seen'),0) AND NOT EXISTS(SELECT 1 FROM app_v8_seen s WHERE s.scope='reviews' AND s.item=CAST(r.id AS TEXT))";
  queries.unreadSupport='SELECT COUNT(DISTINCT m.user_id) n FROM app_support_messages m JOIN "user" u ON u.id=m.user_id WHERE m.role=\'user\' AND NOT EXISTS(SELECT 1 FROM app_v4_deleted d WHERE d.user_id=m.user_id) AND m.id>COALESCE((SELECT s.through_id FROM app_v8_seen s WHERE s.scope=\'support\' AND s.item=m.user_id),0)';
  queries.reviewMax='SELECT COALESCE(MAX(id),0) n FROM app_reviews';
  const result={};for(const [key,sql] of Object.entries(queries))result[key]=Number((await env.DB.prepare(sql).first()).n);
  const c=await loadCatalog(env);result.products=c.products.length;result.archived=c.entries.length-c.products.length;result.revision=c.revision;
  return result;
}
function auditedWrite(env,actor,action,target,fn){
  // Only the actual VPS SQLite adapter exposes AUTH_DB. Never emulate transactions with independent requests.
  const db=env.AUTH_DB;if(!db||typeof db.exec!=='function')throw Error('Transaction locale indisponible');
  db.exec('BEGIN IMMEDIATE');try{const changed=fn(db);if(!changed){db.exec('ROLLBACK');return false;}db.prepare('INSERT INTO app_admin_audit(actor_id,action,target) VALUES(?,?,?)').run(actor,action,String(target));db.exec('COMMIT');return true;}catch(e){try{db.exec('ROLLBACK');}catch{}throw e;}
}
export async function handleAdminCatalog(request,env,auth,url,validateReviewPhoto){
  const path=url.pathname,method=request.method;
  if(path==='/api/app/catalog'){
    if(method!=='GET')return fail('method_not_allowed',405);
    const {revision,products}=await loadCatalog(env);return ok({revision,products});
  }
  if(method!=='GET'&&!ORIGINS.has(request.headers.get('Origin')))return fail('origin_not_allowed',403);
  const user=await gate(request,env,auth);if(!user)return fail('admin_required',403);
  if(path==='/api/app/admin/me'&&method==='GET')return ok({name:user.name,email:user.email});
  if(path==='/api/app/admin/dashboard'&&method==='GET')return ok(await dashboard(env));
  if(path==='/api/app/admin/catalog'&&method==='GET'){const {revision,entries}=await loadCatalog(env);return ok({revision,entries:entries.map(e=>{const base=BASE.get(e.id);return {...e,productIcon:e.productIcon||(FEATURE_ICONS_V13.has(base?.icon)?base.icon:'fa-box'),features:e.features??[...(base?.tags||[]).map(t=>{const m=typeof t==='string'&&t.match(/^<i class="fa-solid (fa-[a-z0-9-]+)"><\/i>\s*(.*)$/);return m?{icon:FEATURE_ICONS_V13.has(m[1])?m[1]:'fa-box',label:m[2]}:{icon:'fa-box',label:String(t)};}),{icon:'fa-bolt',label:'Livraison rapide'}]};})});}
  if(path==='/api/app/admin/catalog-material'){const c=await loadCatalog(env);return autoMaterial(request,env,user,url,c.entries);}
  if(path==='/api/app/admin/catalog-delete'&&method==='POST'){
    let b;try{b=await body(request);}catch{return fail('invalid_json');}if(!ID.test(String(b.id||''))||b.confirm!==b.id)return fail('invalid_confirmation');
    const c=await loadCatalog(env);if(b.revision!==c.revision)return fail('catalog_conflict_reload',409);if(!c.entries.some(p=>p.id===b.id))return fail('not_found',404);
    const db=env.AUTH_DB;let key;
    const done=auditedWrite(env,user.id,'catalog_delete',b.id,d=>{
      const latest=d.prepare('SELECT COALESCE(MAX(revision),0) n FROM app_catalog_versions').get().n;if(latest!==c.revision)return false;
      key=d.prepare('SELECT image_key FROM app_product_images WHERE product_id=?').get(b.id)?.image_key;
      d.prepare('INSERT INTO app_catalog_deleted(product_id) VALUES(?)').run(b.id);
      d.prepare('DELETE FROM app_product_images WHERE product_id=?').run(b.id);d.prepare('DELETE FROM app_auto_products WHERE product_id=?').run(b.id);
      d.prepare('INSERT INTO app_catalog_versions(revision,changes_json,actor_id) VALUES(?,?,?)').run(c.revision+1,JSON.stringify(c.changes.filter(p=>p.id!==b.id)),user.id);return true;
    });if(!done)return fail('catalog_conflict_reload',409);
    let imageRemoved=true;if(key)try{await env.PRODUCT_IMAGES.delete(key);}catch{imageRemoved=false;}
    return ok({success:true,revision:c.revision+1,image_removed:imageRemoved});
  }
  if(path==='/api/app/admin/catalog'&&method==='POST'){
    let b,e;try{b=await body(request);e=normalize(b.product,BASE.get(b.product?.id));}catch(err){return fail(err.message);}
    const current=await loadCatalog(env);if(!Number.isSafeInteger(b.revision)||b.revision!==current.revision)return fail('catalog_conflict_reload',409);
    const old=current.entries.find(p=>p.id===e.id);if((await env.DB.prepare('SELECT 1 FROM app_catalog_deleted WHERE product_id=?').bind(e.id).first()))return fail('Identifiant supprimé définitivement',409);if(old&&old.kind!==e.kind&&!(b.convert_to_options===true&&old.kind==='fixed'&&e.kind==='options'))return fail('Type de produit non modifiable');if(old?.features!==undefined&&e.features===undefined)e.features=old.features;if(old?.productIcon!==undefined&&e.productIcon===undefined)e.productIcon=old.productIcon;
    if(!old&&current.entries.length>=MAX)return fail('Limite produits atteinte');
    let changes=current.changes.filter(p=>p.id!==e.id);
    if(e.position!==undefined){const ordered=current.entries.filter(p=>p.id!==e.id);ordered.splice(Math.min(e.position-1,ordered.length),0,e);changes=ordered.map((p,i)=>({...p,position:i+1}));}else{if(old?.position!==undefined)e.position=old.position;changes.push(e);}
    try{await env.DB.prepare('INSERT INTO app_catalog_versions(revision,changes_json,actor_id) VALUES(?,?,?)').bind(current.revision+1,JSON.stringify(changes),user.id).run();}catch(err){if(/UNIQUE|constraint/i.test(String(err)))return fail('catalog_conflict_reload',409);throw err;}
    return ok({revision:current.revision+1,product:e});
  }
  const m=path.match(/^\/api\/app\/admin\/([a-z]+)$/);
  if(m&&method==='GET'&&Object.hasOwn(TABLES,m[1])){
    const page=Number(url.searchParams.get('page')||0);if(!Number.isSafeInteger(page)||page<0||page>100000)return fail('invalid_page');
    if(m[1]==='orders'){
      const q=String(url.searchParams.get('q')||'').trim().slice(0,160), archived=url.searchParams.get('archived')==='1';
      const sql=`SELECT o.id,o.ref,o.user_id,o.product_name,o.amount,o.status,COALESCE(p.provider,o.payment_source) payment_source,o.created_at,CASE WHEN d.user_id IS NOT NULL THEN 'Compte supprimé' ELSE COALESCE(u.name,'Client inconnu') END client_name,EXISTS(SELECT 1 FROM app_v8_seen s WHERE s.scope='orders' AND s.item=CAST(o.id AS TEXT)) seen FROM app_orders o LEFT JOIN app_payments p ON p.reference=o.ref LEFT JOIN "user" u ON u.id=o.user_id LEFT JOIN app_v4_deleted d ON d.user_id=o.user_id LEFT JOIN app_v7_hidden_orders h ON h.order_id=o.id WHERE o.status IN ('paid','delivered') AND ${archived?'h.order_id IS NOT NULL':'h.order_id IS NULL'} AND (?='' OR instr(lower(o.ref),lower(?))>0 OR instr(lower(o.product_name),lower(?))>0 OR (d.user_id IS NULL AND (instr(lower(COALESCE(u.name,'')),lower(?))>0 OR instr(lower(COALESCE(u.email,'')),lower(?))>0))) ORDER BY o.id DESC LIMIT 7 OFFSET ?`;
      const rows=(await env.DB.prepare(sql).bind(q,q,q,q,q,page*6).all()).results||[];return ok({rows:rows.slice(0,6),more:rows.length>6,page});
    }
    if(m[1]==='audit'){
      const sql=`SELECT 'action' kind,a.id,a.actor_id,COALESCE(u.name,'Administrateur') actor_name,a.action,a.target,a.created_at FROM app_admin_audit a LEFT JOIN "user" u ON u.id=a.actor_id WHERE a.id>COALESCE((SELECT CAST(value AS INTEGER) FROM app_v4_settings WHERE key='audit_floor'),0) UNION ALL SELECT 'catalog' kind,c.revision id,c.actor_id,COALESCE(u.name,'Administrateur') actor_name,'catalog_update' action,CAST(c.revision AS TEXT) target,c.created_at FROM app_catalog_versions c LEFT JOIN "user" u ON u.id=c.actor_id WHERE c.revision>COALESCE((SELECT CAST(value AS INTEGER) FROM app_v4_settings WHERE key='catalog_floor'),0) ORDER BY created_at DESC,id DESC,kind LIMIT 51 OFFSET ?`;
      const rows=(await env.DB.prepare(sql).bind(page*50).all()).results||[];return ok({rows:rows.slice(0,50),more:rows.length>50,page});
    }
    const rows=(await env.DB.prepare(TABLES[m[1]]+' LIMIT ? OFFSET ?').bind(51,page*50).all()).results||[];return ok({rows:rows.slice(0,50),more:rows.length>50,page});
  }
  if(path==='/api/app/admin/order-deliver'&&method==='POST'){
    let b;try{b=await body(request);}catch{return fail('invalid_json');}if(!Number.isSafeInteger(b.id)||b.id<1)return fail('invalid_id');
    const changed=auditedWrite(env,user.id,'order_delivered',b.id,db=>Number(db.prepare("UPDATE app_orders SET status='delivered' WHERE id=? AND status='paid'").run(b.id).changes)===1);return changed?ok({success:true}):fail('order_not_paid_or_already_delivered',409);
  }
  if(path==='/api/app/admin/review-photo'&&method==='POST'){
    let b;try{b=await body(request);}catch{return fail('invalid_json');}
    if(!b||!Number.isSafeInteger(b.id)||b.id<1||typeof b.photo_data!=='string')return fail('invalid_review');
    const photo=validateReviewPhoto(b.photo_data);if(!photo)return fail('invalid_photo',400);
    let quota=false;
    const changed=auditedWrite(env,user.id,'review_photo_updated',b.id,db=>{
      if(!db.prepare('SELECT 1 FROM app_reviews WHERE id=?').get(b.id))return false;
      const used=Number(db.prepare('SELECT COALESCE(SUM(length(photo)),0) n FROM app_review_extras WHERE review_id<>?').get(b.id).n);
      if(used+photo.length>32*1024*1024){quota=true;return false;}
      db.prepare('INSERT INTO app_review_extras(review_id,photo) VALUES(?,?) ON CONFLICT(review_id) DO UPDATE SET photo=excluded.photo').run(b.id,photo);return true;
    });
    return quota?fail('photo_quota_reached',507):changed?ok({success:true}):fail('not_found',404);
  }
  if(path==='/api/app/admin/review-delete'&&method==='POST'){
    let b;try{b=await body(request);}catch{return fail('invalid_json');}if(!Number.isSafeInteger(b.id)||b.id<1||b.confirm!==true)return fail('invalid_confirmation');
    const changed=auditedWrite(env,user.id,'review_deleted',b.id,db=>{const deleted=db.prepare('DELETE FROM app_reviews WHERE id=?').run(b.id);if(!deleted.changes)return false;db.prepare('DELETE FROM app_review_extras WHERE review_id=?').run(b.id);db.prepare('DELETE FROM app_hidden_reviews WHERE review_id=?').run(b.id);db.prepare("DELETE FROM app_v8_seen WHERE scope='reviews' AND item=?").run(String(b.id));return true;});return changed?ok({success:true}):fail('not_found',404);
  }
  if(path==='/api/app/admin/review-import-archive'&&method==='POST'){
    let count=0;const changed=auditedWrite(env,user.id,'review_archive_import','legacy',db=>{if(db.prepare("SELECT 1 FROM app_v4_settings WHERE key='review_archive_imported'").get())return false;count=restoreReviewArchives(db,false);return true;});return changed?ok({success:true,count}):ok({success:true,count:0,already_imported:true});
  }
  if(path==='/api/app/admin/review-visibility'&&method==='POST'){
    let b;try{b=await body(request);}catch{return fail('invalid_json');}if(!Number.isSafeInteger(b.id)||b.id<1||typeof b.hidden!=='boolean')return fail('invalid_review');
    const changed=auditedWrite(env,user.id,b.hidden?'review_hidden':'review_restored',b.id,db=>{if(!db.prepare('SELECT 1 FROM app_reviews WHERE id=?').get(b.id))return false;if(b.hidden)return Number(db.prepare('INSERT OR IGNORE INTO app_hidden_reviews(review_id) VALUES(?)').run(b.id).changes)===1;const pending=db.prepare('DELETE FROM app_pending_reviews WHERE review_id=?').run(b.id).changes;const hidden=db.prepare('DELETE FROM app_hidden_reviews WHERE review_id=?').run(b.id).changes;return Number(pending)>0||Number(hidden)>0;});return changed?ok({success:true}):fail('review_not_found_or_unchanged',409);
  }
  return fail('not_found',404);
}
