# Phase 1: 데이터 수집 상세 절차

## 날짜 범위 계산

이번 주 월요일~일요일을 기준으로 한다. 사용자가 "지난주"라고 하면 한 주 전으로 조정한다.

```bash
# 이번 주 월요일
date -v-monday "+%Y-%m-%d"
# 이번 주 일요일
date -v-sunday "+%Y-%m-%d"
```

## 1. Git 커밋 로그 수집

### 레포 탐색

```bash
find ~/ -maxdepth 3 -name ".git" -type d \
  -not -path "*/Library/*" \
  -not -path "*/.Trash/*" \
  -not -path "*/node_modules/*" \
  2>/dev/null
```

### 각 레포에서 커밋 수집

```bash
git -C "$repo" log --oneline \
  --after="$MONDAY" --before="$SUNDAY" \
  2>/dev/null
```

- 커밋이 0개인 레포는 건너뛴다.
- 레포가 10개 이상이면 서브에이전트 2개로 분할하여 병렬 수집한다.
- `git config user.name`으로 사용자 이름을 확인하고, `--author`로 본인 커밋만 필터링할 수 있다. 다만 upstream fetch한 레포(예: 오픈소스)는 본인 커밋이 0일 수 있으므로 먼저 전체 커밋을 확인하고, 본인 커밋이 있으면 그것만 표시한다.

### 결과 형식

| 프로젝트 | 커밋 수 | 주요 내용 |
|---------|--------|----------|
| **repo-name** | 45 | 한 줄 요약 (커밋 메시지에서 추출) |

## 2. Obsidian 노트 변경 수집

```bash
find "$VAULT" -name "*.md" -type f -newermt "$MONDAY" ! -newermt "$NEXT_MONDAY" 2>/dev/null | sort
```

- Daily Note, Sources, Cards, Efforts 등 폴더별로 분류한다.
- `.trash/` 폴더는 제외한다.

## 3. Daily Note 읽기

Daily Note 파일명 패턴: `YYYY-MM-DD 요일.md` (예: `2026-03-16 월.md`)

서브에이전트(sonnet)에게 위임:
- 7개 Daily Note를 모두 읽고 각각 요약
- wikilink가 실제 파일로 존재하는지 확인
- 캡처 항목(TODO, 외부 URL, 아이디어) 추출

## 4. TODO/STATE 파일

활성 프로젝트 폴더에서 다음 파일을 찾는다:
- `TODO.md`, `TODOS.md`
- `STATE.md`
- `PLAN.md`, `TASKS.md`

```bash
find "$PROJECT_DIRS" -maxdepth 2 \
  \( -name "TODO*" -o -name "TASKS*" -o -name "STATE*" -o -name "PLAN*" \) \
  -type f 2>/dev/null
```

## 5. 수집 결과 제시

모든 수집이 끝나면 아래 형식으로 사용자에게 보여준다:

```
## 이번 주 활동 요약 (MM/DD ~ MM/DD)

### Git 작업 로그
| 프로젝트 | 커밋 수 | 주요 내용 |
|---------|--------|----------|

### Obsidian 노트
- 새 노트: N개
- 수정 노트: N개

### Daily Note 핵심
- 월: ...
- 화: ...
(각 요일별 1-2줄 요약)
```

## 에러 핸들링

- git 레포 접근 불가 → skip, 경고 없음
- Daily Note가 없는 날 → skip
- vault 경로가 틀림 → AskUserQuestion으로 경로 확인
