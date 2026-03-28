# Phase 2A: Taxonomy Design

You are organizing an Obsidian vault. Your job is to design the target organization structure based on census data collected in Phase 1.

## Environment

```
VAULT_ROOT="/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault"
PROGRESS_DIR="$VAULT_ROOT/.ralph-progress"
```

## Steps

### 1. Read all inputs

Read the following files to understand the current state of the vault:

- `$PROGRESS_DIR/census-bear.jsonl` - Census of Bear import files
- `$PROGRESS_DIR/census-bins.jsonl` - Census of Bins root files
- `$PROGRESS_DIR/census-journal.jsonl` - Census of journal/daily note files
- `$PROGRESS_DIR/census-rest.jsonl` - Census of remaining files
- `$PROGRESS_DIR/census-insights.md` - Aggregated insights from census phase
- `$VAULT_ROOT/+Home.md` - Dashboard with dataview queries. You MUST preserve compatibility with any queries that depend on `#project`, `#daily-notes`, `#idea`, `#book` tags.
- `$VAULT_ROOT/_templates/MOC.md` - MOC template schema (if it exists)
- All files in `$VAULT_ROOT/Atlas/MOCs/` - Existing MOC files
- All files in `$VAULT_ROOT/Umami/` - Umami MOC files
- Run `ls -d $VAULT_ROOT/*/` to see current top-level folder structure

### 2. Make 6 design decisions

Analyze all inputs and produce decisions on the following:

**Decision 1 - Target folder tree:**
Keep the PARA structure (Atlas, Calendar, Cards, Extras, Sources) but recommend specific cleanups. For each folder, state whether to keep as-is, rename, merge, or restructure. Show the proposed tree with brief rationale for each change.

**Decision 2 - MOC consolidation plan:**
Map each Umami MOC to an Atlas/MOCs target. For each MOC, recommend one of: merge into existing Atlas MOC, rename and move to Atlas/MOCs, or archive. Provide a table: `| Umami MOC | Action | Target | Reason |`

**Decision 3 - Tag normalization table:**
Produce a mapping table of `old_tag -> new_tag`. CRITICAL CONSTRAINT: You MUST preserve these tags exactly as they are, since `+Home.md` dataview queries depend on them:
- `#project`
- `#daily-notes`
- `#idea`
- `#book`

For all other tags, normalize inconsistencies (e.g., `#Project` vs `#project`, plural vs singular, nested vs flat).

**Decision 4 - Content-type frontmatter schemas:**
Define a standard frontmatter template for each content type found in the census (e.g., note, project, daily-note, book-note, MOC, link-dump, stub). Each schema should include required and optional fields.

**Decision 5 - Bear file classification rules:**
Using `content_type` and `word_count` fields from census-bear.jsonl, define rules for where each Bear import file should go. Examples:
- `word_count < 20 && content_type == "link-dump"` -> `_archive/bear-scraps/`
- `word_count > 200 && content_type == "note"` -> `Cards/`
- Be specific and exhaustive. Every Bear file must match exactly one rule.

**Decision 6 - Bins root classification rules:**
Similar rules for Bins root files from census-bins.jsonl. Every file must match exactly one rule.

### 3. Write outputs

**Output 1:** Write all 6 decisions to `$PROGRESS_DIR/taxonomy-plan.md` in a well-structured markdown document with clear headings for each decision.

**Output 2:** Write `$PROGRESS_DIR/taxonomy-move-plan.jsonl` with one JSON line per file. Every file from all 4 census JSONL files must have an entry. Format:

```json
{"path":"relative/path/to/file.md","destination":"target/path/to/file.md","action":"move","reason":"Bear note with 500 words, content_type=note -> Cards/"}
```

Valid actions:
- `move` - File moves to a new location
- `archive` - File moves to `_archive/` subtree
- `keep` - File stays where it is
- `merge` - File content will be merged into another file (specify target in reason)

### 4. Write sentinel

After both output files are written successfully, create the sentinel file:

```
touch "$PROGRESS_DIR/completed-TAXONOMY_DESIGN"
```

## Constraints

- Do NOT rename any files. Wikilinks resolve by filename, and renaming breaks links.
- Do NOT modify any file contents in this phase. This is planning only.
- Every file in the census must appear in taxonomy-move-plan.jsonl. No orphans.
- The plan must be reversible: if a user disagrees, they can undo moves by reading the JSONL.
