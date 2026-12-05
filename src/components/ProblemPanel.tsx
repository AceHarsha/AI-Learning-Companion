"use client";

import React, { useEffect, useState } from "react";
import { Collapse, Segmented, Button, Tooltip } from "antd";
import {
  BookOutlined,
  LeftOutlined,
  RightOutlined,
  LockOutlined,
  StepForwardOutlined,
  RotateLeftOutlined,
  RotateRightOutlined,
  SwapOutlined,
  UndoOutlined,
} from "@ant-design/icons";
import Array3DVisualizer from "@/components/Array3DVisualizer";
import CodeExplorer from "@/components/CodeExplorer";
import {
  CONCEPT_CARD,
  PRACTICE_PROBLEM,
  REFERENCE_ITERATIONS,
} from "@/lib/conceptCard";

interface ProblemPanelProps {
  isRunComplete: boolean;
  runKey: number;
}

const DEFAULT_ROTATE_X = 14;
const DEFAULT_ROTATE_Y = -8;
const TILT_PRESETS = [6, 14, 24] as const;

export default function ProblemPanel({
  isRunComplete,
  runKey,
}: ProblemPanelProps) {
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [tiltIndex, setTiltIndex] = useState<number>(1);
  const [rotateY, setRotateY] = useState<number>(DEFAULT_ROTATE_Y);

  const rotateX = TILT_PRESETS[tiltIndex] ?? DEFAULT_ROTATE_X;

  useEffect(() => {
    setStepIndex(0);
    setTiltIndex(1);
    setRotateY(DEFAULT_ROTATE_Y);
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
          border: "1px solid #E2E8F0",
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
            borderBottom: "1px solid #E2E8F0",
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
                color: "#218DAE",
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
                color: "#0F172A",
                lineHeight: 1.3,
              }}
            >
              {PRACTICE_PROBLEM.title}
            </h2>
          </div>
          <div
            className="mono"
            style={{
              background: "#FFD758",
              border: "1px solid #EAB308",
              color: "#0F172A",
              borderRadius: 6,
              padding: "4px 10px",
              fontSize: 13,
              fontWeight: 700,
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
                color: "#0F172A",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              {isRunComplete ? (
                <>
                  <StepForwardOutlined style={{ color: "#218DAE" }} />
                  {viewMode === "3d"
                    ? "Binary Search Decision Tree"
                    : "Interactive Array Stepper"}
                </>
              ) : (
                <>
                  <LockOutlined style={{ color: "#334155" }} />
                  {viewMode === "3d"
                    ? "Binary Search Decision Tree"
                    : "Sorted Input Array (0-Indexed)"}
                </>
              )}
            </span>

            {isRunComplete ? (
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  color: "#0F172A",
                  background: "#FCE59A",
                  border: "1px solid #FFD758",
                  padding: "2px 8px",
                  borderRadius: 4,
                  fontWeight: 600,
                }}
              >
                Walkthrough Unlocked
              </span>
            ) : (
              <span
                style={{
                  fontSize: 12,
                  color: "#334155",
                }}
              >
                Stepper unlocks after run ends
              </span>
            )}
          </div>

          {/* View Mode & 3D Camera Controls */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              marginBottom: 10,
              flexWrap: "wrap",
            }}
          >
            <Segmented
              size="small"
              value={viewMode}
              onChange={(val) => setViewMode(val as "3d" | "2d")}
              options={[
                { label: "3D Tree", value: "3d" },
                { label: "2D Array", value: "2d" },
              ]}
            />

            {viewMode === "3d" && (
              <div
                role="toolbar"
                aria-label="3D tree angle controls"
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    setRotateY((prev) => Math.max(-36, prev - 10));
                  } else if (e.key === "ArrowRight") {
                    e.preventDefault();
                    setRotateY((prev) => Math.min(36, prev + 10));
                  }
                }}
                style={{ display: "flex", gap: 4 }}
              >
                <Tooltip title="Rotate Left">
                  <Button
                    size="small"
                    icon={<RotateLeftOutlined />}
                    onClick={() => setRotateY((prev) => Math.max(-36, prev - 10))}
                    aria-label="Rotate 3D view left"
                  />
                </Tooltip>
                <Tooltip title="Rotate Right">
                  <Button
                    size="small"
                    icon={<RotateRightOutlined />}
                    onClick={() => setRotateY((prev) => Math.min(36, prev + 10))}
                    aria-label="Rotate 3D view right"
                  />
                </Tooltip>
                <Tooltip title="Cycle 3D Tilt">
                  <Button
                    size="small"
                    icon={<SwapOutlined rotate={90} />}
                    onClick={() =>
                      setTiltIndex((prev) => (prev + 1) % TILT_PRESETS.length)
                    }
                    aria-label="Tilt 3D tree angle"
                  >
                    Tilt
                  </Button>
                </Tooltip>
                <Tooltip title="Reset View">
                  <Button
                    size="small"
                    icon={<UndoOutlined />}
                    onClick={() => {
                      setTiltIndex(1);
                      setRotateY(DEFAULT_ROTATE_Y);
                    }}
                    aria-label="Reset 3D view"
                  />
                </Tooltip>
              </div>
            )}
          </div>

          {/* Step Selector when run is complete (smooth height reveal) */}
          <div className={`smooth-collapse ${isRunComplete ? "is-open" : ""}`}>
            <div className="smooth-collapse-inner">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 10,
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
            </div>
          </div>

          <Array3DVisualizer
            array={PRACTICE_PROBLEM.array}
            isRunComplete={isRunComplete}
            activeIteration={activeIteration}
            stepIndex={stepIndex}
            viewMode={viewMode}
            rotateX={rotateX}
            rotateY={rotateY}
          />

          {/* Active Iteration Details when unlocked */}
          <div className={`smooth-collapse ${isRunComplete ? "is-open" : ""}`}>
            <div className="smooth-collapse-inner">
              <div
                key={activeIteration.iteration}
                className="animate-panel-enter"
                style={{
                  marginTop: 10,
                  padding: "10px 12px",
                  background: activeIteration.found ? "#FCE59A" : "#F8FAFC",
                  border: `1px solid ${
                    activeIteration.found ? "#FFD758" : "#E2E8F0"
                  }`,
                  borderLeft: `3px solid ${
                    activeIteration.found ? "#218DAE" : "#2BBBD7"
                  }`,
                  borderRadius: 6,
                  fontSize: 13,
                  transition: "all 420ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                <div
                  className="mono"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "6px 14px",
                    color: "#0F172A",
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
                <div style={{ color: "#334155", lineHeight: 1.45 }}>
                  <strong className="mono" style={{ color: "#0F172A" }}>
                    {activeIteration.comparison}
                  </strong>{" "}
                  — {activeIteration.action}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 5 Required Explanation Points */}
        <div>
          <h3
            style={{
              margin: "0 0 8px 0",
              fontSize: 13,
              fontWeight: 600,
              color: "#0F172A",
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
              color: "#334155",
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
              background: "#F8FAFC",
              border: "1px solid #E2E8F0",
              borderRadius: 6,
              fontSize: 12,
              color: "#0F172A",
            }}
          >
            {PRACTICE_PROBLEM.midFormula}
          </div>
        </div>

        {/* Feature 2: Learner Level / Code Mode Explorer */}
        <CodeExplorer
          isRunComplete={isRunComplete}
          activeIteration={activeIteration}
        />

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
                    color: "#0F172A",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <BookOutlined style={{ color: "#218DAE" }} />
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
                    color: "#334155",
                    lineHeight: 1.5,
                  }}
                >
                  <div>
                    <strong style={{ color: "#0F172A" }}>Precondition:</strong>{" "}
                    {CONCEPT_CARD.precondition}
                  </div>
                  <div>
                    <strong style={{ color: "#0F172A" }}>Invariant:</strong>{" "}
                    {CONCEPT_CARD.invariant}
                  </div>
                  <div>
                    <strong style={{ color: "#0F172A" }}>Mid Formula:</strong>{" "}
                    <code className="mono">{CONCEPT_CARD.formula}</code>
                  </div>
                  <div>
                    <strong style={{ color: "#0F172A" }}>Update Rules:</strong>
                    <ul style={{ margin: "4px 0 0 0", paddingLeft: 18 }}>
                      {CONCEPT_CARD.updateRules.map((rule, i) => (
                        <li key={i} className="mono" style={{ fontSize: 11.5 }}>
                          {rule}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <strong style={{ color: "#0F172A" }}>Complexity:</strong>{" "}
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
