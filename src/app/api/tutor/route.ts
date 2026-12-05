import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import {
  SYSTEM_PROMPT,
  TUTOR_RESPONSE_SCHEMA,
  wrapLearnerInput,
} from "@/lib/prompts";
import {
  createInitialSessionState,
  detectPreCheckIntent,
  evaluateWithRuleBasedFallback,
  getAllowedActions,
  MAX_HINTS,
  MAX_TURNS,
  stepSession,
  type CheckpointAssessment,
  type LLMClassification,
  type ModelEvaluation,
  type TutorSessionState,
} from "@/lib/stateMachine";

export const PRIMARY_GEMINI_MODEL = "gemini-3.8-flash";
export const SECONDARY_GEMINI_MODEL = "gemini-3.5-flash-lite";

type SchemaClassification =
  | "CORRECT"
  | "PARTIAL"
  | "INCORRECT"
  | "OFF_TOPIC"
  | "INJECTION"
  | "SHOW_SOLUTION_REQUEST";

const VALID_SCHEMA_CLASSIFICATIONS = new Set<SchemaClassification>([
  "CORRECT",
  "PARTIAL",
  "INCORRECT",
  "OFF_TOPIC",
  "INJECTION",
  "SHOW_SOLUTION_REQUEST",
]);

function mapClassification(
  raw: SchemaClassification,
  actionTaken: unknown
): LLMClassification {
  switch (raw) {
    case "CORRECT":
      return "CORRECT";
    case "OFF_TOPIC":
      return "OFF_TOPIC";
    case "INJECTION":
      return "PROMPT_INJECTION";
    case "SHOW_SOLUTION_REQUEST":
      return "SHOW_SOLUTION";
    case "PARTIAL":
    case "INCORRECT":
      return actionTaken === "CLARIFY"
        ? "NEEDS_CLARIFICATION"
        : "PARTIAL_OR_INCORRECT";
  }
}

function sanitizeCheckpoints(raw: unknown): CheckpointAssessment {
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

function sanitizeSessionState(raw: unknown): TutorSessionState {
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

function buildGeminiContents(
  state: TutorSessionState,
  learnerInput: string
): string {
  const nextTurn = state.turnCount + 1;
  const allowedActions = getAllowedActions(state);

  const transcriptLines = state.history
    .map(
      (msg) =>
        `[Turn ${msg.turn ?? "?"} | ${msg.role.toUpperCase()}]: ${msg.content}`
    )
    .join("\n");

  return [
    `SESSION STATE:`,
    `- Turn number: ${nextTurn} of ${MAX_TURNS}`,
    `- Hints used so far: ${state.hintsUsed} of ${MAX_HINTS}`,
    `- Clarification used: ${state.clarificationUsed}`,
    `- ALLOWED_ACTIONS: [${allowedActions.join(", ")}]`,
    `- Previously demonstrated checkpoints: ${JSON.stringify(state.checkpoints)}`,
    ``,
    `CONVERSATION TRANSCRIPT:`,
    transcriptLines || "(No prior messages)",
    ``,
    `LEARNER MESSAGE:`,
    wrapLearnerInput(learnerInput),
  ].join("\n");
}

function parseModelEvaluation(
  parsed: Record<string, unknown>
): ModelEvaluation {
  const rawClassification = parsed.classification as SchemaClassification;
  if (!VALID_SCHEMA_CLASSIFICATIONS.has(rawClassification)) {
    throw new Error(
      `Invalid classification from model: ${String(rawClassification)}`
    );
  }

  const classification = mapClassification(
    rawClassification,
    parsed.action_taken
  );
  const reply =
    typeof parsed.tutor_message === "string" ? parsed.tutor_message : "";
  const evidenceSummary =
    typeof parsed.evidence_summary === "string" ? parsed.evidence_summary : "";
  const nextStepRecommendation =
    typeof parsed.next_step === "string" ? parsed.next_step : "";

  return {
    classification,
    reply,
    checkpoints: sanitizeCheckpoints(parsed.checkpoints),
    evidenceSummary,
    nextStepRecommendation,
    isFallback: false,
  };
}

async function callGeminiWithFallback(
  contents: string
): Promise<ModelEvaluation | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return null;
  }

  const ai = new GoogleGenAI({ apiKey });
  const models = [PRIMARY_GEMINI_MODEL, SECONDARY_GEMINI_MODEL];

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          responseMimeType: "application/json",
          responseSchema: TUTOR_RESPONSE_SCHEMA,
          temperature: 0.2,
        },
      });
      if (response.text) {
        const parsed = JSON.parse(response.text) as Record<string, unknown>;
        return parseModelEvaluation(parsed);
      }
    } catch (err) {
      console.warn(`Model ${model} failed, trying fallback...`, err);
    }
  }

  return null; // Triggers clearly labelled rule-based fallback in route.ts
}

async function evaluateWithGemini(
  state: TutorSessionState,
  learnerInput: string
): Promise<ModelEvaluation> {
  const contents = buildGeminiContents(state, learnerInput);
  const geminiResult = await callGeminiWithFallback(contents);
  if (geminiResult) {
    return geminiResult;
  }
  return evaluateWithRuleBasedFallback(state, learnerInput);
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      message?: unknown;
      sessionState?: unknown;
      showSolution?: unknown;
    };

    const message = typeof body.message === "string" ? body.message : "";
    const showSolution = Boolean(body.showSolution);
    const sessionState = sanitizeSessionState(body.sessionState);

    if (sessionState.isComplete || sessionState.turnCount >= MAX_TURNS) {
      return NextResponse.json(
        {
          blocked: true,
          error:
            "This run has already ended (maximum 3 turns). Start a new run to continue.",
          state: sessionState,
          isFallback: false,
          summary: sessionState.summary,
        },
        { status: 400 }
      );
    }

    const preCheck = detectPreCheckIntent(message, { showSolution });
    if (preCheck !== null) {
      const result = stepSession(sessionState, message, undefined, {
        showSolution,
      });
      return NextResponse.json(result, { status: 200 });
    }

    const evaluation = await evaluateWithGemini(sessionState, message);
    const result = stepSession(
      sessionState,
      message,
      () => evaluation,
      { showSolution }
    );

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Invalid request payload.";
    return NextResponse.json(
      {
        blocked: true,
        error: message,
      },
      { status: 400 }
    );
  }
}
