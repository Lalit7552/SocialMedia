require("dotenv").config()
const express = require("express")
const cors = require("cors")
const mongoose = require("mongoose")
const http = require("http")
const { Server } = require("socket.io")

const uploadRoute = require("./routes/uploadRoute")
const authRoutes = require("./routes/authRoutes")
const messageRoutes = require("./routes/messageRoutes")
const groupRoutes = require("./routes/groupRoutes")
const liveRoutes = require("./routes/liveRoutes")
const User = require("./models/User")
const LiveSession = require("./models/LiveSession")

const app = express()

app.use(cors())
app.use(express.json())

mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB Connected"))
.catch((err) => console.log(err))

app.use("/api", uploadRoute)
app.use("/api/auth", authRoutes)
app.use("/api/messages", messageRoutes)
app.use("/api/groups", groupRoutes)
app.use("/api/live", liveRoutes)

app.get("/", (req, res) => {
  res.send("Backend Running 🚀")
})

const server = http.createServer(app)

const io = new Server(server, {
  cors: { origin: "*" }
})

io.on("connection", (socket) => {

  // 👤 JOIN USER ROOM
  socket.on("join", (userId) => {
    socket.join(userId)
  })

  // 🔴 START LIVE SESSION + FRIEND NOTIFICATION
  socket.on("start-live-session", async ({ sessionId, hostId }) => {
    try {
      const host = await User.findById(hostId).select("friends name surname dp")
      if (!host) return

      socket.join(`live:${sessionId}`)

      host.friends.forEach((friendId) => {
        io.to(friendId.toString()).emit("friend-live-notification", {
          sessionId,
          host: {
            _id: hostId,
            name: host.name,
            surname: host.surname,
            dp: host.dp
          }
        })
      })
    } catch (err) {
      console.log("start-live-session error:", err)
    }
  })

  // 👀 JOIN LIVE SESSION (FRIENDS ONLY)
  socket.on("join-live-session", async ({ sessionId, viewerId }) => {
    try {
      const session = await LiveSession.findById(sessionId)
      if (!session || !session.isActive) {
        io.to(viewerId).emit("live-join-denied", { message: "Live session is not active" })
        return
      }

      const host = await User.findById(session.host).select("friends")
      const isFriend = (host?.friends || []).some(
        (friendId) => friendId.toString() === viewerId.toString()
      )

      if (!isFriend) {
        io.to(viewerId).emit("live-join-denied", { message: "Only friends can join this live" })
        return
      }

      socket.join(`live:${sessionId}`)
      await LiveSession.findByIdAndUpdate(sessionId, {
        $addToSet: { viewers: viewerId }
      })

      io.to(viewerId).emit("live-join-approved", { sessionId })
      io.to(session.host.toString()).emit("live-viewer-joined", { sessionId, viewerId })
    } catch (err) {
      console.log("join-live-session error:", err)
      io.to(viewerId).emit("live-join-denied", { message: "Unable to join live session" })
    }
  })

  // 🔁 LIVE WEBRTC SIGNALING
  socket.on("live-offer", ({ to, from, sessionId, offer }) => {
    io.to(to).emit("live-offer", { from, sessionId, offer })
  })

  socket.on("live-answer", ({ to, from, sessionId, answer }) => {
    io.to(to).emit("live-answer", { from, sessionId, answer })
  })

  socket.on("live-ice-candidate", ({ to, from, sessionId, candidate }) => {
    io.to(to).emit("live-ice-candidate", { from, sessionId, candidate })
  })

  // 💬 LIVE CHAT
  socket.on("live-chat-message", async ({ sessionId, senderId, text }) => {
    try {
      if (!text || !text.trim()) return

      const session = await LiveSession.findById(sessionId).populate("host", "name surname")
      if (!session || !session.isActive) return

      const isHost = session.host._id.toString() === senderId.toString()
      const isViewer = (session.viewers || []).some(
        (viewerId) => viewerId.toString() === senderId.toString()
      )

      if (!isHost && !isViewer) return

      const sender = await User.findById(senderId).select("name surname")
      if (!sender) return

      io.to(`live:${sessionId}`).emit("live-chat-message", {
        sessionId,
        sender: {
          _id: senderId,
          name: sender.name,
          surname: sender.surname
        },
        text: text.trim(),
        createdAt: new Date().toISOString()
      })
    } catch (err) {
      console.log("live-chat-message error:", err)
    }
  })

  // 🛑 END LIVE SESSION
  socket.on("end-live-session", async ({ sessionId, hostId }) => {
    try {
      const session = await LiveSession.findById(sessionId)
      if (!session || session.host.toString() !== hostId.toString()) return

      session.isActive = false
      session.endedAt = new Date()
      await session.save()

      io.to(`live:${sessionId}`).emit("live-ended", { sessionId })
    } catch (err) {
      console.log("end-live-session error:", err)
    }
  })

  // 📞 CALL USER
  socket.on("call-user", ({ to, from, type }) => {
    io.to(to).emit("incoming-call", { from, type })
  })

  // ✅ ACCEPT CALL
  socket.on("accept-call", ({ to }) => {
    io.to(to).emit("call-accepted")
  })

  // ❌ REJECT CALL
  socket.on("reject-call", ({ to }) => {
    io.to(to).emit("call-rejected")
  })

  // 💬 MESSAGE
  socket.on("send-message", ({ to, message }) => {
    io.to(to).emit("receive-message", message)
  })

  // ☎️ END CALL
  socket.on("end-call", ({ to }) => {
    io.to(to).emit("call-ended")
  })

  // 🔁 WEBRTC SIGNALING

  socket.on("offer", ({ to, offer }) => {
    io.to(to).emit("offer", { offer })
  })

  socket.on("answer", ({ to, answer }) => {
    io.to(to).emit("answer", { answer })
  })

  socket.on("ice-candidate", ({ to, candidate }) => {
    io.to(to).emit("ice-candidate", { candidate })
  })

})

const PORT = process.env.PORT || 5000

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
