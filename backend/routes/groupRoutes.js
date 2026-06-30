const express = require("express");
const auth = require("../middleware/auth");
const groupController = require("../controllers/groupController");

const router = express.Router();

router.post("/", auth, groupController.createGroup);
router.get("/my", auth, groupController.getMyGroups);
router.get("/discover", auth, groupController.getDiscoverGroups);
router.get("/invitations", auth, groupController.getGroupInvitations);

router.post("/:groupId/invite", auth, groupController.inviteFriendToGroup);
router.post(
  "/:groupId/invitations/respond",
  auth,
  groupController.respondToGroupInvitation
);
router.post("/:groupId/join-request", auth, groupController.requestToJoinGroup);
router.get(
  "/:groupId/join-requests",
  auth,
  groupController.getPendingJoinRequests
);
router.post(
  "/:groupId/join-requests/:requesterId/review",
  auth,
  groupController.reviewJoinRequest
);
router.get("/:groupId/messages", auth, groupController.getGroupMessages);
router.post("/:groupId/messages", auth, groupController.sendGroupMessage);
router.patch("/:groupId/image", auth, groupController.updateGroupImage);
router.patch("/:groupId", auth, groupController.updateGroupDetails);

module.exports = router;
