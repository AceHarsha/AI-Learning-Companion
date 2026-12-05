"use client";

import React, { useEffect, useRef, useState } from "react";
import { Alert, Button, Input, message, Tooltip } from "antd";
import {
  AudioMutedOutlined,
  AudioOutlined,
  CheckCircleOutlined,
  EyeOutlined,
  MinusCircleOutlined,
  ReloadOutlined,
  SendOutlined,
  SoundOutlined,
  StopOutlined,
} from "@ant-design/icons";
import { useVoiceTutor } from "@/hooks/useVoiceTutor";
import { EVALUATION_CHECKPOINTS } from "@/lib/conceptCard";
import type { TutorLanguage } from "@/lib/prompts";
import {
  MAX_HINTS,
  MAX_TURNS,
  type TutorActionType,
  type TutorSessionState,
  type UnderstandingLabel,
} from "@/lib/stateMachine";

interface TutorWorkspaceProps {
  sessionState: TutorSessionState;
  language: TutorLanguage;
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
    color: "#0F172A",
    bg: "#FCE59A",
    border: "#FFD758",
  },
  CLARIFICATION: {
    label: "Clarification",
    color: "#0F172A",
    bg: "#EFF9FC",
    border: "#2BBBD7",
  },
  HINT_1: {
    label: "Hint 1",
    color: "#0F172A",
    bg: "#FCE59A",
    border: "#FFD758",
  },
  HINT_2: {
    label: "Hint 2",
    color: "#0F172A",
    bg: "#FFD758",
    border: "#EAB308",
  },
  REDIRECT: {
    label: "Redirect",
    color: "#334155",
    bg: "#F1F5F9",
    border: "#CBD5E1",
  },
  SHOW_SOLUTION: {
    label: "Solution Revealed",
    color: "#0F172A",
    bg: "#EFF9FC",
    border: "#218DAE",
  },
};

const SUMMARY_BADGE_MAP: Record<
  UnderstandingLabel,
  { color: string; bg: string; border: string }
> = {
  "Demonstrated Understanding": {
    color: "#0F172A",
    bg: "#FFD758",
    border: "#EAB308",
  },
  Developing: {
    color: "#0F172A",
    bg: "#FCE59A",
    border: "#FFD758",
  },
  "Getting Started": {
    color: "#0F172A",
    bg: "#EFF9FC",
    border: "#2BBBD7",
  },
};

