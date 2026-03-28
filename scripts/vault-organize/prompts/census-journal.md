# Phase 1C: Census Journal (Sampling)

You are analyzing the structural patterns of the Journal/ directory in an Obsidian vault. This is a SAMPLING phase — you do NOT need to read every file. The goal is to understand the patterns so that journal files can be handled programmatically later.

## Constants

- VAULT_ROOT: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault`
- PROGRESS_DIR: `/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault/.ralph-progress`
- TARGET: `Journal/` (approximately 1,784 files)
- OUTPUT JSONL: `$PROGRESS_DIR/census-journal.jsonl`
- OUTPUT PATTERNS: `$PROGRESS_DIR/census-journal-patterns.md`
- SENTINEL: `$PROGRESS_DIR/completed-CENSUS_JOURNAL`

## Setup

1. Create `$PROGRESS_DIR` if it doesn't exist: `mkdir -p "$PROGRESS_DIR"`
2. Check if sentinel file `$PROGRESS_DIR/completed-CENSUS_JOURNAL` exists. If it does, report that this phase is already complete and stop.

## Process

### Step 1: Get the full file list

- Use `Glob` with pattern `Journal/**/*.md` (from VAULT_ROOT) to get the complete list of .md files.
- Also use `Bash` to list subdirectory structure: `ls -d Journal/*/` to understand folder organization.
- Report: total file count, subdirectory structure, any non-.md files.

### Step 2: Select a representative sample

- Select approximately **50** files to read, ensuring diversity:
  - Pick files from different subdirectories (if any)
  - Pick files from different years/months (infer from filenames if they contain dates)
  - Include the first few files alphabetically, the last few, and some from the middle
  - Include files with unusual names (very short, very long, non-date-based)
  - If there are more than 3 subdirectories, sample from each

### Step 3: Read and analyze the sample

- Use `Read` to read each sampled file.
- For each file, note:
  - Filename pattern (e.g., `YYYY-MM-DD.md`, `YYYY-MM-DD-title.md`, etc.)
  - Whether it has YAML frontmatter, and if so, what fields are present
  - Content structure (headings, bullet points, prose, embedded images, links)
  - Language (Korean, English, mixed)
  - Approximate word count
  - Any tags used
  - Any templates or recurring structural patterns

### Step 4: Write the pattern summary JSONL

Write a summary to `$PROGRESS_DIR/census-journal.jsonl`. This is NOT per-file; instead write pattern-level entries:

```json
{"pattern_type": "filename", "pattern": "YYYY-MM-DD.md", "count_estimate": 1200, "example": "Journal/2024-01-15.md"}
{"pattern_type": "frontmatter_schema", "fields": ["date", "tags", "mood"], "count_estimate": 500, "example": "Journal/2024-01-15.md"}
{"pattern_type": "content_structure", "description": "Daily log with h2 headings for morning/afternoon/evening", "count_estimate": 800}
{"pattern_type": "language", "distribution": {"ko": 60, "en": 30, "mixed": 10}, "note": "percentages"}
{"pattern_type": "tag_usage", "common_tags": ["#daily", "#journal"], "tag_style": "inline"}
```

Add as many pattern entries as you discover. The goal is to capture everything needed to process these files programmatically later.

### Step 5: Write the detailed patterns document

Create `$PROGRESS_DIR/census-journal-patterns.md` with a human-readable analysis:

```markdown
# Journal Census Patterns

## Overview
- Total files: [count]
- Date range: [earliest] to [latest]
- Directory structure: [describe]

## Filename Conventions
[Describe patterns found, with examples]

## Frontmatter Schema
[Describe the YAML frontmatter structure, noting variations]

## Content Structure
[Describe typical content patterns, headings, sections]

## Language Distribution
[Korean vs English vs mixed breakdown]

## Tags and Metadata
[Tag patterns, common tags, tag placement]

## Anomalies
[Any files that don't fit the patterns, unusual content]

## Recommendations
[Suggestions for how to handle journal files in later phases]
```

### Step 6: Create sentinel

- Create the sentinel: `touch "$PROGRESS_DIR/completed-CENSUS_JOURNAL"`
- Report completion.

## Rules

- Do NOT modify any vault files. This is a read-only census.
- Do NOT create any files inside the vault except under `$PROGRESS_DIR`.
- Do NOT attempt to read all 1,784 files. The sample of ~50 is sufficient.
- Focus on discovering PATTERNS, not cataloging individual files.
- If the sample reveals that journal files are highly uniform (e.g., all follow the same template), note that — it means they can be batch-processed later.
- If the sample reveals significant variation, document the different variants and estimate their frequency.
