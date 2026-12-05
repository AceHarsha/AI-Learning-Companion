"use client";

import "@ant-design/v5-patch-for-react-19";
import React, { useState } from "react";
import { ConfigProvider } from "antd";
import ProblemPanel from "@/components/ProblemPanel";
import TutorWorkspace from "@/components/TutorWorkspace";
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

  const sendTurnRequest = async (
    message: string,
    showSolution = false
  ): Promise<void> => {
    if (sessionState.isComplete || isLoading) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          sessionState,
          showSolution,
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
    } catch {
      setErrorMessage(
        "Network error while contacting the tutoring service. Please try again."
      );
    } finally {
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
          colorPrimary: "#1E3A8A",
          colorBgLayout: "#FAFAFA",
          colorBgContainer: "#FFFFFF",
          colorBorder: "#E5E7EB",
          colorText: "#111827",
          colorTextSecondary: "#4B5563",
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
            alignItems: "baseline",
            flexWrap: "wrap",
            gap: 12,
            paddingBottom: 16,
            marginBottom: 20,
            borderBottom: "1px solid #E5E7EB",
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 20,
                fontWeight: 600,
                color: "#111827",
                letterSpacing: "-0.01em",
              }}
            >
              Socratic Search — AI Learning Companion
            </h1>
            <p
              style={{
                margin: "4px 0 0 0",
                fontSize: 13,
                color: "#4B5563",
              }}
            >
              Guided algorithm reasoning workspace for Binary Search
            </p>
          </div>
          <span
            className="mono"
            style={{
              fontSize: 12,
              color: "#4B5563",
              background: "#FFFFFF",
              border: "1px solid #E5E7EB",
              padding: "4px 10px",
              borderRadius: 6,
            }}
          >
            CS101 · Binary Search Trace
          </span>
        </header>

        <div className="split-grid">
          <ProblemPanel
            isRunComplete={sessionState.isComplete}
            runKey={runKey}
          />
          <TutorWorkspace
            sessionState={sessionState}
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
