import { Router } from "express";
import { authenticate } from "@modules/auth/auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import * as analyticsController from "./analytics.controller";
import { dashboardQuerySchema } from "./analytics.schema";

const router = Router();

router.use(authenticate);

router.get(
  "/dashboard",
  validate(dashboardQuerySchema, "query"),
  analyticsController.getDashboard,
);

export default router;
