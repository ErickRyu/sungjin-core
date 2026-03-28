#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import {
  assessComplexity,
  PHASES,
  getNextQuestion,
  formatQuestionForUI,
  type PhaseId,
} from "./phases.js";
import {
  ANTI_SYCOPHANCY_RULES,
  PUSHBACK_PATTERNS,
  SUFFICIENT_ANSWER_CRITERIA,
  detectRedFlags,
  evaluateAnswerDepth,
} from "./rules.js";
import {
  createSession,
  getSession,
  getCurrentPhase,
  advancePhase,
  addAnswer,
  addAssumption,
  addStrength,
  generateSummary,
} from "./session.js";

const server = new McpServer({
  name: "better-ask-question",
  version: "1.0.0",
});

// ── Tool 1: better_ask_init ──

server.tool(
  "better_ask_init",
  `주제에 대해 아첨 없는 깊이 있는 질문 세션을 시작합니다.

반환값에 ask_user_question 필드가 포함됩니다.
이 필드를 AskUserQuestion 도구에 그대로 전달하여 사용자에게 구조화된 UI로 질문하세요.

${ANTI_SYCOPHANCY_RULES}

## Pushback Patterns (반박 패턴 예시)
${PUSHBACK_PATTERNS.map((p) => `- BAD: "${p.bad}"\n  GOOD: "${p.good}"`).join("\n")}

## 사용 흐름
1. better_ask_init → ask_user_question 반환 → AskUserQuestion으로 사용자에게 표시
2. 사용자 답변 → better_ask_process → 다음 ask_user_question 반환 → AskUserQuestion으로 표시
3. 반복... → better_ask_summarize → 최종 요약

중요:
- 반환된 ask_user_question의 question 앞에 reason(질문 이유)을 텍스트로 먼저 출력하세요
- Red Flag가 있으면 🚩 표시를 질문 전에 먼저 출력하세요
- 아첨성 표현을 절대 사용하지 마세요`,
  {
    topic: z.string().describe("탐구할 주제 (한 줄 요약)"),
    context: z
      .string()
      .optional()
      .describe("추가 맥락 (선택사항, 배경/동기 등)"),
  },
  async ({ topic, context }) => {
    const complexity = assessComplexity(topic, context);
    const session = createSession(topic, complexity, context);
    const currentPhase = getCurrentPhase(session);
    const route = session.phaseRoute;
    const firstQuestion = getNextQuestion(currentPhase, 0);

    const phaseRouteDisplay = route
      .map(
        (p, i) =>
          `${i + 1}. ${p.nameKo} (${p.name})${i === 0 ? " ← 현재" : ""}`
      )
      .join("\n");

    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              session_id: session.id,
              topic: session.topic,
              complexity:
                complexity === "simple"
                  ? "간단"
                  : complexity === "moderate"
                    ? "보통"
                    : "복잡",
              total_phases: route.length,
              phase_route: phaseRouteDisplay,
              current_phase: {
                number: 1,
                total: route.length,
                name: currentPhase.name,
                name_ko: currentPhase.nameKo,
                purpose: currentPhase.purpose,
              },
              // AskUserQuestion 호환 포맷
              ask_user_question: firstQuestion
                ? {
                    ...formatQuestionForUI(firstQuestion),
                    _reason: firstQuestion.reason,
                    _phase_indicator: `📍 Phase 1/${route.length}: ${currentPhase.nameKo}`,
                  }
                : null,
              instructions: `사용자에게 질문할 때:
1. 먼저 Phase 표시를 출력하세요: 📍 Phase 1/${route.length}: ${currentPhase.nameKo}
2. 질문 이유(reason)를 한 줄로 출력하세요
3. AskUserQuestion 도구를 사용하여 ask_user_question을 그대로 전달하세요
4. 아첨하지 마세요. 입장을 취하세요.`,
              anti_sycophancy_reminder:
                "절대 아첨하지 마세요. 입장을 취하세요. 증거를 요구하세요.",
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

// ── Tool 2: better_ask_process ──

server.tool(
  "better_ask_process",
  `사용자의 답변을 처리하고 다음 AskUserQuestion 호환 질문을 반환합니다.

반환값:
- ask_user_question: AskUserQuestion 도구에 전달할 다음 질문 (있을 경우)
- red_flags: 감지된 Red Flag 목록 (AskUserQuestion 전에 🚩 표시하세요)
- evaluation: 답변 깊이 평가

Red Flag가 감지되면 ask_user_question 대신 red_flag_follow_up이 반환됩니다.
이 경우 red_flag_follow_up을 AskUserQuestion으로 표시하세요.

## Push 기준
충분한 답변: 구체적 행동, 측정 가능한 근거, 실제 경험, 트레이드오프 인식
불충분한 답변: 일반론, 희망과 사실 혼동, 제3자 인용, 질문 회피`,
  {
    session_id: z.string().describe("세션 ID"),
    question_asked: z.string().describe("사용자에게 했던 질문"),
    user_answer: z.string().describe("사용자의 답변 (선택한 옵션 label + 추가 설명)"),
    assumption_found: z
      .string()
      .optional()
      .describe("발견된 가정 (있을 경우)"),
    strength_found: z
      .string()
      .optional()
      .describe("발견된 강점 (있을 경우)"),
  },
  async ({
    session_id,
    question_asked,
    user_answer,
    assumption_found,
    strength_found,
  }) => {
    const session = getSession(session_id);
    if (!session) {
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              error:
                "세션을 찾을 수 없습니다. better_ask_init으로 새 세션을 시작하세요.",
            }),
          },
        ],
      };
    }

    // Red Flag 감지
    const redFlags = detectRedFlags(user_answer);

    // 답변 깊이 평가
    const depthEval = evaluateAnswerDepth(user_answer);

    // 답변 기록
    addAnswer(
      session,
      question_asked,
      user_answer,
      redFlags,
      depthEval.sufficient
    );

    // 가정/강점 기록
    if (assumption_found) addAssumption(session, assumption_found);
    if (strength_found) addStrength(session, strength_found);

    const currentPhase = getCurrentPhase(session);
    const phaseRoute = session.phaseRoute;

    // Red Flag이 있으면 후속 질문 생성
    if (redFlags.length > 0) {
      const rf = redFlags[0]; // 가장 첫 번째 Red Flag에 대해 후속 질문
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                session_id: session.id,
                evaluation: {
                  depth_sufficient: depthEval.sufficient,
                  reasons: depthEval.reasons,
                  push_needed: true,
                },
                red_flags: redFlags.map((r) => ({
                  type: r.type,
                  description: r.description,
                  display: `🚩 Red Flag: ${r.type} — ${r.description}`,
                })),
                // Red Flag 후속 질문을 AskUserQuestion 포맷으로
                red_flag_follow_up: {
                  question: rf.followUp,
                  header: `🚩 ${rf.type.slice(0, 8)}`,
                  options: [
                    {
                      label: "구체적 근거 있음 (Recommended)",
                      description:
                        "숫자, 데이터, 직접 경험 등 구체적 사실로 답할 수 있다",
                    },
                    {
                      label: "간접 근거만 있음",
                      description:
                        "전해 들은 이야기, 설문, 시장 조사 등 간접적 근거가 있다",
                    },
                    {
                      label: "아직 검증 안 됨",
                      description:
                        "솔직히 이 부분은 아직 검증하지 못했다",
                    },
                  ],
                  multiSelect: false,
                  _reason: `${rf.type}이(가) 감지되었습니다. 이 부분을 구체적으로 검증해야 합니다.`,
                  _phase_indicator: `📍 Phase ${session.currentPhaseIndex + 1}/${phaseRoute.length}: ${currentPhase.nameKo} (Red Flag 추적)`,
                },
                phase_status: {
                  current_phase: {
                    number: session.currentPhaseIndex + 1,
                    total: phaseRoute.length,
                    name: currentPhase.name,
                    name_ko: currentPhase.nameKo,
                  },
                  questions_in_phase: session.questionsInCurrentPhase,
                },
                session_stats: {
                  total_questions: session.answers.length,
                  total_red_flags: session.allRedFlags.length,
                  assumptions_found: session.assumptions.length,
                  strengths_found: session.strengths.length,
                },
                instructions: `사용자에게 질문할 때:
1. 먼저 Red Flag를 표시하세요: ${redFlags.map((r) => `🚩 ${r.type}: ${r.description}`).join("\n")}
2. 질문 이유(_reason)를 출력하세요
3. red_flag_follow_up을 AskUserQuestion으로 전달하세요
4. 아첨하지 마세요.`,
                anti_sycophancy_reminder:
                  "절대 아첨하지 마세요. 입장을 취하세요.",
              },
              null,
              2
            ),
          },
        ],
      };
    }

    // Phase 전환 판단
    const maxQuestionsPerPhase = currentPhase.id === "context" ? 3 : 4;
    const shouldAdvance =
      depthEval.sufficient && session.questionsInCurrentPhase >= 1;
    const mustAdvance =
      session.questionsInCurrentPhase >= maxQuestionsPerPhase;

    let nextPhase = currentPhase;
    let phaseAdvanced = false;

    if ((shouldAdvance || mustAdvance) && currentPhase.id !== "summary") {
      const advanced = advancePhase(session);
      if (advanced) {
        nextPhase = advanced;
        phaseAdvanced = true;
      }
    }

    // Summary Phase이면 summarize 지시
    if (nextPhase.id === "summary") {
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                session_id: session.id,
                evaluation: {
                  depth_sufficient: depthEval.sufficient,
                  reasons: depthEval.reasons,
                  push_needed: false,
                },
                red_flags: [],
                phase_status: {
                  advanced: true,
                  current_phase: {
                    number: session.currentPhaseIndex + 1,
                    total: phaseRoute.length,
                    name: "Summary",
                    name_ko: "최종 요약",
                  },
                },
                next_action: "summarize",
                instructions:
                  "모든 질문 Phase가 완료되었습니다. better_ask_summarize를 호출하여 최종 요약을 생성하세요.",
                session_stats: {
                  total_questions: session.answers.length,
                  total_red_flags: session.allRedFlags.length,
                  assumptions_found: session.assumptions.length,
                  strengths_found: session.strengths.length,
                },
              },
              null,
              2
            ),
          },
        ],
      };
    }

    // 다음 질문 가져오기
    const questionIndex = phaseAdvanced
      ? 0
      : session.questionsInCurrentPhase;
    const nextQuestion = getNextQuestion(nextPhase, questionIndex);

    // 답변이 불충분하면 depth push 질문
    if (!depthEval.sufficient && !phaseAdvanced) {
      const insufficientReasons = depthEval.reasons
        .filter((r) => r.includes("부족"))
        .join(", ");

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                session_id: session.id,
                evaluation: {
                  depth_sufficient: false,
                  reasons: depthEval.reasons,
                  push_needed: true,
                },
                red_flags: [],
                // 깊이 부족 시 push 질문
                depth_push_question: {
                  question: `좀 더 구체적으로 말씀해주세요. ${insufficientReasons || "구체적 수치나 직접 경험이 필요합니다."}`,
                  header: "깊이 부족",
                  options: [
                    {
                      label: "구체적 사례로 설명 (Recommended)",
                      description:
                        "실제 경험, 숫자, 날짜 등 구체적으로 답하겠다",
                    },
                    {
                      label: "아직 데이터 없음",
                      description:
                        "솔직히 아직 구체적 데이터가 없다",
                    },
                    {
                      label: "다른 각도로 답변",
                      description:
                        "다른 관점에서 이 질문에 답하겠다",
                    },
                  ],
                  multiSelect: false,
                  _reason: `이전 답변이 추상적입니다. ${SUFFICIENT_ANSWER_CRITERIA.slice(0, 2).join(", ")} 등이 필요합니다.`,
                  _phase_indicator: `📍 Phase ${session.currentPhaseIndex + 1}/${phaseRoute.length}: ${nextPhase.nameKo} (Push)`,
                },
                phase_status: {
                  advanced: false,
                  current_phase: {
                    number: session.currentPhaseIndex + 1,
                    total: phaseRoute.length,
                    name: nextPhase.name,
                    name_ko: nextPhase.nameKo,
                  },
                  questions_in_phase: session.questionsInCurrentPhase,
                },
                instructions: `답변이 충분히 구체적이지 않습니다.
1. 부족한 점을 먼저 지적하세요 (아첨 없이)
2. depth_push_question을 AskUserQuestion으로 전달하세요`,
                session_stats: {
                  total_questions: session.answers.length,
                  total_red_flags: session.allRedFlags.length,
                  assumptions_found: session.assumptions.length,
                  strengths_found: session.strengths.length,
                },
                anti_sycophancy_reminder:
                  "절대 아첨하지 마세요. 입장을 취하세요.",
              },
              null,
              2
            ),
          },
        ],
      };
    }

    // 정상 다음 질문
    return {
      content: [
        {
          type: "text" as const,
          text: JSON.stringify(
            {
              session_id: session.id,
              evaluation: {
                depth_sufficient: depthEval.sufficient,
                reasons: depthEval.reasons,
                push_needed: false,
              },
              red_flags: [],
              phase_status: {
                advanced: phaseAdvanced,
                current_phase: {
                  number: session.currentPhaseIndex + 1,
                  total: phaseRoute.length,
                  name: nextPhase.name,
                  name_ko: nextPhase.nameKo,
                },
                questions_in_phase: session.questionsInCurrentPhase,
              },
              // 다음 질문을 AskUserQuestion 포맷으로
              ask_user_question: nextQuestion
                ? {
                    ...formatQuestionForUI(nextQuestion),
                    _reason: nextQuestion.reason,
                    _phase_indicator: `📍 Phase ${session.currentPhaseIndex + 1}/${phaseRoute.length}: ${nextPhase.nameKo}`,
                  }
                : null,
              // 템플릿 질문이 없으면 Phase 전환 필요
              next_action: nextQuestion ? "ask_question" : "advance_or_summarize",
              instructions: nextQuestion
                ? `사용자에게 질문할 때:
1. Phase 표시: 📍 Phase ${session.currentPhaseIndex + 1}/${phaseRoute.length}: ${nextPhase.nameKo}
2. 질문 이유(_reason) 출력
3. ask_user_question을 AskUserQuestion으로 전달
4. 아첨하지 마세요.`
                : "이 Phase의 질문이 모두 끝났습니다. better_ask_process를 다시 호출하면 다음 Phase로 넘어갑니다.",
              session_stats: {
                total_questions: session.answers.length,
                total_red_flags: session.allRedFlags.length,
                assumptions_found: session.assumptions.length,
                strengths_found: session.strengths.length,
              },
              anti_sycophancy_reminder:
                "절대 아첨하지 마세요. 입장을 취하세요.",
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

// ── Tool 3: better_ask_summarize ──

server.tool(
  "better_ask_summarize",
  `질문 세션의 최종 요약을 생성합니다.
Red Flag, 강점, 미검증 가정, 추천 다음 액션을 포함한 마크다운 요약을 반환합니다.

이 요약을 사용자에게 그대로 보여준 후, AI의 관점에서 핵심 인사이트 3가지를 추가하세요.
인사이트는 아첨이 아닌 솔직한 평가여야 합니다.`,
  {
    session_id: z.string().describe("세션 ID"),
    ai_insights: z
      .array(z.string())
      .optional()
      .describe("AI가 도출한 핵심 인사이트 (3개 권장)"),
  },
  async ({ session_id, ai_insights }) => {
    const session = getSession(session_id);
    if (!session) {
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              error: "세션을 찾을 수 없습니다.",
            }),
          },
        ],
      };
    }

    let summary = generateSummary(session);

    if (ai_insights && ai_insights.length > 0) {
      const insightsSection = ai_insights
        .map((insight, i) => `${i + 1}. ${insight}`)
        .join("\n");
      summary = summary.replace(
        "대화 내용을 바탕으로 AI가 아래 인사이트를 도출해야 합니다:\n1. 가장 중요한 발견 (Red Flag 또는 강점 기반)\n2. 가장 위험한 미검증 가정\n3. 예상과 다른 발견",
        insightsSection
      );
    }

    return {
      content: [
        {
          type: "text" as const,
          text: summary,
        },
      ],
    };
  }
);

// ── Start Server ──

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
