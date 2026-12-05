import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import {
  getLanguageInstruction,
  SYSTEM_PROMPT,
  TUTOR_RESPONSE_SCHEMA,
  wrapLearnerInput,
  type TutorLanguage,
} from "@/lib/prompts";
import {
  detectPreCheckIntent,
  evaluateWithRuleBasedFallback,
  getAllowedActions,
  MAX_HINTS,
  MAX_TURNS,
  sanitizeCheckpoints,
  sanitizeSessionState,
  stepSession,
  type LLMClassification,
  type ModelEvaluation,
  type TutorSessionState,
} from "@/lib/stateMachine";

export const PRIMARY_GEMINI_MODEL = "gemini-2.5-flash";
export const SECONDARY_GEMINI_MODEL = "gemini-2.0-flash";
const MAX_INPUT_CHARS = 4000;
const MODEL_TIMEOUT_MS = 6000;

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

function normalizeLanguage(raw: unknown): TutorLanguage {
  if (raw === "hi" || raw === "hinglish" || raw === "en") {
    return raw;
  }
  return "en";
}

function buildGeminiContents(
  state: TutorSessionState,
  learnerInput: string,
  language: TutorLanguage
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
    `- Preferred language: ${language}`,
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

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timerId = setTimeout(() => {
          reject(new Error(`${label} timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

async function callGeminiWithFallback(
  contents: string,
  language: TutorLanguage
): Promise<ModelEvaluation | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return null;
  }

  const ai = new GoogleGenAI({ apiKey });
  const models = [PRIMARY_GEMINI_MODEL, SECONDARY_GEMINI_MODEL];
  const systemInstruction = `${SYSTEM_PROMPT}\n${getLanguageInstruction(language)}`;

  for (const model of models) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: TUTOR_RESPONSE_SCHEMA,
            temperature: 0.1,
            maxOutputTokens: 450,
            ...(model.startsWith("gemini-2.5")
              ? { thinkingConfig: { thinkingBudget: 0 } }
              : {}),
          },
        }),
        MODEL_TIMEOUT_MS,
        `Model ${model}`
      );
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
  learnerInput: string,
  language: TutorLanguage
): Promise<ModelEvaluation> {
  const contents = buildGeminiContents(state, learnerInput, language);
  const geminiResult = await callGeminiWithFallback(contents, language);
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
      language?: unknown;
    };

    const rawMessage = typeof body.message === "string" ? body.message : "";
    const message = rawMessage.slice(0, MAX_INPUT_CHARS);
    const showSolution = Boolean(body.showSolution);
    const language = normalizeLanguage(body.language);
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
    const result =
      preCheck !== null
        ? stepSession(sessionState, message, undefined, { showSolution })
        : stepSession(
            sessionState,
            message,
            await (async () => {
              const evaluation = await evaluateWithGemini(
                sessionState,
                message,
                language
              );
              return () => evaluation;
            })(),
            { showSolution }
          );

    // Belt-and-suspenders guard: Turn 3 non-CORRECT run completion must always reveal solution
    if (result.state.isComplete && result.actionType !== "CORRECT") {
      result.actionType = "SHOW_SOLUTION";
      result.action_taken = "REVEAL_SOLUTION";
    }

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