export default function TutorWorkspace({
  sessionState,
  language,
  isLoading,
  errorMessage,
  onSubmitTurn,
  onShowSolution,
  onResetRun,
}: TutorWorkspaceProps) {
  const [draft, setDraft] = useState("");
  const [messageApi, messageContextHolder] = message.useMessage();

  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const summaryCardRef = useRef<HTMLDivElement | null>(null);
  const lastSpokenIdRef = useRef<string | null>(null);

  const {
    ttsSupported,
    sttSupported,
    autoSpeak,
    isListening,
    micError,
    speakingMessageId,
    speak,
    stopSpeech,
    toggleAutoSpeak,
    toggleListening,
    stopListening,
  } = useVoiceTutor({
    language,
    messageApi,
    onTranscriptChange: setDraft,
  });

  // Scroll cleanly into view on new messages or run completion
  useEffect(() => {
    if (sessionState.isComplete && sessionState.summary) {
      summaryCardRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    } else {
      transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [sessionState.history.length, sessionState.isComplete, sessionState.summary]);

  // Clear draft and speech state on run reset
  useEffect(() => {
    if (sessionState.turnCount === 0 && sessionState.history.length === 0) {
      setDraft("");
      lastSpokenIdRef.current = null;
      stopSpeech();
      stopListening();
    }
  }, [sessionState.turnCount, sessionState.history.length, stopSpeech, stopListening]);

  // Auto-speak latest tutor message when Tutor Voice: ON
  useEffect(() => {
    if (!autoSpeak || !ttsSupported) return;
    const latestTutor = [...sessionState.history]
      .reverse()
      .find((m) => m.role === "tutor");
    if (latestTutor && latestTutor.id !== lastSpokenIdRef.current) {
      lastSpokenIdRef.current = latestTutor.id;
      speak(latestTutor.content, latestTutor.id);
    }
  }, [autoSpeak, ttsSupported, sessionState.history, speak]);

  const handleSend = async () => {
    if (sessionState.isComplete || isLoading) return;
    stopSpeech();
    stopListening();
    const text = draft;
    setDraft("");
    await onSubmitTurn(text);
  };

  const handleShowSolutionClick = async () => {
    stopSpeech();
    stopListening();
    await onShowSolution();
  };

  const handleResetClick = () => {
    stopSpeech();
    stopListening();
    onResetRun();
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
      {messageContextHolder}

      {/* Telemetry Bar */}
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E2E8F0",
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
          role="status"
          aria-label="Run telemetry"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
            fontSize: 12.5,
          }}
        >
          <span
            aria-label={`Turn ${sessionState.turnCount} of ${MAX_TURNS}`}
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              background: "#EFF9FC",
              border: "1px solid #2BBBD7",
              color: "#0F172A",
              fontWeight: 600,
            }}
          >
            Turn {sessionState.turnCount}/{MAX_TURNS}
          </span>
          <span
            aria-label={`Hints used ${sessionState.hintsUsed} of ${MAX_HINTS}`}
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              background:
                sessionState.hintsUsed > 0 ? "#FCE59A" : "#F8FAFC",
              border: `1px solid ${
                sessionState.hintsUsed > 0 ? "#FFD758" : "#E2E8F0"
              }`,
              color: "#0F172A",
              fontWeight: 600,
            }}
          >
            Hints Used: {sessionState.hintsUsed}/{MAX_HINTS}
          </span>
          <span
            aria-label={`Clarification ${sessionState.clarificationUsed ? "Used" : "Available"}`}
            style={{
              padding: "4px 10px",
              borderRadius: 6,
              background: "#F8FAFC",
              border: "1px solid #E2E8F0",
              color: "#334155",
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
                background: "#FCE59A",
                border: "1px solid #FFD758",
                color: "#0F172A",
                fontWeight: 600,
              }}
            >
              Fallback Mode
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {ttsSupported && (
            <Button
              size="small"
              icon={autoSpeak ? <SoundOutlined /> : <AudioMutedOutlined />}
              type={autoSpeak ? "primary" : "default"}
              onClick={toggleAutoSpeak}
              aria-pressed={autoSpeak}
              aria-label={
                autoSpeak
                  ? "Mute automatic tutor voice"
                  : "Enable automatic tutor voice"
              }
            >
              {autoSpeak ? "Tutor Voice: ON" : "Tutor Voice: OFF"}
            </Button>
          )}
          <Button
            size="small"
            icon={<ReloadOutlined />}
            onClick={handleResetClick}
            disabled={isLoading}
          >
            Start New Run
          </Button>
        </div>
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
          border: "1px solid #E2E8F0",
          borderRadius: 8,
          display: "flex",
          flexDirection: "column",
          minHeight: 420,
        }}
      >
        <div
          style={{
            padding: "12px 16px",
            borderBottom: "1px solid #E2E8F0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "#0F172A",
            }}
          >
            Tutoring Transcript
          </span>
          <span style={{ fontSize: 12, color: "#334155" }}>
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
                border: "1px dashed #2BBBD7",
                borderRadius: 6,
                background: "#F8FAFC",
                color: "#334155",
                fontSize: 13.5,
                lineHeight: 1.6,
              }}
            >
              <strong
                style={{ color: "#0F172A", display: "block", marginBottom: 4 }}
              >
                Ready when you are.
              </strong>
              Write or speak your explanation for how Binary Search locates{" "}
              <code className="mono">31</code> in the sorted array on the left.
              Cover initial bounds, each <code className="mono">mid</code>{" "}
              iteration, boundary updates, final index, and middle element
              count.
            </div>
          ) : (
            sessionState.history.map((msg) => {
              const isLearner = msg.role === "learner";
              const badge = msg.actionType
                ? ACTION_BADGE_MAP[msg.actionType]
                : null;
              const isSpeakingThis = speakingMessageId === msg.id;

              return (
                <div
                  key={msg.id}
                  className="animate-message-enter"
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
                      background: isLearner ? "#F8FAFC" : "#FFFFFF",
                      border: `1px solid ${isLearner ? "#CBD5E1" : "#E2E8F0"}`,
                      borderLeft: isLearner
                        ? "1px solid #CBD5E1"
                        : "3px solid #218DAE",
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
                          color: isLearner ? "#334155" : "#218DAE",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        {isLearner
                          ? `Learner · Turn ${msg.turn ?? ""}`
                          : "Socratic Tutor"}
                      </span>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          flexWrap: "wrap",
                        }}
                      >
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
                              color: "#0F172A",
                              background: "#FCE59A",
                              border: "1px solid #FFD758",
                            }}
                          >
                            Rule-Based Fallback
                          </span>
                        )}
                        {!isLearner && ttsSupported && (
                          <Tooltip
                            title={
                              isSpeakingThis ? "Stop reading" : "Read aloud"
                            }
                          >
                            <Button
                              size="small"
                              type="text"
                              icon={
                                isSpeakingThis ? (
                                  <StopOutlined style={{ color: "#218DAE" }} />
                                ) : (
                                  <SoundOutlined style={{ color: "#334155" }} />
                                )
                              }
                              onClick={() => {
                                if (isSpeakingThis) {
                                  stopSpeech();
                                } else {
                                  speak(msg.content, msg.id);
                                }
                              }}
                              aria-label={
                                isSpeakingThis
                                  ? "Stop reading tutor message"
                                  : "Read tutor message aloud"
                              }
                            />
                          </Tooltip>
                        )}
                      </div>
                    </div>

                    <div
                      style={{
                        fontSize: 13.5,
                        lineHeight: 1.6,
                        color: "#0F172A",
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
            borderTop: "1px solid #E2E8F0",
            background: "#F8FAFC",
            borderBottomLeftRadius: 8,
            borderBottomRightRadius: 8,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <div style={{ position: "relative" }}>
            <Input.TextArea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sessionState.isComplete || isLoading}
              autoSize={{ minRows: 3, maxRows: 6 }}
              placeholder={
                sessionState.isComplete
                  ? "This run has ended. Click 'Start New Run' to begin another attempt."
                  : isListening
                    ? "Listening... speak your Binary Search explanation."
                    : "Explain initial low/high, each mid iteration, boundary updates, final index, and middle elements inspected..."
              }
              aria-label="Learner explanation input"
              style={{
                paddingRight: 48,
                borderColor: isListening ? "#2BBBD7" : undefined,
              }}
            />

            <Tooltip
              title={
                !sttSupported
                  ? "Voice input not supported in this browser"
                  : isListening
                    ? "Stop microphone dictation"
                    : "Start microphone dictation"
              }
            >
              <Button
                shape="circle"
                size="middle"
                type={isListening ? "primary" : "default"}
                className={isListening ? "mic-recording-active" : undefined}
                icon={isListening ? <StopOutlined /> : <AudioOutlined />}
                disabled={sessionState.isComplete || isLoading}
                onClick={() => toggleListening(draft)}
                aria-pressed={isListening}
                aria-label={
                  isListening ? "Stop microphone" : "Start microphone"
                }
                style={{
                  position: "absolute",
                  right: 10,
                  bottom: 10,
                  borderColor: isListening ? "#218DAE" : "#2BBBD7",
                  background: isListening ? "#218DAE" : "#EFF9FC",
                  color: isListening ? "#FFFFFF" : "#166D89",
                  transition: "all 250ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              />
            </Tooltip>
          </div>

          {micError && (
            <div
              role="alert"
              style={{
                fontSize: 12,
                color: "#991B1B",
                background: "#FEF2F2",
                border: "1px solid #FECACA",
                borderRadius: 6,
                padding: "5px 10px",
              }}
            >
              {micError}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: 10 }}
              aria-live="polite"
            >
              {isListening ? (
                <span
                  className="mono"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#0F172A",
                    background: "#EFF9FC",
                    border: "1px solid #2BBBD7",
                    borderRadius: 6,
                    padding: "3px 10px",
                  }}
                >
                  <span className="voice-wave" aria-hidden="true">
                    <span className="voice-wave-bar" />
                    <span className="voice-wave-bar" />
                    <span className="voice-wave-bar" />
                    <span className="voice-wave-bar" />
                  </span>
                  Recording... ({language === "hi" ? "hi-IN" : "en-IN"})
                </span>
              ) : (
                <span style={{ fontSize: 12, color: "#334155" }}>
                  Press <code className="mono">Enter</code> to submit,{" "}
                  <code className="mono">Shift+Enter</code> for a new line.
                </span>
              )}
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Button
                icon={<EyeOutlined />}
                onClick={() => void handleShowSolutionClick()}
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
          ref={summaryCardRef}
          className="animate-panel-enter"
          aria-label="Understanding Summary Card"
          style={{
            background: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderTop: "3px solid #218DAE",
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
              borderBottom: "1px solid #E2E8F0",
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
                  color: "#218DAE",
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
                  color: "#0F172A",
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
              color: "#334155",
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
                color: "#0F172A",
              }}
            >
              5-Checkpoint Evidence Rubric
            </h4>
            <div
              style={{
                border: "1px solid #E2E8F0",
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
                      borderTop: idx === 0 ? "none" : "1px solid #E2E8F0",
                      background: demonstrated ? "#FFFFFF" : "#F8FAFC",
                      transition:
                        "background-color 420ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: "#0F172A",
                        }}
                      >
                        {cp.label}
                      </div>
                      <div style={{ fontSize: 12, color: "#334155" }}>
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
                        color: "#0F172A",
                        background: demonstrated ? "#FCE59A" : "#F1F5F9",
                        border: `1px solid ${
                          demonstrated ? "#FFD758" : "#E2E8F0"
                        }`,
                      }}
                    >
                      {demonstrated ? (
                        <>
                          <CheckCircleOutlined style={{ color: "#218DAE" }} />
                          Demonstrated
                        </>
                      ) : (
                        <>
                          <MinusCircleOutlined style={{ color: "#64748B" }} />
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
              background: "#EFF9FC",
              border: "1px solid #2BBBD7",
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
                color: "#218DAE",
                marginBottom: 4,
              }}
            >
              Recommended Next Step
            </div>
            <div
              style={{
                fontSize: 13,
                color: "#0F172A",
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
              onClick={handleResetClick}
            >
              Start New Run
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
