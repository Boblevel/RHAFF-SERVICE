#!/usr/bin/env python3
"""Generate a non-production recovery config from the *actual* GitHub workflow.

No Worker, D1, R2 or secrets are touched by this script. Fail closed on
unknown production configuration changes; the database UUID must be verified
against Cloudflare by the calling workflow.
"""
import argparse
import json
from pathlib import Path
import re
import sys

BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent
PRODUCTION_WORKFLOW = ROOT / ".github/workflows/deploy-rhaff-auth.yml"
OUT = BACKEND / ".rhaff-recovery.json"
DB_NAME = "rhaff-service-db"
DB_ID_PATTERN = re.compile(r"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")


def read_production_config():
    content = PRODUCTION_WORKFLOW.read_text(encoding="utf-8")
    # The production workflow generates Wrangler JSON via a shell heredoc.
    blocks = re.findall(r"(?m)^\s*cat\s*>\s*wrangler\.jsonc\s*<<EOF\s*\n(.*?)^\s*EOF\s*$", content, flags=re.S | re.M)
    if len(blocks) != 1:
        raise ValueError("Expected one Wrangler JSON heredoc in existing deploy workflow")
    raw = blocks[0].replace('"$DB_ID"', '"00000000-0000-0000-0000-000000000000"')
    if "$" in raw or "${" in raw:
        raise ValueError("Unexpected shell variables in production Wrangler heredoc")
    config = json.loads(raw)
    if config.get("name") != "rhaff-auth":
        raise ValueError("Source Worker name must be rhaff-auth")
    if config.get("main") != "src/entry.js":
        raise ValueError("Unknown production entrypoint; inspect before staging")
    if not (BACKEND / config["main"]).is_file():
        raise ValueError("Production entrypoint missing")
    forbidden = [k for k in config if k not in {
        "name", "main", "compatibility_date", "compatibility_flags",
        "observability", "upload_source_maps", "d1_databases", "vars",
    }]
    if forbidden:
        raise ValueError("Unreviewed production Wrangler settings: " + ", ".join(sorted(forbidden)))
    databases = config.get("d1_databases")
    if (not isinstance(databases, list) or len(databases) != 1
            or databases[0].get("binding") != "DB"
            or databases[0].get("database_name") != DB_NAME):
        raise ValueError("Unexpected D1 bindings; do not guess database identity")
    if not isinstance(config.get("vars", {}), dict):
        raise ValueError("Unexpected vars configuration")
    if not isinstance(config.get("compatibility_flags", []), list):
        raise ValueError("Unexpected compatibility flags")
    return config


def make_recovery_config(database_id):
    if not DB_ID_PATTERN.fullmatch(database_id):
        raise ValueError("Invalid Cloudflare D1 database UUID")
    source = read_production_config()
    if not (BACKEND / "src/recovery-entry.js").is_file():
        raise ValueError("Missing read-only recovery-entry.js")
    # No R2, routes, custom domains, migrations, schedules or production name.
    safe = {
        "name": "rhaff-auth-recovery",
        "main": "src/recovery-entry.js",
        "compatibility_date": source["compatibility_date"],
        "compatibility_flags": source.get("compatibility_flags", []),
        "workers_dev": True,
        "d1_databases": [{
            "binding": "DB", "database_name": DB_NAME,
            "database_id": database_id,
        }],
        "vars": source.get("vars", {}),
    }
    assert safe["name"] != source["name"]
    assert not any(key in safe for key in (
        "routes", "route", "r2_buckets", "migrations", "triggers", "custom_domains"
    ))
    return safe


def main():
    parser = argparse.ArgumentParser(description="Read-only Worker recovery configuration")
    parser.add_argument("--database-id", required=True, help="Existing D1 UUID, obtained from Cloudflare")
    args = parser.parse_args()
    config = make_recovery_config(args.database_id)
    OUT.write_text(json.dumps(config, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("RECOVERY_CONFIG=READY")
    print("RECOVERY_WORKER=rhaff-auth-recovery")
    print("RECOVERY_PRODUCTION_D1=EXISTING_BINDING_READ_ONLY_GATE")
    print("RECOVERY_ROUTES=ROOT_AND_HEALTH_ONLY")
    print("PRODUCTION_WORKER_AND_R2=UNCHANGED")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, json.JSONDecodeError) as error:
        print(f"STOP (no deployment): {error}", file=sys.stderr)
        sys.exit(1)
