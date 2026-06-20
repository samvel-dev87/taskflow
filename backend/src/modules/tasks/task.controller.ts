import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendCreated, sendNoContent, sendSuccess } from "@common/utils/api-response.util";
import * as taskService from "./task.service";
import type {
  AddAssigneeDto,
  CreateTaskDto,
  ListTasksQuery,
  UpdateTaskDto,
  MoveTaskDto,
  UpdateTaskColumnDto,
  UpdateTaskPositionDto,
} from "./task.types";

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const task = await taskService.createTask(
    req.params["id"]!,
    req.params["projectId"]!,
    req.user!.sub,
    req.body as CreateTaskDto,
  );
  sendCreated(res, { task }, "Task created successfully");
});

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await taskService.listTasks(
    req.params["id"]!,
    req.params["projectId"]!,
    req.user!.sub,
    req.query as ListTasksQuery,
  );
  sendSuccess(res, result, "Tasks retrieved successfully");
});

export const getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const task = await taskService.getTask(req.params["taskId"]!, req.user!.sub);
  sendSuccess(res, { task }, "Task retrieved successfully");
});

export const update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const task = await taskService.updateTask(
    req.params["taskId"]!,
    req.user!.sub,
    req.body as UpdateTaskDto,
  );
  sendSuccess(res, { task }, "Task updated successfully");
});

export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await taskService.deleteTask(req.params["taskId"]!, req.user!.sub);
  sendNoContent(res);
});

export const updateStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const task = await taskService.updateTaskColumn(
    req.params["taskId"]!,
    req.user!.sub,
    req.body as UpdateTaskColumnDto,
  );
  sendSuccess(res, { task }, "Task column updated successfully");
});

export const updatePosition = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const task = await taskService.updateTaskPosition(
    req.params["taskId"]!,
    req.user!.sub,
    req.body as UpdateTaskPositionDto,
  );
  sendSuccess(res, { task }, "Task position updated successfully");
});

export const move = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const task = await taskService.moveTask(
    req.params["taskId"]!,
    req.user!.sub,
    req.body as MoveTaskDto,
  );
  sendSuccess(res, { task }, "Task moved successfully");
});

export const addAssignee = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const task = await taskService.addAssignee(
    req.params["taskId"]!,
    req.user!.sub,
    req.body as AddAssigneeDto,
  );
  sendSuccess(res, { task }, "Assignee added successfully");
});

export const removeAssignee = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const task = await taskService.removeAssignee(
    req.params["taskId"]!,
    req.user!.sub,
    req.params["userId"]!,
  );
  sendSuccess(res, { task }, "Assignee removed successfully");
});
