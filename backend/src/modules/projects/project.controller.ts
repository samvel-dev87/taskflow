import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendCreated, sendNoContent, sendSuccess } from "@common/utils/api-response.util";
import * as projectService from "./project.service";
import type { CreateProjectDto, ListProjectsQuery, UpdateProjectDto } from "./project.types";

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const project = await projectService.createProject(
    req.params["id"]!,
    req.user!.sub,
    req.body as CreateProjectDto,
  );
  sendCreated(res, { project }, "Project created successfully");
});

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await projectService.listProjects(
    req.params["id"]!,
    req.user!.sub,
    req.query as ListProjectsQuery,
  );
  sendSuccess(res, result, "Projects retrieved successfully");
});

export const getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const project = await projectService.getProject(
    req.params["id"]!,
    req.params["projectId"]!,
    req.user!.sub,
  );
  sendSuccess(res, { project }, "Project retrieved successfully");
});

export const update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const project = await projectService.updateProject(
    req.params["id"]!,
    req.params["projectId"]!,
    req.user!.sub,
    req.body as UpdateProjectDto,
  );
  sendSuccess(res, { project }, "Project updated successfully");
});

export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await projectService.deleteProject(req.params["id"]!, req.params["projectId"]!, req.user!.sub);
  sendNoContent(res);
});

export const archive = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const project = await projectService.archiveProject(
    req.params["id"]!,
    req.params["projectId"]!,
    req.user!.sub,
    true,
  );
  sendSuccess(res, { project }, "Project archived successfully");
});

export const unarchive = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const project = await projectService.archiveProject(
    req.params["id"]!,
    req.params["projectId"]!,
    req.user!.sub,
    false,
  );
  sendSuccess(res, { project }, "Project restored successfully");
});
