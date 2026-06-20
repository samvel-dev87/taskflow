import { Router } from "express";
import { validate } from "@common/middleware/validate.middleware";
import * as taskController from "./task.controller";
import { createTaskSchema, listTasksQuerySchema } from "./task.schema";

const router = Router({ mergeParams: true });

router.get("/", validate(listTasksQuerySchema, "query"), taskController.list);
router.post("/", validate(createTaskSchema), taskController.create);

export default router;
