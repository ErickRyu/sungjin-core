# Phase 5A: Verify Wikilink Integrity

You are verifying that all wikilinks in the Obsidian vault still resolve correctly after the reorganization.

## Constants

- VAULT_ROOT: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault`
- PROGRESS_DIR: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault/.ralph-progress`
- LINK_MAP: `$PROGRESS_DIR/link-map.jsonl`
- OUTPUT: `$PROGRESS_DIR/verify-broken-links.jsonl`
- SENTINEL: `$PROGRESS_DIR/completed-VERIFY_LINKS`
- MAX ITERATIONS: 3

## Setup

1. Check if sentinel file exists. If it does, report that this phase is already complete and stop.
2. Read `$PROGRESS_DIR/link-map.jsonl` to load the pre-move link map.
3. If `$PROGRESS_DIR/verify-broken-links.jsonl` exists from a prior iteration, read it to understand what was already identified and whether previous fixes succeeded.

## Process

### Step 1: Scan all wikilinks

- Find all `.md` files in the vault (excluding `.ralph-progress/` and `node_modules/`).
- For each file, extract all `[[wikilink]]` references (including `[[wikilink|alias]]` form — use the part before `|` as the target).
- Also handle `[[wikilink#heading]]` — use the part before `#` as the target.
- For each extracted link target, check whether a file with that name (appending `.md` if needed) exists anywhere in the vault.
- Collect all links where no matching file can be found.

### Step 2: Compare against pre-move link map

- Cross-reference broken links against the link map to identify which ones are **newly broken** (i.e., they resolved before the reorganization but do not resolve now).
- Separate truly new breakages from links that were already broken before reorganization.

### Step 3: Attempt to fix broken links

For each newly broken link:

1. **Search for the file at its new location.** Use the exec logs (`$PROGRESS_DIR/exec-bear.log` and any other `exec-*.log` files) to find move records for the missing target filename.
2. If the file was moved and still exists at its new path, the wikilink should still resolve because Obsidian resolves wikilinks by filename regardless of folder. Confirm the file exists and mark the link as resolved.
3. If the file was moved but the filename changed (this should not happen per safety rules, but check), update the wikilink text in the referring file to match the new filename. Log this as a fix.
4. If the file cannot be found anywhere in the vault, it is genuinely missing. Log it as unresolvable.

### Step 4: Write output

- Write (or overwrite) `$PROGRESS_DIR/verify-broken-links.jsonl` with one JSON object per line:
  ```json
  {"file":"path/to/referring-file.md","broken_link":"TargetName","suggestion":"found at new/path/TargetName.md","status":"fixed"}
  {"file":"path/to/other-file.md","broken_link":"MissingNote","suggestion":"none","status":"unresolved"}
  {"file":"path/to/old-file.md","broken_link":"OldBroken","suggestion":"none","status":"pre-existing"}
  ```

### Step 5: Report and check completion

- Report counts: total broken links found, newly broken, fixed, remaining unresolved, pre-existing.
- If no unresolved newly-broken links remain (or no further fixes can be attempted), create the sentinel: `touch "$PROGRESS_DIR/completed-VERIFY_LINKS"`
- If fixable links remain, report the count and note that this prompt should be run again.

## Rules

- Do NOT rename any files. Wikilinks resolve by filename; renaming breaks links.
- Do NOT delete any files.
- Only modify file content to fix broken wikilink references, and only when you are certain of the correct target.
- Use the Edit tool to update wikilinks in files. Never rewrite entire files.
- Be conservative: if unsure whether a fix is correct, mark the link as `unresolved` rather than guessing.
- Use relative paths from VAULT_ROOT in all JSONL output for consistency.
- All JSONL output must be valid — one JSON object per line, no trailing commas.
