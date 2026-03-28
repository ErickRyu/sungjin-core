---
name: friendly-update-notes
description: |
  Generate customer-friendly version update documents (changelogs, release notes) from git history.
  Use this skill whenever the user wants to write update notes, changelogs, release notes, version history,
  or "what's new" documents. Also trigger when the user says things like "업데이트 문서 작성", "릴리스 노트",
  "변경사항 정리", "changelog", "what's new", "version bump", or mentions writing user-facing release documentation.
  Even if the user just says "update docs" or "버전 업데이트", this skill should be used.
---

# Friendly Update Notes

Write version update documents that **any user can understand** — no developer jargon, no technical internals. The audience is the end user of the product, not the engineering team.

## How it works

1. Determine the version range from git history
2. Analyze commits and diffs to understand what actually changed
3. Translate each change into plain, benefit-focused language
4. Determine the new version number
5. **Update the project's version** (package.json, pubspec.yaml, etc.)
6. **Update or create the UPDATES.md / CHANGELOG.md file**
7. Show the user the result

## Step 1: Determine the version range

Find the previous version tag or reference point:

```bash
# Check for version tags
git tag --sort=-version:refname | head -10

# If no tags, ask the user for a reference point (commit hash, date, etc.)
# Or check for version references in package.json, pubspec.yaml, etc.
```

Then gather the commits since that point:

```bash
git log <previous-version>..HEAD --oneline
```

If the range is unclear, ask the user: "Where should I start from? A specific tag, commit, or date?"

## Step 2: Analyze what changed

For each commit, look at the actual code diff to understand the **user-facing impact** — not the implementation details.

```bash
git diff <previous-version>..HEAD --stat
git log <previous-version>..HEAD --pretty=format:"%h %s"
```

Read the changed files when a commit message is ambiguous. The goal is to understand what the user will **see, feel, or experience differently**.

### Categorizing changes

Group changes into these categories (skip empty categories):

| Category | Icon | What goes here |
|----------|------|----------------|
| 새 기능 | (none) | Entirely new capabilities the user can now do |
| 개선 | (none) | Existing features that got better (faster, easier, prettier) |
| 버그 수정 | (none) | Things that were broken and are now fixed |

Ignore purely internal changes that have zero user impact:
- Refactoring with no behavior change
- CI/CD changes
- Dependency updates (unless they fix a user-facing bug)
- Code style changes
- Developer tooling changes

If an internal change (like a refactor or infra change) results in a noticeable improvement (faster load times, better stability), include it under "개선" with the user-visible benefit.

## Step 3: Write each item

The core principle: **describe the benefit, not the implementation.**

### Translation rules

| Developer language | User language |
|---|---|
| "fix race condition in polling" | "목록이 더 안정적으로 새로고침됩니다" |
| "add debounce to search input" | "검색이 더 부드럽게 동작합니다" |
| "migrate to WebSocket" | "데이터가 더 빠르게 반영됩니다" |
| "refactor auth module" | (skip — or if UX improved) "로그인이 더 안정적입니다" |
| "fix SQL injection vulnerability" | "보안이 강화되었습니다" |
| "optimize database queries" | "페이지 로딩 속도가 빨라졌습니다" |
| "add Redis caching layer" | "자주 보는 페이지가 더 빠르게 열립니다" |

### Writing style

- Use **bold** for the feature name, then a colon, then the description
- End each item with a verb that tells what the user can now do: "~할 수 있습니다", "~됩니다"
- Keep each item to 1-2 sentences max
- Write in the language the project primarily uses (detect from existing docs, UI strings, or commit messages)
- If the project is Korean, write in polite-formal style (합니다체)
- Avoid: API, DB, 쿼리, 리팩토링, 폴링, 캐시, 미들웨어, 모듈, 컴포넌트, 마이그레이션, 디펜던시
- OK to use: 앱, 화면, 버튼, 메뉴, 알림, 로딩, 업데이트 (terms users already know)

### Merging related commits

Multiple commits often contribute to a single user-facing change. Merge them into one item. For example, these three commits:

```
feat: add telegram bot integration
fix: telegram token validation error
refactor: telegram bot setup UX improvement
```

Become one item:
- **텔레그램 알림 연동**: 텔레그램으로 새 상담 알림을 받을 수 있습니다

## Step 4: Output format

Use this structure:

