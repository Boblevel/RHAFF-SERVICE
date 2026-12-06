import {migrateV4,opsV4,deleteClientV4,deliveryResponse} from './v4-operations.js';
// VPS SQLite only. Private deliveries never use the public product image store.
const ORIGINS=new Set(['https://rhaffservice.com','https://www.rhaffservice.com']);
const LIMIT=5*1024*1024;
const out=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const err=(error,status=400)=>out({error},status);
const admins=env=>String(env.ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
const allowed=(env,email)=>admins(env).includes(String(email||'').trim().toLowerCase());
const dbOf=env=>{if(!env.AUTH_DB)throw Error('SQLite required');return env.AUTH_DB;};
export async function migrateOperations(env){
  for(const sql of [
    "CREATE TABLE IF NOT EXISTS app_account_controls(user_id TEXT PRIMARY KEY,state TEXT NOT NULL CHECK(state IN ('blocked','archived')),reason TEXT NOT NULL,actor_id TEXT NOT NULL,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)",
    "CREATE TABLE IF NOT EXISTS app_security_signals(user_id TEXT NOT NULL,kind TEXT NOT NULL,bucket INTEGER NOT NULL,hits INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,kind,bucket))",
    "CREATE TABLE IF NOT EXISTS app_order_deliveries(id TEXT PRIMARY KEY,order_id INTEGER NOT NULL,actor_id TEXT NOT NULL,note TEXT NOT NULL,filename TEXT,bytes INTEGER NOT NULL DEFAULT 0,payload BLOB,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(order_id) REFERENCES app_orders(id))",
    "CREATE INDEX IF NOT EXISTS idx_app_order_deliveries_order ON app_order_deliveries(order_id,created_at)",
    "CREATE INDEX IF NOT EXISTS idx_app_security_signals_bucket ON app_security_signals(bucket)",
    `CREATE TRIGGER IF NOT EXISTS trg_app_restricted_session BEFORE INSERT ON "session" WHEN EXISTS(SELECT 1 FROM app_account_controls WHERE user_id=NEW.userId) BEGIN SELECT RAISE(ABORT, 'ACCOUNT_RESTRICTED'); END`
  ])await env.DB.prepare(sql).run();
  migrateV4(env);
}
export function accountRestricted(env,id){return Boolean(id&&dbOf(env).prepare('SELECT 1 FROM app_account_controls WHERE user_id=?').get(id));}
export function signal(env,id,kind){if(!id)return;try{const db=dbOf(env),bucket=Math.floor(Date.now()/3600000);db.prepare('INSERT INTO app_security_signals(user_id,kind,bucket) VALUES(?,?,?) ON CONFLICT(user_id,kind,bucket) DO UPDATE SET hits=MIN(hits+1,1000000)').run(id,kind,bucket);db.prepare('DELETE FROM app_security_signals WHERE bucket<?').run(bucket-720);}catch{console.warn('Security signal unavailable');}}
export async function captureLogin(env,request,response){if(request.method!=='POST'||new URL(request.url).pathname!=='/api/auth/sign-in/email'||![401,403,429].includes(response.status))return;try{const data=await request.json();if(typeof data.email!=='string'||data.email.length>320)return;const u=dbOf(env).prepare('SELECT id FROM "user" WHERE lower(email)=?').get(data.email.trim().toLowerCase());if(u)signal(env,u.id,'login_rejected');}catch{}}
const rowUser=(db,id)=>db.prepare('SELECT u.id,u.name,u.email,u.emailVerified,u.createdAt,COALESCE(w.balance,0) balance,COALESCE(c.state,\'active\') state,c.reason FROM "user" u LEFT JOIN app_wallets w ON w.user_id=u.id LEFT JOIN app_account_controls c ON c.user_id=u.id WHERE u.id=?').get(id);
const getSession=async(auth,request)=>{try{return await auth.api.getSession({headers:request.headers});}catch{return null;}};
function tx(db,fn){db.exec('BEGIN IMMEDIATE');try{const x=fn();db.exec('COMMIT');return x;}catch(e){db.exec('ROLLBACK');throw e;}}
function audit(db,actor,action,target){db.prepare('INSERT INTO app_admin_audit(actor_id,action,target) VALUES(?,?,?)').run(actor,action,String(target));}
function pageOf(url){const p=Number(url.searchParams.get('page')||0);return Number.isSafeInteger(p)&&p>=0&&p<=100000?p:null;}
const pageData=(rows,page)=>out({rows:rows.slice(0,50),more:rows.length>50,page});
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=128;
const orderId=x=>Number.isSafeInteger(x)&&x>0;
const metadata='id,order_id,note,filename,bytes,created_at,expires_at,purged';
export function operationPath(path){return path==='/api/app/deliveries'||path==='/api/app/delivery-download'||path.startsWith('/api/app/admin/ops/');}
export async function handleOperations(request,env,auth,url){
  const db=dbOf(env),path=url.pathname,method=request.method,s=await getSession(auth,request),u=s?.user;
  if(!u?.id)return err('unauthorized',401);
  if(accountRestricted(env,u.id))return err('account_restricted',403);
  if(path==='/api/app/deliveries'&&method==='GET'){
    const ref=url.searchParams.get('ref')||'';if(!ref||ref.length>160)return err('invalid_reference');
    const order=db.prepare("SELECT ref,product_name,amount,status,created_at FROM app_orders WHERE user_id=? AND ref=? AND status IN ('paid','delivered')").get(u.id,ref);if(!order)return out({order:null,rows:[]});
    return out({order,rows:db.prepare('SELECT d.id,d.note,d.filename,d.bytes,d.created_at,d.expires_at,d.purged FROM app_order_deliveries d JOIN app_orders o ON o.id=d.order_id WHERE o.user_id=? AND o.ref=? AND o.status IN (\'paid\',\'delivered\') ORDER BY d.created_at,d.id').all(u.id,ref)});
  }
  if(path==='/api/app/delivery-download'&&method==='GET'){
    const id=url.searchParams.get('id');if(!validId(id))return err('not_found',404);
    const d=db.prepare('SELECT d.filename,COALESCE(d.payload,CASE WHEN d.purged=0 THEN a.payload END) payload,d.file_key,d.expires_at,d.purged,d.bytes FROM app_order_deliveries d JOIN app_orders o ON o.id=d.order_id LEFT JOIN app_auto_links l ON l.delivery_id=d.id LEFT JOIN app_auto_assets a ON a.id=l.asset_id WHERE d.id=? AND o.user_id=? AND o.status IN (\'paid\',\'delivered\')').get(id,u.id);
    if(!d||!d.filename)return err('not_found',404);
    return deliveryResponse(env,d);
  }
  if(!u.emailVerified||!allowed(env,u.email)){signal(env,u.id,'admin_access_denied');return err('admin_required',403);}
  if(method==='POST'&&!ORIGINS.has(request.headers.get('Origin')))return err('origin_not_allowed',403);
  const op=path.slice('/api/app/admin/ops/'.length);
  const extra=await opsV4(request,env,u,op,url);if(extra)return extra;
  if(op==='users'&&method==='GET'){
    const p=pageOf(url);if(p===null)return err('invalid_page');const q=(url.searchParams.get('q')||'').trim().slice(0,150);
    const rows=db.prepare('SELECT u.id,u.name,u.email,u.emailVerified,u.createdAt,COALESCE(w.balance,0) balance,COALESCE(c.state,\'active\') state FROM "user" u LEFT JOIN app_wallets w ON w.user_id=u.id LEFT JOIN app_account_controls c ON c.user_id=u.id WHERE NOT EXISTS(SELECT 1 FROM app_v4_deleted d WHERE d.user_id=u.id) AND (instr(lower(u.name),lower(?))>0 OR instr(lower(u.email),lower(?))>0) ORDER BY u.createdAt DESC,u.id LIMIT 51 OFFSET ?').all(q,q,p*50);
    return pageData(rows.map(r=>({...r,protected:allowed(env,r.email)})),p);
  }
  if(op==='profile'&&method==='GET'){
    const user=rowUser(db,url.searchParams.get('id'));if(!user||db.prepare('SELECT 1 FROM app_v4_deleted WHERE user_id=?').get(user.id))return err('not_found',404);
    return out({user:{...user,protected:allowed(env,user.email)},orders:db.prepare('SELECT id,ref,product_name,amount,status,created_at FROM app_orders WHERE user_id=? ORDER BY id DESC LIMIT 50').all(user.id)});
  }
  if(op==='account'&&method==='POST'){
    const b=await request.json();if(!validId(b.id)||!['block','unblock','archive','restore','delete'].includes(b.action))return err('invalid_account_action');
    const reason=typeof b.reason==='string'?b.reason.trim().slice(0,500):'';if(['block','archive','delete'].includes(b.action)&&!reason)return err('reason_required');
    if(b.action==='delete')return deleteClientV4(env,u.id,b.id,reason,allowed);
    if(db.prepare('SELECT 1 FROM app_v4_deleted WHERE user_id=?').get(b.id))return err('not_found',404);
    return tx(db,()=>{const target=rowUser(db,b.id);if(!target)return err('not_found',404);if(target.id===u.id||allowed(env,target.email))return err('protected_admin',409);
      if(b.action==='archive'&&(Number(target.balance)>0||db.prepare("SELECT 1 FROM app_payments WHERE user_id=? AND status IN ('creating','pending')").get(b.id)||db.prepare("SELECT 1 FROM app_orders WHERE user_id=? AND status='paid'").get(b.id)||db.prepare("SELECT 1 FROM app_withdrawals WHERE user_id=? AND status='requested'").get(b.id)))return err('financial_obligation_pending',409);
      if(b.action==='unblock'&&target.state!=='blocked'||b.action==='restore'&&target.state!=='archived'||b.action==='block'&&target.state==='archived')return err('invalid_state',409);
      if(['unblock','restore'].includes(b.action))db.prepare('DELETE FROM app_account_controls WHERE user_id=?').run(b.id);else db.prepare('INSERT INTO app_account_controls(user_id,state,reason,actor_id) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET state=excluded.state,reason=excluded.reason,actor_id=excluded.actor_id,updated_at=CURRENT_TIMESTAMP').run(b.id,b.action==='block'?'blocked':'archived',reason,u.id);
      db.prepare('DELETE FROM "session" WHERE userId=?').run(b.id);audit(db,u.id,'account_'+b.action,b.id);return out({success:true});});
  }
  if(op==='security'&&method==='GET'){
    const p=pageOf(url);if(p===null)return err('invalid_page');const bucket=Math.floor(Date.now()/3600000);
    const rows=db.prepare(`WITH alerts AS (
      SELECT user_id,kind,SUM(hits) hits,MAX(created_at) created_at FROM app_security_signals WHERE bucket>=? GROUP BY user_id,kind HAVING kind<>'login_rejected' OR SUM(hits)>=5
      UNION ALL SELECT user_id,'failed_payments',COUNT(*),MAX(updated_at) FROM app_payments WHERE status='failed' AND updated_at>=datetime('now','-1 day') GROUP BY user_id HAVING COUNT(*)>=5
    ) SELECT a.user_id,u.name,u.email,a.kind,a.hits,a.created_at,COALESCE(c.state,'active') state FROM alerts a JOIN "user" u ON u.id=a.user_id LEFT JOIN app_account_controls c ON c.user_id=a.user_id WHERE NOT EXISTS(SELECT 1 FROM app_v4_deleted d WHERE d.user_id=u.id) ORDER BY a.created_at DESC LIMIT 51 OFFSET ?`).all(bucket-23,p*50);
    return pageData(rows,p);
  }
  if(op==='order'&&method==='GET'){
    const id=Number(url.searchParams.get('id'));if(!orderId(id))return err('invalid_order');const o=db.prepare('SELECT o.*,COALESCE(p.provider,o.payment_source) payment_source FROM app_orders o LEFT JOIN app_payments p ON p.reference=o.ref WHERE o.id=?').get(id);if(!o)return err('not_found',404);
    return out({order:o,user:db.prepare('SELECT 1 FROM app_v4_deleted WHERE user_id=?').get(o.user_id)?null:rowUser(db,o.user_id)||null,deliveries:db.prepare('SELECT '+metadata+' FROM app_order_deliveries WHERE order_id=? ORDER BY created_at,id').all(id)});
  }
  if(op==='deliver'&&method==='POST'){
    const form=await request.formData(),id=Number(form.get('id')),note=String(form.get('note')||'').trim(),file=form.get('file'),mark=form.get('mark')==='true';
    if(!orderId(id)||note.length>4000)return err('invalid_delivery');let data=null,filename=null;
    if(file&&typeof file.arrayBuffer==='function'&&file.size){if(file.size>LIMIT)return err('file_too_large',413);filename=String(file.name||'fichier').replace(/[\u0000-\u001f\u007f/\\]/g,'_').slice(0,160)||'fichier';data=new Uint8Array(await file.arrayBuffer());}
    if(!note&&!data&&!mark)return err('empty_delivery');
    return tx(db,()=>{const o=db.prepare('SELECT id,status FROM app_orders WHERE id=?').get(id);if(!o||!['paid','delivered'].includes(o.status))return err('order_not_paid',409);
      const used=db.prepare('SELECT COUNT(*) n,COALESCE(SUM(bytes),0) bytes FROM app_order_deliveries WHERE order_id=?').get(id);
      if((note||data)&&(used.n>=20||used.bytes+(data?.length||0)>25*1024*1024))return err('delivery_limit',409);
      if(note||data)db.prepare('INSERT INTO app_order_deliveries(id,order_id,actor_id,note,filename,bytes,payload,expires_at) VALUES(?,?,?,?,?,?,?,?)').run(crypto.randomUUID(),id,u.id,note,filename,data?.length||0,data,filename?Math.floor(Date.now()/1000)+432000:null);
      if(mark)db.prepare("UPDATE app_orders SET status='delivered' WHERE id=? AND status='paid'").run(id);
      audit(db,u.id,mark?'order_delivered':'order_material_added',id);return out({success:true});});
  }
  return err('not_found',404);
}
