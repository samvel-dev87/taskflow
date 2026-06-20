import type { TaskCategory, TaskPriority } from "@prisma/client";

export interface TaskUserDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface TaskAssigneeDto {
  id: string;
  userId: string;
  assignedAt: Date;
  user: TaskUserDto;
}

export interface BoardColumnDto {
  id: string;
  projectId: string;
  name: string;
  color: string;
  position: number;
  isDone: boolean;
}

export interface TaskDto {
  id: string;
  projectId: string;
  createdById: string;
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
  assignees: TaskAssigneeDto[];
}

export interface CreateTaskDto {
  title: string;
  description?: string;
  columnId?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: string;
  assigneeIds?: string[];
}

export interface UpdateTaskDto {
  title?: string;
  description?: string | null;
  columnId?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: string | null;
  isArchived?: boolean;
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

export interface AddAssigneeDto {
  userId: string;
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
}
