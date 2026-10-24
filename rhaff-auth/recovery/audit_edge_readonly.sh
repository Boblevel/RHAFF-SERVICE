#!/usr/bin/env bash
# RHAFF SERVICE: compare a known deployed Worker and a minimal probe from this network.
# READ ONLY: no Cloudflare API writes, secrets, mutations, payments or database queries.
set -u

BASE='ashrafsavadogo226.workers.dev'
CANDIDATE="https://rhaff-auth-clean-40130452507.${BASE}"
CONTROL="https://rhaff-auth-runtime-probe.${BASE}"

command -v curl >/dev/null 2>&1 || { echo 'STOP: curl is required'; exit 1; }

check_one() {
  local label="$1" path="$2" url="$3" family="$4" raw code ray colo placement
  local -a opts=()
  if [[ "$family" == ipv4 ]]; then opts=(-4); fi
  if [[ "$family" == ipv6 ]]; then opts=(-6); fi
  raw="$(curl "${opts[@]}" -sS --connect-timeout 6 --max-time 14 \
    -D - -o /dev/null -w '\nRHAFF_HTTP_CODE=%{http_code}\n' \
    "${url}${path}" 2>&1)" || true
  code="$(printf '%s\n' "$raw" | sed -n 's/^RHAFF_HTTP_CODE=//p' | tail -n1 | tr -d '\r')"
  [[ "$code" =~ ^[0-9]{3}$ ]] || code=000
  ray="$(printf '%s\n' "$raw" | awk 'tolower($1)=="cf-ray:" {print $2}' | tail -n1 | tr -d '\r')"
  [[ -n "$ray" ]] || ray=not_available
  colo='unknown'
  if [[ "$ray" =~ -([A-Z]{3})$ ]]; then colo="${BASH_REMATCH[1]}"; fi
  printf 'RHAFF_EDGE target=%s path=%s network=%s status=%s cf_ray=%s colo=%s\n' \
    "$label" "$path" "$family" "$code" "$ray" "$colo"
}

printf 'RHAFF_EDGE_AUDIT=read_only date_utc=%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
printf 'EXPECTED candidate_root=200 candidate_health=200 candidate_guard=404 control_root=200 control_health=200\n'
for mode in auto ipv4; do
  check_one candidate / "$CANDIDATE" "$mode"
  check_one candidate /health "$CANDIDATE" "$mode"
  check_one candidate /__staging_control "$CANDIDATE" "$mode"
  check_one minimal_probe / "$CONTROL" "$mode"
  check_one minimal_probe /health "$CONTROL" "$mode"
done
# IPv6 is optional because many networks don't support it.
if [[ "${RHAFF_TEST_IPV6:-false}" == true ]]; then
  check_one candidate / "$CANDIDATE" ipv6
  check_one candidate /health "$CANDIDATE" ipv6
  check_one minimal_probe / "$CONTROL" ipv6
fi
printf '%s\n' 'RHAFF_EDGE_AUDIT_DONE no_changes=true'
