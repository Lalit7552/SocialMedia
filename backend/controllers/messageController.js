const Message = require("../models/Message");


// SEND MESSAGE
exports.sendMessage = async (req, res) => {
  try {

    const { receiverId, text } = req.body;
    const senderId = req.user.id;

    const newMessage = await Message.create({
      sender: senderId,
      receiver: receiverId,
      text
    });

    res.json({
      success: true,
      message: newMessage
    });

  } catch {
    res.status(500).json({
      success: false,
      message: "Message send failed"
    });
  }
};


// GET CHAT HISTORY
exports.getChatHistory = async (req, res) => {
  try {

    const myId = req.user.id;
    const otherUserId = req.params.userId;

    // Mark messages from the other user as seen
    await Message.updateMany(
      { sender: otherUserId, receiver: myId, seen: false },
      { $set: { seen: true } }
    );

    const messages = await Message.find({
      $or: [
        { sender: myId, receiver: otherUserId },
        { sender: otherUserId, receiver: myId }
      ]
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      messages
    });

  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to load chat history"
    });
  }
};


// GET CHAT USERS
exports.getChatUsers = async (req, res) => {
  try {

    const myId = req.user.id;

    const messages = await Message.find({
      $or: [
        { sender: myId },
        { receiver: myId }
      ]
    })
    .sort({ createdAt: -1 })
    .populate("sender receiver", "name surname dp");

    const usersMap = {};

    messages.forEach(msg => {

      const otherUser =
        msg.sender._id.toString() === myId
          ? msg.receiver
          : msg.sender;

      usersMap[otherUser._id] = {
        _id: otherUser._id,
        name: otherUser.name,
        surname: otherUser.surname,
        dp: otherUser.dp,
        lastMessage: msg.text,
        time: msg.createdAt
      };
    });

    res.json({
      success: true,
      chats: Object.values(usersMap)
    });

  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to load chat users"
    });
  }
};
