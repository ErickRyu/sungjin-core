# Phase 1B: Census Bins Root Files

You are cataloging files at the root level of the Bins/ directory in an Obsidian vault. These are miscellaneous notes that were not organized into subdirectories.

## Constants

- VAULT_ROOT: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault`
- PROGRESS_DIR: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault/.ralph-progress`
- TARGET: `Bins/*.md` (approximately 858 files, root level only — NOT subdirectories like `Bins/Bear/`)
- OUTPUT: `$PROGRESS_DIR/census-bins.jsonl`
- SENTINEL: `$PROGRESS_DIR/completed-CENSUS_BINS`
- MAX ITERATIONS: 9 (at ~100 files each)

## Setup

1. Create `$PROGRESS_DIR` if it doesn't exist: `mkdir -p "$PROGRESS_DIR"`
2. Check if sentinel file `$PROGRESS_DIR/completed-CENSUS_BINS` exists. If it does, report that this phase is already complete and stop.

## Process

### Step 1: Determine remaining work

- Use `Glob` with pattern `Bins/*.md` (from VAULT_ROOT) to get the list of .md files directly in Bins/. Do NOT include files in subdirectories like `Bins/Bear/`.
- Read `$PROGRESS_DIR/census-bins.jsonl` if it exists. Parse each line to extract the `path` field. Build a set of already-processed paths.
- Compute the list of unprocessed files = full list minus already-processed.
- If no unprocessed files remain, create the sentinel and stop.

### Step 2: Process a batch

- Take up to **100** unprocessed files for this iteration.
- For each file, use `Read` to read its content. Then analyze and produce a JSON object with these fields:

```json
{
  "path": "Bins/example-note.md",
  "has_frontmatter": true,
  "tags": ["#tag1", "#tag2"],
  "content_type": "note",
  "word_count": 342,
  "language": "en",
  "topic_keywords": ["react", "hooks"],
  "extract_candidates": ["promote"],
  "extract_note": "Well-written guide to React hooks, deserves a proper home in a knowledge area",
  "related_files": []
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
| `extract_candidates` | string[] | Array of applicable actions: `split` (file covers multiple distinct topics), `promote` (high-quality content deserving a proper home), `consolidate` (should merge with related files), `enrich` (stub that needs expansion), `none` |
| `extract_note` | string | Brief explanation if extract_candidates is not `["none"]`, empty string otherwise |
| `related_files` | string[] | Paths to potentially related files (especially if `consolidate` is a candidate), empty array otherwise |

### Step 3: Write results

- Use `Bash` to append each JSON object as a single line to `$PROGRESS_DIR/census-bins.jsonl`. Use a shell command like:
  ```
  cat >> "$PROGRESS_DIR/census-bins.jsonl" << 'JSONL_EOF'
  {"path":"...","has_frontmatter":true,...}
  JSONL_EOF
  ```
- For files where `extract_candidates` is NOT `["none"]`, also append the same JSON line to `$PROGRESS_DIR/extract-candidates.jsonl`.
- If you notice interesting patterns (common tag structures, frequent topics, clusters of related notes, naming conventions), append your observations to `$PROGRESS_DIR/census-insights.md`.

### Step 4: Report and check completion

- Report how many files were processed in this batch and how many remain.
- If all files are now processed, create the sentinel: `touch "$PROGRESS_DIR/completed-CENSUS_BINS"`
- If files remain, report the count and note that this prompt should be run again to continue.

## Rules

- Do NOT modify any vault files. This is a read-only census.
- Do NOT create any files inside the vault except under `$PROGRESS_DIR`.
- Be consistent with JSON formatting: one valid JSON object per line, no trailing commas.
- IMPORTANT: Only process files directly in `Bins/`, not in subdirectories. The glob pattern `Bins/*.md` (not `Bins/**/*.md`) ensures this.
- When determining `content_type`, use these heuristics:
  - `empty`: file has no meaningful content (blank or only whitespace/frontmatter)
  - `image-only`: file contains only image embeds/links with no substantive text
  - `link-dump`: primarily a collection of URLs or links
  - `code-snippet`: primarily code blocks
  - `list`: primarily bullet/numbered lists without prose
  - `journal-entry`: dated personal reflection or diary-style writing
  - `note`: general notes, articles, or prose (default)
- When determining `language`: if more than ~30% of content is Korean, classify as `ko`. If more than ~30% is English, classify as `en`. If both are significant, use `mixed`.
