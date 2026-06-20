export interface BoardColumn {
  id: string;
  projectId: string;
  name: string;
  color: string;
  position: number;
  isDone: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBoardColumnPayload {
  name: string;
  color?: string;
}

export interface UpdateBoardColumnPayload {
  name?: string;
  color?: string;
}

export interface DeleteBoardColumnPayload {
  moveToColumnId?: string;
}

export interface ReorderBoardColumnsPayload {
  columnIds: string[];
}

export const COLUMN_COLOR_PRESETS = [
  "#6366f1",
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
  "#f59e0b",
  "#22c55e",
  "#64748b",
];
