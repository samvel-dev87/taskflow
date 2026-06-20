import { Router } from "express";
import { Role } from "@prisma/client";
import { validate } from "@common/middleware/validate.middleware";
import { requireWorkspaceRole } from "@modules/workspaces/workspace.middleware";
import taskProjectRoutes from "@modules/tasks/task-project.routes";
import boardColumnRoutes from "@modules/board-columns/board-column.routes";
import * as projectController from "./project.controller";
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectParamSchema,
  updateProjectSchema,
} from "./project.schema";

const router = Router({ mergeParams: true });

router.get("/", validate(listProjectsQuerySchema, "query"), projectController.list);

router.post(
  "/",
  validate(createProjectSchema),
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  projectController.create,
);

router.get("/:projectId", validate(projectParamSchema, "params"), projectController.getById);

router.use("/:projectId/tasks", taskProjectRoutes);
router.use("/:projectId/board-columns", boardColumnRoutes);

router.patch(
  "/:projectId",
  validate(projectParamSchema, "params"),
  validate(updateProjectSchema),
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  projectController.update,
);

router.delete(
  "/:projectId",
  validate(projectParamSchema, "params"),
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  projectController.remove,
);

router.post(
  "/:projectId/archive",
  validate(projectParamSchema, "params"),
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  projectController.archive,
);

router.post(
  "/:projectId/unarchive",
  validate(projectParamSchema, "params"),
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  projectController.unarchive,
);

export default router;
