#!/usr/bin/env bash
set -euo pipefail

###############################################################################
# ralph-vault-organize.sh
# Main wrapper script for the Obsidian vault organization system.
# Compatible with bash 3.2+ (macOS default).
###############################################################################

VAULT_ROOT="/Users/sungjin/MyDocument/Obsidian/erick-obsidian-vault/erick-obsidian-vault"
SCRIPT_DIR="$HOME/.claude/scripts/vault-organize"
PROGRESS_DIR="$VAULT_ROOT/.ralph-progress"
BACKUP_DIR="$VAULT_ROOT/.ralph-backup"
CONF_FILE="$SCRIPT_DIR/ralph-vault-organize.conf"
LOG_FILE="$PROGRESS_DIR/ralph-run.log"

# --- Color helpers -----------------------------------------------------------
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
RESET='\033[0m'

# --- Defaults ----------------------------------------------------------------
DRY_RUN=false
SINGLE_PHASE=""
FROM_PHASE=""
LIST_PHASES=false
VERBOSE=false

# --- Interruption handling ---------------------------------------------------
INTERRUPTED=false

cleanup() {
    INTERRUPTED=true
    echo ""
    log_msg "${YELLOW}Interrupted. Exiting gracefully...${RESET}"
    exit 130
}

trap cleanup SIGINT SIGTERM

# --- Utility functions -------------------------------------------------------
log_msg() {
    local msg="$1"
    local timestamp
    timestamp="$(date '+%Y-%m-%d %H:%M:%S')"
    echo -e "[$timestamp] $msg"
    local plain
    plain="$(echo -e "$msg" | sed 's/\x1b\[[0-9;]*m//g')"
    echo "[$timestamp] $plain" >> "$LOG_FILE"
}

verbose_msg() {
    if $VERBOSE; then
        log_msg "${CYAN}[VERBOSE]${RESET} $1"
    fi
}

usage() {
    cat <<EOF
Usage: $(basename "$0") [OPTIONS]

Orchestrate Obsidian vault organization via Claude-driven phases.

Options:
  --dry-run           Print what would be executed without running anything
  --phase PHASE_ID    Run only the specified phase
  --from PHASE_ID     Start execution from the specified phase onward
  --list              List all phases and their status, then exit
  --verbose           Enable verbose output
  -h, --help          Show this help message

Configuration is read from:
  $CONF_FILE

Progress is tracked in:
  $PROGRESS_DIR
EOF
    exit 0
}

# --- Parse CLI arguments -----------------------------------------------------
while [[ $# -gt 0 ]]; do
    case "$1" in
        --dry-run)
            DRY_RUN=true
            shift
            ;;
        --phase)
            SINGLE_PHASE="$2"
            shift 2
            ;;
        --from)
            FROM_PHASE="$2"
            shift 2
            ;;
        --list)
            LIST_PHASES=true
            shift
            ;;
        --verbose)
            VERBOSE=true
            shift
            ;;
        -h|--help)
            usage
            ;;
        *)
            echo -e "${RED}Unknown option: $1${RESET}" >&2
            usage
            ;;
    esac
done

# --- Ensure directories exist ------------------------------------------------
mkdir -p "$PROGRESS_DIR"
mkdir -p "$BACKUP_DIR"
touch "$LOG_FILE"

# --- Read phase configuration ------------------------------------------------
# Config format: ID|prompt_file|max_iterations|completion_sentinel|dependencies
# Uses parallel indexed arrays (bash 3.2 compatible, no associative arrays).

PHASE_COUNT=0
# Arrays indexed by position
ALL_IDS=()
ALL_PROMPTS=()
ALL_MAX_ITERS=()
ALL_SENTINELS=()
ALL_DEPS=()

if [[ ! -f "$CONF_FILE" ]]; then
    echo -e "${RED}Configuration file not found: $CONF_FILE${RESET}" >&2
    exit 1
fi

