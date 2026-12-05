"use client";

import React, { useEffect, useState } from "react";
import { Collapse, Segmented, Button } from "antd";
import {
  BookOutlined,
  LeftOutlined,
  RightOutlined,
  LockOutlined,
  StepForwardOutlined,
} from "@ant-design/icons";
import {
  CONCEPT_CARD,
  PRACTICE_PROBLEM,
  REFERENCE_ITERATIONS,
} from "@/lib/conceptCard";

interface ProblemPanelProps {
  isRunComplete: boolean;
  runKey: number;
}

export default function ProblemPanel({
  isRunComplete,
  runKey,
}: ProblemPanelProps) {
  const [stepIndex, setStepIndex] = useState<number>(0);

  useEffect(() => {
    setStepIndex(0);
  }, [runKey, isRunComplete]);

  const activeIteration = REFERENCE_ITERATIONS[stepIndex];

  return (
    <aside
      className="problem-sticky"
      aria-label="Practice Problem and Concept Reference"
    >
      <div
        style={{
          background: "#FFFFFF",
          border: "1px solid #E5E7EB",
          borderRadius: 8,
          padding: 20,
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        {/* Problem Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            borderBottom: "1px solid #E5E7EB",
            paddingBottom: 14,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "#4B5563",
                marginBottom: 4,
              }}
            >
              Pinned Practice Problem
            </div>
            <h2
              style={{
                margin: 0,
                fontSize: 18,
                fontWeight: 600,
                color: "#111827",
                lineHeight: 1.3,
              }}
            >
              {PRACTICE_PROBLEM.title}
            </h2>
          </div>
          <div
            className="mono"
            style={{
              background: "#F3F4F6",
              border: "1px solid #E5E7EB",
              color: "#111827",
              borderRadius: 6,
              padding: "4px 10px",
              fontSize: 13,
              fontWeight: 600,
              whiteSpace: "nowrap",
            }}
          >
            target = {PRACTICE_PROBLEM.target}
          </div>
        </div>

        {/* Array Visualizer / Post-Run Interactive Stepper */}
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 10,
              gap: 8,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#111827",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              {isRunComplete ? (
                <>
                  <StepForwardOutlined style={{ color: "#1E3A8A" }} />
                  Interactive Array Stepper
                </>
              ) : (
                <>
                  <LockOutlined style={{ color: "#4B5563" }} />
                  Sorted Input Array (0-Indexed)
                </>
              )}
            </span>

            {isRunComplete ? (
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  color: "#065F46",
                  background: "#ECFDF5",
                  border: "1px solid #A7F3D0",
                  padding: "2px 8px",
                  borderRadius: 4,
                  fontWeight: 500,
                }}
              >
                Walkthrough Unlocked
              </span>
            ) : (
              <span
                style={{
                  fontSize: 12,
                  color: "#4B5563",
                }}
              >
                Stepper unlocks after run ends
              </span>
            )}
          </div>

          {/* Step Selector when run is complete */}
          {isRunComplete && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                marginBottom: 12,
                flexWrap: "wrap",
              }}
            >
              <Segmented
                size="small"
                value={stepIndex}
                onChange={(val) => setStepIndex(Number(val))}
                options={REFERENCE_ITERATIONS.map((step, idx) => ({
                  label: `Iteration ${step.iteration}`,
                  value: idx,
                }))}
              />
              <div style={{ display: "flex", gap: 6 }}>
                <Button
                  size="small"
                  icon={<LeftOutlined />}
                  disabled={stepIndex === 0}
                  onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                  aria-label="Previous iteration"
                />
                <Button
                  size="small"
                  icon={<RightOutlined />}
                  disabled={stepIndex === REFERENCE_ITERATIONS.length - 1}
                  onClick={() =>
                    setStepIndex((prev) =>
                      Math.min(REFERENCE_ITERATIONS.length - 1, prev + 1)
                    )
                  }
                  aria-label="Next iteration"
                />
              </div>
            </div>
          )}

          {/* Array Cells */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(9, minmax(0, 1fr))",
              gap: 6,
            }}
          >
            {PRACTICE_PROBLEM.array.map((value, idx) => {
              const inActiveRange =
                !isRunComplete ||
                (idx >= activeIteration.activeRange[0] &&
                  idx <= activeIteration.activeRange[1]);

              const isLow = isRunComplete && idx === activeIteration.low;
              const isMid = isRunComplete && idx === activeIteration.mid;
              const isHigh = isRunComplete && idx === activeIteration.high;

              const pointerLabels: string[] = [];
              if (isLow) pointerLabels.push("L");
              if (isMid) pointerLabels.push("M");
              if (isHigh) pointerLabels.push("H");

              let bgColor = "#FFFFFF";
              let borderColor = "#D1D5DB";
              let textColor = "#111827";

              if (isRunComplete) {
                if (!inActiveRange) {
                  bgColor = "#F3F4F6";
                  borderColor = "#E5E7EB";
                  textColor = "#9CA3AF";
                } else if (isMid && activeIteration.found) {
                  bgColor = "#ECFDF5";
                  borderColor = "#065F46";
                  textColor = "#065F46";
                } else if (isMid) {
                  bgColor = "#EFF6FF";
                  borderColor = "#1E3A8A";
                  textColor = "#1E3A8A";
                } else if (isLow || isHigh) {
                  bgColor = "#FFFFFF";
                  borderColor = "#1E3A8A";
                  textColor = "#111827";
                }
              }

              return (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <div
                    className="mono"
                    style={{
                      width: "100%",
                      textAlign: "center",
                      padding: "8px 2px",
                      borderRadius: 6,
                      border: `1.5px solid ${borderColor}`,
                      background: bgColor,
                      color: textColor,
                      fontSize: 14,
                      fontWeight: isMid ? 700 : 500,
                      transition: "background-color 150ms ease, border-color 150ms ease",
                    }}
                  >
                    {value}
                  </div>
                  <span
                    className="mono"
                    style={{
                      fontSize: 11,
                      color: inActiveRange ? "#4B5563" : "#9CA3AF",
                    }}
                  >
                    {idx}
                  </span>
                  <div
                    className="mono"
                    style={{
                      minHeight: 18,
                      fontSize: 10,
                      fontWeight: 700,
                      color:
                        isMid && activeIteration.found ? "#065F46" : "#1E3A8A",
                    }}
                  >
                    {pointerLabels.length > 0 ? pointerLabels.join("/") : ""}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Iteration Details when unlocked */}
          {isRunComplete && (
            <div
              style={{
                marginTop: 10,
                padding: "10px 12px",
                background: activeIteration.found ? "#ECFDF5" : "#F9FAFB",
                border: `1px solid ${
                  activeIteration.found ? "#A7F3D0" : "#E5E7EB"
                }`,
                borderRadius: 6,
                fontSize: 13,
              }}
            >
              <div
                className="mono"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "6px 14px",
                  color: "#111827",
                  fontWeight: 600,
                  marginBottom: 4,
                  fontSize: 12,
                }}
              >
                <span>low={activeIteration.low}</span>
                <span>high={activeIteration.high}</span>
                <span>mid={activeIteration.mid}</span>
                <span>
                  arr[{activeIteration.mid}]={activeIteration.midValue}
                </span>
              </div>
              <div style={{ color: "#374151", lineHeight: 1.45 }}>
                <strong className="mono">{activeIteration.comparison}</strong> —{" "}
                {activeIteration.action}
              </div>
            </div>
          )}
        </div>

        {/* 5 Required Explanation Points */}
        <div>
          <h3
            style={{
              margin: "0 0 8px 0",
              fontSize: 13,
              fontWeight: 600,
              color: "#111827",
            }}
          >
            Your Explanation Must Cover
          </h3>
          <ol
            style={{
              margin: 0,
              paddingLeft: 18,
              display: "flex",
              flexDirection: "column",
              gap: 6,
              fontSize: 13,
              lineHeight: 1.5,
              color: "#4B5563",
            }}
          >
            <li>The initial values of low and high.</li>
            <li>The mid index and corresponding array element in every iteration.</li>
            <li>How low or high changes after each comparison.</li>
            <li>The final index at which the target is found.</li>
            <li>The number of middle elements inspected.</li>
          </ol>
          <div
            className="mono"
            style={{
              marginTop: 10,
              padding: "6px 10px",
              background: "#F3F4F6",
              border: "1px solid #E5E7EB",
              borderRadius: 6,
              fontSize: 12,
              color: "#111827",
            }}
          >
            {PRACTICE_PROBLEM.midFormula}
          </div>
        </div>

        {/* Collapsible Concept Card Reference */}
        <Collapse
          size="small"
          items={[
            {
              key: "concept-card",
              label: (
                <span
                  style={{
                    fontWeight: 600,
                    fontSize: 13,
                    color: "#111827",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <BookOutlined style={{ color: "#1E3A8A" }} />
                  Concept Card Reference
                </span>
              ),
              children: (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    fontSize: 12.5,
                    color: "#374151",
                    lineHeight: 1.5,
                  }}
                >
                  <div>
                    <strong style={{ color: "#111827" }}>Precondition:</strong>{" "}
                    {CONCEPT_CARD.precondition}
                  </div>
                  <div>
                    <strong style={{ color: "#111827" }}>Invariant:</strong>{" "}
                    {CONCEPT_CARD.invariant}
                  </div>
                  <div>
                    <strong style={{ color: "#111827" }}>Mid Formula:</strong>{" "}
                    <code className="mono">{CONCEPT_CARD.formula}</code>
                  </div>
                  <div>
                    <strong style={{ color: "#111827" }}>Update Rules:</strong>
                    <ul style={{ margin: "4px 0 0 0", paddingLeft: 18 }}>
                      {CONCEPT_CARD.updateRules.map((rule, i) => (
                        <li key={i} className="mono" style={{ fontSize: 11.5 }}>
                          {rule}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <strong style={{ color: "#111827" }}>Complexity:</strong>{" "}
                    <span className="mono" style={{ fontSize: 11.5 }}>
                      {CONCEPT_CARD.complexity}
                    </span>
                  </div>
                </div>
              ),
            },
          ]}
        />
      </div>
    </aside>
  );
}
