#!/usr/bin/env bash
# Reads Obsidian vault and outputs JSON for the Übersicht widget.
# Usage: notes.sh [vault_path] [pinned_note_relative_path]

VAULT="${1:-$HOME/obsidian/dkendall/dkendall}"
PINNED="${2:-}"
TODAY=$(date +%Y-%m-%d)
VAULT_NAME=$(basename "$(dirname "$VAULT")")

# ── Recent notes ────────────────────────────────────────────────────────────
recent_json="[]"
if [ -d "$VAULT" ]; then
  notes_list=$(find "$VAULT" -name "*.md" ! -path "*/.obsidian/*" -type f \
    -exec ls -t {} + 2>/dev/null | head -20)

  items=""
  while IFS= read -r f; do
    [ -z "$f" ] && continue
    # Title: first H1 or filename
    title=$(grep -m1 "^# " "$f" 2>/dev/null | sed 's/^# //')
    [ -z "$title" ] && title=$(basename "$f" .md)
    # Preview: first non-empty, non-frontmatter, non-heading line
    preview=$(awk '
      /^---/{fm++; next}
      fm==1{next}
      /^#/{next}
      /^[[:space:]]*$/{next}
      {print; exit}
    ' "$f" 2>/dev/null | cut -c1-90)
    rel="${f#$VAULT/}"
    # Modified time (seconds since epoch)
    mtime=$(stat -f "%m" "$f" 2>/dev/null || stat -c "%Y" "$f" 2>/dev/null)
    item=$(printf '{"title":%s,"preview":%s,"path":%s,"mtime":%s}' \
      "$(printf '%s' "$title"   | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))')" \
      "$(printf '%s' "$preview" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))')" \
      "$(printf '%s' "$rel"     | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))')" \
      "${mtime:-0}")
    items="${items:+$items,}$item"
  done <<< "$notes_list"
  [ -n "$items" ] && recent_json="[$items]"
fi

# ── Daily note ──────────────────────────────────────────────────────────────
daily_content=""
daily_exists="false"
daily_file="$VAULT/$TODAY.md"
if [ -f "$daily_file" ]; then
  daily_exists="true"
  daily_content=$(cat "$daily_file" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))')
else
  daily_content='""'
fi

# ── Pinned note ─────────────────────────────────────────────────────────────
pinned_content=""
pinned_title=""
pinned_exists="false"
if [ -n "$PINNED" ] && [ -f "$VAULT/$PINNED" ]; then
  pinned_exists="true"
  pinned_title=$(grep -m1 "^# " "$VAULT/$PINNED" 2>/dev/null | sed 's/^# //')
  [ -z "$pinned_title" ] && pinned_title=$(basename "$PINNED" .md)
  pinned_content=$(cat "$VAULT/$PINNED" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))')
  pinned_title_json=$(printf '%s' "$pinned_title" | python3 -c 'import json,sys; print(json.dumps(sys.stdin.read()))')
else
  pinned_content='""'
  pinned_title_json='""'
fi

# ── Output ───────────────────────────────────────────────────────────────────
cat <<EOF
{
  "recent": $recent_json,
  "daily": { "exists": $daily_exists, "content": $daily_content, "date": "$TODAY" },
  "pinned": { "exists": $pinned_exists, "title": $pinned_title_json, "content": $pinned_content },
  "vault": "$VAULT",
  "vaultName": "$VAULT_NAME"
}
EOF
