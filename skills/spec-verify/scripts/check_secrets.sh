#!/usr/bin/env bash
# check_secrets.sh — Detect hardcoded secrets, API keys, tokens, and debug statements.
# Scans staged/modified files (or all files if no git context).
# Usage: bash check_secrets.sh [project_root] [--staged-only]
#
# Exit codes:
#   0 = clean
#   1 = findings detected

set -euo pipefail

PROJECT_ROOT="${1:-.}"
STAGED_ONLY="${2:-}"
FINDINGS=()

# Colors for output
RED='\033[0;31m'
YELLOW='\033[0;33m'
NC='\033[0m'

# Get files to check
get_files() {
  if [[ "$STAGED_ONLY" == "--staged-only" ]] && git -C "$PROJECT_ROOT" rev-parse --git-dir &>/dev/null; then
    git -C "$PROJECT_ROOT" diff --cached --name-only --diff-filter=ACMR 2>/dev/null || true
    git -C "$PROJECT_ROOT" diff --name-only --diff-filter=ACMR 2>/dev/null || true
  elif git -C "$PROJECT_ROOT" rev-parse --git-dir &>/dev/null; then
    git -C "$PROJECT_ROOT" diff --name-only --diff-filter=ACMR HEAD 2>/dev/null || \
      find "$PROJECT_ROOT" -type f -not -path '*/.git/*' -not -path '*/node_modules/*' -not -path '*/__pycache__/*' -not -path '*/target/*' -not -path '*/.spec-verify/*'
  else
    find "$PROJECT_ROOT" -type f -not -path '*/.git/*' -not -path '*/node_modules/*' -not -path '*/__pycache__/*' -not -path '*/target/*' -not -path '*/.spec-verify/*'
  fi
}

# File extensions to skip (binary/non-code)
should_skip() {
  local file="$1"
  case "$file" in
    *.png|*.jpg|*.jpeg|*.gif|*.ico|*.svg|*.woff|*.woff2|*.ttf|*.eot|*.mp4|*.webm|*.zip|*.tar|*.gz|*.lock|*.min.js|*.min.css)
      return 0 ;;
    *)
      return 1 ;;
  esac
}

# === Secret Patterns ===
# Each pattern: "regex|description|severity"
SECRET_PATTERNS=(
  # API keys and tokens
  'AKIA[0-9A-Z]{16}|AWS Access Key ID|high'
  'sk-[a-zA-Z0-9]{20,}|OpenAI/Stripe secret key|high'
  'sk-ant-[a-zA-Z0-9-]{20,}|Anthropic API key|high'
  'ghp_[a-zA-Z0-9]{36}|GitHub personal access token|high'
  'gho_[a-zA-Z0-9]{36}|GitHub OAuth token|high'
  'glpat-[a-zA-Z0-9\-]{20,}|GitLab personal access token|high'
  'xoxb-[0-9]{10,}-[a-zA-Z0-9]{20,}|Slack bot token|high'
  'xoxp-[0-9]{10,}-[a-zA-Z0-9]{20,}|Slack user token|high'

  # Generic patterns (higher false-positive rate, but important)
  '["\x27](?:api[_-]?key|apikey|secret[_-]?key|access[_-]?token|auth[_-]?token|private[_-]?key)["\x27]\s*[:=]\s*["\x27][a-zA-Z0-9/+=]{16,}["\x27]|Generic API key assignment|medium'
  'password\s*[:=]\s*["\x27][^"\x27]{8,}["\x27]|Hardcoded password|high'

  # Private keys
  '-----BEGIN (RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----|Private key in source|high'
  '-----BEGIN PGP PRIVATE KEY BLOCK-----|PGP private key|high'
)

