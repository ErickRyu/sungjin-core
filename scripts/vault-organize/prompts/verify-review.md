# Phase 5C: Final Review

You are performing a final review of the vault reorganization to produce a PASS/FAIL verdict on overall integrity.

## Constants

- VAULT_ROOT: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault`
- PROGRESS_DIR: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault/.ralph-progress`
- OUTPUT: `$PROGRESS_DIR/verify-final-review.md`
- SENTINEL: `$PROGRESS_DIR/completed-VERIFY_REVIEW`
- MAX ITERATIONS: 2

## Setup

1. Check if sentinel file exists. If it does, report that this phase is already complete and stop.
2. If `$PROGRESS_DIR/verify-final-review.md` exists from a prior iteration, read it to understand what was already checked and whether issues were flagged.

## Process

### Step 1: Gather total change count

- Read all exec log files in `$PROGRESS_DIR/` (e.g., `exec-bear.log` and any other `exec-*.log` files).
- Count total actions by type: moves, skips, frontmatter additions, archive operations, etc.

### Step 2: Review verification reports

- Read `$PROGRESS_DIR/verify-broken-links.jsonl` and summarize:
  - Total broken links found
  - How many were fixed
  - How many remain unresolved
  - Any unresolved newly-broken links = **FAIL condition**
- Read `$PROGRESS_DIR/verify-dataview.md` and summarize:
  - How many queries verified
  - Any queries returning 0 results = **FAIL condition**

### Step 3: Spot-check moved files

- From the exec logs, collect a list of all moved files (entries with `"action":"move"`).
- Randomly sample **20 files** from this list (or all if fewer than 20 were moved).
- For each sampled file, verify:
  1. **Exists at destination**: Use the Read tool to confirm the file is present at its `to` path.
  2. **Valid frontmatter**: Check that the file starts with `---` and has a closing `---`, with valid YAML between them.
  3. **Content integrity**: Confirm the file has content beyond just frontmatter — it should not be truncated or empty. Check that it has at least a few lines of body text (unless the original was very short).
- Report how many of the 20 passed all checks.

### Step 4: Check archive folder

- List files in `$VAULT_ROOT/_archive/`.
- Verify that archived files exist and are not empty.
- Report the count of archived files.

### Step 5: Check for remaining #needs-review files

- Search the entire vault for files containing `#needs-review` (in frontmatter tags or inline).
- List all files that still carry this tag.
- These represent unresolved items that need human attention.

### Step 6: Write verdict

Write `$PROGRESS_DIR/verify-final-review.md`:

```markdown
# Final Review

## Verdict: PASS / FAIL

## Change Summary
- Total actions logged: N
- Files moved: N
- Files skipped: N
- Files archived: N

## Verification Results

### Wikilink Integrity
- Broken links found: N
- Fixed: N
- Unresolved: N
- Status: PASS / FAIL

### Dataview Queries
- Queries checked: N
- Queries with results: N
- Zero-result queries: N
- Status: PASS / FAIL

### Spot-Check (20 files)
- Files checked: N
- All checks passed: N
- Failures: [list any]
- Status: PASS / FAIL

### Archive
- Files in _archive/: N
- Status: PASS / FAIL

### Needs-Review Files
- Count: N
- Files: [list]

## Overall
[Explanation of PASS or FAIL verdict]
```

**PASS criteria** — ALL of the following must be true:
- Zero unresolved newly-broken wikilinks
- Zero dataview queries returning 0 results
- All spot-checked files pass integrity checks
- Archive folder is non-empty (if archiving was planned)

**FAIL criteria** — ANY of the following:
- Unresolved newly-broken wikilinks exist
- A dataview query returns 0 results
- Spot-checked files show corruption or missing content
- Critical structural issues found

### Step 7: Create sentinel

- Create the sentinel: `touch "$PROGRESS_DIR/completed-VERIFY_REVIEW"`
- Create the sentinel regardless of PASS/FAIL — the review itself is complete even if issues remain.

## Rules

- This is primarily a read-only verification phase. Do NOT modify vault files.
- Only write output to `$PROGRESS_DIR/verify-final-review.md`.
- Be honest in the verdict. Do not mark PASS if there are genuine issues.
- The `#needs-review` files are informational — their existence alone does not cause a FAIL, but they must be listed for human follow-up.
- For the spot-check, select files from different destination folders to get broad coverage, not just the first 20 alphabetically.
