import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {startCleanupV4} from './v4-operations.js';
import {pollAlphaV4} from './app.js';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { mkdir } from 'node:fs/promises';
import { localImages } from './vps-images.js';
import { d1 } from './vps-db.js';
import handler from './vps-auth.js';
await mkdir('/data', { recursive: true });
const db = new DatabaseSync('/data/rhaff.sqlite');
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;');
const env = { ...process.env, DB: d1(db), AUTH_DB: db, PRODUCT_IMAGES: await localImages() };
for (const k of ['BETTER_AUTH_SECRET','MIGRATION_TOKEN']) if ((env[k] || '').length < 32) throw Error('Missing secret: '+k);
// Payments remain disabled until explicitly validated.
if (env.SASPAY_ENABLED !== 'true' || !env.SASPAY_SECRET_KEY || !env.SASPAY_WEBHOOK_SECRET) {
  delete env.SASPAY_SECRET_KEY; delete env.SASPAY_WEBHOOK_SECRET;
}
const migrated = await handler.fetch(new Request('https://auth.rhaffservice.com/__admin/migrate', {method:'POST',headers:{Authorization:'Bearer '+env.MIGRATION_TOKEN}}),env);
if (!migrated.ok) throw Error('Database migration failed: '+await migrated.text());
startCleanupV4(env);let polling=false;const poll=setInterval(async()=>{if(polling)return;polling=true;try{await pollAlphaV4(env);}catch{console.warn('AlphaPay reconciliation unavailable');}finally{polling=false;}},60000);poll.unref();
createServer(async (req,res) => {
  try {
    if (!req.url?.startsWith('/') || req.url.startsWith('//')) {res.writeHead(400).end();return;}
    if (req.url.split('?')[0] === '/__admin/migrate') {res.writeHead(404).end();return;}
    const chunks=[]; let size=0;
    for await (const chunk of req) {size+=chunk.length;if(size>6*1024*1024){res.writeHead(413).end();return;}chunks.push(chunk);}
    const headers=new Headers(); for(const [k,v] of Object.entries(req.headers)) if(v!==undefined) headers.set(k,Array.isArray(v)?v.join(', '):v);
    headers.delete("cf-connecting-ip");
    const request=new Request('https://auth.rhaffservice.com'+req.url,{method:req.method,headers,...(['GET','HEAD'].includes(req.method)?{}:{body:Buffer.concat(chunks)})});
    const response=await handler.fetch(request,env);
    for(const [k,v] of response.headers) if(k!=='set-cookie') res.setHeader(k,v);
    const cookies=response.headers.getSetCookie(); if(cookies.length)res.setHeader('Set-Cookie',cookies);
    res.statusCode=response.status;if(req.url.split('?')[0]==='/api/app/delivery-download'&&response.body){await pipeline(Readable.fromWeb(response.body),res);}else res.end(Buffer.from(await response.arrayBuffer()));
  } catch {if(!res.headersSent)res.writeHead(500);res.end();}
}).listen(18090,'0.0.0.0');
