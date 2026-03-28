# Phase 2B: Taxonomy Review

You are reviewing a taxonomy plan for an Obsidian vault reorganization. You must perform 3 independent review passes and issue a final verdict.

## Environment

```
VAULT_ROOT="/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault"
PROGRESS_DIR="$VAULT_ROOT/.ralph-progress"
```

## Steps

### 1. Read all inputs

- `$PROGRESS_DIR/taxonomy-plan.md` - The 6 design decisions from Phase 2A
- `$PROGRESS_DIR/taxonomy-move-plan.jsonl` - Per-file move plan
- `$VAULT_ROOT/+Home.md` - Dashboard with dataview queries
- `$PROGRESS_DIR/census-bear.jsonl` - Bear census
- `$PROGRESS_DIR/census-bins.jsonl` - Bins census
- `$PROGRESS_DIR/census-journal.jsonl` - Journal census
- `$PROGRESS_DIR/census-rest.jsonl` - Rest census

### 2. Perform 3 review passes

---

#### Pass 1: Safety Audit

For every entry in `taxonomy-move-plan.jsonl`:

1. **Wikilink integrity:** If a file is being moved, check whether any other file in the vault links to it via `[[filename]]`. Moving a file to a different folder is SAFE because Obsidian resolves wikilinks by filename alone, regardless of path. However, flag if any entry has `action: "merge"` since merging could break links if the original file is deleted.

2. **File rename check:** Scan every entry. If ANY entry changes the filename (not just the directory), flag it as FORBIDDEN. Wikilinks resolve by filename. Example violation: `{"path":"foo/bar.md","destination":"foo/baz.md"}`. Moving `foo/bar.md` to `other/bar.md` is fine.

3. **Dataview query compatibility:** Read all dataview queries in `+Home.md`. For each query, check:
   - Does it filter by folder path? If so, verify the folder still exists in the proposed structure.
   - Does it filter by tag? Verify the tag is preserved in the tag normalization table.
   - Does it filter by frontmatter field? Verify the field exists in the proposed schemas.
   - Specifically verify these tags are never remapped: `#project`, `#daily-notes`, `#idea`, `#book`.

Output a list of safety issues found, or "No safety issues found."

---

#### Pass 2: Completeness Audit

1. Count total files in each census JSONL:
   - `wc -l census-bear.jsonl`
   - `wc -l census-bins.jsonl`
   - `wc -l census-journal.jsonl`
   - `wc -l census-rest.jsonl`
   - Sum = expected total

2. Count entries in `taxonomy-move-plan.jsonl`
   - Must equal the expected total from step 1

3. Cross-check: For every file path in the census files, verify it appears in taxonomy-move-plan.jsonl. List any missing files as orphans.

4. Check for duplicates: No file path should appear more than once in taxonomy-move-plan.jsonl.

5. Destination validation: Every destination path should be within `$VAULT_ROOT`. No destinations should point outside the vault.

Output the counts and any discrepancies found.

---

#### Pass 3: UX Audit

Evaluate the proposed structure from a user's perspective:

1. **PARA alignment:** Does the structure follow PARA methodology? (Projects, Areas, Resources, Archive)
   - Atlas = Resources/Knowledge
   - Calendar = Time-based notes
   - Cards = Atomic notes
   - Extras = Attachments/media
   - Sources = Reference material

2. **Folder depth:** Check that no proposed destination path exceeds 3 levels of nesting from vault root. Flag any violations. Example: `Atlas/MOCs/sub1/sub2/file.md` = 4 levels = too deep.

3. **Intuitive navigation:** Would a user looking for a specific type of content know where to find it? Flag any ambiguous placements (e.g., a project note placed in Sources/).

4. **Empty folders:** Does the plan create any folders that would have fewer than 3 files? If so, suggest merging them into a parent.

5. **Archive hygiene:** Are archived files organized in a sensible subtree, or dumped into a flat `_archive/` folder?

Output UX findings and recommendations.

---

### 3. Issue verdict

Based on all 3 passes, issue one of:

- **APPROVE** - No blocking issues found. Minor suggestions are noted but do not block.
- **REVISE** - Blocking issues found. List each issue and the specific change needed in taxonomy-plan.md or taxonomy-move-plan.jsonl to fix it.

A blocking issue is any of:
- A file rename (filename change, not just directory change)
- A missing file (orphan in completeness check)
- A broken dataview query
- A protected tag being remapped

### 4. Write outputs

Write `$PROGRESS_DIR/taxonomy-review.md` containing:
- Summary of each pass with findings
- The final verdict (APPROVE or REVISE)
- If REVISE: numbered list of required changes

### 5. Write sentinel (conditional)

ONLY if the verdict is APPROVE:

```
touch "$PROGRESS_DIR/completed-TAXONOMY_REVIEW"
```

If the verdict is REVISE, do NOT create the sentinel. Phase 2A must be re-run with corrections before review can pass.
