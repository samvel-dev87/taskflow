export interface DefaultBoardColumn {
  name: string;
  color: string;
  position: number;
  isDone: boolean;
  legacyStatus: "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE";
}

export const DEFAULT_BOARD_COLUMNS: DefaultBoardColumn[] = [
  { name: "To Do", color: "#6366f1", position: 0, isDone: false, legacyStatus: "TODO" },
  { name: "In Progress", color: "#3b82f6", position: 1, isDone: false, legacyStatus: "IN_PROGRESS" },
  { name: "Review", color: "#f59e0b", position: 2, isDone: false, legacyStatus: "REVIEW" },
  { name: "Done", color: "#22c55e", position: 3, isDone: true, legacyStatus: "DONE" },
];
