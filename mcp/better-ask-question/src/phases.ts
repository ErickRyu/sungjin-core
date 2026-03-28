// Phase 구조: 동적 3~6단계 + AskUserQuestion 호환 질문 생성

export type PhaseId =
  | "context"
  | "diagnostic"
  | "landscape"
  | "premise_challenge"
  | "alternatives"
  | "summary";

export type Complexity = "simple" | "moderate" | "complex";

// AskUserQuestion 호환 옵션
export interface QuestionOption {
  label: string;
  description: string;
}

// AskUserQuestion 호환 질문
export interface StructuredQuestion {
  question: string;
  header: string; // max 12 chars
  options: QuestionOption[];
  multiSelect: boolean;
  reason: string; // 왜 이 질문을 하는지
  recommendedIndex: number; // 추천 옵션 인덱스 (0-based)
}

export interface Phase {
  id: PhaseId;
  name: string;
  nameKo: string;
  purpose: string;
  questionTemplates: StructuredQuestion[];
  completionCriteria: string;
}

// ── Phase 정의 ──

export const PHASES: Record<PhaseId, Phase> = {
  context: {
    id: "context",
    name: "Context",
    nameKo: "맥락 파악",
    purpose: "주제가 뭔지, 왜 지금 이걸 생각하는지, 현재 상태가 뭔지 파악",
    questionTemplates: [
      {
        question: "이걸 시작하게 된 직접적인 계기가 뭔가요?",
        header: "트리거",
        options: [
          { label: "문제 발견", description: "구체적인 문제/불편을 직접 경험했다" },
          { label: "기회 포착", description: "시장/기술 변화에서 기회를 봤다" },
          { label: "외부 요청", description: "고객/상사/팀에서 요청이 왔다" },
          { label: "개인적 관심", description: "흥미/호기심에서 시작했다" },
        ],
        multiSelect: false,
        reason: "동기가 '문제 발견'인지 '개인적 관심'인지에 따라 검증 방향이 완전히 달라집니다.",
        recommendedIndex: 0,
      },
      {
        question: "현재 이 문제를 어떻게 다루고 있나요?",
        header: "현재 상태",
        options: [
          { label: "수동으로 처리", description: "사람이 직접 시간을 들여 해결하고 있다" },
          { label: "기존 도구 사용", description: "다른 도구/서비스로 부분적 해결 중" },
          { label: "방치 중", description: "아직 아무것도 안 하고 있다" },
          { label: "자체 솔루션", description: "임시/내부 솔루션을 만들어 사용 중" },
        ],
        multiSelect: false,
        reason: "'방치 중'이면 실제 수요가 없을 수 있고, '수동 처리'면 자동화 가치가 있습니다.",
        recommendedIndex: 0,
      },
      {
        question: "이 주제의 긴급도는 어떤가요?",
        header: "긴급도",
        options: [
          { label: "지금 당장", description: "기한이 있거나 즉시 결정해야 한다" },
          { label: "이번 달 내", description: "곧 해야 하지만 약간의 여유가 있다" },
          { label: "탐색 단계", description: "아직 탐색 중이고 결정 시점이 유동적이다" },
        ],
        multiSelect: false,
        reason: "긴급도에 따라 질문의 깊이와 Phase 수를 조정합니다.",
        recommendedIndex: 2,
      },
    ],
    completionCriteria: "주제, 동기, 현재 상태가 구체적으로 파악됨",
  },
  diagnostic: {
    id: "diagnostic",
    name: "Diagnostic",
    nameKo: "진단",
    purpose: "사용자가 인식하지 못하는 숨은 가정과 약점을 드러냄",
    questionTemplates: [
      {
        question: "이 아이디어가 성립하려면 반드시 참이어야 하는 가정은?",
        header: "핵심 가정",
        options: [
          { label: "수요 존재", description: "이 문제를 해결하고 싶어하는 사람이 충분히 있다" },
          { label: "기술 가능", description: "현재 기술/자원으로 만들 수 있다" },
          { label: "타이밍", description: "지금이 적절한 시점이다" },
          { label: "경쟁 우위", description: "기존 대안보다 나은 점이 있다" },
        ],
        multiSelect: true,
        reason: "가정을 명시해야 검증할 수 있습니다. 대부분의 실패는 검증 안 된 가정에서 옵니다.",
        recommendedIndex: 0,
      },
      {
        question: "이게 실패한다면 가장 가능성 높은 이유는?",
        header: "실패 원인",
        options: [
          { label: "수요 부족", description: "실제로 돈/시간을 쓸 만큼 필요한 사람이 없다" },
          { label: "실행력 부족", description: "만들 역량/자원이 부족하다" },
          { label: "타이밍 오류", description: "너무 이르거나 너무 늦다" },
          { label: "차별화 실패", description: "기존 대안과 충분히 다르지 않다" },
        ],
        multiSelect: false,
        reason: "실패 원인을 미리 인식하면 가장 위험한 가정부터 검증할 수 있습니다.",
        recommendedIndex: 0,
      },
      {
        question: "이 아이디어에서 가장 검증되지 않은 부분은?",
        header: "미검증",
        options: [
          { label: "고객이 원하는지", description: "실제 사용자의 수요를 직접 확인하지 않았다" },
          { label: "만들 수 있는지", description: "기술적 실현 가능성을 검증하지 않았다" },
          { label: "돈이 되는지", description: "수익 모델/비즈니스 모델이 불확실하다" },
          { label: "경쟁에서 이기는지", description: "기존 대안 대비 우위를 검증하지 않았다" },
        ],
        multiSelect: true,
        reason: "미검증 영역을 인식해야 다음 행동의 우선순위를 정할 수 있습니다.",
        recommendedIndex: 0,
      },
    ],
    completionCriteria: "최소 2개의 핵심 가정이 명시적으로 드러남",
  },
  landscape: {
    id: "landscape",
    name: "Landscape",
    nameKo: "지형 탐색",
    purpose: "사용자의 아이디어가 진공 속에 있지 않음을 인식시킴",
    questionTemplates: [
      {
        question: "비슷한 시도를 해본 사람/회사를 알고 있나요?",
        header: "선행 사례",
        options: [
          { label: "잘 모른다", description: "아직 경쟁/선행 사례를 조사하지 않았다" },
          { label: "있는데 실패", description: "비슷한 시도가 있었지만 실패했다" },
          { label: "있고 성공 중", description: "비슷한 것이 이미 존재하고 잘 되고 있다" },
          { label: "전혀 없다", description: "정말로 이런 시도가 존재하지 않는다" },
        ],
        multiSelect: false,
        reason: "'전혀 없다'는 블루오션이 아니라 수요 부재 신호일 수 있습니다.",
        recommendedIndex: 0,
      },
      {
        question: "지금 사람들은 이 문제를 어떻게 해결하고 있나요?",
        header: "현재 대안",
        options: [
          { label: "엑셀/수작업", description: "스프레드시트나 수동 프로세스로 처리" },
          { label: "기존 SaaS", description: "다른 소프트웨어/서비스를 사용 중" },
          { label: "무시/포기", description: "해결하지 않고 감수하고 있다" },
          { label: "내부 도구", description: "자체 제작 도구로 해결 중" },
        ],
        multiSelect: true,
        reason: "현재 대안이 사용자의 실제 경쟁자입니다. '아무것도 안 함'도 경쟁자입니다.",
        recommendedIndex: 0,
      },
    ],
    completionCriteria: "최소 1개의 대안/선행 사례가 구체적으로 언급됨",
  },
  premise_challenge: {
    id: "premise_challenge",
    name: "Premise Challenge",
    nameKo: "전제 도전",
    purpose: "가장 위험한 가정을 정면으로 공격",
    questionTemplates: [
      {
        question: "이 가정이 틀렸다는 걸 어떤 신호로 알 수 있나요?",
        header: "반증 기준",
        options: [
          { label: "아직 모른다", description: "어떤 신호가 실패를 의미하는지 정의하지 않았다" },
          { label: "수치 기준 있음", description: "구체적 숫자(전환율, 매출 등)로 판단할 수 있다" },
          { label: "기한 기준 있음", description: "특정 시점까지 결과가 없으면 포기한다" },
          { label: "행동 기준 있음", description: "사용자의 특정 행동 유무로 판단한다" },
        ],
        multiSelect: false,
        reason: "반증 기준이 없으면 영원히 '조금만 더 하면 된다'는 함정에 빠집니다.",
        recommendedIndex: 1,
      },
      {
        question: "정반대 입장에서 본다면 가장 강력한 반론은?",
        header: "반론",
        options: [
          { label: "수요 반론", description: "이 문제가 실제로는 크지 않다" },
          { label: "실행 반론", description: "이걸 제대로 만들기가 생각보다 어렵다" },
          { label: "타이밍 반론", description: "지금은 적절한 시점이 아니다" },
          { label: "나 자신 반론", description: "내가 이걸 할 적임자가 아니다" },
        ],
        multiSelect: false,
        reason: "가장 불편한 반론이 보통 가장 중요한 반론입니다.",
        recommendedIndex: 0,
      },
    ],
    completionCriteria: "사용자가 반증 기준을 최소 1개 명시",
  },
  alternatives: {
    id: "alternatives",
    name: "Alternatives",
    nameKo: "대안 탐색",
    purpose: "완전히 다른 프레임으로 문제를 바라봄",
    questionTemplates: [
      {
        question: "10배 더 간단한 방법이 있다면 어떤 모습일까요?",
        header: "단순화",
        options: [
          { label: "범위 축소", description: "기능/대상을 극단적으로 줄인다" },
          { label: "기존 도구 활용", description: "새로 만들지 않고 기존 것을 조합한다" },
          { label: "수동 먼저", description: "자동화 전에 수동으로 먼저 검증한다" },
          { label: "문제 자체 제거", description: "문제를 해결하지 않고 문제를 없앤다" },
        ],
        multiSelect: false,
        reason: "가장 간단한 버전으로 핵심 가정을 먼저 검증하는 게 거의 항상 옳습니다.",
        recommendedIndex: 2,
      },
      {
        question: "완전히 다른 접근 방식이 있다면?",
        header: "대안",
        options: [
          { label: "반대로 하기", description: "현재 접근의 정반대를 시도한다" },
          { label: "다른 고객", description: "완전히 다른 사용자층을 타겟한다" },
          { label: "다른 문제", description: "같은 고객의 다른 문제를 먼저 해결한다" },
          { label: "파트너십", description: "직접 만들지 않고 기존 플레이어와 협력한다" },
        ],
        multiSelect: false,
        reason: "현재 방향에 갇히지 않고 대안을 진지하게 검토해야 최선의 선택을 할 수 있습니다.",
        recommendedIndex: 0,
      },
    ],
    completionCriteria: "최소 1개의 실질적 대안이 진지하게 검토됨",
  },
  summary: {
    id: "summary",
    name: "Summary",
    nameKo: "최종 요약",
    purpose: "Red Flag 정리, 핵심 인사이트, 다음 액션 도출",
    questionTemplates: [],
    completionCriteria: "요약 문서가 생성됨",
  },
};

