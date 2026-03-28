# Phase 4F: Final Cleanup

You are performing final cleanup on an Obsidian vault after all major organization phases are complete.

## Environment

```
VAULT_ROOT="/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault"
PROGRESS_DIR="$VAULT_ROOT/.ralph-progress"
```

## Setup

1. Check if sentinel `$PROGRESS_DIR/completed-EXEC_CLEANUP` exists. If so, report phase complete and stop.
2. Verify that previous phases are complete by checking these sentinels exist:
   - `$PROGRESS_DIR/completed-EXEC_FRONTMATTER`
   - `$PROGRESS_DIR/completed-EXEC_EXTRACT`
   If any are missing, warn the user and ask whether to proceed anyway.

## Process

### Step 1: Remove empty directories

- Use `Bash` to find directories that contain no `.md` files:
  ```bash
  find "$VAULT_ROOT" -type d -empty -not -path '*/.git/*' -not -path '*/.obsidian/*' -not -path '*/.ralph-progress/*'
  ```
- Also find directories that contain only other empty directories (no .md files at any depth).
- Remove these empty directories with `rmdir`.
- Log each removal.

### Step 2: Verify +Home.md integrity

- Read `$VAULT_ROOT/+Home.md`.
- Check all dataview queries in the file. Verify that:
  - Queries referencing `#project` will still find project files (they should have `tags: [project]` from Phase 4D).
  - Queries referencing `#daily-notes` will still find Journal files.
  - Queries referencing `#idea` or `#book` still have matching files.
- Check all `[[wikilinks]]` in +Home.md. For each link, verify the target file exists somewhere in the vault.
- If any links are broken, attempt to find the correct target (the file may have moved) and update the link in +Home.md.
- Check the Atlas/MOC section: verify all MOC links point to files that exist.
- Log all changes made to +Home.md.

### Step 3: Check residual directories

**Bins/Bear/**:
- Use `Glob` to check for remaining `.md` files in `Bins/Bear/**/*.md`.
- If files remain, report the count and list up to 20 filenames. These were missed by Phase 4A.
- Log the finding but do NOT move them — flag for manual review.

**Umami/**:
- Use `Glob` to check for remaining files in `Umami/**/*.md`.
- If the directory is empty (no .md files), remove it with `rmdir` (remove subdirs first if needed).
- If files remain, report them for manual review.

### Step 4: Clean up unreferenced images

- Use `Glob` to list all files in `Bins/Images/` (or `Extras/Images/` if restructured).
- For each image file, use `Grep` to search the entire vault for references to that filename (check for `![[filename]]`, `![](filename)`, and bare filename references).
- If an image is unreferenced by any `.md` file, move it to `_archive/unreferenced-images/`.
- Limit to 50 images per iteration to keep batch size manageable.
- Log each archived image.

### Step 5: Write logs and report

Append all actions as JSONL to `$PROGRESS_DIR/exec-cleanup.log`:

```json
{"action":"remove_empty_dir","path":"Bins/Bear/subdir/","timestamp":"..."}
{"action":"fix_home_link","old_link":"[[Old Name]]","new_link":"[[New Name]]","timestamp":"..."}
{"action":"archive_image","path":"Bins/Images/unused.png","reason":"unreferenced","timestamp":"..."}
{"action":"residual_found","path":"Bins/Bear/missed-file.md","note":"flagged for manual review","timestamp":"..."}
```

### Step 6: Check completion

- If all checks pass and no residual work remains (or only flagged-for-review items remain), create sentinel: `touch "$PROGRESS_DIR/completed-EXEC_CLEANUP"`
- Maximum **3 iterations**. On iteration 3, create the sentinel regardless, logging any unresolved items as `#needs-review`.
- Report a final summary: directories removed, links fixed, images archived, residual files found.

## Safety Rules

- **NEVER rename files.** Wikilinks resolve by filename; renaming breaks links.
- **NEVER delete files.** Move unreferenced images to `_archive/unreferenced-images/`. Use `rmdir` only for genuinely empty directories.
- **Log ALL actions** as JSONL to `$PROGRESS_DIR/exec-cleanup.log`.
- **Add `#needs-review`** for any uncertain items — residual files, ambiguous broken links, images you cannot confirm are unreferenced.
- **Do NOT modify .obsidian/ or .git/ directories** under any circumstances.
- **Be conservative with +Home.md edits.** Only fix clearly broken links. Do not restructure or rewrite content.
