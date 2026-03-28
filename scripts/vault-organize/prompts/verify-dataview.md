# Phase 5B: Verify Dataview Query Compatibility

You are verifying that the dataview queries in the vault's home page will return correct results after the reorganization.

## Constants

- VAULT_ROOT: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault`
- PROGRESS_DIR: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault/.ralph-progress`
- HOME_FILE: `$VAULT_ROOT/+Home.md`
- OUTPUT: `$PROGRESS_DIR/verify-dataview.md`
- SENTINEL: `$PROGRESS_DIR/completed-VERIFY_DATAVIEW`
- MAX ITERATIONS: 1

## Setup

1. Check if sentinel file exists. If it does, report that this phase is already complete and stop.
2. Read `$VAULT_ROOT/+Home.md` to extract all dataview queries.

## Process

### Step 1: Extract dataview queries

- Find all `dataview` and `dataviewjs` code blocks in `+Home.md`.
- Parse each query to understand what it searches for (tags, frontmatter fields, folders).

### Step 2: Verify each query

For each dataview query, simulate what it would match by searching the vault:

#### Query: `FROM #project WHERE status = "active"`
- Search all `.md` files for the `#project` tag (in frontmatter `tags:` field or inline).
- For each matching file, check if it has a `status` frontmatter field.
- Count how many have `status: active`.
- List the matching files.

#### Query: `FROM #daily-notes`
- Search Journal files for the `#daily-notes` tag.
- Count matches.
- If Journal files exist but lack `#daily-notes`, flag this as a problem — the tag may need to be added.

#### Query: `FROM #idea WHERE status = "seed" OR status = "growing"`
- Search all `.md` files for the `#idea` tag.
- For each match, check the `status` frontmatter field.
- Count how many have `status: seed` or `status: growing`.

#### Query: `FROM #book WHERE status = "reading"`
- Search all `.md` files for the `#book` tag.
- For each match, check the `status` frontmatter field.
- Count how many have `status: reading`.

### Step 3: Check for additional queries

- If `+Home.md` contains dataview queries beyond the four listed above, verify those as well using the same approach: identify what the query searches for, find matching files, report counts.

### Step 4: Write output

Write `$PROGRESS_DIR/verify-dataview.md` with the following structure:

```markdown
# Dataview Query Verification

## Summary
- Total queries checked: N
- Queries with results: N
- Queries with ZERO results (critical): N

## Query Results

### `FROM #project WHERE status = "active"`
- Files with #project tag: N
- Files with status field: N
- Files matching full query: N
- Sample matches: file1.md, file2.md, ...

### `FROM #daily-notes`
- Files with #daily-notes tag: N
- Sample matches: ...

### `FROM #idea WHERE status = "seed" OR status = "growing"`
- Files with #idea tag: N
- Files matching full query: N
- Sample matches: ...

### `FROM #book WHERE status = "reading"`
- Files with #book tag: N
- Files matching full query: N
- Sample matches: ...

## Critical Issues
- [List any queries returning 0 results with explanation]

## Recommendations
- [Suggestions for fixing any issues]
```

### Step 5: Create sentinel

- Create the sentinel: `touch "$PROGRESS_DIR/completed-VERIFY_DATAVIEW"`

## Rules

- This is a read-only verification phase. Do NOT modify any vault files.
- Only write output to `$PROGRESS_DIR/verify-dataview.md`.
- A query returning 0 results is a **critical issue** and must be prominently flagged.
- Check both frontmatter tags and inline tags when searching for tag matches.
- For frontmatter, check both `tags: [tag1, tag2]` array format and `tags: tag1` string format.
- Tags in frontmatter may or may not include the `#` prefix — match both forms.
