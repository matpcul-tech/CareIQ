#!/usr/bin/env bash
# Run Postgres 16 client tools. Prefer the service container so pg_dump and psql
# match the server. Fall back to local Postgres 16 tools for developer machines.
set -euo pipefail

tool="${1:-}"
shift || true

if [[ "$tool" != "psql" && "$tool" != "pg_dump" ]]; then
  echo "usage: pg-in-service.sh psql|pg_dump [args...]" >&2
  exit 2
fi

container="${SIM_PG_CONTAINER:-}"
if [[ -z "$container" ]] && command -v docker >/dev/null 2>&1; then
  container="$(docker ps --format '{{.ID}} {{.Image}}' | awk '/postgres:16/ { print $1; exit }')"
fi

if [[ -n "$container" ]]; then
  if [[ "$tool" == "psql" ]]; then
    args=()
    file=""
    while [[ $# -gt 0 ]]; do
      if [[ "$1" == "-f" ]]; then
        file="${2:-}"
        shift 2
      else
        args+=("$1")
        shift
      fi
    done
    if [[ -n "$file" ]]; then
      docker exec -i -e PGPASSWORD="${PGPASSWORD:-sim}" "$container" psql -U "${PGUSER:-sim}" -d "${PGDATABASE:-careiq_sim}" "${args[@]}" < "$file"
    else
      docker exec -i -e PGPASSWORD="${PGPASSWORD:-sim}" "$container" psql -U "${PGUSER:-sim}" -d "${PGDATABASE:-careiq_sim}" "${args[@]}"
    fi
  else
    docker exec -e PGPASSWORD="${PGPASSWORD:-sim}" "$container" pg_dump -U "${PGUSER:-sim}" -d "${PGDATABASE:-careiq_sim}" "$@"
  fi
  exit 0
fi

if ! command -v "$tool" >/dev/null 2>&1; then
  echo "$tool is not available and no postgres:16 container was found" >&2
  exit 1
fi

version="$("$tool" --version)"
if [[ "$version" != *" 16."* && "$version" != *" 16 "* ]]; then
  echo "$tool must be Postgres 16 to match the simulation server. Found: $version" >&2
  exit 1
fi

if [[ "$tool" == "psql" ]]; then
  PGPASSWORD="${PGPASSWORD:-sim}" psql -h "${PGHOST:-127.0.0.1}" -U "${PGUSER:-sim}" -d "${PGDATABASE:-careiq_sim}" "$@"
else
  PGPASSWORD="${PGPASSWORD:-sim}" pg_dump -h "${PGHOST:-127.0.0.1}" -U "${PGUSER:-sim}" -d "${PGDATABASE:-careiq_sim}" "$@"
fi
