import type { TaskPriority } from "../types/task.types";

export interface PriorityConfig {
  label: string;
  color: string;
  borderColor: string;
  bgColor: string;
}

export const PRIORITY_CONFIG: Record<TaskPriority, PriorityConfig> = {
  LOW: { label: "Low", color: "#64748b", borderColor: "#cbd5e1", bgColor: "#f8fafc" },
  MEDIUM: { label: "Medium", color: "#3b82f6", borderColor: "#93c5fd", bgColor: "#eff6ff" },
  HIGH: { label: "High", color: "#f59e0b", borderColor: "#fcd34d", bgColor: "#fffbeb" },
  URGENT: { label: "Urgent", color: "#ef4444", borderColor: "#fca5a5", bgColor: "#fef2f2" },
};

export function getPriorityConfig(priority: TaskPriority | undefined | null): PriorityConfig {
  if (priority && priority in PRIORITY_CONFIG) {
    return PRIORITY_CONFIG[priority];
  }
  return PRIORITY_CONFIG.MEDIUM;
}

export function isDueOverdue(dueDate: string | null): boolean {
  if (!dueDate) return false;
  const due = new Date(dueDate);
  due.setHours(23, 59, 59, 999);
  return due.getTime() < Date.now();
}

export function isDueSoon(dueDate: string | null): boolean {
  if (!dueDate || isDueOverdue(dueDate)) return false;
  const due = new Date(dueDate);
  const inThreeDays = Date.now() + 3 * 24 * 60 * 60 * 1000;
  return due.getTime() <= inThreeDays;
}

export function formatDueDate(dueDate: string): string {
  return new Date(dueDate).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
