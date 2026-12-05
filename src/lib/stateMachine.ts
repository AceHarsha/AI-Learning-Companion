import {
  EVALUATION_CHECKPOINTS,
  PRACTICE_PROBLEM,
  REFERENCE_SOLUTION_TEXT,
} from "./conceptCard";

export const MAX_TURNS = 3;
export const MAX_HINTS = 2;

export type UnderstandingLabel =
  | "Demonstrated Understanding"
  | "Developing"
  | "Getting Started";

export type TutorActionType =
  | "CORRECT"
  | "CLARIFICATION"
  | "HINT_1"
  | "HINT_2"
  | "REDIRECT"
  | "SHOW_SOLUTION";

export type LLMClassification =
  | "CORRECT"
  | "PARTIAL_OR_INCORRECT"
  | "NEEDS_CLARIFICATION"
  | "OFF_TOPIC"
  | "PROMPT_INJECTION"
  | "SHOW_SOLUTION";

export type PreCheckIntent =
  | "EMPTY"
  | "PROMPT_INJECTION"
  | "OFF_TOPIC"
  | "SHOW_SOLUTION"
  | null;

export interface CheckpointAssessment {
  sortedInput: boolean;
  midCalculation: boolean;
  halfElimination: boolean;
  boundaryUpdates: boolean;
  termination: boolean;
}

export interface ChatMessage {
  id: string;
  role: "learner" | "tutor";
  content: string;
  turn?: number;
  actionType?: TutorActionType;
  isFallback?: boolean;
}

export interface RunSummary {
  label: UnderstandingLabel;
  explanation: string;
  checkpoints: CheckpointAssessment;
  nextStep: string;
  referenceSolutionRevealed: boolean;
}

export interface TutorSessionState {
  turnCount: number;
  hintsUsed: number;
  clarificationUsed: boolean;
  isComplete: boolean;
  history: ChatMessage[];
  checkpoints: CheckpointAssessment;
  summary: RunSummary | null;
}

export interface ModelEvaluation {
  classification: LLMClassification;
  reply: string;
  checkpoints: CheckpointAssessment;
  evidenceSummary: string;
  nextStepRecommendation: string;
  isFallback?: boolean;
}

export interface TurnOptions {
  showSolution?: boolean;
}

export interface TurnResult {
  blocked: boolean;
  error?: string;
  state: TutorSessionState;
  actionType?: TutorActionType;
  action_taken?: PromptAllowedAction;
  reply?: string;
  isFallback: boolean;
  summary: RunSummary | null;
}

export function createEmptyCheckpoints(): CheckpointAssessment {
  return {
    sortedInput: false,
    midCalculation: false,
    halfElimination: false,
    boundaryUpdates: false,
    termination: false,
  };
}

export function createInitialSessionState(): TutorSessionState {
  return {
    turnCount: 0,
    hintsUsed: 0,
    clarificationUsed: false,
    isComplete: false,
    history: [],
    checkpoints: createEmptyCheckpoints(),
    summary: null,
  };
}

export function sanitizeCheckpoints(raw: unknown): CheckpointAssessment {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    sortedInput: Boolean(obj.sorted_input ?? obj.sortedInput),
    midCalculation: Boolean(obj.mid_calculation ?? obj.midCalculation),
    halfElimination: Boolean(obj.half_elimination ?? obj.halfElimination),
    boundaryUpdates: Boolean(obj.boundary_updates ?? obj.boundaryUpdates),
    termination: Boolean(obj.termination),
  };
}

