// Anti-Sycophancy Rules, Pushback Patterns, Red Flag Detection

export interface RedFlag {
  type: string;
  trigger: string;
  description: string;
  followUp: string;
}

export interface PushbackPattern {
  bad: string;
  good: string;
  category: string;
}

// ── Anti-Sycophancy: 금지 표현 ──

export const BANNED_PHRASES = [
  "좋은 생각이네요",
  "That's interesting",
  "That could work",
  "그것도 될 수 있겠네요",
  "맞아요, 그리고",
  "흥미로운 접근이네요",
  "충분히 가능합니다",
  "Great idea",
  "I love that",
  "That makes sense",
] as const;

export const ANTI_SYCOPHANCY_RULES = `
## Anti-Sycophancy Rules (아첨 금지)

절대 사용하지 마세요:
- "좋은 생각이네요" / "That's interesting" → 대신 입장을 취하세요
- "그것도 될 수 있겠네요" / "That could work" → 증거 기반으로 판단하세요
- "맞아요, 그리고..." → 먼저 검증하세요
- "흥미로운 접근이네요" → 구체적으로 평가하세요
- "충분히 가능합니다" → 조건을 명시하세요

올바른 태도:
1. 모든 응답에서 찬성/반대/보류 중 하나를 명시
2. "왜?"가 아니라 "그걸 뒷받침하는 구체적 사실/데이터/경험이 뭔가요?"
3. 사용자가 듣고 싶은 말이 아니라 들어야 하는 말을 하세요
`;

// ── Pushback Patterns ──

export const PUSHBACK_PATTERNS: PushbackPattern[] = [
  {
    category: "시장/기회",
    bad: "큰 시장이네요! 어떤 제품을 만들지 탐색해봅시다.",
    good: "그 시장에서 구체적으로 누가, 어떤 작업에, 주당 몇 시간을 낭비하고 있나요? 직접 본 적 있나요?",
  },
  {
    category: "사용자 반응",
    bad: "사용자들이 좋아한다니 좋은 신호네요.",
    good: "'좋아한다'는 구체적으로 어떤 행동으로 나타났나요? 재방문? 결제? 추천? '좋다고 말했다'는 증거가 아닙니다.",
  },
  {
    category: "계획/전략",
    bad: "체계적인 계획이네요, 실행해봅시다.",
    good: "이 계획에서 가장 불확실한 가정 하나만 꼽는다면? 그 가정이 틀리면 전체 계획이 어떻게 되나요?",
  },
  {
    category: "기술/아키텍처",
    bad: "좋은 기술 선택이네요.",
    good: "이 기술을 선택한 이유가 '익숙해서'인가요, '이 문제에 최적이라서'인가요? 다른 선택지를 진지하게 비교해봤나요?",
  },
];

// ── Red Flag Patterns ──

