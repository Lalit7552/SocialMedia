const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");

const authController = require("../controllers/authController");
const adminMiddleware = require("../middleware/adminMiddleware");


// ✅ Auth Middleware (with role)
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.id || decoded._id,
      role: decoded.role
    };

    next();

  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
};


// ================= AUTH =================
router.post("/send-otp", authController.sendOtp);
router.post("/verify-otp", authController.verifyOtp);
router.post("/complete-profile", authMiddleware, authController.completeProfile);

// ✅ ADMIN LOGIN
router.post("/admin-login", authController.adminLogin);


// ================= USERS =================
router.get("/users", authMiddleware, authController.getAllUsers);
router.get("/me", authMiddleware, authController.getMyProfile);
router.get("/user/:id", authMiddleware, authController.getUserById);


// ================= FRIENDS =================
router.post("/send-friend-request", authMiddleware, authController.sendFriendRequest);
router.get("/friend-requests", authMiddleware, authController.getFriendRequests);
router.post("/accept-friend-request", authMiddleware, authController.acceptFriendRequest);
router.delete("/friend-request", authMiddleware, authController.deleteFriendRequest);
router.get("/friends", authMiddleware, authController.getFriends);


// ================= PROFILE =================
router.post("/update-dp", authMiddleware, authController.updateDp);
router.post("/update-profile", authMiddleware, authController.updateProfile);


// ================= POSTS =================
router.post("/add-post", authMiddleware, authController.addPost);


// ================= ADMIN =================
router.get(
  "/admin/dashboard",
  authMiddleware,
  adminMiddleware,
  (req, res) => {
    res.json({ message: "Welcome Admin Dashboard" });
  }
);


module.exports = router;