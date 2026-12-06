"""Export explicitly public product fields. No access to the private SQLite DB."""
import os, json, re, base64, urllib.request, urllib.error, hashlib
from urllib.parse import urlsplit
SITE='https://auth.rhaffservice.com'
BRANCH='catalog-live'
PATH='catalog-public.json'
ID=re.compile(r'[a-z0-9][a-z0-9-]{0,79}\Z')

def read(url, headers=None, method='GET', data=None):
    req=urllib.request.Request(url,headers=headers or {},method=method,data=data)
    with urllib.request.urlopen(req,timeout=25) as r:
        raw=r.read(4*1024*1024+1)
        if len(raw)>4*1024*1024:raise ValueError('Réponse trop grande')
        return json.loads(raw)

def text(v,n):
    if not isinstance(v,str) or len(v)>n:raise ValueError('Champ public invalide')
    # The site catalogue is public; exclude personal direct contact links even if present in old text.
    return re.sub(r'https?://(?:wa\.me|api\.whatsapp\.com)/[^\s]+','[assistance interne]',v,flags=re.I)

def amount(v):
    if type(v) is not int or not 1<=v<=5000000:raise ValueError('Tarif public invalide')
    return v

def snapshot(catalog,images):
    rev=catalog['revision'];products=catalog['products']
    if type(rev) is not int or rev<0 or not isinstance(products,list) or len(products)>200:raise ValueError('Catalogue invalide')
    out=[]; ids=set()
    for p in products:
        i=p['id'];cat=p['cat']
        if not isinstance(i,str) or not ID.fullmatch(i) or i in ids or cat not in ('comptes','vpn','ia','formation','streaming','social'):raise ValueError('Produit invalide')
        ids.add(i);q={'id':i,'cat':cat,'name':text(p['name'],150),'short':text(p.get('short',''),500),'desc':text(p.get('desc',''),4000)}
        if p.get('free') is True:q['kind']='free';q['directUrl']='https://apkpure.com/p/com.barkatunnel.app' if i=='vpn-premium' else None
        elif p.get('waSelect'):q['kind']='quote';q['options']=[{'label':text(x,80)} for x in p['waSelect']]
        elif p.get('vpnOptions'):q['kind']='options';q['options']=[{'label':text(x['label'],80),'price':amount(x['price'])} for x in p['vpnOptions']]
        else:q['kind']='fixed';q['price']=amount(p['price'])
        if isinstance(p.get('icon'),str) and re.fullmatch(r'fa-[a-z0-9-]{1,50}',p['icon']):q['icon']=p['icon']
        if 'features' in p:
            if not isinstance(p['features'],list) or len(p['features'])>12:raise ValueError('Étiquettes invalides')
            q['features']=[]
            for f in p['features']:
                if not isinstance(f,dict) or not re.fullmatch(r'fa-[a-z0-9-]{1,50}',f.get('icon','')):raise ValueError('Icône invalide')
                q['features'].append({'icon':f['icon'],'label':text(f['label'],100)})
        out.append(q)
    mapped={}
    for row in images.get('images',[]):
        i=row.get('product_id');u=row.get('image_url','')
        if i not in ids or not isinstance(u,str) or len(u)>2048:continue
        z=urlsplit(u)
        # Do not persist signed URLs, embedded image data or arbitrary domains.
        if z.scheme=='https' and z.netloc in ('auth.rhaffservice.com','rhaffservice.com','www.rhaffservice.com') and not z.query and not z.fragment:mapped[i]=u
        elif not z.scheme and not z.netloc and not z.query and not z.fragment and re.fullmatch(r'(?:/media/|/?product-)[A-Za-z0-9_.\-/]+',u) and '..' not in u:mapped[i]=u
    for p in out:
        if p['id'] in mapped:p['image_url']=mapped[p['id']]
    return {'revision':rev,'products':out}

