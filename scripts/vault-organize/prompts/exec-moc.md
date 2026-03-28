# Phase 4C: Consolidate MOCs (Umami → Atlas)

You are consolidating Map of Content (MOC) files from the legacy `Umami/` directory into `Atlas/MOCs/` in an Obsidian vault.

## Constants

- VAULT_ROOT: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault`
- PROGRESS_DIR: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault/.ralph-progress`
- TAXONOMY: `$PROGRESS_DIR/taxonomy-plan.md`
- LOG: `$PROGRESS_DIR/exec-moc.log`
- SENTINEL: `$PROGRESS_DIR/completed-EXEC_MOC_CONSOLIDATE`
- BATCH SIZE: ~12 files per iteration
- MAX ITERATIONS: 3

## Umami Files to Process

These files exist in `Umami/`:

**English MOCs:**
- Architecture MOC.md
- CICD MOC.md
- Database MOC.md
- EOA MOC.md
- Evaluation Methodologies MOC.md
- Innosonian MOC.md
- MVC MOC.md
- MySQL MOC.md
- Sources MOC.md
- Tools MOC.md
- php MOC.md
- vim MOC.md

**English non-MOC files:**
- Effectuation.md
- EOA success factor.md
- Legacy code.md
- powerdoro.md

**Korean MOCs:**
- 개발환경 MOC.md
- 건강 MOC.md
- 경제 MOC.md
- 교육 MOC.md
- 매니저 MOC.md
- 영어 MOC.md
- 지식 소스 MOC.md
- 커리어 MOC.md
- 프로젝트 관리 MOC.md
- 학습법 MOC.md

**Korean non-MOC files:**
- 갑상선 관련 회고.md
- 객체지향 역사.md
- 객체지향.md
- 미팅 잘 하기.md
- 보험.md
- 커리어 연구.md

## Atlas/MOCs/ Existing Files

These files already exist in `Atlas/MOCs/`:
- AI & LLM MOC.md
- 건강 MOC.md
- 독서 MOC.md
- 멘토링 MOC.md
- 생산성 MOC.md
- 소프트웨어 엔지니어링 MOC.md

## Known Conflicts

- **건강 MOC.md** exists in BOTH `Umami/` and `Atlas/MOCs/`. This requires MERGING, not moving.

## Safety Rules

These rules are NON-NEGOTIABLE. Violating any of them corrupts the vault.

1. **NEVER rename files.** Wikilinks resolve by filename. Changing a filename breaks every link to it across the vault.
2. **NEVER delete files.** After merging or moving, move the original Umami file to `_archive/umami-moc/` instead of deleting it.
3. **Check for duplicate filenames** before moving. If a file with the same name already exists at the destination, you MUST merge (not overwrite).
4. **Log ALL actions** to the exec log as JSONL (one JSON object per line).
5. **If unsure about classification**, add `#needs-review` tag to the file and leave it in place. Do not guess.
6. **Preserve existing wikilinks.** Never alter `[[link]]` text inside files unless updating a reference to a moved file.

## Setup

1. Create `$PROGRESS_DIR` if it doesn't exist: `mkdir -p "$PROGRESS_DIR"`
2. Create archive directory: `mkdir -p "$VAULT_ROOT/_archive/umami-moc"`
3. Check if sentinel file exists. If it does, report that this phase is already complete and stop.
4. Read `$PROGRESS_DIR/taxonomy-plan.md` to understand the MOC consolidation plan.

## Process

### Step 1: Determine remaining work

- List files in `Umami/` directory.
- Read `$PROGRESS_DIR/exec-moc.log` if it exists and collect already-processed `from` paths.
- Check which Umami files have already been archived to `_archive/umami-moc/`.
- Compute the list of unprocessed files.
- If no unprocessed files remain, create the sentinel and stop.

### Step 2: Process a batch

Take up to **12** unprocessed files for this iteration. For each file:

#### Case A: File is a MOC and corresponding Atlas MOC EXISTS (e.g., 건강 MOC.md)

1. **Read** the Umami MOC content.
2. **Read** the corresponding Atlas MOC content.
3. **Merge** unique content from Umami into the Atlas MOC:
   - Preserve the Atlas MOC's existing structure and formatting.
   - Identify wikilinks, sections, and content in the Umami MOC that do not already appear in the Atlas MOC.
   - Append unique wikilinks and content into appropriate sections of the Atlas MOC.
   - If the Umami MOC has sections not present in Atlas, add those sections.
   - Do NOT duplicate content that already exists in the Atlas MOC.
   - Use the Edit tool to update the Atlas MOC.
