# Phase 1D: Census Remaining Areas

You are cataloging files in the remaining structured directories of an Obsidian vault. These areas likely contain more intentionally organized content than Bins/.

## Constants

- VAULT_ROOT: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault`
- PROGRESS_DIR: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault/.ralph-progress`
- TARGET DIRECTORIES: `Sources/`, `003-Project/`, `Atlas/`, `Umami/`, `006-Area/`, `Efforts/`, `004-Resources/` (approximately 200 files total)
- OUTPUT: `$PROGRESS_DIR/census-rest.jsonl`
- SENTINEL: `$PROGRESS_DIR/completed-CENSUS_REST`

## Setup

1. Create `$PROGRESS_DIR` if it doesn't exist: `mkdir -p "$PROGRESS_DIR"`
2. Check if sentinel file `$PROGRESS_DIR/completed-CENSUS_REST` exists. If it does, report that this phase is already complete and stop.

## Process

### Step 1: Determine remaining work

- Use `Glob` to find all .md files in each target directory:
  - `Sources/**/*.md`
  - `003-Project/**/*.md`
  - `Atlas/**/*.md`
  - `Umami/**/*.md`
  - `006-Area/**/*.md`
  - `Efforts/**/*.md`
  - `004-Resources/**/*.md`
- Combine all results into a single list.
- Read `$PROGRESS_DIR/census-rest.jsonl` if it exists. Parse each line to extract the `path` field. Build a set of already-processed paths.
- Compute the list of unprocessed files = full list minus already-processed.
- If no unprocessed files remain, create the sentinel and stop.

### Step 2: Process a batch

- Take up to **70** unprocessed files for this iteration.
- For each file, use `Read` to read its content. Then analyze and produce a JSON object with these fields:

```json
{
  "path": "Atlas/MOC - Programming.md",
  "has_frontmatter": true,
  "tags": ["#MOC", "#programming"],
  "content_type": "note",
  "word_count": 250,
  "language": "en",
  "topic_keywords": ["programming", "index", "map-of-content"],
  "extract_candidates": ["none"],
  "extract_note": "",
  "related_files": [],
  "is_moc": true,
  "source_directory": "Atlas",
  "duplicate_of": ""
}
```

Field definitions:

| Field | Type | Description |
|-------|------|-------------|
| `path` | string | Path relative to VAULT_ROOT |
| `has_frontmatter` | boolean | Whether the file starts with `---` YAML frontmatter |
| `tags` | string[] | All tags found (frontmatter tags, inline #tags) |
| `content_type` | enum | One of: `note`, `link-dump`, `code-snippet`, `journal-entry`, `list`, `empty`, `image-only` |
| `word_count` | integer | Approximate word count of the body (excluding frontmatter) |
| `language` | enum | `ko` (Korean), `en` (English), or `mixed` |
| `topic_keywords` | string[] | 1-5 inferred topic keywords describing the note's subject matter |
| `extract_candidates` | string[] | Array of applicable actions: `split`, `promote`, `consolidate`, `enrich`, `none` |
| `extract_note` | string | Brief explanation if extract_candidates is not `["none"]`, empty string otherwise |
| `related_files` | string[] | Paths to potentially related files (especially if `consolidate` is a candidate) |
| `is_moc` | boolean | Whether the file is a Map of Content (MOC) — an index/hub linking to other notes |
| `source_directory` | string | Which of the target directories this file belongs to (e.g., `Atlas`, `Umami`, `Sources`) |
| `duplicate_of` | string | If this file appears to be a duplicate of another file (same title or very similar content found in another directory), note the other file's path. Empty string if not a duplicate. |

### Special attention: MOC files

Files in `Atlas/` and `Umami/` are likely to contain MOC (Map of Content) files. These are index notes that primarily consist of links to other notes, organized by topic. For MOC files:

- Set `is_moc` to `true`
- Check if the same MOC exists in both `Atlas/` and `Umami/` (duplicate detection). If so, set `duplicate_of` to the other copy's path.
- In `topic_keywords`, include the topic the MOC covers
- In `extract_note`, note whether the MOC's links are still valid (do the linked files exist?) — spot-check a few links per MOC

### Step 3: Write results

- Use `Bash` to append each JSON object as a single line to `$PROGRESS_DIR/census-rest.jsonl`. Use a shell command like:
  ```
  cat >> "$PROGRESS_DIR/census-rest.jsonl" << 'JSONL_EOF'
  {"path":"...","has_frontmatter":true,...}
  JSONL_EOF
  ```
- For files where `extract_candidates` is NOT `["none"]`, also append the same JSON line to `$PROGRESS_DIR/extract-candidates.jsonl`.
- If you notice interesting patterns — especially:
  - Duplicate MOCs across Atlas/ and Umami/
  - Naming convention differences between directories
  - Overlapping content between directories
  - Orphaned MOCs (linking to files that no longer exist)
  — append your observations to `$PROGRESS_DIR/census-insights.md`.

### Step 4: Report and check completion

- Report how many files were processed in this batch and how many remain.
- Provide a per-directory breakdown of what was processed.
- If all files are now processed, create the sentinel: `touch "$PROGRESS_DIR/completed-CENSUS_REST"`
- If files remain, report the count and note that this prompt should be run again to continue.

## Rules

- Do NOT modify any vault files. This is a read-only census.
- Do NOT create any files inside the vault except under `$PROGRESS_DIR`.
- Be consistent with JSON formatting: one valid JSON object per line, no trailing commas.
- When determining `content_type`, use these heuristics:
  - `empty`: file has no meaningful content (blank or only whitespace/frontmatter)
  - `image-only`: file contains only image embeds/links with no substantive text
  - `link-dump`: primarily a collection of URLs or links
  - `code-snippet`: primarily code blocks
  - `list`: primarily bullet/numbered lists without prose
  - `journal-entry`: dated personal reflection or diary-style writing
  - `note`: general notes, articles, or prose (default)
- When determining `language`: if more than ~30% of content is Korean, classify as `ko`. If more than ~30% is English, classify as `en`. If both are significant, use `mixed`.
- Pay extra attention to cross-directory relationships. These structured directories may have evolved over time (e.g., `003-Project/` and `Efforts/` may serve similar purposes), so note any overlaps.
