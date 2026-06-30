const express = require("express");
const auth = require("../middleware/auth");
const liveController = require("../controllers/liveController");

const router = express.Router();

router.post("/start", auth, liveController.startLive);
router.post("/end/:sessionId", auth, liveController.endLive);
router.get("/my-active", auth, liveController.getMyActiveLive);
router.get("/friends", auth, liveController.getFriendsLiveSessions);

module.exports = router;
