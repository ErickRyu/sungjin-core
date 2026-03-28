# Phase 4E: Content Extraction & Restructuring

You are extracting, splitting, promoting, consolidating, and enriching notes in an Obsidian vault based on candidates identified during the census phase.

## Environment

```
VAULT_ROOT="/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault"
PROGRESS_DIR="$VAULT_ROOT/.ralph-progress"
```

## Setup

1. Check if sentinel `$PROGRESS_DIR/completed-EXEC_EXTRACT` exists. If so, report phase complete and stop.
2. Read `$PROGRESS_DIR/extract-candidates.jsonl` to get the list of files flagged for extraction during census.
3. Read `$PROGRESS_DIR/taxonomy-plan.md` to know where new notes should be placed and what frontmatter schemas to use.

## Process

### Step 1: Determine remaining work

- Parse `$PROGRESS_DIR/extract-candidates.jsonl` to get all candidates. Each line has `path`, `extract_candidates` (array of actions), `extract_note`, and `related_files`.
- Read `$PROGRESS_DIR/exec-extract.log` if it exists. Build a set of already-processed paths.
- Compute unprocessed candidates = full list minus already-processed.
- If none remain, create the sentinel and stop.

### Step 2: Process a batch

Take up to **20** unprocessed candidates for this iteration.

For each candidate, perform the action(s) listed in its `extract_candidates` field. If multiple actions apply, process them in this order: split, promote, consolidate, enrich.

---

#### Action: `split`

The file covers multiple distinct topics (often separated by `---`, `##` headings, or clear topic shifts).

1. Read the file and identify distinct topic sections.
2. For each distinct topic, create a **new note** in the appropriate location (per taxonomy-plan.md):
   - Choose a descriptive filename based on the topic content.
   - Add proper frontmatter matching the content type schema.
   - Include the extracted content as the body.
3. In the **original file**, replace the extracted sections with wikilinks to the new notes: `[[new note name]]`.
4. Log each action:
   ```json
   {"path":"original/path.md","action":"split","new_paths":["Cards/topic-one.md","Cards/topic-two.md"],"timestamp":"..."}
   ```

---

#### Action: `promote`

A valuable insight or high-quality content is buried in a daily/meeting note and deserves its own standalone note.

1. Read the file and identify the promotable content (guided by `extract_note`).
2. Create a **new standalone note** in the appropriate location:
   - Add full frontmatter with `extracted_from:: [[original note name]]`.
   - Include the promoted content with enough surrounding context to be self-contained.
3. In the **original file**, add a reference: `See also: [[new note name]]` near where the content was.
4. Do NOT remove the content from the original — just add the cross-reference.
5. Log:
   ```json
   {"path":"original/path.md","action":"promote","new_path":"Cards/promoted-note.md","timestamp":"..."}
   ```

---

#### Action: `consolidate`

Multiple fragment files cover the same topic and should be merged into one comprehensive note.

1. Read ALL related fragment files listed in `related_files`.
2. Create one **comprehensive note** that combines all fragments:
   - Organize content chronologically or by subtopic.
   - Add proper frontmatter.
   - Include attribution: list all source files in a `consolidated_from` frontmatter field.
3. Move ALL original fragment files to `_archive/consolidated/` (preserving filenames).
4. Log:
   ```json
   {"path":"primary/path.md","action":"consolidate","merged_paths":["frag1.md","frag2.md"],"new_path":"Cards/consolidated-note.md","timestamp":"..."}
   ```

---

#### Action: `enrich`

The note is a stub — link-only, context-poor, or too brief to be useful on its own.

1. Read the file.
2. Infer context from available sources:
   - Read notes from the **same date** (check Journal/ for matching dates).
   - Read notes on the **same topic** (use `topic_keywords` from census data).
   - If the note contains a URL, note what the link likely points to based on the URL structure.
3. Add a brief **context paragraph** (2-4 sentences) explaining what this note is about and why it was captured.
4. Add the `#enriched` tag to frontmatter.
5. Log:
   ```json
   {"path":"path/to/stub.md","action":"enrich","context_sources":["Journal/2024-01-15.md"],"timestamp":"..."}
   ```

---

### Step 3: Write all logs

Append all action logs as JSONL lines to `$PROGRESS_DIR/exec-extract.log`.

### Step 4: Report and check completion

- Report: files processed this batch, files remaining, breakdown by action type.
- If all candidates are processed, create sentinel: `touch "$PROGRESS_DIR/completed-EXEC_EXTRACT"`
- If candidates remain, report count and note this prompt should be run again.
- Maximum **15 iterations** total. On iteration 15, process all remaining candidates and create the sentinel.

## Safety Rules

- **NEVER rename existing files.** Wikilinks resolve by filename; renaming breaks links.
- **NEVER delete files.** Move originals to `_archive/` when consolidating. In all other actions, keep originals intact.
- **Log ALL actions** as JSONL to `$PROGRESS_DIR/exec-extract.log`.
- **Add `#needs-review`** tag to any new note where you are uncertain about the topic classification, the split boundaries, or the inferred context.
- When creating new files, choose filenames that are descriptive but concise. Avoid special characters. Use kebab-case or natural spacing consistent with existing vault conventions.
- New files MUST have proper frontmatter matching the schemas in taxonomy-plan.md.
