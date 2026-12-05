export type CheckpointKey =
  | "sortedInput"
  | "midCalculation"
  | "halfElimination"
  | "boundaryUpdates"
  | "termination";

export interface IterationStep {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  midValue: number;
  comparison: string;
  action: string;
  activeRange: [number, number];
  found: boolean;
}

export interface CheckpointDefinition {
  key: CheckpointKey;
  label: string;
  description: string;
}

export const PRACTICE_PROBLEM = {
  title: "Binary Search — Target Trace",
  array: [3, 8, 12, 17, 23, 31, 38, 42, 56] as const,
  target: 31,
  expectedIndex: 5,
  expectedMidCount: 3,
  midFormula: "mid = floor((low + high) / 2)",
} as const;

export const REQUIRED_EXPLANATION_POINTS: readonly string[] = [
  "Why the input array must be sorted before running Binary Search.",
  "How the middle index is computed at each step using mid = floor((low + high) / 2).",
  "Why comparing arr[mid] with 31 eliminates half of the remaining search space.",
  "Exact low, high, mid, and arr[mid] values across each iteration.",
  "How the search terminates at index 5 and how many middle elements are inspected.",
];

export const CONCEPT_CARD = {
  title: "Binary Search Concept Card",
  precondition: "Input array must be sorted in non-decreasing order.",
  invariant:
    "If target exists in the array, it always lies within the closed interval [low, high].",
  formula: "mid = floor((low + high) / 2)",
  updateRules: [
    "If arr[mid] === target: target found at index mid (terminate).",
    "If arr[mid] < target: target cannot be in [low..mid]; update low = mid + 1.",
    "If arr[mid] > target: target cannot be in [mid..high]; update high = mid - 1.",
    "If low > high: search interval is empty; target is absent (terminate).",
  ],
  complexity: "Time: O(log n) worst/average, O(1) best. Space: O(1) iterative.",
} as const;

export const REFERENCE_ITERATIONS: readonly IterationStep[] = [
  {
    iteration: 1,
    low: 0,
    high: 8,
    mid: 4,
    midValue: 23,
    comparison: "arr[4] = 23 < 31",
    action: "Discard left half [0..4] and update low = mid + 1 = 5.",
    activeRange: [0, 8],
    found: false,
  },
  {
    iteration: 2,
    low: 5,
    high: 8,
    mid: 6,
    midValue: 38,
    comparison: "arr[6] = 38 > 31",
    action: "Discard right half [6..8] and update high = mid - 1 = 5.",
    activeRange: [5, 8],
    found: false,
  },
  {
    iteration: 3,
    low: 5,
    high: 5,
    mid: 5,
    midValue: 31,
    comparison: "arr[5] = 31 === 31",
    action: "Target found at index 5. Terminate after inspecting 3 middle elements.",
    activeRange: [5, 5],
    found: true,
  },
];

export const EVALUATION_CHECKPOINTS: readonly CheckpointDefinition[] = [
  {
    key: "sortedInput",
    label: "Sorted Input",
    description:
      "Explains that sorted order guarantees directional elimination of one half.",
  },
  {
    key: "midCalculation",
    label: "Mid Calculation",
    description:
      "Applies mid = floor((low + high) / 2) accurately at each iteration.",
  },
  {
    key: "halfElimination",
    label: "Half Elimination",
    description:
      "Explains why comparing arr[mid] to target discards half the remaining elements.",
  },
  {
    key: "boundaryUpdates",
    label: "Boundary Updates",
    description:
      "Traces low=0,high=8 -> mid=4 (23) -> low=5,high=8 -> mid=6 (38) -> high=5 -> mid=5 (31).",
  },
  {
    key: "termination",
    label: "Termination",
    description:
      "States target 31 is found at index 5 after inspecting 3 middle elements.",
  },
];

export const REFERENCE_SOLUTION_TEXT = [
  "Reference Solution for Binary Search on [3, 8, 12, 17, 23, 31, 38, 42, 56] (target = 31):",
  "• Precondition: Because the array is sorted ascending, comparing arr[mid] with 31 lets us safely discard an entire half at every step.",
  "• Iteration 1: low = 0, high = 8 → mid = floor((0 + 8) / 2) = 4, arr[4] = 23. Since 23 < 31, discard indices 0..4 and set low = 5.",
  "• Iteration 2: low = 5, high = 8 → mid = floor((5 + 8) / 2) = 6, arr[6] = 38. Since 38 > 31, discard indices 6..8 and set high = 5.",
  "• Iteration 3: low = 5, high = 5 → mid = floor((5 + 5) / 2) = 5, arr[5] = 31. Match found at index 5.",
  "• Termination: Search ends at index 5 with 3 middle elements inspected (23, 38, 31).",
].join("\n");
