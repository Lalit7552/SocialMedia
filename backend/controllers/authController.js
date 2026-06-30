const User = require("../models/User");
const Otp = require("../models/Otp");
const jwt = require("jsonwebtoken");


// generate otp
const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};


// SEND OTP
exports.sendOtp = async (req, res) => {
  const { phone } = req.body;

  const otp = generateOtp();

  await Otp.findOneAndUpdate(
    { phone },
    {
      otp,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000)
    },
    { upsert: true }
  );

  console.log("OTP:", otp);

  res.json({ success: true, message: "OTP Sent" });
};


// VERIFY OTP
// exports.verifyOtp = async (req, res) => {
//   const { phone, otp } = req.body;

//   const record = await Otp.findOne({ phone });

//   if (!record || record.otp !== otp || record.expiresAt < new Date()) {
//     return res.status(400).json({ message: "Invalid OTP" });
//   }

//   let user = await User.findOne({ phone });

//   let isNewUser = false;

//   if (!user) {
//     user = await User.create({ phone });
//     isNewUser = true;
//   }

//   const token = jwt.sign(
//     { id: user._id },
//     process.env.JWT_SECRET,
//     { expiresIn: "7d" }
//   );

//   res.json({
//     token,
//     isProfileComplete: user.isProfileComplete,
//     isNewUser
//   });
// };


// VERIFY OTP
exports.verifyOtp = async (req, res) => {
  const { phone, otp } = req.body;

  const record = await Otp.findOne({ phone });

  if (!record || record.otp !== otp || record.expiresAt < new Date()) {
    return res.status(400).json({ message: "Invalid OTP" });
  }

  let user = await User.findOne({ phone });

  let isNewUser = false;

  if (!user) {
    user = await User.create({ phone });
    isNewUser = true;
  }

  // ✅ TOKEN WITH ROLE
  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  res.json({
    token,
    role: user.role,
    isProfileComplete: user.isProfileComplete,
    isNewUser
  });
};


// COMPLETE PROFILE
exports.completeProfile = async (req, res) => {
  try {

    const { phone, name, surname, gender, dob, country, state, city, maternityStatus } = req.body;

    const user = await User.findOne({ phone });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.name = name;
    user.surname = surname;
    user.gender = gender;
    user.dob = dob;
    user.country = country;
    user.state = state;
    user.city = city;
    user.maternityStatus = maternityStatus;
    user.isProfileComplete = true;

    await user.save();

    res.json({ success: true });

  } catch (err) {
    res.status(500).json({ message: "Profile save failed" });
  }
};

// GET ALL COMPLETE USERS
exports.getAllUsers = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    const users = await User.find({
      isProfileComplete: true,
      _id: { $ne: currentUserId }
    })
    .select("name surname dob dp friendRequests");

    let currentUser = await User.findById(currentUserId);

    if (!currentUser.friends) currentUser.friends = [];
    if (!currentUser.friendRequests) currentUser.friendRequests = [];

    const userFriends = currentUser.friends;
    const userFriendRequests = currentUser.friendRequests;

    const usersWithStatus = users.map(user => {
      const userRequests = user.friendRequests || [];
      const isFriend = userFriends.some(id => id.toString() === user._id.toString());
      const hasSentRequest = userRequests.some(id => id.toString() === currentUserId);

      return {
        _id: user._id,
        name: user.name,
        surname: user.surname,
        dob: user.dob,
        dp: user.dp,
        isFriend,
        hasSentRequest,
        hasReceivedRequest: userFriendRequests.some(id => id.toString() === user._id.toString())
      };
    });

    res.json(usersWithStatus);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch users" });
  }
};

// SEND FRIEND REQUEST
exports.sendFriendRequest = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { recipientId } = req.body;

    if (!recipientId) {
      return res.status(400).json({ message: "Recipient ID is required" });
    }

    if (currentUserId === recipientId) {
      return res.status(400).json({ message: "Cannot send friend request to yourself" });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ message: "User not found" });
    }

    let currentUser = await User.findById(currentUserId);
    
    // Initialize arrays if they don't exist
    if (!currentUser.friends) currentUser.friends = [];
    if (!recipient.friendRequests) recipient.friendRequests = [];

    // Check if already friends
    const userFriends = currentUser.friends || [];
    if (userFriends.some(id => id.toString() === recipientId)) {
      return res.status(400).json({ message: "Already friends" });
    }

    // Check if already sent request
    const recipientRequests = recipient.friendRequests || [];
    if (recipientRequests.some(id => id.toString() === currentUserId)) {
      return res.status(400).json({ message: "Friend request already sent" });
    }

    // Add request to recipient's friendRequests
    recipient.friendRequests.push(currentUserId);
    await recipient.save();

    res.json({ success: true, message: "Friend request sent" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to send friend request" });
  }
};

// GET FRIEND REQUESTS
exports.getFriendRequests = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    let currentUser = await User.findById(currentUserId);
    
    // Initialize if not exists
    if (!currentUser.friendRequests) currentUser.friendRequests = [];

    await currentUser.populate("friendRequests", "name surname dob dp");

    const requests = currentUser.friendRequests.map(user => ({
      _id: user._id,
      name: user.name,
      surname: user.surname,
      dob: user.dob,
      dp: user.dp
    }));

    res.json(requests);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch friend requests" });
  }
};

