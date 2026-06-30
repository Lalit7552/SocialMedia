const LiveSession = require("../models/LiveSession");
const User = require("../models/User");

const getCurrentUserId = (req) => req.user?.id || req.user?._id;

exports.startLive = async (req, res) => {
  try {
    const hostId = getCurrentUserId(req);

    const existing = await LiveSession.findOne({ host: hostId, isActive: true });
    if (existing) {
      return res.json({ success: true, session: existing });
    }

    const session = await LiveSession.create({
      host: hostId,
      viewers: [],
      isActive: true
    });

    const populated = await LiveSession.findById(session._id).populate(
      "host",
      "name surname dp"
    );

    res.json({ success: true, session: populated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to start live session" });
  }
};

exports.endLive = async (req, res) => {
  try {
    const hostId = getCurrentUserId(req);
    const { sessionId } = req.params;

    const session = await LiveSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, message: "Live session not found" });
    }

    if (session.host.toString() !== hostId.toString()) {
      return res.status(403).json({ success: false, message: "Only host can end live session" });
    }

    session.isActive = false;
    session.endedAt = new Date();
    await session.save();

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to end live session" });
  }
};

exports.getMyActiveLive = async (req, res) => {
  try {
    const hostId = getCurrentUserId(req);
    const session = await LiveSession.findOne({ host: hostId, isActive: true }).populate(
      "host",
      "name surname dp"
    );
    res.json({ success: true, session });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to fetch active live session" });
  }
};

exports.getFriendsLiveSessions = async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const currentUser = await User.findById(currentUserId).select("friends");

    const sessions = await LiveSession.find({
      isActive: true,
      host: { $in: currentUser.friends || [] }
    })
      .populate("host", "name surname dp")
      .sort({ startedAt: -1 });

    res.json({ success: true, sessions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Failed to fetch friends live sessions" });
  }
};
