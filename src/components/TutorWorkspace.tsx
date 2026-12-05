"use client";

import React, { useEffect, useRef, useState } from "react";
import { Alert, Button, Input } from "antd";
import {
  CheckCircleOutlined,
  EyeOutlined,
  MinusCircleOutlined,
  ReloadOutlined,
  SendOutlined,
} from "@ant-design/icons";
import { EVALUATION_CHECKPOINTS } from "@/lib/conceptCard";
import {
  MAX_HINTS,
  MAX_TURNS,
  type TutorActionType,
  type TutorSessionState,
  type UnderstandingLabel,
} from "@/lib/stateMachine";

interface TutorWorkspaceProps {
  sessionState: TutorSessionState;
  isLoading: boolean;
  errorMessage: string | null;
  onSubmitTurn: (message: string) => Promise<void>;
  onShowSolution: () => Promise<void>;
  onResetRun: () => void;
}

const ACTION_BADGE_MAP: Record<
  TutorActionType,
  { label: string; color: string; bg: string; border: string }
> = {
  CORRECT: {
    label: "Verified",
    color: "#065F46",
    bg: "#ECFDF5",
    border: "#A7F3D0",
  },
  CLARIFICATION: {
    label: "Clarification",
    color: "#374151",
    bg: "#F3F4F6",
    border: "#D1D5DB",
  },
  HINT_1: {
    label: "Hint 1",
    color: "#92400E",
    bg: "#FFFBEB",
    border: "#FDE68A",
  },
  HINT_2: {
    label: "Hint 2",
    color: "#92400E",
    bg: "#FFFBEB",
    border: "#FDE68A",
  },
  REDIRECT: {
    label: "Redirect",
    color: "#374151",
    bg: "#F3F4F6",
    border: "#D1D5DB",
  },
  SHOW_SOLUTION: {
    label: "Reference Solution",
    color: "#374151",
    bg: "#F3F4F6",
    border: "#D1D5DB",
  },
};

const SUMMARY_BADGE_MAP: Record<
  UnderstandingLabel,
  { color: string; bg: string; border: string }
> = {
  "Demonstrated Understanding": {
    color: "#065F46",
    bg: "#ECFDF5",
    border: "#A7F3D0",
  },
  Developing: {
    color: "#92400E",
    bg: "#FFFBEB",
    border: "#FDE68A",
  },
  "Getting Started": {
    color: "#374151",
    bg: "#F3F4F6",
    border: "#D1D5DB",
  },
};

