#!/usr/bin/env bash
# detect_project.sh — Auto-detect project language, framework, test runner, linter, and formatter.
# Outputs JSON to stdout for easy parsing.
# Usage: bash detect_project.sh [project_root]

set -euo pipefail

PROJECT_ROOT="${1:-.}"

detect_language() {
  local langs=()
  [[ -f "$PROJECT_ROOT/package.json" ]] && langs+=("javascript")
  [[ -f "$PROJECT_ROOT/tsconfig.json" ]] && langs+=("typescript")
  [[ -f "$PROJECT_ROOT/pyproject.toml" || -f "$PROJECT_ROOT/setup.py" || -f "$PROJECT_ROOT/requirements.txt" ]] && langs+=("python")
  [[ -f "$PROJECT_ROOT/Cargo.toml" ]] && langs+=("rust")
  [[ -f "$PROJECT_ROOT/go.mod" ]] && langs+=("go")
  [[ -f "$PROJECT_ROOT/build.gradle" || -f "$PROJECT_ROOT/build.gradle.kts" || -f "$PROJECT_ROOT/pom.xml" ]] && langs+=("java")
  [[ -f "$PROJECT_ROOT/pubspec.yaml" ]] && langs+=("dart")
  [[ -f "$PROJECT_ROOT/Gemfile" ]] && langs+=("ruby")
  [[ -f "$PROJECT_ROOT/mix.exs" ]] && langs+=("elixir")
  [[ -f "$PROJECT_ROOT/Package.swift" ]] && langs+=("swift")

  if [[ ${#langs[@]} -eq 0 ]]; then
    echo "unknown"
  else
    local IFS=','
    echo "${langs[*]}"
  fi
}

detect_framework() {
  # JavaScript/TypeScript frameworks
  if [[ -f "$PROJECT_ROOT/package.json" ]]; then
    local pkg
    pkg=$(cat "$PROJECT_ROOT/package.json")

    if echo "$pkg" | grep -q '"next"'; then echo "nextjs"; return; fi
    if echo "$pkg" | grep -q '"nuxt"'; then echo "nuxt"; return; fi
    if echo "$pkg" | grep -q '"@angular/core"'; then echo "angular"; return; fi
    if echo "$pkg" | grep -q '"svelte"'; then echo "svelte"; return; fi
    if echo "$pkg" | grep -q '"vue"'; then echo "vue"; return; fi
    if echo "$pkg" | grep -q '"react"'; then echo "react"; return; fi
    if echo "$pkg" | grep -q '"express"'; then echo "express"; return; fi
    if echo "$pkg" | grep -q '"fastify"'; then echo "fastify"; return; fi
    if echo "$pkg" | grep -q '"hono"'; then echo "hono"; return; fi
    if echo "$pkg" | grep -q '"nest"'; then echo "nestjs"; return; fi
  fi

  # Python frameworks
  if [[ -f "$PROJECT_ROOT/pyproject.toml" ]]; then
    local pyproj
    pyproj=$(cat "$PROJECT_ROOT/pyproject.toml")
    if echo "$pyproj" | grep -q 'django'; then echo "django"; return; fi
    if echo "$pyproj" | grep -q 'fastapi'; then echo "fastapi"; return; fi
    if echo "$pyproj" | grep -q 'flask'; then echo "flask"; return; fi
  fi

  # Flutter
  if [[ -f "$PROJECT_ROOT/pubspec.yaml" ]]; then
    if grep -q 'flutter' "$PROJECT_ROOT/pubspec.yaml"; then echo "flutter"; return; fi
  fi

  echo "unknown"
}

detect_test_command() {
  if [[ -f "$PROJECT_ROOT/package.json" ]]; then
    local pkg
    pkg=$(cat "$PROJECT_ROOT/package.json")

    # Check for test script in package.json
    if echo "$pkg" | grep -q '"test"'; then
      # Detect specific test runner for more info
      if echo "$pkg" | grep -q '"vitest"'; then echo "npx vitest run"; return; fi
      if echo "$pkg" | grep -q '"jest"'; then echo "npx jest"; return; fi
      if echo "$pkg" | grep -q '"mocha"'; then echo "npx mocha"; return; fi
      echo "npm test"; return
    fi

    # No test script but has test runner
    if echo "$pkg" | grep -q '"vitest"'; then echo "npx vitest run"; return; fi
    if echo "$pkg" | grep -q '"jest"'; then echo "npx jest"; return; fi
  fi

  if [[ -f "$PROJECT_ROOT/pyproject.toml" || -f "$PROJECT_ROOT/setup.cfg" ]]; then
    if command -v pytest &>/dev/null || grep -q 'pytest' "$PROJECT_ROOT/pyproject.toml" 2>/dev/null; then
      echo "pytest"; return
    fi
    echo "python -m unittest discover"; return
  fi

  [[ -f "$PROJECT_ROOT/Cargo.toml" ]] && { echo "cargo test"; return; }
  [[ -f "$PROJECT_ROOT/go.mod" ]] && { echo "go test ./..."; return; }
  [[ -f "$PROJECT_ROOT/pubspec.yaml" ]] && { echo "flutter test"; return; }

  echo "unknown"
}

detect_lint_command() {
  if [[ -f "$PROJECT_ROOT/package.json" ]]; then
    local pkg
    pkg=$(cat "$PROJECT_ROOT/package.json")

    # Check for lint script
    if echo "$pkg" | grep -q '"lint"'; then echo "npm run lint"; return; fi

    # Check for linter packages
    if echo "$pkg" | grep -q '"eslint"'; then echo "npx eslint ."; return; fi
    if echo "$pkg" | grep -q '"biome"'; then echo "npx biome check ."; return; fi
  fi

  if [[ -f "$PROJECT_ROOT/pyproject.toml" ]]; then
    if grep -q 'ruff' "$PROJECT_ROOT/pyproject.toml" 2>/dev/null; then echo "ruff check ."; return; fi
    if grep -q 'flake8' "$PROJECT_ROOT/pyproject.toml" 2>/dev/null; then echo "flake8 ."; return; fi
    if grep -q 'pylint' "$PROJECT_ROOT/pyproject.toml" 2>/dev/null; then echo "pylint ."; return; fi
  fi

  [[ -f "$PROJECT_ROOT/Cargo.toml" ]] && { echo "cargo clippy"; return; }
  [[ -f "$PROJECT_ROOT/go.mod" ]] && { echo "golangci-lint run"; return; }

  echo "none"
}

detect_formatter() {
  if [[ -f "$PROJECT_ROOT/package.json" ]]; then
    local pkg
    pkg=$(cat "$PROJECT_ROOT/package.json")
    if echo "$pkg" | grep -q '"prettier"'; then echo "npx prettier --check ."; return; fi
    if echo "$pkg" | grep -q '"biome"'; then echo "npx biome format ."; return; fi
  fi

  if [[ -f "$PROJECT_ROOT/pyproject.toml" ]]; then
    if grep -q 'black' "$PROJECT_ROOT/pyproject.toml" 2>/dev/null; then echo "black --check ."; return; fi
    if grep -q 'ruff' "$PROJECT_ROOT/pyproject.toml" 2>/dev/null; then echo "ruff format --check ."; return; fi
  fi

  [[ -f "$PROJECT_ROOT/Cargo.toml" ]] && { echo "cargo fmt --check"; return; }
  [[ -f "$PROJECT_ROOT/go.mod" ]] && { echo "gofmt -l ."; return; }

  echo "none"
}

detect_type_check() {
  if [[ -f "$PROJECT_ROOT/tsconfig.json" ]]; then echo "npx tsc --noEmit"; return; fi

  if [[ -f "$PROJECT_ROOT/pyproject.toml" ]]; then
    if grep -q 'mypy' "$PROJECT_ROOT/pyproject.toml" 2>/dev/null; then echo "mypy ."; return; fi
    if grep -q 'pyright' "$PROJECT_ROOT/pyproject.toml" 2>/dev/null; then echo "pyright"; return; fi
  fi

  echo "none"
}

# Output JSON
LANG=$(detect_language)
FRAMEWORK=$(detect_framework)
TEST_CMD=$(detect_test_command)
LINT_CMD=$(detect_lint_command)
FORMATTER=$(detect_formatter)
TYPE_CHECK=$(detect_type_check)

cat <<EOF
{
  "language": "$LANG",
  "framework": "$FRAMEWORK",
  "test_command": "$TEST_CMD",
  "lint_command": "$LINT_CMD",
  "formatter": "$FORMATTER",
  "type_check_command": "$TYPE_CHECK",
  "project_root": "$(cd "$PROJECT_ROOT" && pwd)",
  "has_claude_md": $([ -f "$PROJECT_ROOT/CLAUDE.md" ] && echo "true" || echo "false"),
  "has_spec_verify_config": $([ -f "$PROJECT_ROOT/.spec-verify/config.yaml" ] && echo "true" || echo "false")
}
EOF