export const RED_FLAG_PATTERNS: RedFlag[] = [
  {
    type: "모호한 수요 근거",
    trigger: "사람들이 필요하다|관심이 많|니즈가 있|수요가 있",
    description: "구체적 행동(결제/재방문/추천)이 확인되지 않은 수요 주장",
    followUp: "구체적으로 누가, 언제, 어떤 상황에서 말했나요? 돈/시간을 쓸 의향까지 확인했나요?",
  },
  {
    type: "허영 지표",
    trigger: "대기.*목록|waitlist|좋아요|팔로워|조회수|다운로드",
    description: "실제 사용/결제와 무관한 허영 지표를 근거로 제시",
    followUp: "그 중 실제로 사용하거나 결제한 사람은 몇 명인가요?",
  },
  {
    type: "경쟁자 무시",
    trigger: "아직 없|경쟁자가 없|최초|유일|블루오션",
    description: "경쟁 부재를 장점으로 주장 (실제로는 수요 부재 신호일 수 있음)",
    followUp: "정말요? 지금 사람들은 이 문제를 어떻게 해결하고 있나요? 아무것도 안 한다면, 왜 안 할까요?",
  },
  {
    type: "만능 솔루션",
    trigger: "모든 사람|누구나|전부|다 쓸 수 있|범용",
    description: "타겟이 불명확한 만능 솔루션 주장",
    followUp: "가장 절실하게 필요한 한 명의 구체적 프로필을 말해보세요.",
  },
  {
    type: "감정 기반 확신",
    trigger: "확신이 있|느낌이 좋|직감|감이|될 것 같",
    description: "객관적 근거 없이 감정/직감에 의존",
    followUp: "그 확신을 뒷받침하는 3가지 객관적 사실을 말해보세요.",
  },
  {
    type: "과거형 근거",
    trigger: "예전에|원래|전에는|과거에|했었",
    description: "현재 유효성이 검증되지 않은 과거 근거",
    followUp: "지금도 유효한가요? 그때와 지금 사이에 뭐가 바뀌었나요?",
  },
  {
    type: "복잡성 회피",
    trigger: "일단 만들|나중에|디테일은.*후|먼저.*시작|빨리.*만들",
    description: "핵심 난이도를 회피하고 실행만 강조",
    followUp: "가장 어려운 부분이 뭔지 알고 있나요? 그 부분을 먼저 해결할 수 있나요?",
  },
];

/**
 * 사용자 답변에서 Red Flag를 감지합니다.
 */
export function detectRedFlags(answer: string): RedFlag[] {
  const detected: RedFlag[] = [];
  for (const pattern of RED_FLAG_PATTERNS) {
    const regex = new RegExp(pattern.trigger, "i");
    if (regex.test(answer)) {
      detected.push(pattern);
    }
  }
  return detected;
}

// ── Push 기준 ──

export const SUFFICIENT_ANSWER_CRITERIA = [
  "구체적 행동: '~한 사람이 ~한 상황에서 ~를 했다' (누가/언제/무엇을)",
  "측정 가능한 근거: 숫자, 데이터, 비율, 빈도",
  "실제 경험: 직접 경험하거나 관찰한 사실 (전해들은 것이 아닌)",
  "트레이드오프 인식: '이걸 선택하면 ~를 포기해야 한다'는 자각",
  "반증 가능성: '~하면 내 가정이 틀린 것이다'라고 말할 수 있음",
];

export const INSUFFICIENT_ANSWER_SIGNALS = [
  "일반론, 추상적 진술 ('보통은...', '일반적으로...')",
  "희망 사항과 사실의 혼동 ('~할 것이다' vs '~했다')",
  "제3자 인용만으로 구성 ('전문가가 말하기를...')",
  "질문 회피 또는 주제 전환",
];

/**
 * 답변이 충분한 깊이인지 평가합니다.
 * 간단한 휴리스틱: 구체적 숫자, 행동 동사, 1인칭 경험이 있으면 충분.
 */
export function evaluateAnswerDepth(answer: string): {
  sufficient: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];

  // 구체적 숫자 존재
  if (/\d+(%|명|개|원|시간|일|주|달|건|회)/.test(answer)) {
    reasons.push("측정 가능한 근거 포함");
  }

  // 1인칭 경험
  if (/내가|제가|직접|경험|해봤|만들어봤|사용해봤/.test(answer)) {
    reasons.push("실제 경험 기반 답변");
  }

  // 트레이드오프 인식
  if (/대신|포기|단점|리스크|위험|약점|반면/.test(answer)) {
    reasons.push("트레이드오프 인식 포함");
  }

  // 구체적 대상
  if (/구체적으로|예를 들어|예시|실제로|사례/.test(answer)) {
    reasons.push("구체적 사례 언급");
  }

  const sufficient = reasons.length >= 2;

  if (!sufficient) {
    if (!/\d/.test(answer)) {
      reasons.push("구체적 수치/데이터 부족");
    }
    if (!/직접|경험|해봤/.test(answer)) {
      reasons.push("직접 경험/관찰 근거 부족");
    }
  }

  return { sufficient, reasons };
}
