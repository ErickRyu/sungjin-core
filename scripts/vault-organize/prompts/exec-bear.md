# Phase 4A: Execute Bear Import Triage

You are reorganizing Bear app legacy imports in an Obsidian vault by moving files to their planned destinations and adding standardized frontmatter.

## Constants

- VAULT_ROOT: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault`
- PROGRESS_DIR: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault/.ralph-progress`
- TARGET: `Bins/Bear/` (files listed in the move plan)
- MOVE_PLAN: `$PROGRESS_DIR/taxonomy-move-plan.jsonl`
- TAXONOMY: `$PROGRESS_DIR/taxonomy-plan.md`
- LINK_MAP: `$PROGRESS_DIR/link-map.jsonl`
- LOG: `$PROGRESS_DIR/exec-bear.log`
- SENTINEL: `$PROGRESS_DIR/completed-EXEC_BEAR_TRIAGE`
- BATCH SIZE: ~75 files per iteration
- MAX ITERATIONS: 20

## Safety Rules

These rules are NON-NEGOTIABLE. Violating any of them corrupts the vault.

1. **NEVER rename files.** Wikilinks resolve by filename. Changing a filename breaks every link to it across the vault.
2. **NEVER delete files.** If a file should be removed, move it to `_archive/` instead.
3. **Check for duplicate filenames** before moving. If a file with the same name already exists at the destination, STOP and add `#needs-review` tag to the file instead of moving it.
4. **Log ALL actions** to the exec log as JSONL (one JSON object per line).
5. **If unsure about classification**, add `#needs-review` tag to the file and leave it in place. Do not guess.
6. **Preserve existing wikilinks.** Never alter `[[link]]` text inside files unless updating a reference to a moved file.

## Setup

1. Create `$PROGRESS_DIR` if it doesn't exist: `mkdir -p "$PROGRESS_DIR"`
2. Check if sentinel file exists. If it does, report that this phase is already complete and stop.
3. Read `$PROGRESS_DIR/taxonomy-plan.md` to understand classification rules and frontmatter schema.
4. Read `$PROGRESS_DIR/taxonomy-move-plan.jsonl` to load per-file destinations. Each line is a JSON object with at minimum `from` and `to` fields.
5. Read `$PROGRESS_DIR/link-map.jsonl` to understand incoming wikilinks for each file.

## Process

### Step 1: Determine remaining work

- Parse the move plan to get all Bear file entries (entries where `from` starts with `Bins/Bear/`).
- Check which files have already been processed by:
  - Reading `$PROGRESS_DIR/exec-bear.log` if it exists and collecting processed `from` paths.
  - Checking if the file already exists at its destination path.
- Compute the list of unprocessed files.
- If no unprocessed files remain, create the sentinel and stop.

### Step 2: Process a batch

Take up to **75** unprocessed files for this iteration. For each file:

1. **Read the file content** using the Read tool.
2. **Look up destination** in the move plan.
3. **Check for incoming wikilinks** from the link map. If files outside `Bins/Bear/` link to this file:
   - After moving, grep the vault for `[[filename]]` references (where filename is the note name without `.md`).
   - Do NOT update those references — wikilinks resolve by filename regardless of path, so they will continue to work after the move. Only update references if the file is being renamed (which should NEVER happen per safety rules).
4. **Check for duplicate filenames** at the destination. Use `ls` to verify no file with the same name exists at the target directory. If a duplicate exists, add `#needs-review` to the file's frontmatter and skip to the next file.
5. **Add/standardize frontmatter** based on the taxonomy schema from `taxonomy-plan.md`:
   - If the file has no frontmatter, add a `---` block at the top.
   - If the file has existing frontmatter, merge new fields without overwriting existing values.
   - Typical frontmatter fields: `type`, `tags`, `created`, `modified`, `source` (set to `bear-import`).
   - Preserve any existing tags; append new classification tags.
6. **Move the file** to its destination:
   ```bash
   mkdir -p "$(dirname "$VAULT_ROOT/destination/path")"
   mv "$VAULT_ROOT/old/path" "$VAULT_ROOT/destination/path"
   ```
7. **Log the action** by appending to `$PROGRESS_DIR/exec-bear.log`:
   ```json
   {"action":"move","from":"Bins/Bear/example.md","to":"Cards/Tech/example.md","timestamp":"2026-03-14T12:00:00Z","frontmatter_added":true}
   ```

### Step 3: Report and check completion

- Report how many files were processed in this batch and how many remain.
- If all files from the move plan are now processed, create the sentinel: `touch "$PROGRESS_DIR/completed-EXEC_BEAR_TRIAGE"`
- If files remain, report the count and note that this prompt should be run again to continue.

## Rules

- Follow ALL Safety Rules above without exception.
- Only process files that appear in the move plan. Do not improvise destinations.
- Be consistent with JSONL formatting in the log: one valid JSON object per line, no trailing commas.
- Use ISO 8601 timestamps in all log entries.
- If a file listed in the move plan no longer exists at the `from` path (and is not at the `to` path either), log it as `{"action":"skip","from":"...","reason":"file_not_found","timestamp":"..."}` and continue.
- Do NOT create any files inside the vault except under `$PROGRESS_DIR` and the target directories specified in the move plan.
- When adding frontmatter, write the file content back using the Edit tool to preserve exact content. Do NOT use `echo` or `cat` to rewrite file content as this risks corruption.
