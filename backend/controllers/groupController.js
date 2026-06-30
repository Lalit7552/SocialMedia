const Group = require("../models/Group");
const User = require("../models/User");
const GroupMessage = require("../models/GroupMessage");

const getCurrentUserId = (req) => req.user?.id || req.user?._id;

const includesUser = (list, userId) =>
  list.some((id) => id.toString() === userId.toString());

exports.createGroup = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { name, description, image } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Group name is required" });
    }

    const group = await Group.create({
      name: name.trim(),
      description: description?.trim() || "",
      image: image?.trim() || "",
      creator: currentUserId,
      admins: [currentUserId],
      members: [currentUserId]
    });

    res.json({ success: true, group });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create group" });
  }
};

exports.updateGroupImage = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { groupId } = req.params;
    const { image } = req.body;

    if (!image || !image.trim()) {
      return res.status(400).json({ message: "Group image is required" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    if (!includesUser(group.admins, currentUserId)) {
      return res.status(403).json({ message: "Only admins can update group image" });
    }

    group.image = image.trim();
    await group.save();

    res.json({
      success: true,
      message: "Group image updated",
      group: {
        _id: group._id,
        image: group.image
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update group image" });
  }
};

exports.updateGroupDetails = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { groupId } = req.params;
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: "Group name is required" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    if (!includesUser(group.admins, currentUserId)) {
      return res.status(403).json({ message: "Only admins can update group details" });
    }

    group.name = name.trim();
    group.description = description?.trim() || "";
    await group.save();

    res.json({
      success: true,
      message: "Group updated",
      group: {
        _id: group._id,
        name: group.name,
        description: group.description
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update group details" });
  }
};

exports.getMyGroups = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);

    const groups = await Group.find({ members: currentUserId })
      .populate("creator", "name surname dp")
      .populate("members", "name surname dp")
      .sort({ createdAt: -1 });

    const mapped = groups.map((group) => ({
      _id: group._id,
      name: group.name,
      description: group.description,
      image: group.image || "",
      creator: group.creator,
      members: group.members,
      membersCount: group.members.length,
      isAdmin: includesUser(group.admins, currentUserId)
    }));

    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch groups" });
  }
};

exports.getGroupInvitations = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);

    const groups = await Group.find({
      invitations: {
        $elemMatch: {
          user: currentUserId,
          status: "pending"
        }
      }
    })
      .populate("creator", "name surname dp")
      .sort({ createdAt: -1 });

    const invitations = groups.map((group) => ({
      _id: group._id,
      name: group.name,
      description: group.description,
      image: group.image || "",
      creator: group.creator
    }));

    res.json(invitations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch invitations" });
  }
};

exports.getDiscoverGroups = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);

    const groups = await Group.find({ members: { $ne: currentUserId } })
      .populate("creator", "name surname dp")
      .sort({ createdAt: -1 })
      .limit(100);

    const mapped = groups.map((group) => {
      const joinRequest = group.joinRequests.find(
        (request) => request.user.toString() === currentUserId.toString()
      );
      const invite = group.invitations.find(
        (invitation) =>
          invitation.user.toString() === currentUserId.toString() &&
          invitation.status === "pending"
      );

      return {
        _id: group._id,
        name: group.name,
        description: group.description,
        image: group.image || "",
        creator: group.creator,
        membersCount: group.members.length,
        hasPendingInvite: Boolean(invite),
        joinRequestStatus: joinRequest?.status || null
      };
    });

    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch discover groups" });
  }
};

exports.inviteFriendToGroup = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { groupId } = req.params;
    const { friendId } = req.body;

    if (!friendId) {
      return res.status(400).json({ message: "Friend ID is required" });
    }

    const [group, currentUser, friendUser] = await Promise.all([
      Group.findById(groupId),
      User.findById(currentUserId),
      User.findById(friendId)
    ]);

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }
    if (!friendUser) {
      return res.status(404).json({ message: "Friend not found" });
    }

    if (!includesUser(group.admins, currentUserId)) {
      return res.status(403).json({ message: "Only admins can send invites" });
    }

    const isFriend = includesUser(currentUser.friends || [], friendId);
    if (!isFriend) {
      return res
        .status(400)
        .json({ message: "You can only invite users from your friend list" });
    }

    if (includesUser(group.members, friendId)) {
      return res.status(400).json({ message: "User is already a member" });
    }

    const existingInvite = group.invitations.find(
      (invite) => invite.user.toString() === friendId.toString()
    );

    if (existingInvite && existingInvite.status === "pending") {
      return res.status(400).json({ message: "Invite already sent" });
    }

    if (existingInvite) {
      existingInvite.status = "pending";
      existingInvite.invitedBy = currentUserId;
      existingInvite.respondedAt = null;
    } else {
      group.invitations.push({
        user: friendId,
        invitedBy: currentUserId,
        status: "pending"
      });
    }

    const existingJoinRequest = group.joinRequests.find(
      (request) =>
        request.user.toString() === friendId.toString() &&
        request.status === "pending"
    );

    if (existingJoinRequest) {
      existingJoinRequest.status = "rejected";
      existingJoinRequest.reviewedBy = currentUserId;
      existingJoinRequest.reviewedAt = new Date();
    }

    await group.save();
    res.json({ success: true, message: "Group invite sent" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to send invite" });
  }
};