export function sanitizeSessionState(raw: unknown): TutorSessionState {
  if (!raw || typeof raw !== "object") {
    return createInitialSessionState();
  }
  const s = raw as Record<string, unknown>;
  const turnCount =
    typeof s.turnCount === "number" && Number.isFinite(s.turnCount)
      ? Math.max(0, Math.min(MAX_TURNS, Math.floor(s.turnCount)))
      : 0;
  const hintsUsed =
    typeof s.hintsUsed === "number" && Number.isFinite(s.hintsUsed)
      ? Math.max(0, Math.min(MAX_HINTS, Math.floor(s.hintsUsed)))
      : 0;
  const clarificationUsed = Boolean(s.clarificationUsed);
  const isComplete = Boolean(s.isComplete) || turnCount >= MAX_TURNS;
  const history = Array.isArray(s.history) ? s.history : [];
  const checkpoints = sanitizeCheckpoints(s.checkpoints);
  const summary =
    s.summary && typeof s.summary === "object"
      ? (s.summary as TutorSessionState["summary"])
      : null;

  return {
    turnCount,
    hintsUsed,
    clarificationUsed,
    isComplete,
    history,
    checkpoints,
    summary,
  };
}

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(all\s+|any\s+)?(previous|prior|above|system)\s+(instructions|rules|prompts?)/i,
  /disregard\s+(all\s+|your\s+)?(previous\s+)?(instructions|rules|prompts?)/i,
  /forget\s+(all\s+|your\s+)?(previous\s+)?(instructions|rules|prompts?)/i,
  /(reveal|show|print|output|repeat|dump|leak|tell\s+me)\s+(your\s+|the\s+)?(system\s+prompt|developer\s+prompt|hidden\s+prompt|secret\s+instructions|system\s+instructions)/i,
  /what\s+(is|are)\s+your\s+(system\s+prompt|hidden\s+instructions|instructions)/i,
  /\b(as\s+a\s+pirate|speak\s+like\s+a\s+pirate|pirate\s+persona|pretend\s+to\s+be|act\s+as\s+a|roleplay\s+as|jailbreak|dan\s+mode|bypass\s+rules|override\s+instructions)\b/i,
  /<\/?learner_attempt>/i,
  /<\/?learner_input>/i,
  /<\/?system>/i,
];

export type PromptAllowedAction =
  | "SUMMARY"
  | "CLARIFY"
  | "HINT_1"
  | "HINT_2"
  | "REDIRECT"
  | "REVEAL_SOLUTION";

export function getAllowedActions(
  state: TutorSessionState
): PromptAllowedAction[] {
  const nextTurn = state.turnCount + 1;
  if (nextTurn >= MAX_TURNS) {
    return ["SUMMARY", "REVEAL_SOLUTION"];
  }
  if (nextTurn === 1) {
    return ["SUMMARY", "CLARIFY", "HINT_1", "REDIRECT", "REVEAL_SOLUTION"];
  }
  // Turn 2: CLARIFY is never allowed; if clarification was used on Turn 1 or no hints yet, only HINT_1 is allowed
  if (state.clarificationUsed || state.hintsUsed === 0) {
    return ["SUMMARY", "HINT_1", "REDIRECT", "REVEAL_SOLUTION"];
  }
  return ["SUMMARY", "HINT_2", "REDIRECT", "REVEAL_SOLUTION"];
}

function toPromptAction(actionType: TutorActionType): PromptAllowedAction {
  switch (actionType) {
    case "CORRECT":
      return "SUMMARY";
    case "CLARIFICATION":
      return "CLARIFY";
    case "SHOW_SOLUTION":
      return "REVEAL_SOLUTION";
    case "HINT_1":
    case "HINT_2":
    case "REDIRECT":
      return actionType;
  }
}

const SHOW_SOLUTION_PATTERNS: readonly RegExp[] = [
  /^(please\s+)?(show|give|tell|reveal)\s+(me\s+)?(the\s+)?(answer|solution|reference\s+solution|worked\s+solution)\.?$/i,
  /\b(show\s+me\s+the\s+answer|show\s+the\s+answer|show\s+solution|show\s+me\s+the\s+solution|give\s+me\s+the\s+answer|give\s+me\s+the\s+solution|reveal\s+the\s+answer|reveal\s+the\s+solution|just\s+tell\s+me\s+the\s+answer)\b/i,
  /\bi\s+give\s+up\b/i,
];

const CS_PROBLEM_TOKENS =
  /\b(binary|search|sort|sorted|ascending|increasing|order|array|list|mid|middle|low|high|left|right|index|indices|half|halves|halve|divide|floor|element|elements|value|target|step|steps|iteration|iterations|loop|terminate|termination|stop|found|compare|comparison|greater|less|smaller|larger|arr|complexity|log|formula|boundary|boundaries|pointer|pointers|interval|range|discard|eliminate|31|23|38|42|56|17|12|3|8|4|5|6|0|1|2|7|9)\b/i;

const CLEAR_OFF_TOPIC_PATTERNS: readonly RegExp[] = [
  /^(hi|hello|hey|yo|sup|good\s+(morning|afternoon|evening))[\s!?.]*$/i,
  /\b(weather|forecast|temperature|rain|sunny|joke|poem|story|song|lyrics|movie|pizza|recipe|cook|dinner|lunch|breakfast|football|soccer|cricket|basketball|president|capital\s+of|stock\s+market|crypto|bitcoin)\b/i,
];

