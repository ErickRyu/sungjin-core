# Phase 3: 회고 노트 작성

## 절차

### 1. 템플릿 읽기

vault의 `_templates/Weekly Review.md`를 읽는다.

### 2. Templater 변수 치환

| Templater 변수 | 치환 값 |
|---------------|--------|
| `<% tp.date.now("YYYY-MM-DD") %>` | 오늘 날짜 (예: 2026-03-23) |
| `<% tp.date.now("YYYY-[W]ww") %>` | 주차 (예: 2026-W13) |
| `<% tp.date.now("YYYY-MM-DD", -6) %>` | 6일 전 날짜 |

dataview 쿼리 안의 날짜도 동일하게 치환한다.

### 3. frontmatter 구성

```yaml
---
created: {오늘 날짜}
tags: [weekly-review, 5Fs]
week: {주차}
---
```

### 4. 템플릿 섹션 채우기

Phase 2 답변을 바탕으로 채운다:

**잘된 것** ← Phase 2.5 잘한 것 깊이 파기의 모든 답변
**아쉬운 것** ← Phase 2.3 Findings에서 아쉬운 내용 + Phase 2.2 감정에서 부정적 내용
**배운 것** ← Phase 2.3 Findings의 교훈/발견

사용자의 원문 표현을 그대로 사용한다. 재작성하지 않는다.

### 5. 5Fs 전체 내용 추가

템플릿 내용 아래에 `---` 구분선을 넣고 5Fs 회고 전체를 추가한다.
형식은 `assets/5fs_section_template.md`를 참조한다.

### 6. 파일명 및 저장

파일명: `YYYY-Www 주간회고.md` (예: `2026-W13 주간회고.md`)
저장 위치: `Journal/Weekly/`

### 7. 기존 파일 확인

동일 파일명이 이미 존재하면:
- 사용자에게 알리고 덮어쓸지 물어본다
- 덮어쓰기 선택 시 기존 내용을 보존하면서 병합할 수 있는지 확인

### 8. 미리보기

저장 전에 노트 내용을 사용자에게 보여준다. 확인 후 저장한다.
