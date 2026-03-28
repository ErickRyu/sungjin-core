// Session state management

import { type Complexity, type PhaseId, type Phase, getPhaseRoute, PHASES } from "./phases.js";
import { type RedFlag } from "./rules.js";

export interface AnswerRecord {
  phase: PhaseId;
  question: string;
  answer: string;
  redFlags: RedFlag[];
  depthSufficient: boolean;
  timestamp: number;
}

export interface Session {
  id: string;
  topic: string;
  context?: string;
  complexity: Complexity;
  phaseRoute: Phase[];
  currentPhaseIndex: number;
  questionsInCurrentPhase: number;
  answers: AnswerRecord[];
  allRedFlags: RedFlag[];
  assumptions: string[];
  strengths: string[];
  createdAt: number;
}

// In-memory session store
const sessions = new Map<string, Session>();

let sessionCounter = 0;

export function createSession(
  topic: string,
  complexity: Complexity,
  context?: string
): Session {
  sessionCounter++;
  const id = `baq_${Date.now()}_${sessionCounter}`;
  const session: Session = {
    id,
    topic,
    context,
    complexity,
    phaseRoute: getPhaseRoute(complexity),
    currentPhaseIndex: 0,
    questionsInCurrentPhase: 0,
    answers: [],
    allRedFlags: [],
    assumptions: [],
    strengths: [],
    createdAt: Date.now(),
  };
  sessions.set(id, session);
  return session;
}

export function getSession(id: string): Session | undefined {
  return sessions.get(id);
}

export function getCurrentPhase(session: Session): Phase {
  return session.phaseRoute[session.currentPhaseIndex];
}

export function advancePhase(session: Session): Phase | null {
  if (session.currentPhaseIndex < session.phaseRoute.length - 1) {
    session.currentPhaseIndex++;
    session.questionsInCurrentPhase = 0;
    return getCurrentPhase(session);
  }
  return null;
}

export function addAnswer(
  session: Session,
  question: string,
  answer: string,
  redFlags: RedFlag[],
  depthSufficient: boolean
): void {
  const phase = getCurrentPhase(session);
  session.answers.push({
    phase: phase.id,
    question,
    answer,
    redFlags,
    depthSufficient,
    timestamp: Date.now(),
  });
  session.questionsInCurrentPhase++;
  session.allRedFlags.push(...redFlags);
}

export function addAssumption(session: Session, assumption: string): void {
  if (!session.assumptions.includes(assumption)) {
    session.assumptions.push(assumption);
  }
}

export function addStrength(session: Session, strength: string): void {
  if (!session.strengths.includes(strength)) {
    session.strengths.push(strength);
  }
}

export function generateSummary(session: Session): string {
  const redFlagSection =
    session.allRedFlags.length > 0
      ? session.allRedFlags
          .map((rf) => `- 🚩 **${rf.type}**: ${rf.description}`)
          .join("\n")
      : "- 발견된 Red Flag 없음";

  const strengthSection =
    session.strengths.length > 0
      ? session.strengths.map((s) => `- ${s}`).join("\n")
      : "- (대화에서 명시적으로 검증된 강점 없음)";

  const assumptionSection =
    session.assumptions.length > 0
      ? session.assumptions.map((a) => `- ⚠️ ${a}`).join("\n")
      : "- (식별된 미검증 가정 없음)";

  const answerSummary = session.answers
    .map(
      (a) =>
        `**[${PHASES[a.phase].nameKo}]** Q: ${a.question}\nA: ${a.answer.slice(0, 200)}${a.answer.length > 200 ? "..." : ""}`
    )
    .join("\n\n");

  return `## 🔍 BetterAskQuestion 요약

### 주제
${session.topic}${session.context ? ` — ${session.context}` : ""}

### 복잡도
${session.complexity === "simple" ? "간단" : session.complexity === "moderate" ? "보통" : "복잡"} (${session.phaseRoute.length}단계 진행)

### 🚩 발견된 Red Flags
${redFlagSection}

### 💪 강점 (검증된 사항)
${strengthSection}

### ⚠️ 미검증 가정
${assumptionSection}

### 🎯 핵심 인사이트
대화 내용을 바탕으로 AI가 아래 인사이트를 도출해야 합니다:
1. 가장 중요한 발견 (Red Flag 또는 강점 기반)
2. 가장 위험한 미검증 가정
3. 예상과 다른 발견

### ➡️ 추천 다음 액션
1. 가장 위험한 가정부터 검증하세요
2. Red Flag가 있다면 해당 영역을 먼저 해결하세요
3. 구체적 데이터/경험으로 뒷받침되지 않은 부분을 보강하세요

---

### 📝 대화 기록
${answerSummary}
`;
}

export function deleteSession(id: string): boolean {
  return sessions.delete(id);
}