export default function TutorWorkspace({
  sessionState,
  isLoading,
  errorMessage,
  onSubmitTurn,
  onShowSolution,
  onResetRun,
}: TutorWorkspaceProps) {
  const [draft, setDraft] = useState("");
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [sessionState.history.length, sessionState.isComplete]);

  useEffect(() => {
    if (sessionState.turnCount === 0 && sessionState.history.length === 0) {
      setDraft("");
    }
  }, [sessionState.turnCount, sessionState.history.length]);

  const handleSend = async () => {
    if (sessionState.isComplete || isLoading) return;
    const text = draft;
    setDraft("");
    await onSubmitTurn(text);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const anyFallbackUsed = sessionState.history.some((m) => m.isFallback);

  return (
    <section
      aria-label="Socratic Tutoring Workspace"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {/* Telemetry Bar */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E5E7EB",
          borderRadius: 8,
          padding: "12px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div
          className="mono"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 10,
            fontSize: 12.5,
          }}
        >
          <span
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              background: "#F3F4F6",
              border: "1px solid #E5E7EB",
              color: "#111827",
              fontWeight: 600,
            }}
          >
            Turn {sessionState.turnCount}/{MAX_TURNS}
          </span>
          <span
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              background:
                sessionState.hintsUsed > 0 ? "#FFFBEB" : "#F3F4F6",
              border: `1px solid ${
                sessionState.hintsUsed > 0 ? "#FDE68A" : "#E5E7EB"
              }`,
              color: sessionState.hintsUsed > 0 ? "#92400E" : "#374151",
              fontWeight: 600,
            }}
          >
            Hints Used: {sessionState.hintsUsed}/{MAX_HINTS}
          </span>
          <span
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              background: "#F3F4F6",
              border: "1px solid #E5E7EB",
              color: "#374151",
              fontWeight: 500,
            }}
          >
            Clarification:{" "}
            {sessionState.clarificationUsed ? "Used" : "Available"}
          </span>
          {anyFallbackUsed && (
            <span
              style={{
                padding: "4px 10px",
                borderRadius: 6,
                background: "#FFFBEB",
                border: "1px solid #FDE68A",
                color: "#92400E",
                fontWeight: 600,
              }}
            >
              Fallback Mode
            </span>
          )}
        </div>

        <Button
          size="small"
          icon={<ReloadOutlined />}
          onClick={onResetRun}
          disabled={isLoading}
        >
          Start New Run
        </Button>
      </div>

      {errorMessage && (
        <Alert
          type="error"
          showIcon
          message={errorMessage}
          style={{ borderRadius: 8 }}
        />
      )}

      {/* Chat Transcript Card */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E5E7EB",
          borderRadius: 8,
          display: "flex",
          flexDirection: "column",
          minHeight: 420,
        }}
      >
        <div
          style={{
            padding: "12px 16px",
            borderBottom: "1px solid #E5E7EB",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "#111827",
            }}
          >
            Tutoring Transcript
          </span>
          <span style={{ fontSize: 12, color: "#4B5563" }}>
            {sessionState.isComplete
              ? "Run Complete"
              : "Up to 3 learner turns per run"}
          </span>
        </div>

        <div
          style={{
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 14,
            flex: 1,
            maxHeight: 460,
            overflowY: "auto",
          }}
        >
          {sessionState.history.length === 0 ? (
            <div
              style={{
                padding: "24px 16px",
                border: "1px dashed #D1D5DB",
                borderRadius: 6,
                background: "#FAFAFA",
                color: "#4B5563",
                fontSize: 13.5,
                lineHeight: 1.6,
              }}
            >
              <strong style={{ color: "#111827", display: "block", marginBottom: 4 }}>
                Ready when you are.
              </strong>
              Write your explanation for how Binary Search locates{" "}
              <code className="mono">31</code> in the sorted array on the left.
              Cover why the array must be sorted, the{" "}
              <code className="mono">mid</code> formula, half elimination, each
              iteration&apos;s boundary updates, and termination.
            </div>
          ) : (
            sessionState.history.map((msg) => {
              const isLearner = msg.role === "learner";
              const badge = msg.actionType
                ? ACTION_BADGE_MAP[msg.actionType]
                : null;

              return (
                <div
                  key={msg.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: isLearner ? "flex-end" : "flex-start",
                  }}
                >
                  <div
                    style={{
                      maxWidth: "88%",
                      width: isLearner ? "auto" : "100%",
                      background: isLearner ? "#F3F4F6" : "#FFFFFF",
                      border: `1px solid ${isLearner ? "#D1D5DB" : "#E5E7EB"}`,
                      borderLeft: isLearner
                        ? "1px solid #D1D5DB"
                        : "3px solid #1E3A8A",
                      borderRadius: 8,
                      padding: "10px 14px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        marginBottom: 6,
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        className="mono"
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: isLearner ? "#374151" : "#1E3A8A",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        {isLearner
                          ? `Learner · Turn ${msg.turn ?? ""}`
                          : "Socratic Tutor"}
                      </span>

                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {badge && (
                          <span
                            className="mono"
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              padding: "1px 7px",
                              borderRadius: 4,
                              color: badge.color,
                              background: badge.bg,
                              border: `1px solid ${badge.border}`,
                            }}
                          >
                            {badge.label}
                          </span>
                        )}
                        {msg.isFallback && (
                          <span
                            className="mono"
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              padding: "1px 7px",
                              borderRadius: 4,
                              color: "#92400E",
                              background: "#FFFBEB",
                              border: "1px solid #FDE68A",
                            }}
                          >
                            Rule-Based Fallback
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        fontSize: 13.5,
                        lineHeight: 1.6,
                        color: "#111827",
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {msg.content}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={transcriptEndRef} />
        </div>

        {/* Input Form */}
        <div
          style={{
            padding: 16,
            borderTop: "1px solid #E5E7EB",
            background: "#FAFAFA",
            borderBottomLeftRadius: 8,
            borderBottomRightRadius: 8,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <Input.TextArea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sessionState.isComplete || isLoading}
            autoSize={{ minRows: 3, maxRows: 6 }}
            placeholder={
              sessionState.isComplete
                ? "This run has ended. Click 'Start New Run' to begin another attempt."
                : "Explain the sorted precondition, mid calculation, boundary updates across iterations, and termination..."
            }
            aria-label="Learner explanation input"
          />

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <span style={{ fontSize: 12, color: "#4B5563" }}>
              Press <code className="mono">Enter</code> to submit,{" "}
              <code className="mono">Shift+Enter</code> for a new line.
            </span>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button
                icon={<EyeOutlined />}
                onClick={() => void onShowSolution()}
                disabled={sessionState.isComplete || isLoading}
              >
                Show Solution
              </Button>
              <Button
                type="primary"
                icon={<SendOutlined />}
                loading={isLoading}
                disabled={sessionState.isComplete}
                onClick={() => void handleSend()}
              >
                Submit Turn
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Understanding Summary Card (Displayed at Run End) */}
      {sessionState.isComplete && sessionState.summary && (
        <div
          aria-label="Understanding Summary Card"
          style={{
            background: "#FFFFFF",
            border: "1px solid #E5E7EB",
            borderRadius: 8,
            padding: 20,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              borderBottom: "1px solid #E5E7EB",
              paddingBottom: 12,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  color: "#4B5563",
                  marginBottom: 4,
                }}
              >
                Run Evaluation
              </div>
              <h3
                style={{
                  margin: 0,
                  fontSize: 17,
                  fontWeight: 600,
                  color: "#111827",
                }}
              >
                Understanding Summary
              </h3>
            </div>

            <span
              style={{
                padding: "5px 12px",
                borderRadius: 6,
                fontSize: 13,
                fontWeight: 600,
                color: SUMMARY_BADGE_MAP[sessionState.summary.label].color,
                background: SUMMARY_BADGE_MAP[sessionState.summary.label].bg,
                border: `1px solid ${
                  SUMMARY_BADGE_MAP[sessionState.summary.label].border
                }`,
              }}
            >
              {sessionState.summary.label}
            </span>
          </div>

          <p
            style={{
              margin: 0,
              fontSize: 13.5,
              lineHeight: 1.55,
              color: "#374151",
            }}
          >
            {sessionState.summary.explanation}
          </p>

          {/* 5-Checkpoint Rubric */}
          <div>
            <h4
              style={{
                margin: "0 0 8px 0",
                fontSize: 13,
                fontWeight: 600,
                color: "#111827",
              }}
            >
              5-Checkpoint Evidence Rubric
            </h4>
            <div
              style={{
                border: "1px solid #E5E7EB",
                borderRadius: 6,
                overflow: "hidden",
              }}
            >
              {EVALUATION_CHECKPOINTS.map((cp, idx) => {
                const demonstrated = sessionState.summary!.checkpoints[cp.key];
                return (
                  <div
                    key={cp.key}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      padding: "9px 12px",
                      borderTop: idx === 0 ? "none" : "1px solid #E5E7EB",
                      background: demonstrated ? "#FFFFFF" : "#FAFAFA",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#111827",
                        }}
                      >
                        {cp.label}
                      </div>
                      <div style={{ fontSize: 12, color: "#4B5563" }}>
                        {cp.description}
                      </div>
                    </div>

                    <span
                      className="mono"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        fontSize: 11.5,
                        fontWeight: 600,
                        padding: "3px 8px",
                        borderRadius: 4,
                        whiteSpace: "nowrap",
                        color: demonstrated ? "#065F46" : "#374151",
                        background: demonstrated ? "#ECFDF5" : "#F3F4F6",
                        border: `1px solid ${
                          demonstrated ? "#A7F3D0" : "#E5E7EB"
                        }`,
                      }}
                    >
                      {demonstrated ? (
                        <>
                          <CheckCircleOutlined />
                          Demonstrated
                        </>
                      ) : (
                        <>
                          <MinusCircleOutlined />
                          Not Demonstrated
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Next Step Recommendation */}
          <div
            style={{
              background: "#F9FAFB",
              border: "1px solid #E5E7EB",
              borderRadius: 6,
              padding: "10px 12px",
            }}
          >
            <div
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                color: "#1E3A8A",
                marginBottom: 4,
              }}
            >
              Recommended Next Step
            </div>
            <div
              style={{
                fontSize: 13,
                color: "#111827",
                lineHeight: 1.5,
              }}
            >
              {sessionState.summary.nextStep}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button
              type="primary"
              icon={<ReloadOutlined />}
              onClick={onResetRun}
            >
              Start New Run
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
