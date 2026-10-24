#!/usr/bin/env python3
"""RHAFF SERVICE: guarded Cloudflare Worker route switch and rollback.

Reads route first, preflights candidate, replaces the existing route ID only,
verifies production /health, and reverts automatically if verification fails.
No D1 writes, Worker uploads, R2 changes or changes to any other route.
"""
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ZONE_NAME = 'rhaffservice.com'
PATTERN = 'auth.rhaffservice.com/*'
OLD_WORKER = 'rhaff-auth'
NEW_WORKER = 'rhaff-auth-clean-40118342153'
NEW_HEALTH_URL = 'https://rhaff-auth-clean-40118342153.ashrafsavadogo226.workers.dev/health'
PROD_HEALTH_URL = 'https://auth.rhaffservice.com/health'
PROD_ROOT_URL = 'https://auth.rhaffservice.com/'
API = 'https://api.cloudflare.com/client/v4'
HEX32 = re.compile(r'^[0-9a-f]{32}$', re.I)
MODE = os.environ.get('CUTOVER_MODE', 'inspect')

class GateError(Exception):
    pass


def api(path, *, method='GET', data=None):
    token = os.environ.get('CLOUDFLARE_API_TOKEN', '')
    if not token:
        raise GateError('CLOUDFLARE_API_TOKEN absent')
    payload = None if data is None else json.dumps(data, separators=(',', ':')).encode('utf-8')
    req = urllib.request.Request(API + path, data=payload, method=method, headers={
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'rhaff-guarded-route-cutover/1.0',
    })
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            obj = json.load(res)
    except urllib.error.HTTPError as exc:
        raise GateError(f'Cloudflare API HTTP {exc.code} pour {method} {path.split("?")[0]}; permissions Zone Read et Workers Routes Read/Write à vérifier') from None
    except Exception as exc:
        raise GateError(f'Cloudflare API inaccessible: {type(exc).__name__}') from None
    if obj.get('success') is not True:
        codes = ','.join(str(x.get('code', '?')) for x in obj.get('errors', []))
        raise GateError(f'Cloudflare API refus: code(s) {codes or "inconnu(s)"}')
    return obj['result']


def zone_id():
    # Optional repository secret avoids requiring Zone Read when ID is known.
    direct = os.environ.get('CLOUDFLARE_ZONE_ID', '').strip()
    if direct:
        if not HEX32.fullmatch(direct):
            raise GateError('CLOUDFLARE_ZONE_ID mal formé')
        return direct
    zones = api('/zones?name=' + urllib.parse.quote(ZONE_NAME) + '&per_page=50')
    found = [z for z in zones if z.get('name') == ZONE_NAME and z.get('status') == 'active']
    if len(found) != 1 or not HEX32.fullmatch(found[0].get('id', '')):
        raise GateError('Zone rhaffservice.com active non identifiable de façon unique')
    account = os.environ.get('CLOUDFLARE_ACCOUNT_ID', '').strip()
    if account and found[0].get('account', {}).get('id') not in (None, account):
        raise GateError('La zone ne correspond pas au compte Cloudflare prévu')
    return found[0]['id']


def route_for(zone):
    result = api(f'/zones/{zone}/workers/routes')
    matches = [r for r in result if r.get('pattern') == PATTERN]
    if len(matches) != 1:
        raise GateError(f'Route exacte {PATTERN} absente ou ambiguë ({len(matches)} résultats)')
    item = matches[0]
    if not HEX32.fullmatch(item.get('id', '')):
        raise GateError('Identifiant de route invalide')
    return item


def route_get(zone, route_id):
    return api(f'/zones/{zone}/workers/routes/{route_id}')


def set_route(zone, route_id, target):
    if target not in (OLD_WORKER, NEW_WORKER):
        raise GateError('Worker non autorisé')
    obj = api(f'/zones/{zone}/workers/routes/{route_id}', method='PUT', data={
        'pattern': PATTERN, 'script': target,
    })
    if obj.get('pattern') != PATTERN or obj.get('script') != target or obj.get('id') != route_id:
        raise GateError('Réponse API inattendue après la mise à jour')
    check = route_get(zone, route_id)
    if check.get('pattern') != PATTERN or check.get('script') != target:
        raise GateError('Lecture de la route après mise à jour non conforme')