while IFS='|' read -r id prompt_file max_iter sentinel deps; do
    [[ -z "$id" || "$id" =~ ^[[:space:]]*# ]] && continue
    id="$(echo "$id" | xargs)"
    prompt_file="$(echo "$prompt_file" | xargs)"
    max_iter="$(echo "$max_iter" | xargs)"
    sentinel="$(echo "$sentinel" | xargs)"
    deps="$(echo "$deps" | xargs)"

    ALL_IDS+=("$id")
    ALL_PROMPTS+=("$prompt_file")
    ALL_MAX_ITERS+=("$max_iter")
    ALL_SENTINELS+=("$sentinel")
    ALL_DEPS+=("$deps")
    PHASE_COUNT=$((PHASE_COUNT + 1))
done < "$CONF_FILE"

# Lookup function: given a phase ID, find its index
find_phase_index() {
    local target="$1"
    local i=0
    while [[ $i -lt $PHASE_COUNT ]]; do
        if [[ "${ALL_IDS[$i]}" == "$target" ]]; then
            echo "$i"
            return 0
        fi
        i=$((i + 1))
    done
    echo "-1"
    return 1
}

# --- List phases -------------------------------------------------------------
if $LIST_PHASES; then
    echo -e "${BOLD}Phases defined in configuration:${RESET}"
    echo ""
    printf "  %-25s %-30s %-6s %s\n" "PHASE ID" "PROMPT FILE" "ITERS" "STATUS"
    printf "  %-25s %-30s %-6s %s\n" "--------" "-----------" "-----" "------"
    i=0
    while [[ $i -lt $PHASE_COUNT ]]; do
        id="${ALL_IDS[$i]}"
        sentinel="${ALL_SENTINELS[$i]}"
        if [[ -f "$PROGRESS_DIR/$sentinel" ]]; then
            status="${GREEN}COMPLETED${RESET}"
        else
            status="${YELLOW}PENDING${RESET}"
        fi
        printf "  %-25s %-30s %-6s " "$id" "${ALL_PROMPTS[$i]}" "${ALL_MAX_ITERS[$i]}"
        echo -e "$status"
        i=$((i + 1))
    done
    echo ""
    exit 0
fi

# --- Dependency check --------------------------------------------------------
check_dependencies() {
    local phase_idx="$1"
    local deps="${ALL_DEPS[$phase_idx]}"

    [[ -z "$deps" || "$deps" == "none" ]] && return 0

    IFS=',' read -ra dep_list <<< "$deps"
    for dep in "${dep_list[@]}"; do
        dep="$(echo "$dep" | xargs)"
        [[ -z "$dep" ]] && continue
        local dep_idx
        dep_idx="$(find_phase_index "$dep" || true)"
        if [[ "$dep_idx" == "-1" ]]; then
            return 1
        fi
        local dep_sentinel="${ALL_SENTINELS[$dep_idx]}"
        if [[ ! -f "$PROGRESS_DIR/$dep_sentinel" ]]; then
            return 1
        fi
    done
    return 0
}

# --- Backup before execution phases ------------------------------------------
create_backup() {
    local backup_file="$BACKUP_DIR/vault-backup-$(date '+%Y%m%d-%H%M%S').tar.gz"

    if ls "$BACKUP_DIR"/vault-backup-*.tar.gz >/dev/null 2>&1; then
        log_msg "${BLUE}Backup already exists in $BACKUP_DIR — skipping.${RESET}"
        return 0
    fi

    log_msg "${BLUE}Creating backup of all .md files...${RESET}"
    if $DRY_RUN; then
        log_msg "${YELLOW}[DRY-RUN] Would create: $backup_file${RESET}"
        return 0
    fi

    (cd "$VAULT_ROOT" && find . -name '*.md' -not -path './.ralph-*' -print0 \
        | tar czf "$backup_file" --null -T -)

    local size
    size="$(du -h "$backup_file" | cut -f1)"
    log_msg "${GREEN}Backup created: $backup_file ($size)${RESET}"
}

# --- Run a single phase ------------------------------------------------------
run_phase() {
    local phase_idx="$1"
    local phase_id="${ALL_IDS[$phase_idx]}"
    local prompt_file="${ALL_PROMPTS[$phase_idx]}"
    local max_iter="${ALL_MAX_ITERS[$phase_idx]}"
    local sentinel="${ALL_SENTINELS[$phase_idx]}"

    # Already completed?
    if [[ -f "$PROGRESS_DIR/$sentinel" ]]; then
        log_msg "${GREEN}[SKIP]${RESET} Phase ${BOLD}$phase_id${RESET} already completed."
        return 0
    fi

    # Check dependencies
    if ! check_dependencies "$phase_idx"; then
        log_msg "${RED}[BLOCKED]${RESET} Phase ${BOLD}$phase_id${RESET} has unmet dependencies: ${ALL_DEPS[$phase_idx]}"
        return 1
    fi

    # Before any EXEC_* phase, create a backup
    case "$phase_id" in
        EXEC_*) create_backup ;;
    esac

    local prompt_path="$SCRIPT_DIR/prompts/$prompt_file"
    if [[ ! -f "$prompt_path" ]]; then
        log_msg "${RED}[ERROR]${RESET} Prompt file not found: $prompt_path"
        return 1
    fi

    log_msg "${BOLD}${BLUE}[START]${RESET} Phase ${BOLD}$phase_id${RESET} (max $max_iter iterations)"
    verbose_msg "Prompt file: $prompt_path"
    verbose_msg "Sentinel: $PROGRESS_DIR/$sentinel"

    if $DRY_RUN; then
        log_msg "${YELLOW}[DRY-RUN] Would run:${RESET}"
        echo "  claude -p \"\$(cat \"$prompt_path\")\" \\"
        echo "    --allowedTools \"Edit,Write,Read,Bash,Glob,Grep,Agent\" \\"
        echo "    --verbose"
        echo "  (up to $max_iter iterations)"
        return 0
    fi

    local iter=0
    while [[ $iter -lt $max_iter ]]; do
        iter=$((iter + 1))

        if $INTERRUPTED; then
            log_msg "${YELLOW}Interrupted during phase $phase_id, iteration $iter.${RESET}"
            return 130
        fi

        # Check if sentinel was created
        if [[ -f "$PROGRESS_DIR/$sentinel" ]]; then
            log_msg "${GREEN}[DONE]${RESET} Phase ${BOLD}$phase_id${RESET} completed (sentinel detected after $((iter - 1)) iterations)."
            return 0
        fi

        log_msg "${CYAN}  Iteration $iter/$max_iter${RESET} for phase ${BOLD}$phase_id${RESET}"

        claude -p "$(cat "$prompt_path")" \
            --allowedTools "Edit,Write,Read,Bash,Glob,Grep,Agent" \
            --verbose \
            2>&1 | tee -a "$LOG_FILE"

        local exit_code=${PIPESTATUS[0]}
        verbose_msg "Claude exited with code $exit_code"

        # Check for completion
        if [[ -f "$PROGRESS_DIR/$sentinel" ]]; then
            log_msg "${GREEN}[DONE]${RESET} Phase ${BOLD}$phase_id${RESET} completed after $iter iteration(s)."
            return 0
        fi

        if [[ $exit_code -ne 0 ]]; then
            log_msg "${RED}[ERROR]${RESET} Claude exited with code $exit_code on iteration $iter of phase $phase_id."
            return 1
        fi
    done

    # Exhausted all iterations without sentinel
    if [[ ! -f "$PROGRESS_DIR/$sentinel" ]]; then
        log_msg "${YELLOW}[WARN]${RESET} Phase ${BOLD}$phase_id${RESET} exhausted $max_iter iterations without completion sentinel."
        return 1
    fi

    return 0
}

# --- Main execution ----------------------------------------------------------
log_msg "${BOLD}=== Ralph Vault Organize ===${RESET}"
log_msg "Vault root: $VAULT_ROOT"
log_msg "Script dir: $SCRIPT_DIR"
$DRY_RUN && log_msg "${YELLOW}*** DRY-RUN MODE ***${RESET}"
echo ""

# Determine which phases to run
started=false
if [[ -z "$FROM_PHASE" ]]; then
    started=true
fi

exit_code=0

i=0
while [[ $i -lt $PHASE_COUNT ]]; do
    phase_id="${ALL_IDS[$i]}"

    # Handle --from
    if [[ -n "$FROM_PHASE" && "$started" == false ]]; then
        if [[ "$phase_id" == "$FROM_PHASE" ]]; then
            started=true
        else
            verbose_msg "Skipping phase $phase_id (before --from $FROM_PHASE)"
            i=$((i + 1))
            continue
        fi
    fi

    # Handle --phase (single phase mode)
    if [[ -n "$SINGLE_PHASE" && "$phase_id" != "$SINGLE_PHASE" ]]; then
        i=$((i + 1))
        continue
    fi

    if $INTERRUPTED; then
        break
    fi

    if ! run_phase "$i"; then
        log_msg "${RED}Phase $phase_id failed. Stopping.${RESET}"
        exit_code=1
        break
    fi

    echo ""
    i=$((i + 1))
done

if [[ -n "$SINGLE_PHASE" && "$started" == false ]]; then
    log_msg "${RED}Phase '$SINGLE_PHASE' not found in configuration.${RESET}"
    exit_code=1
fi

if [[ -n "$FROM_PHASE" && "$started" == false ]]; then
    log_msg "${RED}Phase '$FROM_PHASE' not found in configuration.${RESET}"
    exit_code=1
fi

if [[ $exit_code -eq 0 ]]; then
    log_msg "${GREEN}${BOLD}=== All phases completed successfully ===${RESET}"
else
    log_msg "${RED}${BOLD}=== Run finished with errors ===${RESET}"
fi

exit $exit_code
