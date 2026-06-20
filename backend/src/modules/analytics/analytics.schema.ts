import { z } from "zod";

export const dashboardQuerySchema = z.object({
  workspaceId: z.string().uuid("Invalid workspace ID").optional(),
});