def fetch_json(url, *, attempts=1):
    last = 'aucune réponse'
    for attempt in range(attempts):
        try:
            req = urllib.request.Request(url, headers={
                'Accept': 'application/json', 'Cache-Control': 'no-cache',
                'User-Agent': 'rhaff-health-cutover/1.0',
            })
            with urllib.request.urlopen(req, timeout=12) as res:
                obj = json.load(res)
                status = res.status
            if status == 200 and isinstance(obj, dict):
                return obj
            last = f'HTTP {status}'
        except urllib.error.HTTPError as exc:
            last = f'HTTP {exc.code}'
        except Exception as exc:
            last = type(exc).__name__
        if attempt + 1 < attempts:
            time.sleep(3)
    raise GateError('Contrôle santé non disponible: ' + last)


def health_ok(data):
    return all(data.get(k) is True for k in ('ok', 'database', 'app_schema', 'google', 'facebook', 'payment')) \
        and data.get('auth_url') == 'https://auth.rhaffservice.com'


def root_ok():
    data = fetch_json(PROD_ROOT_URL, attempts=3)
    if data.get('ok') is not True or data.get('service') != 'rhaff-auth':
        raise GateError('Réponse / incorrecte sur le domaine officiel')


def write_summary(message):
    print(message)
    target = os.environ.get('GITHUB_STEP_SUMMARY')
    if target:
        with open(target, 'a', encoding='utf-8') as f:
            f.write(message + '\n')


def main():
    if MODE not in ('inspect', 'activate', 'rollback'):
        raise GateError('Mode non autorisé')
    if MODE != 'inspect' and os.environ.get('CUTOVER_CONFIRMED') != 'true':
        raise GateError('Confirmation explicite manquante')
    zone = zone_id()
    route = route_for(zone)
    rid = route['id']
    previous = route.get('script')
    write_summary(f'Route exacte : `{PATTERN}` ; Worker actuel : `{previous}` ; ID de route : `{rid}`')
    if MODE == 'inspect':
        write_summary('INSPECTION_OK — aucun changement effectué')
        return
    if MODE == 'rollback':
        if previous == OLD_WORKER:
            write_summary('RETOUR_ARRIERE_DEJA_EFFECTUE — route déjà sur ancien Worker')
            return
        if previous != NEW_WORKER:
            raise GateError(f'Retour arrière refusé: route modifiée par un autre intervenant ({previous})')
        set_route(zone, rid, OLD_WORKER)
        write_summary('RETOUR_ARRIERE_OK — ancien Worker réassocié, les données D1 n’ont pas été modifiées')
        return
    if previous == NEW_WORKER:
        raise GateError('Candidat déjà associé : ne pas ré-exécuter activation; passer aux tests du site')
    if previous != OLD_WORKER:
        raise GateError(f'Bascule refusée: ancien Worker inattendu ({previous})')
    # The workers.dev wrapper intentionally restricts sensitive endpoints until this route changes.
    pre = fetch_json(NEW_HEALTH_URL, attempts=4)
    if not health_ok(pre):
        raise GateError('Santé du nouveau Worker incomplète (D1, Google, Facebook ou SasPay non prêts)')
    write_summary('CANDIDAT_PRET — D1/schema/Google/Facebook/SasPay déclarés disponibles')
    # Route ID and exact pattern are retained. No delete/create is used.
    mutated = False
    try:
        # PUT could succeed even if the response fails, so mark the risky phase beforehand.
        mutated = True
        set_route(zone, rid, NEW_WORKER)
        post = fetch_json(PROD_HEALTH_URL, attempts=8)
        if not health_ok(post):
            raise GateError('Santé de production incomplète après bascule')
        root_ok()
        write_summary('BASCULE_OK — route sur nouveau Worker, / et /health valides; tester OAuth et achats séparément')
        write_summary('ANCIEN_WORKER_CONSERVE — mode rollback disponible')
    except Exception as original_error:
        if mutated:
            try:
                actual = route_get(zone, rid)
                if actual.get('script') == NEW_WORKER:
                    set_route(zone, rid, OLD_WORKER)
                    write_summary('RETOUR_ARRIERE_AUTOMATIQUE_OK — route restaurée sur ancien Worker')
                elif actual.get('script') == OLD_WORKER:
                    write_summary('ROUTE_ANCIEN_WORKER_INCHANGEE — aucun retour nécessaire')
                else:
                    write_summary('ALERTE — route associée à un Worker inattendu; intervention humaine requise')
            except Exception:
                write_summary('ALERTE CRITIQUE — retour arrière non vérifié; consulter les routes Cloudflare immédiatement')
        raise original_error


if __name__ == '__main__':
    try:
        main()
    except GateError as error:
        print('STOP:', error, file=sys.stderr)
        sys.exit(1)
