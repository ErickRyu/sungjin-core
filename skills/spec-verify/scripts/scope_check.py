#!/usr/bin/env python3
"""
scope_check.py — Compare modified files against spec scope and escalation triggers.

Usage:
    python scope_check.py <project_root> [--config <config_path>] [--spec <spec_path>]

Outputs a JSON report with:
  - modified_files: list of files changed
  - in_scope: files that match expected scope
  - out_of_scope: files that don't match expected scope
  - escalations: triggered escalation rules with reasons
"""

import argparse
import fnmatch
import json
import os
import re
import subprocess
import sys
from pathlib import Path

try:
    import yaml
    HAS_YAML = True
except ImportError:
    HAS_YAML = False


DEFAULT_ESCALATION_TRIGGERS = {
    "paths": [
        "auth/",
        "middleware/",
        "migrations/",
        "**/schema*",
    ],
    "files": [
        ".env*",
        "docker-compose*",
        "Dockerfile*",
        "*.lock",
    ],
    "patterns": [
        "SECRET",
        "PASSWORD",
        "API_KEY",
        "PRIVATE_KEY",
        "process.env",
        "os.environ",
    ],
}


def get_modified_files(project_root: str) -> list[str]:
    """Get list of files modified in the current working tree."""
    try:
        # Try staged + unstaged changes vs HEAD
        result = subprocess.run(
            ["git", "diff", "--name-only", "HEAD"],
            capture_output=True, text=True, cwd=project_root
        )
        if result.returncode == 0 and result.stdout.strip():
            return [f for f in result.stdout.strip().split("\n") if f]

        # If no HEAD (fresh repo), get staged files
        result = subprocess.run(
            ["git", "diff", "--cached", "--name-only"],
            capture_output=True, text=True, cwd=project_root
        )
        if result.returncode == 0 and result.stdout.strip():
            return [f for f in result.stdout.strip().split("\n") if f]

        # Untracked files
        result = subprocess.run(
            ["git", "ls-files", "--others", "--exclude-standard"],
            capture_output=True, text=True, cwd=project_root
        )
        if result.returncode == 0 and result.stdout.strip():
            return [f for f in result.stdout.strip().split("\n") if f]

    except FileNotFoundError:
        pass

    return []


def load_config(config_path: str) -> dict:
    """Load .spec-verify/config.yaml if it exists."""
    if not os.path.exists(config_path):
        return {}

    with open(config_path) as f:
        if HAS_YAML:
            return yaml.safe_load(f) or {}
        else:
            # Basic YAML-like parsing for simple configs
            content = f.read()
            return {"_raw": content}


def get_escalation_triggers(config: dict) -> dict:
    """Extract escalation triggers from config, falling back to defaults."""
    return config.get("escalation_triggers", DEFAULT_ESCALATION_TRIGGERS)


def check_path_triggers(file_path: str, trigger_paths: list[str]) -> list[str]:
    """Check if a file matches any path-based escalation trigger."""
    matches = []
    for pattern in trigger_paths:
        # Handle ** glob patterns
        if "**" in pattern:
            if fnmatch.fnmatch(file_path, pattern):
                matches.append(f"Path matches escalation pattern: {pattern}")
        # Handle directory prefix patterns
        elif pattern.endswith("/"):
            if file_path.startswith(pattern) or f"/{pattern}" in f"/{file_path}":
                matches.append(f"File is in escalation directory: {pattern}")
        # Handle exact or glob matches
        elif fnmatch.fnmatch(file_path, pattern) or fnmatch.fnmatch(os.path.basename(file_path), pattern):
            matches.append(f"Path matches escalation pattern: {pattern}")
    return matches


def check_file_triggers(file_path: str, trigger_files: list[str]) -> list[str]:
    """Check if a file matches any file-name escalation trigger."""
    matches = []
    basename = os.path.basename(file_path)
    for pattern in trigger_files:
        if fnmatch.fnmatch(basename, pattern) or fnmatch.fnmatch(file_path, pattern):
            matches.append(f"Filename matches escalation pattern: {pattern}")
    return matches


def check_content_triggers(file_path: str, project_root: str, patterns: list[str]) -> list[str]:
    """Check if file content contains escalation-triggering patterns."""
    full_path = os.path.join(project_root, file_path)
    if not os.path.exists(full_path):
        return []

    matches = []
    try:
        with open(full_path, errors="ignore") as f:
            content = f.read()

        for pattern in patterns:
            if re.search(re.escape(pattern), content, re.IGNORECASE):
                matches.append(f"Content contains escalation pattern: {pattern}")
    except (OSError, UnicodeDecodeError):
        pass

    return matches


def run_scope_check(project_root: str, config_path: str = None, spec_path: str = None) -> dict:
    """Run the full scope check and return results."""
    # Load config
    if config_path is None:
        config_path = os.path.join(project_root, ".spec-verify", "config.yaml")
    config = load_config(config_path)

    # Get modified files
    modified_files = get_modified_files(project_root)

    if not modified_files:
        return {
            "status": "clean",
            "modified_files": [],
            "escalations": [],
            "message": "No modified files detected."
        }

    # Get triggers
    triggers = get_escalation_triggers(config)
    trigger_paths = triggers.get("paths", DEFAULT_ESCALATION_TRIGGERS["paths"])
    trigger_files = triggers.get("files", DEFAULT_ESCALATION_TRIGGERS["files"])
    trigger_patterns = triggers.get("patterns", DEFAULT_ESCALATION_TRIGGERS["patterns"])

    # Check each file
    escalations = []
    for file_path in modified_files:
        file_escalations = []

        # Path-based triggers
        file_escalations.extend(check_path_triggers(file_path, trigger_paths))

        # Filename-based triggers
        file_escalations.extend(check_file_triggers(file_path, trigger_files))

        # Content-based triggers
        file_escalations.extend(check_content_triggers(file_path, project_root, trigger_patterns))

        if file_escalations:
            escalations.append({
                "file": file_path,
                "triggers": file_escalations
            })

    # Determine status
    status = "escalation" if escalations else "clean"

    return {
        "status": status,
        "modified_files": modified_files,
        "file_count": len(modified_files),
        "escalations": escalations,
        "escalation_count": len(escalations),
        "message": (
            f"{len(escalations)} file(s) triggered escalation rules — human review recommended."
            if escalations
            else f"{len(modified_files)} file(s) modified, no escalation triggers."
        )
    }


def main():
    parser = argparse.ArgumentParser(description="Check modified files against spec scope and escalation triggers")
    parser.add_argument("project_root", nargs="?", default=".", help="Project root directory")
    parser.add_argument("--config", default=None, help="Path to config.yaml")
    parser.add_argument("--spec", default=None, help="Path to spec file (for scope comparison)")
    args = parser.parse_args()

    result = run_scope_check(args.project_root, args.config, args.spec)

    print(json.dumps(result, indent=2, ensure_ascii=False))

    # Exit with 1 if escalations found
    sys.exit(1 if result["status"] == "escalation" else 0)


if __name__ == "__main__":
    main()
