const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");

const {
  sendMessage,
  getChatHistory,
  getChatUsers
} = require("../controllers/messageController");

router.post("/send", authMiddleware, sendMessage);

router.get("/history/:userId", authMiddleware, getChatHistory);

router.get("/chat-users", authMiddleware, getChatUsers);

module.exports = router;