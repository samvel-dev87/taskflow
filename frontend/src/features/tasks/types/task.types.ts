import type { BoardColumn } from "@features/board-columns/types/board-column.types";

export type { BoardColumn };
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type TaskCategory = "BUG" | "FEATURE" | "IMPROVEMENT" | "TASK" | "CHORE";

export interface TaskUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface TaskAssignee {
  id: string;
  userId: string;
  assignedAt: string;
  user: TaskUser;
}

export interface Task {
  id: string;
  projectId: string;
  createdById: string;
  title: string;
  description: string | null;
  columnId: string;
  column: BoardColumn;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: string | null;
  position: number;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: TaskUser;
  assignees: TaskAssignee[];
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  columnId?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: string;
  assigneeIds?: string[];
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string | null;
  columnId?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: string | null;
  isArchived?: boolean;
}

export interface MoveTaskPayload {
  columnId: string;
  index: number;
}

export interface PaginatedTasks {
  items: Task[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export const TASK_PRIORITIES: { value: TaskPriority; label: string; color: string }[] = [
  { value: "LOW", label: "Low", color: "default" },
  { value: "MEDIUM", label: "Medium", color: "blue" },
  { value: "HIGH", label: "High", color: "orange" },
  { value: "URGENT", label: "Urgent", color: "red" },
];

export const TASK_CATEGORIES: { value: TaskCategory; label: string; color: string }[] = [
  { value: "BUG", label: "Bug", color: "red" },
  { value: "FEATURE", label: "Feature", color: "purple" },
  { value: "IMPROVEMENT", label: "Improvement", color: "blue" },
  { value: "TASK", label: "Task", color: "default" },
  { value: "CHORE", label: "Chore", color: "gold" },
];
