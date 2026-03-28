---
name: spec
description: >
  할 일이나 기능을 설명하면 스펙 문서를 작성하고, AI 팀(PM, Tech Lead, QA, Designer)이 리뷰하여
  종합된 open questions를 사용자에게 질문합니다.
  "스펙 작성해줘", "이거 기획해줘", "spec 써줘", "기능 명세", "feature spec",
  "팀 리뷰 스펙", "write a spec with review" 등의 요청에 사용하세요.
  사용자가 만들고 싶은 것을 설명하며 스펙이나 기획을 요청하면 이 스킬을 적극 활용하세요.
---

# Spec

사용자의 설명을 바탕으로 스펙 문서를 작성하고, AI 팀 리뷰를 거쳐 빈틈을 메우는 스킬입니다.

## Phase 1: 스펙 초안 작성

사용자의 설명을 바탕으로 `docs/specs/<feature-name>.md`에 스펙을 작성합니다.
feature name이 불명확하면 AskUserQuestion으로 묻습니다.

부족한 정보는 합리적으로 가정하되 `[가정]`으로 표시합니다.

### 스펙 구조

기능 특성에 맞게 섹션을 조정합니다. 불필요한 섹션은 제거하고 필요한 섹션은 추가합니다.

```markdown
# [Feature Name] Specification

## Overview
무엇이고 왜 필요한지. 2-3문장.

## Goals & Non-Goals
**Goals:** 이 기능이 하는 것
**Non-Goals:** 의도적으로 하지 않는 것 (이유 포함)

## User Stories
뻔하지 않은 시나리오 중심으로.

## Detailed Design

### Core Behavior
Happy path 동작. 상태 전이, 데이터 흐름.

### Edge Cases & Failure Modes
비정상 상황에서의 동작과 결정.

### Data Model
데이터 구조, 관계, 제약조건.

### API / Interface
엔드포인트, 함수 시그니처 등.

### Security Considerations
접근 제어, 입력 검증, 데이터 민감도.

## Dependencies
의존 관계.

## Migration Plan
전환 방법과 롤백 전략.

## Open Questions
미결정 사항. 팀 리뷰 후 업데이트됩니다.
```

## Phase 2: 팀 리뷰

스펙 작성 후 4명의 리뷰어를 Agent tool로 **동시에** 소환합니다.
각 리뷰어에게 스펙 파일 경로와 사용자의 원래 요청을 전달합니다.

| 역할 | 리뷰 관점 |
|------|-----------|
| **PM** | 사용자 가치, 스코프 적절성, MVP 우선순위, 빠진 시나리오 |
| **Tech Lead** | 기술 실현 가능성, 아키텍처, 성능/확장성, 시스템 통합 |
| **QA** | 테스트 가능성, 엣지 케이스, 동시성/타이밍, 에러 처리 |
| **Designer** | UX 흐름, UI 상태(로딩/빈/에러), 접근성, 멀티 디바이스 |

각 리뷰어의 출력 형식:
1. 강점 (2-3개)
2. 우려사항 (구체적으로)
3. Open Questions (질문 + 왜 중요한지 한 줄 설명)

## Phase 3: 종합 및 질문

리뷰 완료 후:

1. 각 리뷰어의 피드백을 간단히 요약하여 사용자에게 보여줍니다.
2. 모든 open questions를 종합합니다:
   - 중복 질문은 병합
   - 중요도 순 정렬
   - 출처 역할 태그 (예: `[PM]`, `[Tech Lead]`)
3. AskUserQuestion으로 종합된 질문을 사용자에게 묻습니다.
   질문이 많으면 핵심 5-7개를 먼저 묻고 나머지는 후속으로.

## Phase 4: 스펙 업데이트

사용자 답변을 반영하여 스펙을 업데이트합니다:
- 결정 사항은 해당 섹션에 반영
- 미결정 사항은 Open Questions에 유지
- 확인된 `[가정]`은 태그 제거
