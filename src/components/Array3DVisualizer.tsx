"use client";

import React from "react";
import type { IterationStep } from "@/lib/conceptCard";

interface Array3DVisualizerProps {
  array: readonly number[];
  isRunComplete: boolean;
  activeIteration: IterationStep;
  stepIndex: number;
  viewMode: "3d" | "2d";
  rotateX: number;
  rotateY: number;
}

type NodeVariant = "neutral" | "activeTeal" | "visitedTeal" | "gold" | "dim";

interface TreeNode3DProps {
  leftPercent: number;
  topPercent: number;
  width: number;
  height: number;
  title: string;
  subtitle: string;
  variant: NodeVariant;
  zLift: number;
  opacity: number;
  compactTitle?: boolean;
}

const NODE_STYLE_MAP: Record<
  NodeVariant,
  {
    frontBg: string;
    topBg: string;
    sideBg: string;
    border: string;
    text: string;
    subText: string;
    shadow: string;
  }
> = {
  neutral: {
    frontBg: "#FFFFFF",
    topBg: "#F1F5F9",
    sideBg: "#CBD5E1",
    border: "#94A3B8",
    text: "#0F172A",
    subText: "#334155",
    shadow: "0 6px 14px rgba(15, 23, 42, 0.08)",
  },
  visitedTeal: {
    frontBg: "#155E75",
    topBg: "#218DAE",
    sideBg: "#0E4759",
    border: "#2BBBD7",
    text: "#FFFFFF",
    subText: "#E0F2FE",
    shadow: "0 8px 18px rgba(33, 141, 174, 0.22)",
  },
  activeTeal: {
    frontBg: "#166D89",
    topBg: "#2BBBD7",
    sideBg: "#12566D",
    border: "#2BBBD7",
    text: "#FFFFFF",
    subText: "#FCE59A",
    shadow: "0 10px 24px rgba(43, 187, 215, 0.35)",
  },
  gold: {
    frontBg: "#FFD758",
    topBg: "#FCE59A",
    sideBg: "#D97706",
    border: "#B45309",
    text: "#0F172A",
    subText: "#0F172A",
    shadow: "0 12px 26px rgba(255, 215, 88, 0.45)",
  },
  dim: {
    frontBg: "#F1F5F9",
    topBg: "#E2E8F0",
    sideBg: "#CBD5E1",
    border: "#CBD5E1",
    text: "#334155",
    subText: "#475569",
    shadow: "0 4px 10px rgba(15, 23, 42, 0.05)",
  },
};

