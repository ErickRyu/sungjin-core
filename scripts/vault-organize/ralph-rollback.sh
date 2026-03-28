#!/usr/bin/env bash
set -euo pipefail

VAULT_ROOT="/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault"
PROGRESS_DIR="$VAULT_ROOT/.ralph-progress"
BACKUP_DIR="$VAULT_ROOT/.ralph-backup"
ARCHIVE_DIR="$VAULT_ROOT/_archive/rollback"

DRY_RUN=false
PHASE_ID=""
ALL_PHASES=false
FULL_RESTORE=false

usage() {
    cat <<'USAGE'
Usage: ralph-rollback.sh [OPTIONS]

Options:
  --phase PHASE_ID   Roll back a specific phase
  --all              Roll back all phases (in reverse order)
  --dry-run          Show what would be done without making changes
  --full-restore     Restore from tar.gz backup in .ralph-backup/
  -h, --help         Show this help message

Examples:
  ralph-rollback.sh --phase EXEC_BEAR_TRIAGE
  ralph-rollback.sh --phase EXEC_BEAR_TRIAGE --dry-run
  ralph-rollback.sh --all
  ralph-rollback.sh --full-restore
USAGE
    exit 0
}

log_info()  { echo "[INFO]  $*"; }
log_warn()  { echo "[WARN]  $*"; }
log_dry()   { echo "[DRY]   $*"; }
log_error() { echo "[ERROR] $*" >&2; }

# ── argument parsing ──────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
    case "$1" in
        --phase)
            PHASE_ID="$2"
            shift 2
            ;;
        --all)
            ALL_PHASES=true
            shift
            ;;
        --dry-run)
            DRY_RUN=true
            shift
            ;;
        --full-restore)
            FULL_RESTORE=true
            shift
            ;;
        -h|--help)
            usage
            ;;
        *)
            log_error "Unknown option: $1"
            usage
            ;;
    esac
done

# ── validation ────────────────────────────────────────────────────
if $FULL_RESTORE; then
    # full-restore mode — find the most recent backup tarball
    latest_backup=$(ls -t "$BACKUP_DIR"/*.tar.gz 2>/dev/null | head -n1 || true)
    if [[ -z "$latest_backup" ]]; then
        log_error "No tar.gz backups found in $BACKUP_DIR"
        exit 1
    fi

    if $DRY_RUN; then
        log_dry "Would extract $latest_backup into $VAULT_ROOT"
    else
        log_info "Restoring from $latest_backup ..."
        tar xzf "$latest_backup" -C "$VAULT_ROOT"
        log_info "Full restore complete."
    fi
    exit 0
fi

if [[ -z "$PHASE_ID" ]] && ! $ALL_PHASES; then
    log_error "Specify --phase PHASE_ID, --all, or --full-restore"
    exit 1
fi

# ── helpers ───────────────────────────────────────────────────────
ensure_parent_dir() {
    local dir
    dir="$(dirname "$1")"
    if $DRY_RUN; then
        return
    fi
    mkdir -p "$dir"
}

rollback_phase() {
    local phase="$1"
    local logfile="$PROGRESS_DIR/exec-${phase}.log"
    local sentinel="$PROGRESS_DIR/completed-${phase}"

    if [[ ! -f "$logfile" ]]; then
        log_warn "No exec log found for phase $phase ($logfile) — skipping"
        return
    fi

    log_info "Rolling back phase: $phase"

    # Read all lines, then process in reverse (LIFO) order
    local lines=()
    while IFS= read -r line; do
        [[ -z "$line" ]] && continue
        lines+=("$line")
    done < "$logfile"

    local total=${#lines[@]}
    for (( i = total - 1; i >= 0; i-- )); do
        local entry="${lines[$i]}"
        local action
        action=$(echo "$entry" | python3 -c "import sys,json; print(json.loads(sys.stdin.read())['action'])" 2>/dev/null || true)

        if [[ "$action" == "move" ]]; then
            local from to
            from=$(echo "$entry" | python3 -c "import sys,json; print(json.loads(sys.stdin.read())['from'])")
            to=$(echo "$entry"   | python3 -c "import sys,json; print(json.loads(sys.stdin.read())['to'])")

            if $DRY_RUN; then
                log_dry "move back: $to -> $from"
            else
                if [[ -f "$to" ]]; then
                    ensure_parent_dir "$from"
                    mv "$to" "$from"
                    log_info "Moved back: $to -> $from"
                else
                    log_warn "Target file missing, cannot revert move: $to"
                fi
            fi

        elif [[ "$action" == "create" ]]; then
            local path
            path=$(echo "$entry" | python3 -c "import sys,json; print(json.loads(sys.stdin.read())['path'])")

            if $DRY_RUN; then
                log_dry "archive created file: $path -> $ARCHIVE_DIR/"
            else
                if [[ -f "$path" ]]; then
                    ensure_parent_dir "$ARCHIVE_DIR/$(basename "$path")"
                    mkdir -p "$ARCHIVE_DIR"
                    mv "$path" "$ARCHIVE_DIR/"
                    log_info "Archived: $path -> $ARCHIVE_DIR/"
                else
                    log_warn "Created file missing, cannot archive: $path"
                fi
            fi

        else
            log_warn "Unknown action in log entry: $entry"
        fi
    done

    # Remove sentinel file
    if $DRY_RUN; then
        log_dry "Would remove sentinel: $sentinel"
    else
        if [[ -f "$sentinel" ]]; then
            rm "$sentinel"
            log_info "Removed sentinel: $sentinel"
        fi
    fi

    log_info "Phase $phase rollback complete."
}

# ── main ──────────────────────────────────────────────────────────
if $ALL_PHASES; then
    # Collect all exec log files, extract phase IDs, process in reverse-alpha order
    phase_ids=()
    for logfile in "$PROGRESS_DIR"/exec-*.log; do
        [[ -f "$logfile" ]] || continue
        basename="${logfile##*/}"          # exec-PHASE_ID.log
        pid="${basename#exec-}"           # PHASE_ID.log
        pid="${pid%.log}"                 # PHASE_ID
        phase_ids+=("$pid")
    done

    if [[ ${#phase_ids[@]} -eq 0 ]]; then
        log_warn "No exec logs found in $PROGRESS_DIR"
        exit 0
    fi

    # Sort in reverse order so later phases roll back first
    IFS=$'\n' sorted=($(printf '%s\n' "${phase_ids[@]}" | sort -r)); unset IFS

    for pid in "${sorted[@]}"; do
        rollback_phase "$pid"
    done
else
    rollback_phase "$PHASE_ID"
fi
