import type { Request, Response } from "express";
import { asyncHandler } from "@common/utils/async-handler.util";
import { sendCreated, sendNoContent, sendSuccess } from "@common/utils/api-response.util";
import * as boardColumnService from "./board-column.service";
import type {
  CreateBoardColumnDto,
  DeleteBoardColumnDto,
  ReorderBoardColumnsDto,
  UpdateBoardColumnDto,
} from "./board-column.types";

export const list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const columns = await boardColumnService.listColumns(
    req.params["id"]!,
    req.params["projectId"]!,
    req.user!.sub,
  );
  sendSuccess(res, { columns }, "Board columns retrieved successfully");
});

export const create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const column = await boardColumnService.createColumn(
    req.params["id"]!,
    req.params["projectId"]!,
    req.user!.sub,
    req.body as CreateBoardColumnDto,
  );
  sendCreated(res, { column }, "Board column created successfully");
});

export const update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const column = await boardColumnService.updateColumn(
    req.params["id"]!,
    req.params["projectId"]!,
    req.params["columnId"]!,
    req.user!.sub,
    req.body as UpdateBoardColumnDto,
  );
  sendSuccess(res, { column }, "Board column updated successfully");
});

export const remove = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  await boardColumnService.deleteColumn(
    req.params["id"]!,
    req.params["projectId"]!,
    req.params["columnId"]!,
    req.user!.sub,
    req.body as DeleteBoardColumnDto,
  );
  sendNoContent(res);
});

export const reorder = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const columns = await boardColumnService.reorderColumns(
    req.params["id"]!,
    req.params["projectId"]!,
    req.user!.sub,
    req.body as ReorderBoardColumnsDto,
  );
  sendSuccess(res, { columns }, "Board columns reordered successfully");
});
