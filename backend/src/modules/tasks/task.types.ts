import type { TaskCategory, TaskPriority } from "@prisma/client";

export interface TaskUserDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface TaskParentDto {
  id: string;
  title: string;
}

export interface BoardColumnDto {
  id: string;
  projectId: string;
  name: string;
  color: string;
  position: number;
  isDone: boolean;
}

export interface SubtaskDto {
  id: string;
  ticketNumber: number;
  ticketKey: string;
  title: string;
  columnId: string;
  column: BoardColumnDto;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: Date | null;
  isArchived: boolean;
  assigneeId: string | null;
  assignee: TaskUserDto | null;
}

export interface TaskDto {
  id: string;
  projectId: string;
  ticketNumber: number;
  ticketKey: string;
  createdById: string;
  parentTaskId: string | null;
  parentTask: TaskParentDto | null;
  title: string;
  description: string | null;
  columnId: string;
  column: BoardColumnDto;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: Date | null;
  position: number;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
  createdBy: TaskUserDto;
  assigneeId: string | null;
  assignee: TaskUserDto | null;
  subtaskCount: number;
  subtasks?: SubtaskDto[];
}

export interface CreateTaskDto {
  title: string;
  description?: string;
  columnId?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: string;
  assigneeId?: string;
  parentTaskId?: string;
}

export interface UpdateTaskDto {
  title?: string;
  description?: string | null;
  columnId?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: string | null;
  isArchived?: boolean;
  assigneeId?: string | null;
  parentTaskId?: string | null;
}

export interface UpdateTaskColumnDto {
  columnId: string;
}

export interface UpdateTaskPositionDto {
  position: number;
  columnId?: string;
}

export interface MoveTaskDto {
  columnId: string;
  index: number;
}

export interface ListTasksQuery {
  page?: number;
  limit?: number;
  search?: string;
  columnId?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  assigneeId?: string;
  includeArchived?: boolean;
  rootOnly?: boolean;
}
