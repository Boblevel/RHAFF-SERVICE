#!/usr/bin/env python3
"""Fail-closed new-Worker config, from the existing production workflow (read-only).

Stages don't enable payments/auth or change Cloudflare routes or D1 schema.
Activation requires a separate manual workflow and the original session secret.
"""
import argparse
import json
from pathlib import Path
import re
from prepare_config import DB_ID_PATTERN, read_production_config

BACKEND = Path(__file__).resolve().parents[1]
ALLOWED = re.compile(r'^rhaff-auth-clean-[0-9]{5,20}$')
OUT = BACKEND / '.rhaff-clean.json'
DB_NAME = 'rhaff-service-db'


def make_config(database_id, name, mode):
    if not DB_ID_PATTERN.fullmatch(database_id):
        raise ValueError('Unexpected D1 UUID')
    if not ALLOWED.fullmatch(name):
        raise ValueError('Unexpected new Worker name')
    if mode not in ('staging', 'live'):
        raise ValueError('Unexpected activation mode')
    if not (BACKEND / 'src/clean-entry.js').is_file():
        raise ValueError('Missing clean entrypoint')
    production = read_production_config()
    if production.get('name') != 'rhaff-auth':
        raise ValueError('Production Worker name changed unexpectedly')
    db = production['d1_databases']
    if len(db) != 1 or db[0]['binding'] != 'DB' or db[0]['database_name'] != DB_NAME:
        raise ValueError('Source D1 binding changed; aborting')
    public_vars = production.get('vars', {})
    if any(re.search(r'SECRET|TOKEN|PASSWORD|API_KEY|PRIVATE', k, re.I) for k in public_vars):
        raise ValueError('Unexpected sensitive ordinary variable')
    config = {
        'name': name,
        'main': 'src/clean-entry.js',
        'compatibility_date': production['compatibility_date'],
        'compatibility_flags': production.get('compatibility_flags', []),
        'workers_dev': True,
        'd1_databases': [{
            'binding': 'DB', 'database_name': DB_NAME, 'database_id': database_id,
        }],
        'vars': {**public_vars, 'RHAFF_RECOVERY_MODE': mode},
    }
    forbidden = {'route', 'routes', 'r2_buckets', 'migrations', 'triggers', 'custom_domains'}
    if forbidden.intersection(config):
        raise ValueError('Unsafe routing or storage configuration')
    return config


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--database-id', required=True)
    parser.add_argument('--name', required=True)
    parser.add_argument('--mode', choices=('staging', 'live'), required=True)
    args = parser.parse_args()
    config = make_config(args.database_id, args.name, args.mode)
    OUT.write_text(json.dumps(config, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(f'CLEAN_CONFIG=READY mode={args.mode} worker={args.name}')


if __name__ == '__main__':
    main()