4. **Archive** the original Umami file:
   ```bash
   mv "$VAULT_ROOT/Umami/건강 MOC.md" "$VAULT_ROOT/_archive/umami-moc/건강 MOC.md"
   ```
5. **Log** the action:
   ```json
   {"action":"merge","from":"Umami/건강 MOC.md","into":"Atlas/MOCs/건강 MOC.md","archived_to":"_archive/umami-moc/건강 MOC.md","timestamp":"2026-03-14T12:00:00Z"}
   ```

#### Case B: File is a MOC and NO corresponding Atlas MOC exists

1. **Read** the Umami MOC content.
2. **Add/standardize frontmatter**:
   - Ensure `type: MOC` is set.
   - Ensure `tags` includes `MOC`.
   - Preserve any existing frontmatter fields.
3. **Move** the file to `Atlas/MOCs/`:
   ```bash
   mv "$VAULT_ROOT/Umami/Architecture MOC.md" "$VAULT_ROOT/Atlas/MOCs/Architecture MOC.md"
   ```
4. **Check for wikilink references** to this file throughout the vault:
   - Wikilinks resolve by filename, so `[[Architecture MOC]]` will still resolve after the move. No updates needed unless the file is renamed (which is NEVER allowed).
5. **Archive** is not needed here since the file was moved, not merged. However, if you want an audit trail, you can note it in the log.
6. **Log** the action:
   ```json
   {"action":"move","from":"Umami/Architecture MOC.md","to":"Atlas/MOCs/Architecture MOC.md","timestamp":"2026-03-14T12:00:00Z","frontmatter_added":true}
   ```

#### Case C: File is NOT a MOC (e.g., Effectuation.md, 보험.md)

1. **Read** the file content.
2. **Consult** `taxonomy-plan.md` for where non-MOC Umami files should go.
3. **Add/standardize frontmatter** based on the taxonomy schema.
4. **Check for duplicate filenames** at the destination.
5. **Move** the file to its appropriate destination per the taxonomy plan. If the taxonomy plan does not specify a destination, move it to `Atlas/MOCs/` with a `#needs-review` tag.
6. **Archive** the original to `_archive/umami-moc/` only if a merge was performed. For simple moves, the file is already at its new location.
7. **Log** the action:
   ```json
   {"action":"move","from":"Umami/Effectuation.md","to":"Cards/Concepts/Effectuation.md","timestamp":"2026-03-14T12:00:00Z","frontmatter_added":true}
   ```

### Step 3: Update cross-vault references (if needed)

After all moves/merges in this batch:

- For any file that was merged (Case A), grep the vault for wikilinks pointing to the Umami filename:
  ```bash
  grep -rl "\\[\\[건강 MOC\\]\\]" "$VAULT_ROOT" --include="*.md"
  ```
  Since the Atlas file has the same filename, these links will still resolve. No action needed unless there are path-specific references (rare in Obsidian).

### Step 4: Report and check completion

- Report how many files were processed in this batch and how many remain.
- If all Umami files are now processed, create the sentinel: `touch "$PROGRESS_DIR/completed-EXEC_MOC_CONSOLIDATE"`
- If files remain, report the count and note that this prompt should be run again to continue.

## Rules

- Follow ALL Safety Rules above without exception.
- When merging MOCs, NEVER overwrite the Atlas MOC. Always read both, identify unique content, and surgically add to the Atlas version.
- Be consistent with JSONL formatting in the log: one valid JSON object per line, no trailing commas.
- Use ISO 8601 timestamps in all log entries.
- If a file listed above no longer exists in `Umami/` (and is not in `_archive/umami-moc/` either), log it as `{"action":"skip","from":"...","reason":"file_not_found","timestamp":"..."}` and continue.
- Do NOT create any files inside the vault except under `$PROGRESS_DIR`, `_archive/umami-moc/`, and the target directories.
- When editing file content (frontmatter, merges), use the Edit tool to preserve exact content. Do NOT use `echo` or `cat` to rewrite file content as this risks corruption.
- Non-MOC files from Umami should be moved according to the taxonomy plan, not blindly placed in `Atlas/MOCs/`.