function TreeNode3D({
  leftPercent,
  topPercent,
  width,
  height,
  title,
  subtitle,
  variant,
  zLift,
  opacity,
  compactTitle = false,
}: TreeNode3DProps) {
  const palette = NODE_STYLE_MAP[variant];
  const depth = 12;

  return (
    <div
      style={{
        position: "absolute",
        left: `${leftPercent}%`,
        top: `${topPercent}%`,
        minWidth: 170,
        width,
        minHeight: height,
        height,
        marginLeft: -(width / 2),
        marginTop: -(height / 2),
        transformStyle: "preserve-3d",
        transform: `translate3d(0, 0, ${zLift}px)`,
        opacity,
        transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {/* Front Face */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: palette.frontBg,
          border: `1.5px solid ${palette.border}`,
          borderRadius: 8,
          boxShadow: palette.shadow,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: "10px 14px",
          overflow: "hidden",
          transform: `translateZ(${depth / 2}px)`,
          backfaceVisibility: "hidden",
          transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <div
          className="mono"
          style={{
            fontSize: compactTitle ? "0.75rem" : "0.82rem",
            fontWeight: 700,
            color: palette.text,
            lineHeight: 1.2,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            maxWidth: "100%",
          }}
        >
          {title}
        </div>
        <div
          className="mono"
          style={{
            fontSize: "0.68rem",
            fontWeight: 600,
            color: palette.subText,
            lineHeight: 1.2,
            marginTop: 3,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            maxWidth: "100%",
          }}
        >
          {subtitle}
        </div>
      </div>

      {/* Top Extrusion Face */}
      <div
        style={{
          position: "absolute",
          left: 1,
          right: 1,
          top: -(depth / 2),
          height: depth,
          background: palette.topBg,
          border: `1px solid ${palette.border}`,
          borderRadius: 4,
          transform: "rotateX(90deg)",
          backfaceVisibility: "hidden",
          transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />

      {/* Right Side Extrusion Face */}
      <div
        style={{
          position: "absolute",
          top: 1,
          bottom: 1,
          right: -(depth / 2),
          width: depth,
          background: palette.sideBg,
          border: `1px solid ${palette.border}`,
          borderRadius: 4,
          transform: "rotateY(90deg)",
          backfaceVisibility: "hidden",
          transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />
    </div>
  );
}

export default function Array3DVisualizer({
  array,
  isRunComplete,
  activeIteration,
  stepIndex,
  viewMode,
  rotateX,
  rotateY,
}: Array3DVisualizerProps) {
  if (viewMode === "2d") {
    return (
      <div
        role="region"
        aria-label="2D Binary Search Array"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(9, minmax(0, 1fr))",
          gap: 6,
        }}
      >
        {array.map((value, idx) => {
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
          let borderColor = "#CBD5E1";
          let textColor = "#0F172A";
          let translateY = 0;

          if (isRunComplete) {
            if (!inActiveRange) {
              bgColor = "#F1F5F9";
              borderColor = "#E2E8F0";
              textColor = "#64748B";
              translateY = 2;
            } else if (isMid) {
              bgColor = activeIteration.found ? "#FFD758" : "#FCE59A";
              borderColor = "#218DAE";
              textColor = "#0F172A";
              translateY = -6;
            } else if (isLow || isHigh) {
              bgColor = "#EFF9FC";
              borderColor = "#218DAE";
              textColor = "#0F172A";
              translateY = -3;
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
                  padding: "9px 2px",
                  borderRadius: 6,
                  border: `1.5px solid ${borderColor}`,
                  background: bgColor,
                  color: textColor,
                  fontSize: 14,
                  fontWeight: isMid ? 700 : 500,
                  opacity: inActiveRange ? 1 : 0.65,
                  transform: `translate3d(0, ${translateY}px, 0)`,
                  transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                {value}
              </div>
              <span
                className="mono"
                style={{
                  fontSize: 11,
                  color: inActiveRange ? "#334155" : "#64748B",
                  transition: "color 450ms cubic-bezier(0.22, 1, 0.36, 1)",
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
                  color: isMid ? "#0F172A" : "#166D89",
                  background: isMid
                    ? activeIteration.found
                      ? "#FFD758"
                      : "#FCE59A"
                    : "transparent",
                  padding: isMid ? "0 5px" : 0,
                  borderRadius: 4,
                  transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              >
                {pointerLabels.length > 0 ? pointerLabels.join("/") : ""}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Interactive 3D Binary Search Decision Tree
  const rootVariant: NodeVariant = !isRunComplete
    ? "neutral"
    : stepIndex === 0
      ? "activeTeal"
      : "visitedTeal";
  const rootLift = !isRunComplete ? 8 : stepIndex === 0 ? 22 : 10;

  const node2Variant: NodeVariant = !isRunComplete
    ? "neutral"
    : stepIndex === 0
      ? "dim"
      : stepIndex === 1
        ? "activeTeal"
        : "visitedTeal";
  const node2Lift = !isRunComplete
    ? 4
    : stepIndex === 1
      ? 22
      : stepIndex > 1
        ? 10
        : 0;
  const node2Opacity = !isRunComplete ? 0.92 : stepIndex === 0 ? 0.5 : 1;

  const leafVariant: NodeVariant = !isRunComplete
    ? "neutral"
    : stepIndex === 2
      ? "gold"
      : "dim";
  const leafLift = !isRunComplete ? 4 : stepIndex === 2 ? 28 : 0;
  const leafOpacity = !isRunComplete ? 0.88 : stepIndex === 2 ? 1 : 0.48;

  const rightBranchActive = isRunComplete && stepIndex >= 0;
  const leftBranch2Active = isRunComplete && stepIndex >= 1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {/* Neutral array chip strip so raw elements [0..8] stay always readable */}
      <div
        role="list"
        aria-label="Indexed array elements"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(9, minmax(0, 1fr))",
          gap: 4,
        }}
      >
        {array.map((value, idx) => (
          <div
            key={idx}
            role="listitem"
            className="mono"
            style={{
              textAlign: "center",
              padding: "4px 2px",
              borderRadius: 5,
              background: "#FFFFFF",
              border: "1px solid #E2E8F0",
              fontSize: 11.5,
              fontWeight: 600,
              color: "#0F172A",
            }}
          >
            {value}
            <div style={{ fontSize: 9.5, color: "#475569", fontWeight: 500 }}>
              [{idx}]
            </div>
          </div>
        ))}
      </div>

      {/* 3D Isometric Decision Tree Stage */}
      <div
        role="region"
        aria-label="3D Binary Search Decision Tree"
        style={{
          perspective: "1100px",
          background: "#F8FAFC",
          border: "1px solid #E2E8F0",
          borderRadius: 8,
          height: 316,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            transformStyle: "preserve-3d",
            transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(0, 0, 0)`,
            transition: "transform 450ms cubic-bezier(0.22, 1, 0.36, 1)",
            willChange: "transform",
          }}
        >
          {/* SVG 3D Tree Branches */}
          <svg
            viewBox="0 0 420 316"
            preserveAspectRatio="none"
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
            }}
          >
            <defs>
              <marker
                id="arrow-dim"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748B" />
              </marker>
              <marker
                id="arrow-teal"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2BBBD7" />
              </marker>
              <marker
                id="arrow-gold"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
              </marker>
            </defs>

            {/* Level 1 -> Discarded Left Half */}
            <line
              x1="150"
              y1="74"
              x2="86"
              y2="124"
              stroke="#64748B"
              strokeWidth="2.5"
              strokeDasharray={!isRunComplete ? "4 3" : undefined}
              markerEnd="url(#arrow-dim)"
              opacity={isRunComplete ? 0.6 : 0.8}
              style={{
                transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />

            {/* Level 1 -> Level 2 (Right Active Branch) */}
            <line
              x1="210"
              y1="74"
              x2="266"
              y2="126"
              stroke={rightBranchActive ? "#2BBBD7" : "#64748B"}
              strokeWidth={rightBranchActive ? "3.5" : "2.5"}
              markerEnd={
                rightBranchActive ? "url(#arrow-teal)" : "url(#arrow-dim)"
              }
              opacity={rightBranchActive ? 1 : 0.8}
              style={{
                filter: rightBranchActive
                  ? "drop-shadow(0 0 4px rgba(43, 187, 215, 0.55))"
                  : "none",
                transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />

            {/* Level 2 -> Discarded Right Half */}
            <line
              x1="316"
              y1="180"
              x2="366"
              y2="224"
              stroke="#64748B"
              strokeWidth="2.5"
              strokeDasharray={!isRunComplete ? "4 3" : undefined}
              markerEnd="url(#arrow-dim)"
              opacity={!isRunComplete ? 0.8 : stepIndex >= 1 ? 0.6 : 0.35}
              style={{
                transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />

            {/* Level 2 -> Level 3 (Left Active Branch) */}
            <line
              x1="260"
              y1="180"
              x2="208"
              y2="228"
              stroke={leftBranch2Active ? "#FFD758" : "#64748B"}
              strokeWidth={leftBranch2Active ? "3.5" : "2.5"}
              markerEnd={
                leftBranch2Active ? "url(#arrow-gold)" : "url(#arrow-dim)"
              }
              opacity={!isRunComplete ? 0.8 : leftBranch2Active ? 1 : 0.35}
              style={{
                filter: leftBranch2Active
                  ? "drop-shadow(0 0 4px rgba(255, 215, 88, 0.7))"
                  : "none",
                transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            />
          </svg>

          {/* Branch Edge Labels */}
          <div
            className="mono"
            style={{
              position: "absolute",
              left: "16%",
              top: "43%",
              transform: "translate(-50%, -50%)",
              fontSize: 10.5,
              fontWeight: 600,
              color: "#334155",
              background: "#F1F5F9",
              border: "1px solid #CBD5E1",
              borderRadius: 4,
              padding: "2px 6px",
              opacity: isRunComplete ? 0.85 : 0.95,
              whiteSpace: "nowrap",
              transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {isRunComplete ? "[3, 8, 12, 17]" : "Left Half (< mid)"}
          </div>

          <div
            className="mono"
            style={{
              position: "absolute",
              left: "65%",
              top: "29%",
              transform: "translate(-50%, -50%)",
              fontSize: 10,
              fontWeight: 700,
              color: "#0F172A",
              background: rightBranchActive ? "#EFF9FC" : "#FFFFFF",
              border: `1px solid ${rightBranchActive ? "#2BBBD7" : "#CBD5E1"}`,
              borderRadius: 4,
              padding: "1px 6px",
              whiteSpace: "nowrap",
              transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {isRunComplete ? "31 > 23" : "target > arr[mid]"}
          </div>

          <div
            className="mono"
            style={{
              position: "absolute",
              left: "86%",
              top: "76%",
              transform: "translate(-50%, -50%)",
              fontSize: 10.5,
              fontWeight: 600,
              color: "#334155",
              background: "#F1F5F9",
              border: "1px solid #CBD5E1",
              borderRadius: 4,
              padding: "2px 6px",
              opacity: !isRunComplete ? 0.95 : stepIndex >= 1 ? 0.85 : 0.45,
              whiteSpace: "nowrap",
              transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {isRunComplete ? "[42, 56]" : "Right Subhalf"}
          </div>

          <div
            className="mono"
            style={{
              position: "absolute",
              left: "64%",
              top: "64%",
              transform: "translate(-50%, -50%)",
              fontSize: 10,
              fontWeight: 700,
              color: "#0F172A",
              background: leftBranch2Active ? "#FCE59A" : "#FFFFFF",
              border: `1px solid ${leftBranch2Active ? "#FFD758" : "#CBD5E1"}`,
              borderRadius: 4,
              padding: "1px 6px",
              opacity: !isRunComplete ? 0.95 : leftBranch2Active ? 1 : 0.45,
              whiteSpace: "nowrap",
              transition: "all 450ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {isRunComplete ? "31 < 38" : "target < arr[mid]"}
          </div>

          {/* Root Node (Level 1 — Iteration 1) */}
          <TreeNode3D
            leftPercent={43}
            topPercent={16}
            width={186}
            height={54}
            title={isRunComplete ? "mid=4 : 23" : "mid = floor((L+H)/2)"}
            subtitle={isRunComplete ? "low=0, high=8" : "Split [low .. high]"}
            variant={rootVariant}
            zLift={rootLift}
            opacity={1}
            compactTitle={!isRunComplete}
          />

          {/* Node 2 (Level 2 — Iteration 2) */}
          <TreeNode3D
            leftPercent={68}
            topPercent={49}
            width={172}
            height={54}
            title={isRunComplete ? "mid=6 : 38" : "Right Half"}
            subtitle={isRunComplete ? "low=5, high=8" : "low = mid + 1"}
            variant={node2Variant}
            zLift={node2Lift}
            opacity={node2Opacity}
          />

          {/* Leaf Node (Level 3 — Iteration 3) */}
          <TreeNode3D
            leftPercent={45}
            topPercent={83}
            width={174}
            height={56}
            title={isRunComplete ? "mid=5 : 31" : "Target Match?"}
            subtitle={isRunComplete ? "FOUND" : "arr[mid] == target"}
            variant={leafVariant}
            zLift={leafLift}
            opacity={leafOpacity}
          />
        </div>
      </div>
    </div>
  );
}
