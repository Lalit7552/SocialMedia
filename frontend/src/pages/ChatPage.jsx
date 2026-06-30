import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { socket } from "../socket";
import { Check, CheckCheck, Phone, Video } from "lucide-react";

// decode token
const decodeToken = (token) => {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
};

// Format time function
const formatTime = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const toId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && value._id) return value._id.toString();
  return value.toString();
};

export default function ChatPage() {

  const { id } = useParams();
  const navigate = useNavigate();

  const token = localStorage.getItem("token");
  const userData = token ? decodeToken(token) : null;
  const myId = userData ? userData.id : null;

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [otherUser, setOtherUser] = useState(null);

  const fetchMessages = useCallback(async () => {
    try {

      const token = localStorage.getItem("token");

      const res = await axios.get(
        `http://localhost:5000/api/messages/history/${id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setMessages(res.data.messages);

    } catch (err) {
      console.log("Fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchOtherUser = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`http://localhost:5000/api/auth/user/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      setOtherUser(res.data);
    } catch (err) {
      console.log("Profile fetch error:", err);
    }
  }, [id]);

  useEffect(() => {
    if (!myId) {
      setLoading(false);
      return;
    }

    socket.emit("join", myId);
    fetchMessages();
    fetchOtherUser();

    const onReceiveMessage = (incomingMessage) => {
      const senderId = toId(incomingMessage.sender);
      const receiverId = toId(incomingMessage.receiver);

      const isCurrentChatMessage =
        (senderId === id && receiverId === myId) ||
        (senderId === myId && receiverId === id);

      if (!isCurrentChatMessage) return;

      setMessages((prev) => {
        if (prev.some((msg) => msg._id === incomingMessage._id)) {
          return prev;
        }
        return [...prev, incomingMessage];
      });
    };

    socket.on("receive-message", onReceiveMessage);

    const intervalId = setInterval(() => {
      fetchMessages();
    }, 4000);

    return () => {
      clearInterval(intervalId);
      socket.off("receive-message", onReceiveMessage);
    };
  }, [myId, id, fetchMessages, fetchOtherUser]);

  const sendMessage = async () => {
    if (!text.trim()) return;

    try {

      const token = localStorage.getItem("token");

      const res = await axios.post(
        "http://localhost:5000/api/messages/send",
        {
          receiverId: id,
          text: text.trim()
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (res.data?.success && res.data?.message) {
        setMessages((prev) => [...prev, res.data.message]);

        socket.emit("send-message", {
          to: id,
          message: res.data.message
        });
      }

      setText("");

    } catch (err) {
      console.log("Send error:", err);
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-screen">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!myId) {
    return (
      <div className="min-h-screen bg-gray-100 p-6 flex flex-col items-center justify-center">
        <p className="text-gray-500 mb-4">Please log in to view chat.</p>
        <button 
          onClick={() => navigate("/")}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Go to Login
        </button>
      </div>
    );
  }

  const startAudioCall = () => {
    socket.emit("call-user", {
      to: id,
      from: myId,
      type: "audio"
    });
    navigate(`/call/audio/${id}?call=true`);
  };

  const startVideoCall = () => {
    socket.emit("call-user", {
      to: id,
      from: myId,
      type: "video"
    });
    navigate(`/call/video/${id}?call=true`);
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-6 mt-[100px]">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow overflow-hidden">
        <div className="border-b px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {otherUser?.dp ? (
              <img
                src={otherUser.dp}
                alt={otherUser?.name || "User"}
                className="w-11 h-11 rounded-full object-cover"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-pink-500 text-white flex items-center justify-center font-semibold">
                {(otherUser?.name || "?").charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <p className="font-semibold leading-tight">
                {otherUser?.name || "User"} {otherUser?.surname || ""}
              </p>
              <p className="text-xs text-gray-500">Direct chat</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={startAudioCall}
              className="h-9 w-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center hover:bg-blue-200"
              title="Audio Call"
            >
              <Phone size={16} />
            </button>
            <button
              onClick={startVideoCall}
              className="h-9 w-9 rounded-full bg-green-100 text-green-700 flex items-center justify-center hover:bg-green-200"
              title="Video Call"
            >
              <Video size={16} />
            </button>
          </div>
        </div>

        <div className="h-[55vh] overflow-y-auto p-4 bg-gray-50">

        {messages.map(msg => (
          <div
            key={msg._id}
            className={`mb-3 ${toId(msg.sender) === myId ? "text-right" : "text-left"}`}
          >
            <div className={`inline-block ${toId(msg.sender) === myId ? "bg-pink-500 text-white" : "bg-gray-200"} px-3 py-1 rounded-lg`}>
              {msg.text}
            </div>
            <div className={`text-xs text-gray-500 mt-1 ${toId(msg.sender) === myId ? "text-right" : "text-left"}`}>
              <span>{formatTime(msg.createdAt)}</span>
              {toId(msg.sender) === myId && (
                <>
                  {msg.seen ? 
                    <CheckCheck size={14} className="inline ml-1 text-blue-500" /> : 
                    <Check size={14} className="inline ml-1" />
                  }
                  <span className="ml-1">{msg.seen ? "Seen" : "Sent"}</span>
                </>
              )}
            </div>
          </div>
        ))}

        </div>

        <div className="border-t p-3 flex gap-2">
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                sendMessage();
              }
            }}
            className="border p-2 flex-1 rounded-lg"
            placeholder="Type message..."
          />
          <button
            onClick={sendMessage}
            className="bg-pink-500 text-white px-4 rounded-lg"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
