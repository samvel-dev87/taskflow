import { Router } from "express";
import { Role } from "@prisma/client";
import { validate } from "@common/middleware/validate.middleware";
import { requireWorkspaceRole } from "@modules/workspaces/workspace.middleware";
import * as boardColumnController from "./board-column.controller";
import {
  boardColumnParamSchema,
  createBoardColumnSchema,
  deleteBoardColumnSchema,
  projectBoardColumnParamSchema,
  reorderBoardColumnsSchema,
  updateBoardColumnSchema,
} from "./board-column.schema";

const router = Router({ mergeParams: true });

router.get(
  "/",
  validate(projectBoardColumnParamSchema, "params"),
  boardColumnController.list,
);

router.post(
  "/",
  validate(projectBoardColumnParamSchema, "params"),
  validate(createBoardColumnSchema),
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  boardColumnController.create,
);

router.put(
  "/reorder",
  validate(projectBoardColumnParamSchema, "params"),
  validate(reorderBoardColumnsSchema),
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  boardColumnController.reorder,
);

router.patch(
  "/:columnId",
  validate(boardColumnParamSchema, "params"),
  validate(updateBoardColumnSchema),
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  boardColumnController.update,
);

router.delete(
  "/:columnId",
  validate(boardColumnParamSchema, "params"),
  validate(deleteBoardColumnSchema),
  requireWorkspaceRole(Role.OWNER, Role.ADMIN),
  boardColumnController.remove,
);

export default router;