```markdown
# 업데이트 소식

## [X.Y.Z] - YYYY-MM-DD

### 새 기능
- **기능 이름**: 사용자가 이해할 수 있는 설명

### 개선
- **개선 대상**: 무엇이 어떻게 나아졌는지

### 버그 수정
- 사용자가 겪던 문제와 해결 내용
```

### Version number — SemVer 판단

버전을 올리기 전에 아래 체크리스트를 **위에서부터 순서대로** 확인합니다. 먼저 해당하는 항목이 버전을 결정합니다.

#### MAJOR bump (X.0.0) — 극히 드물게, 아래 **모두** 해당할 때만

Major bump는 "세대 교체"입니다. Breaking change가 있다고 바로 major가 아닙니다.

- [ ] 제품의 핵심 아키텍처나 패러다임이 근본적으로 바뀜
- [ ] 사용자가 제품을 사용하는 방식 자체가 달라짐 (단순 API 변경이 아닌 멘탈 모델 수준)
- [ ] 이전 버전과 양립 불가능한 수준의 변화 (마이그레이션 가이드 필수)

Breaking change가 있지만 범위가 작다면 → minor bump + deprecation notice로 처리합니다.

#### MINOR bump (X.Y.0) — 하나라도 해당하면

- [ ] 새로운 기능/화면/명령어가 추가됨
- [ ] 기존 기능에 새 옵션/파라미터가 추가됨 (기존 동작은 유지)
- [ ] Breaking change가 있지만 영향 범위가 제한적 (deprecation으로 관리 가능)
- [ ] 사용자에게 눈에 띄는 UX 개선 (레이아웃 변경, 새 UI 등)
- [ ] 최소 지원 플랫폼/언어 버전이 올라감

#### PATCH bump (X.Y.Z) — 위에 해당 없으면

- [ ] 버그 수정
- [ ] 성능 개선 (동작은 동일)
- [ ] 문구/번역 수정
- [ ] 내부 리팩토링 (사용자에게 보이는 변화 없음)

#### 판단 후 행동

1. 판단 근거를 사용자에게 **한 줄로** 설명합니다: `"새 기능 2개 추가 → minor bump (0.3.0 → 0.4.0)"`
2. 사용자 확인을 받은 뒤 버전을 적용합니다
3. 사용자가 이미 버전을 지정한 경우, 그 버전을 따릅니다

## Step 5: Apply changes to the project

This skill doesn't just generate text — it actually updates the project files.

### Update the version number

Find where the version is defined and bump it:

```bash
# Common locations to check:
# - package.json → "version": "X.Y.Z"
# - pubspec.yaml → version: X.Y.Z
# - pyproject.toml → version = "X.Y.Z"
# - build.gradle → versionName "X.Y.Z"
```

Use the Edit tool to update the version string in place. If the version exists in multiple files, update all of them.

### Update the changelog file

Look for an existing file in this order: `UPDATES.md`, `CHANGELOG.md`. If neither exists, create `UPDATES.md`.

When the file exists:
1. Read it first to match the existing style and tone
2. Insert the new version section **after the first heading** (`# ...`), before existing version entries
3. Preserve all previous entries unchanged

When creating a new file:
1. Start with `# 업데이트 소식` (or appropriate title based on project language)
2. Add the new version section

### Show the result

After making changes, briefly summarize what was updated:
- The new version number
- How many items in each category (새 기능, 개선, 버그 수정)
- Which files were modified

## Examples

### Good

```markdown
### 새 기능
- **SMS 핸드폰 미리보기**: 문자 발송 전 실제 화면처럼 미리 확인할 수 있습니다
- **활동 이력**: 상태 변경, 메모, SMS 등 모든 활동 내역을 타임라인으로 확인할 수 있습니다
```

### Bad

```markdown
### New Features
- feat: Add SMS preview component with phone mockup UI (#142)
- feat: Add activity history timeline with logActivity util and GET /api/crm/activities endpoint
```

## Checklist before finalizing

- [ ] No developer jargon remains
- [ ] Each item describes a user benefit, not an implementation detail
- [ ] Related commits are merged into single items
- [ ] Empty categories are removed
- [ ] Version number makes sense and is updated in project files
- [ ] Language matches the project's primary language
- [ ] Style matches any existing changelog/update docs
- [ ] UPDATES.md (or CHANGELOG.md) file is actually updated
- [ ] package.json (or equivalent) version is bumped
