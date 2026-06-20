import { Router } from "express";
import { authenticate } from "@modules/auth/auth.middleware";
import { validate } from "@common/middleware/validate.middleware";
import * as friendsController from "./friends.controller";
import {
  friendRequestIdParamSchema,
  friendUserIdParamSchema,
  respondFriendRequestSchema,
  sendFriendRequestSchema,
} from "./friends.schema";

const router = Router();

router.use(authenticate);

router.get("/", friendsController.listFriends);
router.get("/requests", friendsController.listRequests);
router.get("/suggestions", friendsController.listSuggestions);
router.post("/requests", validate(sendFriendRequestSchema), friendsController.sendRequest);
router.patch(
  "/requests/:id",
  validate(friendRequestIdParamSchema, "params"),
  validate(respondFriendRequestSchema),
  friendsController.respondRequest,
);
router.delete(
  "/:userId",
  validate(friendUserIdParamSchema, "params"),
  friendsController.removeFriend,
);

export default router;
