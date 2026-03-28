#!/usr/bin/env bash
set -euo pipefail

# Convert Evernote HTML exports to Markdown for Obsidian
# Handles: HTML→MD conversion, attachment relocation, image reference fixing

VAULT_ROOT="/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault"
SOURCE_DIR="$VAULT_ROOT/AC2oldnotes"
ATTACH_DIR="$VAULT_ROOT/_attachments/ac2-evernote"
CARDS_DIR="$VAULT_ROOT/Cards"
LOG_FILE="$VAULT_ROOT/.ralph-progress/evernote-convert.log"

mkdir -p "$ATTACH_DIR"
mkdir -p "$CARDS_DIR"
mkdir -p "$(dirname "$LOG_FILE")"

log() {
    local ts
    ts="$(date '+%Y-%m-%d %H:%M:%S')"
    echo "[$ts] $1" | tee -a "$LOG_FILE"
}

# Category → subfolder mapping
get_category() {
    local reldir="$1"
    case "$reldir" in
        *"0.AC2-Lv2"*) echo "AC2-Lv2" ;;
        *"2. AC2"*)    echo "AC2-20기" ;;
        *"3. 멘토링"*) echo "AC2-멘토링-20기" ;;
        *"4. 인터뷰"*) echo "AC2-인터뷰" ;;
        *)             echo "AC2-기타" ;;
    esac
}

converted=0
skipped=0
errors=0

# Process each HTML file
find "$SOURCE_DIR" -type f -name "*.html" | sort | while read -r htmlfile; do
    filename="$(basename "$htmlfile" .html)"
    reldir="$(dirname "$htmlfile")"
    category="$(get_category "$reldir")"

    # Skip Evernote index files
    if [[ "$filename" == "Evernote_index" || "$filename" == "evernote" ]]; then
        log "[SKIP] Index file: $htmlfile"
        skipped=$((skipped + 1))
        continue
    fi

    # Clean up filename for markdown (remove problematic chars)
    clean_name="$(echo "$filename" | sed 's/[<>:"|?*]/_/g')"

    # Target markdown file
    target_md="$CARDS_DIR/$clean_name.md"

    # Skip if already converted
    if [[ -f "$target_md" ]]; then
        log "[SKIP] Already exists: $target_md"
        skipped=$((skipped + 1))
        continue
    fi

    # Check for associated attachment directory ("filename files/")
    attach_source=""
    for candidate in "$reldir/$filename files" "$reldir/${filename} files"; do
        if [[ -d "$candidate" ]]; then
            attach_source="$candidate"
            break
        fi
    done

    # Convert HTML to GFM markdown using pandoc
    md_content="$(pandoc -f html -t gfm --wrap=none "$htmlfile" 2>/dev/null || true)"

    if [[ -z "$md_content" ]]; then
        log "[ERROR] Empty conversion: $htmlfile"
        errors=$((errors + 1))
        continue
    fi

    # Strip base64 embedded images (SVG sprites from Evernote UI)
    md_content="$(echo "$md_content" | grep -v 'data:image/svg+xml;base64,' | grep -v '^<img src="data:' || true)"

    # Strip empty HTML tags left over
    md_content="$(echo "$md_content" | sed 's/<[^>]*class="en-[^"]*"[^>]*>//g')"

    # Add frontmatter
    frontmatter="---
type: note
created: $(echo "$filename" | grep -oE '[0-9]{4}[_-][0-9]{2}[_-][0-9]{2}' | head -1 | sed 's/_/-/g' || echo "")
tags: [ac2]
source: evernote
category: $category
original_path: $(echo "$htmlfile" | sed "s|$VAULT_ROOT/||")
---"

    # If no date extracted, remove empty created field
    if ! echo "$filename" | grep -qE '[0-9]{4}[_-][0-9]{2}[_-][0-9]{2}'; then
        frontmatter="$(echo "$frontmatter" | grep -v '^created: $')"
    fi

    # Handle attachments
    if [[ -n "$attach_source" ]]; then
        attach_dest="$ATTACH_DIR/$clean_name"
        mkdir -p "$attach_dest"
        cp -R "$attach_source"/* "$attach_dest/" 2>/dev/null || true

        # Update image references in markdown
        # Replace relative paths like "filename files/image.png" with obsidian path
        old_ref="$filename files/"
        new_ref="_attachments/ac2-evernote/$clean_name/"
        md_content="$(echo "$md_content" | sed "s|$old_ref|$new_ref|g")"

        log "[ATTACH] Copied attachments: $attach_source → $attach_dest"
    fi

    # Write markdown file
    echo "$frontmatter

$md_content" > "$target_md"

    log "[CONVERT] $htmlfile → $target_md"
    converted=$((converted + 1))
done

log "=== Conversion complete: converted=$converted, skipped=$skipped, errors=$errors ==="
