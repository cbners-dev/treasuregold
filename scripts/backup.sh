#!/usr/bin/env bash
#
# Back up the production database and uploaded files.
# Run from anywhere: bash scripts/backup.sh
# Keep the generated files off-site (rsync, object storage or another server).

set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

POSTGRES_USER="${POSTGRES_USER:-treasuregold}"
POSTGRES_DB="${POSTGRES_DB:-treasuregold}"
STAMP="$(date +%Y%m%d-%H%M%S)"
DEST="backups"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"

mkdir -p "$DEST"

echo "Dumping database ${POSTGRES_DB}..."
docker compose exec -T db pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc \
  > "$DEST/db-$STAMP.dump"

echo "Archiving uploads..."
docker compose exec -T web tar czf - -C /app/uploads . \
  > "$DEST/uploads-$STAMP.tar.gz"

echo "Pruning backups older than ${RETENTION_DAYS} days..."
find "$DEST" -type f \( -name 'db-*.dump' -o -name 'uploads-*.tar.gz' \) \
  -mtime "+${RETENTION_DAYS}" -delete

echo "Done:"
ls -lh "$DEST/db-$STAMP.dump" "$DEST/uploads-$STAMP.tar.gz"