# === Debug Statement Patterns ===
DEBUG_PATTERNS=(
  'console\.log\(|console.log() in production code|low'
  'console\.debug\(|console.debug() in production code|low'
  'console\.warn\(|console.warn() — verify intentional|low'
  'debugger;|debugger statement|medium'
  'print\(\s*f?["\x27].*debug|Python debug print|low'
  'import pdb|Python debugger import|medium'
  'binding\.pry|Ruby debugger|medium'
  'dbg!\(|Rust debug macro|low'
)

check_file() {
  local file="$1"
  local full_path="$PROJECT_ROOT/$file"

  [[ ! -f "$full_path" ]] && return
  should_skip "$file" && return

  # Skip test files for debug pattern checks
  local is_test=false
  case "$file" in
    *test*|*spec*|*__tests__*|*_test.*|*.test.*|*.spec.*) is_test=true ;;
  esac

  # Check secret patterns
  for pattern_entry in "${SECRET_PATTERNS[@]}"; do
    IFS='|' read -r pattern desc severity <<< "$pattern_entry"
    if grep -Pn "$pattern" "$full_path" 2>/dev/null | head -5 | while IFS=: read -r line_num line_content; do
      # Skip if it looks like an env var reference or placeholder
      if echo "$line_content" | grep -qP '(process\.env|os\.environ|env\.|getenv|ENV\[|<[A-Z_]+>|\$\{)'; then
        continue
      fi
      FINDINGS+=("SECRET|$severity|$file:$line_num|$desc")
      echo "SECRET|$severity|$file:$line_num|$desc"
    done; then
      :
    fi
  done

  # Check debug patterns (skip test files)
  if [[ "$is_test" == false ]]; then
    for pattern_entry in "${DEBUG_PATTERNS[@]}"; do
      IFS='|' read -r pattern desc severity <<< "$pattern_entry"
      if grep -Pn "$pattern" "$full_path" 2>/dev/null | head -3 | while IFS=: read -r line_num line_content; do
        FINDINGS+=("DEBUG|$severity|$file:$line_num|$desc")
        echo "DEBUG|$severity|$file:$line_num|$desc"
      done; then
        :
      fi
    done
  fi
}

# === Main ===
echo "=== Spec-Verify: Secret & Debug Statement Check ==="
echo "Scanning: $PROJECT_ROOT"
echo ""

ALL_FINDINGS=""
while IFS= read -r file; do
  [[ -z "$file" ]] && continue
  result=$(check_file "$file")
  if [[ -n "$result" ]]; then
    ALL_FINDINGS+="$result"$'\n'
  fi
done < <(get_files | sort -u)

if [[ -z "$ALL_FINDINGS" ]]; then
  echo -e "${NC}No secrets or debug statements detected."
  exit 0
else
  echo -e "${RED}Findings:${NC}"
  echo ""

  HIGH_COUNT=0
  MEDIUM_COUNT=0
  LOW_COUNT=0

  while IFS='|' read -r type severity location desc; do
    [[ -z "$type" ]] && continue
    case "$severity" in
      high) echo -e "  ${RED}[HIGH]${NC} $type: $desc"; echo "         at $location"; ((HIGH_COUNT++)) ;;
      medium) echo -e "  ${YELLOW}[MED]${NC}  $type: $desc"; echo "         at $location"; ((MEDIUM_COUNT++)) ;;
      low) echo "  [LOW]  $type: $desc"; echo "         at $location"; ((LOW_COUNT++)) ;;
    esac
  done <<< "$ALL_FINDINGS"

  echo ""
  echo "Summary: $HIGH_COUNT high, $MEDIUM_COUNT medium, $LOW_COUNT low"

  if [[ $HIGH_COUNT -gt 0 ]]; then
    echo -e "${RED}Action required: High severity findings must be resolved.${NC}"
    exit 1
  elif [[ $MEDIUM_COUNT -gt 0 ]]; then
    echo -e "${YELLOW}Review recommended: Medium severity findings detected.${NC}"
    exit 1
  else
    echo "Low severity findings only — review at your discretion."
    exit 0
  fi
fi
