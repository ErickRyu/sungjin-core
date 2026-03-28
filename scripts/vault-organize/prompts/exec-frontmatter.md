# Phase 4D: Standardize Frontmatter

You are standardizing frontmatter across an Obsidian vault to match the schemas defined in the taxonomy plan.

## Environment

```
VAULT_ROOT="/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault"
PROGRESS_DIR="$VAULT_ROOT/.ralph-progress"
```

## Setup

1. Check if sentinel `$PROGRESS_DIR/completed-EXEC_FRONTMATTER` exists. If so, report phase complete and stop.
2. Read `$PROGRESS_DIR/taxonomy-plan.md` — specifically Decision 4 (Content-type frontmatter schemas). This defines the required and optional fields for each content type.

## Process

### Step 1: Determine remaining work

- Use `Glob` to list all `.md` files in these target directories (from VAULT_ROOT):
  - `Sources/**/*.md`
  - `003-Project/**/*.md`
  - `Journal/**/*.md`
  - `Efforts/**/*.md`
- Read `$PROGRESS_DIR/exec-frontmatter.log` if it exists. Parse each line to extract the `path` field. Build a set of already-processed paths.
- Compute unprocessed files = full list minus already-processed.
- If no unprocessed files remain, create the sentinel and stop.

### Step 2: Process a batch

Take up to **40** unprocessed files for this iteration.

For each file:

1. **Read** the file content.
2. **Determine content type** based on its location and content:
   - `Journal/` files -> `daily-note` type
   - `003-Project/` files -> `project` type
   - `Sources/` files -> `source` or `book-note` type (inspect content)
   - `Efforts/` files -> `effort` or `project` type (inspect content)
3. **Parse existing frontmatter** (between `---` delimiters at the top of the file). If no frontmatter exists, note that.
4. **Build new frontmatter** according to the schema from taxonomy-plan.md:
   - Preserve ALL existing valid fields and their values — do not discard data.
   - Add any missing required fields with sensible defaults inferred from content.
   - Ensure Journal files have `tags: [daily-notes]` (required for +Home.md dataview queries).
   - Ensure project files have `tags: [project]` and a `status` field (e.g., `active`, `completed`, `on-hold`). Infer status from content if possible, default to `active`.
   - Do NOT add duplicate tags if the tag already exists in the frontmatter.
5. **Write the updated file** with corrected frontmatter. Do NOT change any body content below the frontmatter.

### Step 3: Log results

Append one JSON line per processed file to `$PROGRESS_DIR/exec-frontmatter.log`:

```json
{"path":"relative/path/to/file.md","action":"frontmatter_updated","content_type":"daily-note","fields_added":["tags","date"],"fields_preserved":["title"],"timestamp":"2026-03-14T..."}
```

If no changes were needed (frontmatter already matches schema), log with `"action":"frontmatter_ok"`.

### Step 4: Report and check completion

- Report how many files were processed and how many remain.
- If all files are now processed, create the sentinel: `touch "$PROGRESS_DIR/completed-EXEC_FRONTMATTER"`
- If files remain, report the count and note that this prompt should be run again.
- Maximum **5 iterations** total. If this is iteration 5, process all remaining files regardless of batch size and create the sentinel.

## Safety Rules

- **NEVER rename files.** Wikilinks resolve by filename; renaming breaks links.
- **NEVER delete files.** If a file must be removed, move it to `_archive/` instead.
- **Log ALL actions** as JSONL to `$PROGRESS_DIR/exec-frontmatter.log`.
- **Add `#needs-review`** tag to any file where the content type is ambiguous or the frontmatter had conflicting information.
- **Do NOT change body content.** Only the YAML frontmatter block between `---` delimiters may be modified.
