#!/usr/bin/env bash
# Refresh the IANA tzdata bundled in lib/vendor/chrono-tz and regenerate its
# prebuilt lookup tables.
#
# Usage: scripts/update-tzdata.sh [version]   (e.g. 2026f; default: latest)
#
# Prints the resulting version as the last line of stdout.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CRATE="$ROOT/lib/vendor/chrono-tz"
TZ_DIR="$CRATE/tz"
FILES=(africa antarctica asia australasia backward etcetera europe northamerica southamerica NEWS LICENSE)

current_version() {
  sed -n 's/^Release \([0-9]\{4\}[a-z]\) .*/\1/p' "$TZ_DIR/NEWS" | head -n 1
}

CURRENT="$(current_version)"
VERSION="${1:-$(curl -sSfL https://data.iana.org/time-zones/tzdb/version | tr -d '[:space:]')}"

if [[ ! "$VERSION" =~ ^[0-9]{4}[a-z]$ ]]; then
  echo "Invalid tzdata version: '$VERSION'" >&2
  exit 1
fi

if [[ "$VERSION" == "$CURRENT" ]]; then
  echo "tzdata is already at $CURRENT" >&2
  echo "$CURRENT"
  exit 0
fi

echo "Updating tzdata: $CURRENT -> $VERSION" >&2

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

curl -sSfL "https://data.iana.org/time-zones/releases/tzdata$VERSION.tar.gz" -o "$TMP/tzdata.tar.gz"
tar -xzf "$TMP/tzdata.tar.gz" -C "$TMP"

for file in "${FILES[@]}"; do
  cp "$TMP/$file" "$TZ_DIR/$file"
done

# Upstream's `codegen` test rewrites src/prebuilt/* from tz/ and fails on
# purpose when the output changed. Run it once to regenerate, then again to
# make sure the result is stable.
cd "$CRATE"
cargo test --quiet --test codegen >/dev/null 2>&1 || true
cargo test --quiet --test codegen >&2

sed -i.bak "s/^- IANA tzdata: .*/- IANA tzdata: $VERSION/" "$CRATE/VENDORED.md"
rm -f "$CRATE/VENDORED.md.bak"

echo "Updated tzdata to $VERSION" >&2
echo "$VERSION"
