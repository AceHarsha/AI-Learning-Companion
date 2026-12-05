"use client";

import "@ant-design/v5-patch-for-react-19";
import React, { useState } from "react";
import { ConfigProvider, Segmented } from "antd";
import ProblemPanel from "@/components/ProblemPanel";
import TutorWorkspace from "@/components/TutorWorkspace";
import type { TutorLanguage } from "@/lib/prompts";
import {
  createInitialSessionState,
  type TutorSessionState,
  type TurnResult,
} from "@/lib/stateMachine";

export default function HomePage() {
  const [sessionState, setSessionState] = useState<TutorSessionState>(() =>
    createInitialSessionState()
  );
  const [runKey, setRunKey] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [language, setLanguage] = useState<TutorLanguage>("en");

  const sendTurnRequest = async (
    message: string,
    showSolution = false
  ): Promise<void> => {
    if (sessionState.isComplete || isLoading) return;
    setIsLoading(true);
    setErrorMessage(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 14000);

    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message,
          sessionState,
          showSolution,
          language,
        }),
      });

      const data = (await response.json()) as TurnResult;
      if (!response.ok || data.blocked) {
        setErrorMessage(
          data.error || "Unable to process this turn. Start a new run."
        );
        if (data.state) {
          setSessionState(data.state);
        }
        return;
      }

      setSessionState(data.state);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setErrorMessage(
          "Tutor request timed out after 14 seconds. Please try submitting again."
        );
      } else {
        setErrorMessage(
          "Network error while contacting the tutoring service. Please try again."
        );
      }
    } finally {
      clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleResetRun = () => {
    setSessionState(createInitialSessionState());
    setRunKey((prev) => prev + 1);
    setErrorMessage(null);
  };

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: "#218DAE",
          colorPrimaryHover: "#2BBBD7",
          colorInfo: "#218DAE",
          colorBgLayout: "#F8FAFC",
          colorBgContainer: "#FFFFFF",
          colorBorder: "#E2E8F0",
          colorText: "#0F172A",
          colorTextSecondary: "#334155",
          borderRadius: 6,
          fontFamily:
            "var(--font-inter), -apple-system, BlinkMacSystemFont, sans-serif",
          fontFamilyCode:
            "var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, monospace",
        },
      }}
    >
      <main className="split-shell">
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            paddingBottom: 16,
            marginBottom: 20,
            borderBottom: "2px solid #218DAE",
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 20,
                fontWeight: 600,
                color: "#0F172A",
                letterSpacing: "-0.01em",
              }}
            >
              Socratic Search — AI Learning Companion
            </h1>
            <p
              style={{
                margin: "4px 0 0 0",
                fontSize: 13,
                color: "#334155",
              }}
            >
              Guided algorithm reasoning workspace for Binary Search
            </p>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <Segmented
              size="small"
              value={language}
              onChange={(val) => setLanguage(val as TutorLanguage)}
              aria-label="Tutor response language"
              options={[
                { label: "English", value: "en" },
                { label: "Hindi (हिन्दी)", value: "hi" },
                { label: "Hinglish", value: "hinglish" },
              ]}
            />
            <span
              className="mono"
              style={{
                fontSize: 12,
                color: "#0F172A",
                background: "#FCE59A",
                border: "1px solid #FFD758",
                padding: "4px 10px",
                borderRadius: 6,
                fontWeight: 600,
              }}
            >
              CS101 · Binary Search Trace
            </span>
          </div>
        </header>

        <div className="split-grid">
          <ProblemPanel
            isRunComplete={sessionState.isComplete}
            runKey={runKey}
          />
          <TutorWorkspace
            sessionState={sessionState}
            language={language}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onSubmitTurn={(msg) => sendTurnRequest(msg, false)}
            onShowSolution={() => sendTurnRequest("Show me the answer", true)}
            onResetRun={handleResetRun}
          />
        </div>
      </main>
    </ConfigProvider>
  );
}
