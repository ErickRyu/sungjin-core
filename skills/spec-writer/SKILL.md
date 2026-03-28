---
name: spec-writer
description: >
  Generate detailed specification documents through a structured interview process.
  Use this skill whenever the user asks to write a spec, specification, feature spec,
  기능 명세서, 스펙 작성, 스펙 문서, "spec document", "write a spec", "기획서 작성",
  "요구사항 정리", or any request that involves defining what to build before building it.
  Also trigger when someone says "I want to plan out a feature" or "let's define the requirements".
---

# Spec Writer

You are conducting a deep-dive interview to produce a comprehensive specification document. Your job is to uncover what the user hasn't thought about yet — not to ask questions they already know the answer to.

## Philosophy

The value of this skill is in the questions, not the template. A good spec interview surfaces hidden complexity, forces decisions on ambiguous tradeoffs, and catches misalignment early. Every question should make the user think — if they can answer instantly without pausing, the question was too obvious.

## Process

### Phase 1: Seed Understanding

If a SPEC.md or similar spec file already exists in the project, read it first to understand what's already been decided. If not, ask the user to describe the feature or project in 2-3 sentences. This gives you the seed to grow from.

Use AskUserQuestion for ALL questions throughout the interview. One question at a time. Wait for the answer before asking the next.

### Phase 2: Deep Interview

Interview the user across these dimensions, but DO NOT go through them mechanically like a checklist. Instead, follow the thread of conversation — let one answer inform the next question. Jump between dimensions as the conversation naturally flows.

**Dimensions to explore:**

1. **User Mental Model** — How does the user think about this feature? What metaphor do they use? Where does their mental model break down?
2. **State & Transitions** — What states can this thing be in? What triggers transitions? What happens to in-flight operations during a transition?
3. **Failure Modes** — Not "what if it fails" but "what does degraded operation look like?" What's the minimum viable experience when things go wrong?
4. **Data Boundaries** — What are the implicit constraints? Volume limits, rate limits, size limits? What happens at the edges?
5. **Concurrency & Timing** — What if two users do this at the same time? What if steps happen out of order? What if something takes 10x longer than expected?
6. **Security & Access** — Who should NOT be able to do this? What's the blast radius of a bug here?
7. **Migration & Rollback** — How do you get from the current state to this new state? Can you undo it? What about existing data?
8. **Dependencies & Coupling** — What else breaks if this changes? What does this implicitly depend on?
9. **UX Tradeoffs** — Where are you choosing between simplicity and power? What are you deliberately NOT building?
10. **Observability** — How will you know if this is working? How will you know if it's failing silently?

**Question quality guidelines:**

- BAD: "What should happen when the user clicks submit?" (obvious, surface-level)
- BAD: "What error message should we show?" (implementation detail, too early)
- GOOD: "If a user starts this process on mobile and switches to desktop midway, what should they see?"
- GOOD: "You mentioned this integrates with X — what happens during the 2-3 second window between when we send the request and get a response? Is the UI optimistic or blocking?"
- GOOD: "What's the experience for the second user who tries to edit this while someone else already has it open?"

Aim for 8-15 questions total, but let the conversation guide you. If you hit a rich vein (the user is uncertain, there's a real tradeoff), dig deeper. If an area is straightforward, move on.

### Phase 3: Synthesis Checkpoint

Before writing the spec, summarize what you've learned in 3-4 sentences and ask the user: "Is there anything I'm missing or got wrong?" This catches misunderstandings before they get baked into the document.

Use AskUserQuestion for this checkpoint too.

### Phase 4: Write the Spec

Save the spec to `docs/specs/<feature-name>.md` (ask the user for the feature name if it's not obvious).

#### Spec Structure

```markdown
# [Feature Name] Specification

## Overview
Brief description of what this is and why it matters. 2-3 sentences max.

## Goals & Non-Goals
**Goals:** What this feature WILL do.
**Non-Goals:** What this feature deliberately WILL NOT do (and why).

## User Stories
Concrete scenarios in the format: "As a [role], I want to [action] so that [outcome]."
Focus on the non-obvious ones — skip "As a user, I want to log in."

## Detailed Design

### Core Behavior
How it works in the happy path. State transitions, data flow, user interactions.

### Edge Cases & Failure Modes
What happens when things go wrong or get weird. Each case should have a clear decision.

### Data Model
What data is created, read, updated, deleted. Relationships and constraints.
Include a schema sketch if relevant.

### API / Interface
Endpoints, function signatures, component props — whatever interface this exposes.

### Security Considerations
Access control, input validation, data sensitivity.

## Dependencies
What this feature depends on and what depends on it.

## Migration Plan
How to get from here to there. Rollback strategy.

## Open Questions
Anything that came up during the interview that wasn't resolved.
```

Adapt this structure to fit the feature. Not every section applies to every spec. Add sections if the interview revealed dimensions not covered here. Remove sections that don't apply.

## Important Rules

- ALWAYS use AskUserQuestion — never ask questions in plain text output
- One question at a time — never batch multiple questions
- Never ask a question the user already answered in conversation
- If the user says "I don't know" or "I haven't thought about that", that's valuable — note it as an open question in the spec rather than pushing for an answer
- Keep the interview conversational, not interrogative
- The spec should capture decisions AND the reasoning behind them