// ACCEPT FRIEND REQUEST
exports.acceptFriendRequest = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { requesterId } = req.body;

    if (!requesterId) {
      return res.status(400).json({ message: "Requester ID is required" });
    }

    let currentUser = await User.findById(currentUserId);
    const requester = await User.findById(requesterId);

    if (!requester) {
      return res.status(404).json({ message: "User not found" });
    }

    // Initialize arrays if they don't exist
    if (!currentUser.friendRequests) currentUser.friendRequests = [];
    if (!currentUser.friends) currentUser.friends = [];
    if (!requester.friends) requester.friends = [];

    // Check if request exists
    const hasRequest = currentUser.friendRequests.some(id => id.toString() === requesterId);
    if (!hasRequest) {
      return res.status(400).json({ message: "No friend request from this user" });
    }

    // Remove from friendRequests and add to friends
    currentUser.friendRequests = currentUser.friendRequests.filter(
      id => id.toString() !== requesterId
    );
    currentUser.friends.push(requesterId);

    // Add current user to requester's friends
    requester.friends.push(currentUserId);

    await currentUser.save();
    await requester.save();

    res.json({ success: true, message: "Friend request accepted" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to accept friend request" });
  }
};

// DELETE FRIEND REQUEST
exports.deleteFriendRequest = async (req, res) => {
  try {
    const currentUserId = req.user.id;
    const { requesterId } = req.body;

    if (!requesterId) {
      return res.status(400).json({ message: "Requester ID is required" });
    }

    let currentUser = await User.findById(currentUserId);

    // Initialize if not exists
    if (!currentUser.friendRequests) currentUser.friendRequests = [];

    // Remove from friendRequests
    currentUser.friendRequests = currentUser.friendRequests.filter(
      id => id.toString() !== requesterId
    );

    await currentUser.save();

    res.json({ success: true, message: "Friend request deleted" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete friend request" });
  }
};

// GET FRIENDS
exports.getFriends = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    let currentUser = await User.findById(currentUserId);
    
    // Initialize if not exists
    if (!currentUser.friends) currentUser.friends = [];

    await currentUser.populate("friends", "name surname dob dp");

    const friends = currentUser.friends.map(user => ({
      _id: user._id,
      name: user.name,
      surname: user.surname,
      dob: user.dob,
      dp: user.dp
    }));

    res.json(friends);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch friends" });
  }
};

// GET MY PROFILE
exports.getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate("friends")
      .populate("friendRequests");

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json(user);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch profile" });
  }
};

// GET USER BY ID (for OtherUserProfile)
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    let user = await User.findById(id)
      .select("name surname dp city state country friends posts");

    if (!user) return res.status(404).json({ message: "User not found" });

    // Ensure posts always exist
    if (!user.posts || !Array.isArray(user.posts)) {
      user.posts = [];
    }

    res.json(user);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch user" });
  }
};

// UPDATE DP
exports.updateDp = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    user.dp = req.body.dp;
    await user.save();

    res.json({ success: true });
  } catch {
    res.status(500).json({ message: "DP update failed" });
  }
};

// ADD POST (image / video)
exports.addPost = async (req, res) => {
  try {

    // Safe user fetch
    const user = await User.findById(req.user?.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Ensure posts is always array
    if (!user.posts || !Array.isArray(user.posts)) {
      user.posts = [];
    }

    // Push new post
    user.posts.push({
      url: req.body.url,
      type: req.body.type
    });

    await user.save();

    res.json({ success: true });

  } catch (err) {
    console.log("Add Post Error:", err);
    res.status(500).json({ message: "Post add failed" });
  }
};

// UPDATE PROFILE
exports.updateProfile = async (req, res) => {
  try {

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const { name, surname, city, state, country } = req.body;

    user.name = name ?? user.name;
    user.surname = surname ?? user.surname;
    user.city = city ?? user.city;
    user.state = state ?? user.state;
    user.country = country ?? user.country;

    await user.save();

    res.json({ success: true });

  } catch (err) {
    res.status(500).json({ message: "Profile update failed" });
  }
};
// ADMIN LOGIN
exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 🔹 find admin by email
    let admin = await User.findOne({ email });

    // 🔹 agar exist nahi karta → auto create from ENV
    if (!admin) {

      if (
        email === process.env.DEFAULT_ADMIN_EMAIL &&
        password === process.env.DEFAULT_ADMIN_PASSWORD
      ) {
        admin = await User.create({
          email: process.env.DEFAULT_ADMIN_EMAIL,
          password: process.env.DEFAULT_ADMIN_PASSWORD,
          role: "admin"
        });
      } else {
        return res.status(403).json({ message: "Admin not found" });
      }
    }

    // 🔹 ensure role admin hai
    if (admin.role !== "admin") {
      return res.status(403).json({ message: "Not Admin" });
    }

    // 🔹 password check
    if (admin.password !== password) {
      return res.status(401).json({ message: "Invalid password" });
    }

    const token = jwt.sign(
      { id: admin._id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ token, role: admin.role });

  } catch {
    res.status(500).json({ message: "Admin login failed" });
  }
};