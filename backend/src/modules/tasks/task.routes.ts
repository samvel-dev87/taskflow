import { Router } from "express";
import { authenticate } from "@modules/auth/auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import * as taskController from "./task.controller";
import commentTaskRoutes from "@modules/comments/comment-task.routes";
import attachmentTaskRoutes from "@modules/attachments/attachment-task.routes";
import {
  addAssigneeSchema,
  taskAssigneeParamSchema,
  taskParamSchema,
  moveTaskSchema,
  updateTaskPositionSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from "./task.schema";

const router = Router();

router.use(authenticate);

router.use(
  "/:taskId/comments",
  validate(taskParamSchema, "params"),
  commentTaskRoutes,
);

router.use(
  "/:taskId/attachments",
  validate(taskParamSchema, "params"),
  attachmentTaskRoutes,
);

router.get("/:taskId", validate(taskParamSchema, "params"), taskController.getById);

router.patch(
  "/:taskId",
  validate(taskParamSchema, "params"),
  validate(updateTaskSchema),
  taskController.update,
);

router.delete("/:taskId", validate(taskParamSchema, "params"), taskController.remove);

router.patch(
  "/:taskId/status",
  validate(taskParamSchema, "params"),
  validate(updateTaskStatusSchema),
  taskController.updateStatus,
);

router.patch(
  "/:taskId/position",
  validate(taskParamSchema, "params"),
  validate(updateTaskPositionSchema),
  taskController.updatePosition,
);

router.patch(
  "/:taskId/move",
  validate(taskParamSchema, "params"),
  validate(moveTaskSchema),
  taskController.move,
);

router.post(
  "/:taskId/assignees",
  validate(taskParamSchema, "params"),
  validate(addAssigneeSchema),
  taskController.addAssignee,
);

router.delete(
  "/:taskId/assignees/:userId",
  validate(taskAssigneeParamSchema, "params"),
  taskController.removeAssignee,
);

export default router;
