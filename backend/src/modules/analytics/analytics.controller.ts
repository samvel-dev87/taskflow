import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendSuccess } from "@common/utils/api-response.util";
import * as analyticsService from "./analytics.service";
import type { DashboardQuery } from "./analytics.types";

export const getDashboard = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const analytics = await analyticsService.getDashboardAnalytics(
    req.user!.sub,
    req.query as DashboardQuery,
  );
  sendSuccess(res, { analytics }, "Dashboard analytics retrieved successfully");
});