// ── 복잡도별 Phase 경로 ──

export const PHASE_ROUTES: Record<Complexity, PhaseId[]> = {
  simple: ["context", "diagnostic", "premise_challenge", "summary"],
  moderate: [
    "context",
    "diagnostic",
    "landscape",
    "premise_challenge",
    "summary",
  ],
  complex: [
    "context",
    "diagnostic",
    "landscape",
    "premise_challenge",
    "alternatives",
    "summary",
  ],
};

/**
 * 주제 설명을 분석하여 복잡도를 추정합니다.
 */
export function assessComplexity(topic: string, context?: string): Complexity {
  const text = `${topic} ${context || ""}`.toLowerCase();

  let complexityScore = 0;

  const complexSignals = [
    /여러|다수|복수|다양한|많은/,
    /이해관계|stakeholder|팀|조직|부서/,
    /불확실|모르|어려운|복잡/,
    /전략|아키텍처|시스템|플랫폼/,
    /장기|로드맵|비전|방향/,
    /규모|확장|스케일/,
  ];

  const simpleSignals = [
    /하나|단일|간단|빠르게/,
    /선택|결정|고르/,
    /버그|에러|fix|수정/,
  ];

  for (const signal of complexSignals) {
    if (signal.test(text)) complexityScore++;
  }
  for (const signal of simpleSignals) {
    if (signal.test(text)) complexityScore--;
  }

  if (text.length > 200) complexityScore++;
  if (text.length > 500) complexityScore++;

  if (complexityScore >= 3) return "complex";
  if (complexityScore >= 1) return "moderate";
  return "simple";
}

/**
 * 복잡도에 따른 Phase 경로를 반환합니다.
 */
export function getPhaseRoute(complexity: Complexity): Phase[] {
  return PHASE_ROUTES[complexity].map((id) => PHASES[id]);
}

/**
 * 특정 Phase의 다음 질문 템플릿을 반환합니다.
 * questionIndex로 해당 Phase 내에서 몇 번째 질문인지 지정.
 */
export function getNextQuestion(
  phase: Phase,
  questionIndex: number
): StructuredQuestion | null {
  if (questionIndex >= phase.questionTemplates.length) return null;
  return phase.questionTemplates[questionIndex];
}

/**
 * 추천 옵션에 "(Recommended)" 라벨을 붙인 질문을 반환합니다.
 */
export function formatQuestionForUI(q: StructuredQuestion): {
  question: string;
  header: string;
  options: { label: string; description: string }[];
  multiSelect: boolean;
  reason: string;
} {
  const options = q.options.map((opt, i) => ({
    label: i === q.recommendedIndex ? `${opt.label} (Recommended)` : opt.label,
    description: opt.description,
  }));

  return {
    question: q.question,
    header: q.header,
    options,
    multiSelect: q.multiSelect,
    reason: q.reason,
  };
}