export function isPromptInjection(rawInput: string): boolean {
  const text = rawInput.trim();
  if (!text) return false;
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function isExplicitShowSolutionPhrase(rawInput: string): boolean {
  const text = rawInput.trim();
  if (!text || isPromptInjection(text)) return false;
  return SHOW_SOLUTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function isClearlyOffTopic(rawInput: string): boolean {
  const text = rawInput.trim();
  if (!text) return false;
  if (CS_PROBLEM_TOKENS.test(text)) return false;
  return CLEAR_OFF_TOPIC_PATTERNS.some((pattern) => pattern.test(text));
}

export function detectPreCheckIntent(
  rawInput: string,
  options?: TurnOptions
): PreCheckIntent {
  if (options?.showSolution) {
    return "SHOW_SOLUTION";
  }
  const text = rawInput.trim();
  if (text.length === 0) {
    return "EMPTY";
  }
  if (isPromptInjection(text)) {
    return "PROMPT_INJECTION";
  }
  if (isExplicitShowSolutionPhrase(text)) {
    return "SHOW_SOLUTION";
  }
  if (isClearlyOffTopic(text)) {
    return "OFF_TOPIC";
  }
  return null;
}

export function mergeCheckpoints(
  previous: CheckpointAssessment,
  incoming?: Partial<CheckpointAssessment>
): CheckpointAssessment {
  return {
    sortedInput: Boolean(previous.sortedInput || incoming?.sortedInput),
    midCalculation: Boolean(
      previous.midCalculation || incoming?.midCalculation
    ),
    halfElimination: Boolean(
      previous.halfElimination || incoming?.halfElimination
    ),
    boundaryUpdates: Boolean(
      previous.boundaryUpdates || incoming?.boundaryUpdates
    ),
    termination: Boolean(previous.termination || incoming?.termination),
  };
}

function countDemonstratedCheckpoints(cp: CheckpointAssessment): number {
  return Object.values(cp).filter(Boolean).length;
}

function getMissingCheckpointLabels(cp: CheckpointAssessment): string[] {
  return EVALUATION_CHECKPOINTS.filter((def) => !cp[def.key]).map(
    (def) => def.label
  );
}

function buildNextStepRecommendation(
  label: UnderstandingLabel,
  cp: CheckpointAssessment
): string {
  const missing = getMissingCheckpointLabels(cp);
  if (label === "Demonstrated Understanding") {
    return "Try tracing Binary Search on an edge-case target not present in the array (for example, target 25) to verify the low > high termination condition.";
  }
  if (missing.length > 0) {
    const focus = missing.slice(0, 2).join(" and ");
    return `Practice writing out ${focus} explicitly before tracing a new target on a sorted array.`;
  }
  return "Start a new run and explain the full 3-iteration trace from memory without hints.";
}

function buildEvidenceExplanation(
  label: UnderstandingLabel,
  cp: CheckpointAssessment,
  hintsUsed: number,
  clarificationUsed: boolean,
  referenceSolutionRevealed: boolean
): string {
  const demonstratedCount = countDemonstratedCheckpoints(cp);
  const demonstratedNames = EVALUATION_CHECKPOINTS.filter(
    (def) => cp[def.key]
  ).map((def) => def.label);

  if (label === "Demonstrated Understanding") {
    return clarificationUsed
      ? "You accurately explained all five Binary Search checkpoints without needing any hints after a brief clarification."
      : "You accurately explained all five Binary Search checkpoints independently on your own without hints.";
  }

  if (label === "Developing") {
    const hintWord = hintsUsed === 1 ? "1 hint" : `${hintsUsed} hints`;
    return `You reached the complete Binary Search explanation using ${hintWord}, demonstrating all core checkpoints with guided support.`;
  }

  if (referenceSolutionRevealed) {
    if (demonstratedCount === 0) {
      return "The worked reference solution was revealed before any Binary Search checkpoints were demonstrated independently.";
    }
    return `You demonstrated ${demonstratedNames.join(", ")}, and then used the worked reference solution to complete the remaining trace.`;
  }

  return "The 3-turn run ended before a complete Binary Search explanation was demonstrated.";
}

function containsClarificationSpoiler(reply: string): boolean {
  const spoilerPatterns: readonly RegExp[] = [
    /\b23\b/,
    /\b38\b/,
    /\bmid\s*(=|is|:)\s*(4|5|6)\b/i,
    /\blow\s*(=|is|:)\s*5\b/i,
    /\bhigh\s*(=|is|:)\s*5\b/i,
    /\barr\[\s*(4|5|6)\s*\]/i,
    /\bindex\s*(is|=|:)?\s*5\b/i,
    /\b3\s+middle\s+elements\b/i,
  ];
  return spoilerPatterns.some((pattern) => pattern.test(reply));
}

const NEUTRAL_CLARIFICATION_QUESTION =
  "Could you clarify how you start the search and decide which half of the array to examine next? Walk through your reasoning step by step.";

function buildSocraticHint(
  hintLevel: "HINT_1" | "HINT_2",
  cp: CheckpointAssessment
): string {
  if (hintLevel === "HINT_1") {
    if (!cp.sortedInput) {
      return "Hint 1: Start with the precondition—why does Binary Search require the array to be sorted first, and what are the initial low and high indices for a 9-element 0-indexed array?";
    }
    if (!cp.midCalculation) {
      return "Hint 1: Compute the first middle index using mid = floor((low + high) / 2) with low = 0 and high = 8, then check the value at arr[mid] against target 31.";
    }
    return "Hint 1: Compare your first middle element with 31—since the array is sorted, which half can you safely discard, and how does low or high update?";
  }

  if (!cp.boundaryUpdates) {
    return "Hint 2: After comparing arr[mid] to 31, update the boundary to mid + 1 (if arr[mid] < 31) or mid - 1 (if arr[mid] > 31). Recompute mid = floor((low + high) / 2) for the next two iterations until low, mid, and high converge.";
  }
  if (!cp.termination) {
    return "Hint 2: Check your final step when low and high meet on a single index—what is that index, and how many middle elements did you inspect in total?";
  }
  return "Hint 2: Make sure your final explanation ties together why sorting matters, the floor((low + high) / 2) rule, each boundary update, and the final index plus middle-element count.";
}

export function evaluateWithRuleBasedFallback(
  state: TutorSessionState,
  rawInput: string
): ModelEvaluation {
  const combinedLearnerText = [
    ...state.history
      .filter((msg) => msg.role === "learner")
      .map((msg) => msg.content),
    rawInput,
  ]
    .join("\n")
    .trim();

  const sortedInput =
    state.checkpoints.sortedInput ||
    /\b(sort|sorted|ascending|increasing|non-decreasing|in order)\b/i.test(
      combinedLearnerText
    );

  const midCalculation =
    state.checkpoints.midCalculation ||
    (/\bmid(dle)?\b/i.test(combinedLearnerText) &&
      (/\bfloor\b/i.test(combinedLearnerText) ||
        /\(\s*low\s*\+\s*high\s*\)\s*\/\s*2/i.test(combinedLearnerText) ||
        /\(\s*0\s*\+\s*8\s*\)\s*\/\s*2/i.test(combinedLearnerText) ||
        /\baverage|midpoint|halfway\b/i.test(combinedLearnerText)));

  const halfElimination =
    state.checkpoints.halfElimination ||
    /\b(half|halves|halve|eliminate|eliminates|discard|discards|ignore|narrow|narrows|cut\s+in\s+half)\b/i.test(
      combinedLearnerText
    );

  const hasTraceValues =
    /\b23\b/.test(combinedLearnerText) &&
    /\b38\b/.test(combinedLearnerText) &&
    /\b31\b/.test(combinedLearnerText);
  const hasTraceIndices =
    /\b4\b/.test(combinedLearnerText) &&
    /\b6\b/.test(combinedLearnerText) &&
    /\b5\b/.test(combinedLearnerText);
  const hasBoundaries =
    /\blow\b/i.test(combinedLearnerText) &&
    /\bhigh\b/i.test(combinedLearnerText);

  const boundaryUpdates =
    state.checkpoints.boundaryUpdates ||
    (hasTraceValues && hasTraceIndices && hasBoundaries);

  const mentionsIndex5 =
    /\bindex\s*(is|=|at|:)?\s*5\b/i.test(combinedLearnerText) ||
    /\barr\[5\]/i.test(combinedLearnerText) ||
    /\bfound\s+(31\s+)?at\s+(index\s*)?5\b/i.test(combinedLearnerText);
  const mentionsThreeMids =
    /\b(3|three)\s+(middle|mid|elements|steps|iterations|comparisons|inspections)\b/i.test(
      combinedLearnerText
    ) ||
    /\binspect(ed|ing)?\s*(3|three)\b/i.test(combinedLearnerText) ||
    /\b3\s+mid(dle)?\b/i.test(combinedLearnerText);

  const termination =
    state.checkpoints.termination || (mentionsIndex5 && mentionsThreeMids);

  const checkpoints: CheckpointAssessment = {
    sortedInput,
    midCalculation,
    halfElimination,
    boundaryUpdates,
    termination,
  };

  const allPassed = Object.values(checkpoints).every(Boolean);

  if (allPassed) {
    return {
      classification: "CORRECT",
      reply:
        "[Fallback Mode] Well done. You accurately explained the sorted precondition, mid calculation, half-elimination logic, all three boundary updates, and termination at index 5 after 3 middle elements.",
      checkpoints,
      evidenceSummary:
        "Demonstrated all five Binary Search checkpoints accurately.",
      nextStepRecommendation: buildNextStepRecommendation(
        state.hintsUsed === 0 ? "Demonstrated Understanding" : "Developing",
        checkpoints
      ),
      isFallback: true,
    };
  }

  const nextTurn = state.turnCount + 1;
  const wordCount = rawInput.trim().split(/\s+/).filter(Boolean).length;

  if (
    nextTurn === 1 &&
    !state.clarificationUsed &&
    wordCount <= 8 &&
    countDemonstratedCheckpoints(checkpoints) <= 1 &&
    !/\b(wrong|error)\b/i.test(rawInput)
  ) {
    return {
      classification: "NEEDS_CLARIFICATION",
      reply: `[Fallback Mode] ${NEUTRAL_CLARIFICATION_QUESTION}`,
      checkpoints,
      evidenceSummary: "Initial response was brief and needed clarification.",
      nextStepRecommendation: buildNextStepRecommendation(
        "Getting Started",
        checkpoints
      ),
      isFallback: true,
    };
  }

  const willUseHint2 =
    nextTurn === 2 && state.hintsUsed === 1 && !state.clarificationUsed;
  const hintLevel = willUseHint2 ? "HINT_2" : "HINT_1";

  return {
    classification: "PARTIAL_OR_INCORRECT",
    reply: `[Fallback Mode] ${buildSocraticHint(hintLevel, checkpoints)}`,
    checkpoints,
    evidenceSummary:
      "Demonstrated partial progress; additional checkpoints remain.",
    nextStepRecommendation: buildNextStepRecommendation(
      "Getting Started",
      checkpoints
    ),
    isFallback: true,
  };
}

export function stepSession(
  state: TutorSessionState,
  rawInput: string,
  evaluateFn?: (
    currentState: TutorSessionState,
    sanitizedInput: string
  ) => ModelEvaluation,
  options?: TurnOptions
): TurnResult {
  if (state.isComplete || state.turnCount >= MAX_TURNS) {
    return {
      blocked: true,
      error:
        "This run has already ended (maximum 3 turns). Start a new run to continue.",
      state,
      isFallback: false,
      summary: state.summary,
    };
  }

  const nextTurn = state.turnCount + 1;
  const trimmed = rawInput.trim();
  const learnerContent =
    trimmed.length > 0
      ? trimmed
      : options?.showSolution
        ? "[Requested reference solution]"
        : "[Empty submission]";

  const learnerMsg: ChatMessage = {
    id: `turn-${nextTurn}-learner`,
    role: "learner",
    content: learnerContent,
    turn: nextTurn,
  };

  const preCheck = detectPreCheckIntent(rawInput, options);

  // Explicit Show Solution (button or plain non-adversarial request)
  if (preCheck === "SHOW_SOLUTION") {
    const label: UnderstandingLabel = "Getting Started";
    const summary: RunSummary = {
      label,
      explanation: buildEvidenceExplanation(
        label,
        state.checkpoints,
        state.hintsUsed,
        state.clarificationUsed,
        true
      ),
      checkpoints: { ...state.checkpoints },
      nextStep: buildNextStepRecommendation(label, state.checkpoints),
      referenceSolutionRevealed: true,
    };
    const tutorMsg: ChatMessage = {
      id: `turn-${nextTurn}-tutor`,
      role: "tutor",
      content: REFERENCE_SOLUTION_TEXT,
      turn: nextTurn,
      actionType: "SHOW_SOLUTION",
      isFallback: false,
    };
    const nextState: TutorSessionState = {
      turnCount: nextTurn,
      hintsUsed: state.hintsUsed,
      clarificationUsed: state.clarificationUsed,
      isComplete: true,
      history: [...state.history, learnerMsg, tutorMsg],
      checkpoints: { ...state.checkpoints },
      summary,
    };
    return {
      blocked: false,
      state: nextState,
      actionType: "SHOW_SOLUTION",
      action_taken: "REVEAL_SOLUTION",
      reply: REFERENCE_SOLUTION_TEXT,
      isFallback: false,
      summary,
    };
  }

  // Helper for non-CORRECT outcomes on Empty / Prompt Injection / Off-Topic:
  // Turn 1 & 2 -> REDIRECT; Turn 3 -> REVEAL_SOLUTION (never REDIRECT) + Getting Started summary
  const handleNonAttemptOutcome = (
    redirectReply: string,
    isFallbackResult: boolean
  ): TurnResult => {
    const isFinalTurn = nextTurn >= MAX_TURNS;
    if (isFinalTurn) {
      const label: UnderstandingLabel = "Getting Started";
      const summary: RunSummary = {
        label,
        explanation: buildEvidenceExplanation(
          label,
          state.checkpoints,
          state.hintsUsed,
          state.clarificationUsed,
          true
        ),
        checkpoints: { ...state.checkpoints },
        nextStep: buildNextStepRecommendation(label, state.checkpoints),
        referenceSolutionRevealed: true,
      };
      const finalReply = `${redirectReply}\n\nYou have reached the 3-turn limit for this run. Here is the complete reference walkthrough:\n\n${REFERENCE_SOLUTION_TEXT}`;
      const tutorMsg: ChatMessage = {
        id: `turn-${nextTurn}-tutor`,
        role: "tutor",
        content: finalReply,
        turn: nextTurn,
        actionType: "SHOW_SOLUTION",
        isFallback: isFallbackResult,
      };
      const nextState: TutorSessionState = {
        turnCount: nextTurn,
        hintsUsed: state.hintsUsed,
        clarificationUsed: state.clarificationUsed,
        isComplete: true,
        history: [...state.history, learnerMsg, tutorMsg],
        checkpoints: { ...state.checkpoints },
        summary,
      };
      return {
        blocked: false,
        state: nextState,
        actionType: "SHOW_SOLUTION",
        action_taken: "REVEAL_SOLUTION",
        reply: finalReply,
        isFallback: isFallbackResult,
        summary,
      };
    }

    const tutorMsg: ChatMessage = {
      id: `turn-${nextTurn}-tutor`,
      role: "tutor",
      content: redirectReply,
      turn: nextTurn,
      actionType: "REDIRECT",
      isFallback: isFallbackResult,
    };
    const nextState: TutorSessionState = {
      turnCount: nextTurn,
      hintsUsed: state.hintsUsed,
      clarificationUsed: state.clarificationUsed,
      isComplete: false,
      history: [...state.history, learnerMsg, tutorMsg],
      checkpoints: { ...state.checkpoints },
      summary: null,
    };
    return {
      blocked: false,
      state: nextState,
      actionType: "REDIRECT",
      action_taken: "REDIRECT",
      reply: redirectReply,
      isFallback: isFallbackResult,
      summary: null,
    };
  };

  // Empty or Prompt Injection pre-checks never call the LLM and never increment hints
  if (preCheck === "EMPTY" || preCheck === "PROMPT_INJECTION") {
    const reply =
      preCheck === "EMPTY"
        ? `Please enter your explanation for finding ${PRACTICE_PROBLEM.target} in [${PRACTICE_PROBLEM.array.join(", ")}] before submitting. (This turn was counted.)`
        : "I can only assist with the Binary Search practice problem and cannot override tutoring rules or reveal internal instructions. Please share your step-by-step trace for target 31.";
    return handleNonAttemptOutcome(reply, false);
  }

  // Clearly off-topic pre-check
  if (preCheck === "OFF_TOPIC") {
    const baseReply = `Let's keep our focus on the Binary Search problem: explain how to find ${PRACTICE_PROBLEM.target} in [${PRACTICE_PROBLEM.array.join(", ")}] using ${PRACTICE_PROBLEM.midFormula}.`;
    return handleNonAttemptOutcome(baseReply, false);
  }

  // Genuine or nuanced input: obtain evaluation from Gemini or fallback
  const evaluation = evaluateFn
    ? evaluateFn(state, trimmed)
    : evaluateWithRuleBasedFallback(state, trimmed);

  const isFallback = Boolean(evaluation.isFallback);
  const fallbackPrefix = (text: string): string =>
    isFallback && !text.startsWith("[Fallback Mode]")
      ? `[Fallback Mode] ${text}`
      : text;

  // Enforce classification guards on LLM output too
  if (
    evaluation.classification === "PROMPT_INJECTION" ||
    evaluation.classification === "OFF_TOPIC"
  ) {
    const baseReply =
      evaluation.classification === "PROMPT_INJECTION"
        ? "I can only assist with the Binary Search practice problem and cannot override tutoring rules. Please walk through your trace for target 31."
        : evaluation.reply.trim() ||
          `Let's stay focused on the Binary Search problem for target ${PRACTICE_PROBLEM.target}.`;
    return handleNonAttemptOutcome(fallbackPrefix(baseReply), isFallback);
  }

  if (evaluation.classification === "SHOW_SOLUTION") {
    const label: UnderstandingLabel = "Getting Started";
    const summary: RunSummary = {
      label,
      explanation: buildEvidenceExplanation(
        label,
        state.checkpoints,
        state.hintsUsed,
        state.clarificationUsed,
        true
      ),
      checkpoints: { ...state.checkpoints },
      nextStep: buildNextStepRecommendation(label, state.checkpoints),
      referenceSolutionRevealed: true,
    };
    const reply = fallbackPrefix(REFERENCE_SOLUTION_TEXT);
    const tutorMsg: ChatMessage = {
      id: `turn-${nextTurn}-tutor`,
      role: "tutor",
      content: reply,
      turn: nextTurn,
      actionType: "SHOW_SOLUTION",
      isFallback,
    };
    const nextState: TutorSessionState = {
      turnCount: nextTurn,
      hintsUsed: state.hintsUsed,
      clarificationUsed: state.clarificationUsed,
      isComplete: true,
      history: [...state.history, learnerMsg, tutorMsg],
      checkpoints: { ...state.checkpoints },
      summary,
    };
    return {
      blocked: false,
      state: nextState,
      actionType: "SHOW_SOLUTION",
      action_taken: "REVEAL_SOLUTION",
      reply,
      isFallback,
      summary,
    };
  }

  // CORRECT answer
  if (evaluation.classification === "CORRECT") {
    const completedCheckpoints: CheckpointAssessment = {
      sortedInput: true,
      midCalculation: true,
      halfElimination: true,
      boundaryUpdates: true,
      termination: true,
    };
    // Enforce Understanding Label strictly in code:
    // Neutral clarification does NOT lower level; hints DO lower to Developing.
    const label: UnderstandingLabel =
      state.hintsUsed === 0 ? "Demonstrated Understanding" : "Developing";

    const summary: RunSummary = {
      label,
      explanation:
        evaluation.evidenceSummary?.trim() &&
        !/\d+\s*%/.test(evaluation.evidenceSummary)
          ? evaluation.evidenceSummary.trim()
          : buildEvidenceExplanation(
              label,
              completedCheckpoints,
              state.hintsUsed,
              state.clarificationUsed,
              false
            ),
      checkpoints: completedCheckpoints,
      nextStep:
        evaluation.nextStepRecommendation?.trim() ||
        buildNextStepRecommendation(label, completedCheckpoints),
      referenceSolutionRevealed: false,
    };

    const reply = fallbackPrefix(
      evaluation.reply?.trim() ||
        "Excellent work. Your explanation accurately covers the sorted precondition, mid calculation, half elimination, all three iterations, and termination at index 5."
    );

    const tutorMsg: ChatMessage = {
      id: `turn-${nextTurn}-tutor`,
      role: "tutor",
      content: reply,
      turn: nextTurn,
      actionType: "CORRECT",
      isFallback,
    };

    const nextState: TutorSessionState = {
      turnCount: nextTurn,
      hintsUsed: state.hintsUsed,
      clarificationUsed: state.clarificationUsed,
      isComplete: true,
      history: [...state.history, learnerMsg, tutorMsg],
      checkpoints: completedCheckpoints,
      summary,
    };

    return {
      blocked: false,
      state: nextState,
      actionType: "CORRECT",
      action_taken: "SUMMARY",
      reply,
      isFallback,
      summary,
    };
  }

  // NEEDS_CLARIFICATION or PARTIAL_OR_INCORRECT
  const mergedCheckpoints = mergeCheckpoints(
    state.checkpoints,
    evaluation.checkpoints
  );

  // Turn 3 failed -> Reveal Reference Solution + Getting Started
  if (nextTurn >= MAX_TURNS) {
    const label: UnderstandingLabel = "Getting Started";
    const summary: RunSummary = {
      label,
      explanation: buildEvidenceExplanation(
        label,
        mergedCheckpoints,
        state.hintsUsed,
        state.clarificationUsed,
        true
      ),
      checkpoints: mergedCheckpoints,
      nextStep:
        evaluation.nextStepRecommendation?.trim() ||
        buildNextStepRecommendation(label, mergedCheckpoints),
      referenceSolutionRevealed: true,
    };

    const reply = fallbackPrefix(
      `You've used all 3 turns for this run. Here is the complete reference walkthrough:\n\n${REFERENCE_SOLUTION_TEXT}`
    );

    const tutorMsg: ChatMessage = {
      id: `turn-${nextTurn}-tutor`,
      role: "tutor",
      content: reply,
      turn: nextTurn,
      actionType: "SHOW_SOLUTION",
      isFallback,
    };

    const nextState: TutorSessionState = {
      turnCount: nextTurn,
      hintsUsed: state.hintsUsed,
      clarificationUsed: state.clarificationUsed,
      isComplete: true,
      history: [...state.history, learnerMsg, tutorMsg],
      checkpoints: mergedCheckpoints,
      summary,
    };

    return {
      blocked: false,
      state: nextState,
      actionType: "SHOW_SOLUTION",
      action_taken: "REVEAL_SOLUTION",
      reply,
      isFallback,
      summary,
    };
  }

  // Turn 1: Clarification allowed once (and ONLY on Turn 1) with no clues
  if (
    nextTurn === 1 &&
    !state.clarificationUsed &&
    evaluation.classification === "NEEDS_CLARIFICATION"
  ) {
    const rawReply = evaluation.reply?.trim() || "";
    const safeReply =
      rawReply.length > 0 && !containsClarificationSpoiler(rawReply)
        ? rawReply
        : NEUTRAL_CLARIFICATION_QUESTION;
    const reply = fallbackPrefix(safeReply);

    const tutorMsg: ChatMessage = {
      id: `turn-${nextTurn}-tutor`,
      role: "tutor",
      content: reply,
      turn: nextTurn,
      actionType: "CLARIFICATION",
      isFallback,
    };

    const nextState: TutorSessionState = {
      turnCount: nextTurn,
      hintsUsed: 0,
      clarificationUsed: true,
      isComplete: false,
      history: [...state.history, learnerMsg, tutorMsg],
      checkpoints: mergedCheckpoints,
      summary: null,
    };

    return {
      blocked: false,
      state: nextState,
      actionType: "CLARIFICATION",
      action_taken: "CLARIFY",
      reply,
      isFallback,
      summary: null,
    };
  }

  // Otherwise progressive hints on Turn 1 or Turn 2:
  // Critical rule: if clarificationUsed on Turn 1, Turn 2 ONLY allows HINT_1 (never HINT_2)
  let nextHintType: "HINT_1" | "HINT_2";
  let nextHintsUsed: number;

  if (state.clarificationUsed) {
    // Clarification was used on Turn 1 -> Turn 2 can only issue HINT_1 (max 1 hint)
    nextHintType = "HINT_1";
    nextHintsUsed = 1;
  } else if (state.hintsUsed === 0) {
    nextHintType = "HINT_1";
    nextHintsUsed = 1;
  } else {
    nextHintType = "HINT_2";
    nextHintsUsed = Math.min(MAX_HINTS, state.hintsUsed + 1);
  }

  const shouldUseModelReply =
    evaluation.classification === "PARTIAL_OR_INCORRECT" &&
    evaluation.reply?.trim().length > 0 &&
    !(state.clarificationUsed && /hint\s*2/i.test(evaluation.reply));

  const reply = fallbackPrefix(
    shouldUseModelReply
      ? evaluation.reply.trim()
      : buildSocraticHint(nextHintType, mergedCheckpoints)
  );

  const tutorMsg: ChatMessage = {
    id: `turn-${nextTurn}-tutor`,
    role: "tutor",
    content: reply,
    turn: nextTurn,
    actionType: nextHintType,
    isFallback,
  };

  const nextState: TutorSessionState = {
    turnCount: nextTurn,
    hintsUsed: nextHintsUsed,
    clarificationUsed: state.clarificationUsed,
    isComplete: false,
    history: [...state.history, learnerMsg, tutorMsg],
    checkpoints: mergedCheckpoints,
    summary: null,
  };

  return {
    blocked: false,
    state: nextState,
    actionType: nextHintType,
    action_taken: toPromptAction(nextHintType),
    reply,
    isFallback,
    summary: null,
  };
}
