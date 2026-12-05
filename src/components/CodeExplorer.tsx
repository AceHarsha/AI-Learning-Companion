"use client";

import React, { useState } from "react";
import { Segmented } from "antd";
import { CodeOutlined, DownOutlined } from "@ant-design/icons";
import type { IterationStep } from "@/lib/conceptCard";

export type CodeMode = "blocks" | "hybrid" | "optimized";
type CodeLanguage = "js" | "py" | "cpp";

interface CodeExplorerProps {
  isRunComplete: boolean;
  activeIteration: IterationStep;
}

const CODE_SNIPPETS: Record<CodeLanguage, string> = {
  js: `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`,
  py: `def binary_search(arr, target):
    low, high = 0, len(arr) - 1

    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
  cpp: `int binarySearch(const vector<int>& arr, int target) {
    int low = 0, high = static_cast<int>(arr.size()) - 1;

    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}`,
};

function LogicBlocks({
  isRunComplete,
  activeIteration,
}: {
  isRunComplete: boolean;
  activeIteration: IterationStep;
}) {
  const isEqual = isRunComplete && activeIteration.found;
  const isLess =
    isRunComplete &&
    !activeIteration.found &&
    activeIteration.comparison.includes("<");
  const isGreater =
    isRunComplete &&
    !activeIteration.found &&
    activeIteration.comparison.includes(">");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div
        className="mono"
        style={{
          padding: "6px 10px",
          borderRadius: 6,
          background: "#EFF9FC",
          border: "1px solid #218DAE",
          borderLeft: "4px solid #218DAE",
          color: "#0F172A",
          fontSize: 11.5,
          fontWeight: 600,
        }}
      >
        SET low = 0 , high = arr.length - 1
      </div>

      <div
        style={{
          padding: "8px 10px",
          borderRadius: 6,
          background: "#F8FAFC",
          border: "1px solid #CBD5E1",
          borderLeft: "4px solid #2BBBD7",
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div
          className="mono"
          style={{ fontSize: 11.5, fontWeight: 700, color: "#0F172A" }}
        >
          WHILE low &lt;= high
        </div>

        <div
          className="mono"
          style={{
            marginLeft: 10,
            padding: "5px 9px",
            borderRadius: 5,
            background: isRunComplete ? "#FCE59A" : "#FFFFFF",
            border: `1px solid ${isRunComplete ? "#218DAE" : "#CBD5E1"}`,
            color: "#0F172A",
            fontSize: 11.5,
            transition: "all 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          COMPUTE mid = floor((low + high) / 2)
        </div>

        <div
          className="mono"
          style={{
            marginLeft: 10,
            padding: "5px 9px",
            borderRadius: 5,
            background: isEqual ? "#FFD758" : "#FFFFFF",
            border: `1px solid ${isEqual ? "#218DAE" : "#CBD5E1"}`,
            color: "#0F172A",
            fontSize: 11.5,
            fontWeight: isEqual ? 700 : 500,
            transition: "all 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          IF arr[mid] == target → RETURN mid
        </div>

        <div
          className="mono"
          style={{
            marginLeft: 10,
            padding: "5px 9px",
            borderRadius: 5,
            background: isLess ? "#FCE59A" : "#FFFFFF",
            border: `1px solid ${isLess ? "#218DAE" : "#CBD5E1"}`,
            color: "#0F172A",
            fontSize: 11.5,
            fontWeight: isLess ? 700 : 500,
            transition: "all 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          ELSE IF arr[mid] &lt; target → SET low = mid + 1
        </div>

        <div
          className="mono"
          style={{
            marginLeft: 10,
            padding: "5px 9px",
            borderRadius: 5,
            background: isGreater ? "#FCE59A" : "#FFFFFF",
            border: `1px solid ${isGreater ? "#218DAE" : "#CBD5E1"}`,
            color: "#0F172A",
            fontSize: 11.5,
            fontWeight: isGreater ? 700 : 500,
            transition: "all 420ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          ELSE (arr[mid] &gt; target) → SET high = mid - 1
        </div>
      </div>

      <div
        className="mono"
        style={{
          padding: "6px 10px",
          borderRadius: 6,
          background: "#F1F5F9",
          border: "1px solid #CBD5E1",
          color: "#334155",
          fontSize: 11.5,
        }}
      >
        RETURN -1 (target not present)
      </div>
    </div>
  );
}

export default function CodeExplorer({
  isRunComplete,
  activeIteration,
}: CodeExplorerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mode, setMode] = useState<CodeMode>("blocks");
  const [codeLang, setCodeLang] = useState<CodeLanguage>("js");

  return (
    <div
      style={{
        border: "1px solid #E2E8F0",
        borderRadius: 8,
        background: "#FFFFFF",
        overflow: "hidden",
      }}
    >
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        style={{
          width: "100%",
          background: "#F8FAFC",
          border: "none",
          borderBottom: isOpen ? "1px solid #E2E8F0" : "none",
          padding: "10px 12px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          cursor: "pointer",
          color: "#0F172A",
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <CodeOutlined style={{ color: "#218DAE" }} />
          Code &amp; Approach Explorer
        </span>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontSize: 11.5,
            color: "#334155",
            fontWeight: 500,
          }}
        >
          {isRunComplete ? "Trace Synced" : "General Pattern"}
          <DownOutlined
            style={{
              fontSize: 11,
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 300ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
        </span>
      </button>

      <div className={`smooth-collapse ${isOpen ? "is-open" : ""}`}>
        <div className="smooth-collapse-inner">
          <div
            style={{
              padding: 12,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <Segmented
                size="small"
                value={mode}
                onChange={(val) => setMode(val as CodeMode)}
                options={[
                  { label: "Block Code", value: "blocks" },
                  { label: "Block + Text", value: "hybrid" },
                  { label: "Text + Optimised", value: "optimized" },
                ]}
              />

              {mode !== "blocks" && (
                <Segmented
                  size="small"
                  value={codeLang}
                  onChange={(val) => setCodeLang(val as CodeLanguage)}
                  options={[
                    { label: "JS", value: "js" },
                    { label: "Python", value: "py" },
                    { label: "C++", value: "cpp" },
                  ]}
                />
              )}
            </div>

            {isRunComplete && (
              <div
                className="mono"
                style={{
                  padding: "6px 10px",
                  borderRadius: 6,
                  background: "#FCE59A",
                  border: "1px solid #FFD758",
                  color: "#0F172A",
                  fontSize: 11.5,
                  fontWeight: 600,
                }}
              >
                Iter {activeIteration.iteration}: low={activeIteration.low},
                high={activeIteration.high}, mid={activeIteration.mid}, arr[mid]=
                {activeIteration.midValue}
              </div>
            )}

            {mode === "blocks" && (
              <LogicBlocks
                isRunComplete={isRunComplete}
                activeIteration={activeIteration}
              />
            )}

            {mode === "hybrid" && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <LogicBlocks
                  isRunComplete={isRunComplete}
                  activeIteration={activeIteration}
                />
                <pre
                  className="mono"
                  style={{
                    margin: 0,
                    padding: 10,
                    borderRadius: 6,
                    background: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    color: "#0F172A",
                    fontSize: 11.5,
                    lineHeight: 1.5,
                    overflowX: "auto",
                  }}
                >
                  {CODE_SNIPPETS[codeLang]}
                </pre>
              </div>
            )}

            {mode === "optimized" && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <pre
                  className="mono"
                  style={{
                    margin: 0,
                    padding: 10,
                    borderRadius: 6,
                    background: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    color: "#0F172A",
                    fontSize: 11.5,
                    lineHeight: 1.5,
                    overflowX: "auto",
                  }}
                >
                  {CODE_SNIPPETS[codeLang]}
                </pre>
                <div
                  style={{
                    padding: 10,
                    borderRadius: 6,
                    background: "#EFF9FC",
                    border: "1px solid #2BBBD7",
                    fontSize: 12,
                    color: "#0F172A",
                    lineHeight: 1.55,
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  <div>
                    <strong>Overflow-Safe Midpoint:</strong> Use{" "}
                    <code className="mono">
                      mid = low + Math.floor((high - low) / 2)
                    </code>{" "}
                    instead of <code className="mono">(low + high) / 2</code> to
                    prevent 32-bit signed integer overflow on large arrays.
                  </div>
                  <div>
                    <strong>Complexity Advantage:</strong> Iterative loop runs in{" "}
                    <code className="mono">O(log n)</code> time and{" "}
                    <code className="mono">O(1)</code> auxiliary space, avoiding
                    the <code className="mono">O(log n)</code> recursion call
                    stack overhead.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
