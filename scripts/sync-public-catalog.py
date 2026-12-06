"""Export explicitly public product fields. No access to the private SQLite DB."""
import os, json, re, base64, urllib.request, urllib.error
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
    raw=(json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode()
    try:api('git/ref/heads/'+BRANCH)
    except urllib.error.HTTPError as e:
        if e.code!=404:raise
        sha=api('git/ref/heads/main')['object']['sha'];api('git/refs','POST',{'ref':'refs/heads/'+BRANCH,'sha':sha})
    old=None
    try:old=api('contents/'+PATH+'?ref='+BRANCH)
    except urllib.error.HTTPError as e:
        if e.code!=404:raise
    if old and base64.b64decode(old['content'])==raw:print('Catalogue inchangé.');return
    if old:
        last=json.loads(base64.b64decode(old['content']))
        if last.get('revision',-1)>data['revision']:raise ValueError('Révision distante plus récente, aucun écrasement')
    payload={'message':'Synchroniser le catalogue public RHAFF','branch':BRANCH,'content':base64.b64encode(raw).decode()}
    if old:payload['sha']=old['sha']
    api('contents/'+PATH,'PUT',payload)
    check=api('contents/'+PATH+'?ref='+BRANCH)
    if base64.b64decode(check['content'])!=raw:raise RuntimeError('Export non confirmé')
    print('Catalogue public synchronisé : révision',data['revision'])
if __name__=='__main__':main()