def main():
    repo=os.environ['GH_REPO'];token=os.environ['GH_TOKEN'];base='https://api.github.com/repos/'+repo+'/'
    if repo.lower()!='boblevel/rhaff-service':raise ValueError('Dépôt non autorisé')
    headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'RHAFF-public-catalog-sync','Content-Type':'application/json'}
    def api(path,method='GET',body=None):return read(base+path,headers,method,json.dumps(body).encode() if body is not None else None)
    data=snapshot(read(SITE+'/api/app/catalog'),read(SITE+'/api/app/product-images'))
    try:api('git/ref/heads/'+BRANCH)
    except urllib.error.HTTPError as e:
        if e.code!=404:raise
        sha=api('git/ref/heads/main')['object']['sha'];api('git/refs','POST',{'ref':'refs/heads/'+BRANCH,'sha':sha})
    head=api('git/ref/heads/'+BRANCH)['object']['sha'];tree=api('git/commits/'+head)['tree']['sha']
    listing=api('git/trees/'+tree+'?recursive=1')
    if listing.get('truncated'):raise ValueError('Arbre GitHub incomplet')
    existing={x['path']:x['sha'] for x in listing['tree'] if x['type']=='blob'}
    last={}
    if PATH in existing:
        old=api('contents/'+PATH+'?ref='+head);last=json.loads(base64.b64decode(old['content']))
        if last.get('revision',-1)>data['revision']:raise ValueError('Révision distante plus récente')
    desired={};unchanged=set();previous={p['id']:p for p in last.get('products',[])}
    for p in data['products']:
        u=p.get('image_url','');z=urlsplit(u)
        # Mirror only server-owned image URLs (never arbitrary links/private documents).
        if z.scheme!='https' or z.netloc!='auth.rhaffservice.com' or not re.fullmatch(r'/media/products/[a-z0-9-]{1,120}\.(png|jpg|webp|gif)',z.path) or z.query or z.fragment:continue
        ext=z.path.rsplit('.',1)[-1];path='catalog-media/product-'+p['id']+'.'+ext
        if path in existing and previous.get(p['id'],{}).get('image_url')==u and previous[p['id']].get('repository_image')==path:
            unchanged.add(path);p['repository_image']=path;continue
        req=urllib.request.Request(u,headers={'User-Agent':'RHAFF-public-catalog-sync'})
        with urllib.request.urlopen(req,timeout=25) as r:
            if r.geturl()!=u:raise ValueError('Redirection image refusée')
            blob=r.read(5*1024*1024+1)
        ext=z.path.rsplit('.',1)[-1];valid={'png':blob.startswith(b'\x89PNG\r\n\x1a\n'),'jpg':blob.startswith(b'\xff\xd8\xff'),'webp':blob[:4]==b'RIFF' and blob[8:12]==b'WEBP','gif':blob[:6] in (b'GIF87a',b'GIF89a')}[ext]
        if not valid or len(blob)>5*1024*1024:raise ValueError('Image invalide : '+p['id'])
        path='catalog-media/product-'+p['id']+'.'+ext;desired[path]=blob;p['repository_image']=path
    desired[PATH]=(json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode()
    changes=[]
    for path,raw in desired.items():
        expected=hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
        if existing.get(path)==expected:continue
        r=api('git/blobs','POST',{'content':base64.b64encode(raw).decode(),'encoding':'base64'})
        if r.get('sha')!=expected:raise ValueError('Blob non confirmé')
        changes.append({'path':path,'mode':'100644','type':'blob','sha':expected})
    for path in sorted(existing.keys()-desired.keys()-unchanged):
        if re.fullmatch(r'catalog-media/product-[a-z0-9][a-z0-9-]{0,79}\.(png|jpg|webp|gif)',path):changes.append({'path':path,'mode':'100644','type':'blob','sha':None})
    if not changes:print('Catalogue et images inchangés.');return
    # Atomic snapshot of public metadata and managed images; never rewrite main/history.
    next_tree=api('git/trees','POST',{'base_tree':tree,'tree':changes})['sha']
    commit=api('git/commits','POST',{'message':'Synchroniser catalogue et photos RHAFF','tree':next_tree,'parents':[head]})['sha']
    if api('git/ref/heads/'+BRANCH)['object']['sha']!=head:raise ValueError('Branche modifiée, réessayer au prochain passage')
    api('git/refs/heads/'+BRANCH,'PATCH',{'sha':commit,'force':False})
    if api('git/ref/heads/'+BRANCH)['object']['sha']!=commit:raise RuntimeError('Export non confirmé')
    print('Catalogue et images synchronisés : révision',data['revision'])
if __name__=='__main__':main()
