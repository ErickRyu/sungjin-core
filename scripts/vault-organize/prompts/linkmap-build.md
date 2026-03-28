# Phase 3A: Wikilink Dependency Graph

You are building a complete wikilink dependency graph for an Obsidian vault. This maps every `[[wikilink]]` relationship between files.

## Environment

```
VAULT_ROOT="/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault"
PROGRESS_DIR="$VAULT_ROOT/.ralph-progress"
```

## Steps

### 1. Check for existing progress

If `$PROGRESS_DIR/link-map.jsonl` already exists, count lines to determine how many files have been processed. Compare against total .md files in the vault. If already complete, skip to summary generation (step 4).

### 2. Enumerate all markdown files

Find every `.md` file in the vault, excluding:
- `$VAULT_ROOT/.ralph-progress/` (progress tracking files)
- `$VAULT_ROOT/.obsidian/` (Obsidian config)
- `$VAULT_ROOT/.trash/` (Obsidian trash)

Store the full list. This is your work queue.

### 3. Extract wikilinks from every file

For each `.md` file in the vault:

1. Read the file content.
2. Extract all wikilink references using the pattern `\[\[([^\]]+)\]\]`.
3. Handle both forms:
   - `[[filename]]` -> link target is `filename`
   - `[[filename|display text]]` -> link target is `filename` (before the pipe)
   - `[[filename#heading]]` -> link target is `filename` (before the hash)
   - `[[filename#heading|display]]` -> link target is `filename` (before the hash)
4. Resolve each link target to an actual file path:
   - Search for a `.md` file whose basename (without extension) matches the link target (case-insensitive).
   - If found, record the resolved path.
   - If not found, record as a broken link.

Process files in batches. After each batch, append results to `$PROGRESS_DIR/link-map.jsonl`. This allows resuming if the process is interrupted.

Each line in link-map.jsonl:
```json
{"path":"relative/path/to/file.md","outgoing":["target1.md","target2.md"],"outgoing_broken":["nonexistent-ref"],"link_count":5}
```

### 4. Build incoming link index

After all files are processed, make a second pass over link-map.jsonl to compute incoming links. For each file that appears as an outgoing link target in another file's entry, record that source file as an incoming link.

Update or regenerate link-map.jsonl with incoming links added:
```json
{"path":"relative/path/to/file.md","outgoing":["target1.md","target2.md"],"outgoing_broken":["nonexistent-ref"],"incoming":["source1.md","source2.md"],"link_count":5,"incoming_count":2}
```

### 5. Generate summary

Write `$PROGRESS_DIR/link-map-summary.md` with the following sections:

#### Scan Statistics
- Total files scanned
- Total wikilinks found
- Total unique link targets
- Total broken links

#### Orphan Files (no links in or out)
List every file that has 0 outgoing links AND 0 incoming links. These are completely disconnected from the vault's knowledge graph. Sort alphabetically.

#### Most-Linked Files (top 20 by incoming links)
Table: `| File | Incoming Links | Outgoing Links |`
Sort by incoming_count descending. These are the vault's "hub" notes.

#### Broken Links
Table: `| Source File | Broken Reference |`
List every broken link found. These reference files that do not exist in the vault. Sort by source file.

#### Link Distribution
- Files with 0 outgoing links: N
- Files with 1-5 outgoing links: N
- Files with 6-20 outgoing links: N
- Files with 20+ outgoing links: N

### 6. Write sentinel

After link-map.jsonl and link-map-summary.md are both complete:

```
touch "$PROGRESS_DIR/completed-LINKMAP_BUILD"
```

## Performance Notes

- The vault contains roughly 450-500 .md files. Process all of them.
- Use Grep with the pattern `\[\[` to quickly identify files that contain wikilinks vs those that don't.
- For files with no wikilinks, still emit a link-map.jsonl entry with empty outgoing/outgoing_broken arrays.
- Batch reads: read multiple files in parallel where possible to speed up processing.
- If resuming from a partial link-map.jsonl, skip files already processed (match by path field).
