import { mkdir, readdir, stat, writeFile, readFile, unlink, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
const types = { png:'image/png', jpg:'image/jpeg', webp:'image/webp', gif:'image/gif' };
export async function localImages(dir='/data/product-images') {
  await mkdir(dir,{recursive:true,mode:0o700});
  let queue=Promise.resolve();
  const serial=fn=>{const task=queue.then(fn);queue=task.catch(()=>{});return task;};
  const name=key=>{if(!/^products\/[a-z0-9-]{1,120}\.(png|jpg|webp|gif)$/i.test(key)) throw Error('Invalid image key');return key.slice(9);};
  return {
    put(key,data,{httpMetadata}={}) { return serial(async()=>{
      const n=name(key), b=Buffer.from(data), ext=n.split('.').pop();
      const valid={png:()=>b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')),jpg:()=>b[0]===255&&b[1]===216&&b[2]===255,webp:()=>b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP',gif:()=>['GIF87a','GIF89a'].includes(b.toString('ascii',0,6))};
      if(!b.length||b.length>5*1024*1024||httpMetadata?.contentType!==types[ext]||!valid[ext]()) throw Error('Invalid image');
      let used=0;for(const f of await readdir(dir)) used+=(await stat(join(dir,f))).size;
      if(used+b.length>512*1024*1024) throw Error('Image quota exceeded');
      const tmp=join(dir,'.tmp-'+randomUUID());try{await writeFile(tmp,b,{flag:'wx',mode:0o600});await rename(tmp,join(dir,n));}finally{await unlink(tmp).catch(()=>{});}
    }); },
    async get(key){let n;try{n=name(key);}catch{return null;}let body;try{body=await readFile(join(dir,n));}catch(e){if(e.code==='ENOENT')return null;throw e;}return {body,httpEtag:'"'+createHash('sha256').update(body).digest('hex')+'"',writeHttpMetadata(h){h.set('Content-Type',types[n.split('.').pop()]);}};},
    delete(key){return serial(async()=>{await unlink(join(dir,name(key))).catch(e=>{if(e.code!=='ENOENT')throw e;});});}
  };
}