exports.respondToGroupInvitation = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { groupId } = req.params;
    const { action } = req.body;

    if (!["accept", "reject"].includes(action)) {
      return res.status(400).json({ message: "Invalid action" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    const invitation = group.invitations.find(
      (invite) =>
        invite.user.toString() === currentUserId.toString() &&
        invite.status === "pending"
    );

    if (!invitation) {
      return res.status(404).json({ message: "No pending invitation found" });
    }

    invitation.status = action === "accept" ? "accepted" : "rejected";
    invitation.respondedAt = new Date();

    if (action === "accept" && !includesUser(group.members, currentUserId)) {
      group.members.push(currentUserId);
    }

    await group.save();
    res.json({
      success: true,
      message:
        action === "accept"
          ? "You are now a group member"
          : "Invitation rejected"
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to respond to invitation" });
  }
};

exports.requestToJoinGroup = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { groupId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    if (includesUser(group.members, currentUserId)) {
      return res.status(400).json({ message: "You are already a member" });
    }

    const hasPendingInvite = group.invitations.some(
      (invite) =>
        invite.user.toString() === currentUserId.toString() &&
        invite.status === "pending"
    );

    if (hasPendingInvite) {
      return res
        .status(400)
        .json({ message: "You already have an invitation for this group" });
    }

    const existingRequest = group.joinRequests.find(
      (request) => request.user.toString() === currentUserId.toString()
    );

    if (existingRequest && existingRequest.status === "pending") {
      return res.status(400).json({ message: "Join request already sent" });
    }

    if (existingRequest) {
      existingRequest.status = "pending";
      existingRequest.reviewedBy = null;
      existingRequest.reviewedAt = null;
    } else {
      group.joinRequests.push({
        user: currentUserId,
        status: "pending"
      });
    }

    await group.save();
    res.json({ success: true, message: "Join request sent for admin approval" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to send join request" });
  }
};

exports.getPendingJoinRequests = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { groupId } = req.params;

    const group = await Group.findById(groupId).populate(
      "joinRequests.user",
      "name surname dp"
    );

    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    if (!includesUser(group.admins, currentUserId)) {
      return res.status(403).json({ message: "Only admins can view join requests" });
    }

    const pendingRequests = group.joinRequests
      .filter((request) => request.status === "pending" && request.user)
      .map((request) => ({
        user: request.user
      }));

    res.json(pendingRequests);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch join requests" });
  }
};

exports.reviewJoinRequest = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { groupId, requesterId } = req.params;
    const { action } = req.body;

    if (!["accept", "reject"].includes(action)) {
      return res.status(400).json({ message: "Invalid action" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    if (!includesUser(group.admins, currentUserId)) {
      return res
        .status(403)
        .json({ message: "Only group admins can review join requests" });
    }

    const request = group.joinRequests.find(
      (joinRequest) =>
        joinRequest.user.toString() === requesterId.toString() &&
        joinRequest.status === "pending"
    );

    if (!request) {
      return res.status(404).json({ message: "Pending request not found" });
    }

    request.status = action === "accept" ? "accepted" : "rejected";
    request.reviewedBy = currentUserId;
    request.reviewedAt = new Date();

    if (action === "accept" && !includesUser(group.members, requesterId)) {
      group.members.push(requesterId);
    }

    await group.save();
    res.json({
      success: true,
      message:
        action === "accept" ? "Join request accepted" : "Join request rejected"
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to review join request" });
  }
};

exports.getGroupMessages = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { groupId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    if (!includesUser(group.members, currentUserId)) {
      return res.status(403).json({ message: "Only group members can view messages" });
    }

    await GroupMessage.updateMany(
      {
        group: groupId,
        sender: { $ne: currentUserId },
        seenBy: { $ne: currentUserId }
      },
      {
        $addToSet: { seenBy: currentUserId }
      }
    );

    const messages = await GroupMessage.find({ group: groupId })
      .populate("sender", "name surname dp")
      .sort({ createdAt: 1 });

    res.json({ success: true, messages });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch group messages" });
  }
};

exports.sendGroupMessage = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { groupId } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Message text is required" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    if (!includesUser(group.members, currentUserId)) {
      return res.status(403).json({ message: "Only group members can send messages" });
    }

    const message = await GroupMessage.create({
      group: groupId,
      sender: currentUserId,
      text: text.trim(),
      seenBy: [currentUserId]
    });

    await message.populate("sender", "name surname dp");

    res.json({ success: true, message });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to send group message" });
  }
};
