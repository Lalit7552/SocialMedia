import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { socket } from "../socket";

// Decode JWT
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

export default function MessagesPage() {

  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const token = localStorage.getItem("token");
  const userData = token ? decodeToken(token) : null;
  const myId = userData ? userData.id : null;

  useEffect(() => {
    if (myId) {
      fetchChats();
      socket.emit("join", myId);   // JOIN SOCKET ROOM
    } else {
      setLoading(false);
    }
  }, [myId]);

  const fetchChats = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/messages/chat-users",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      setChats(res.data.chats);
    } catch (error) {
      console.error("Error fetching chats:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 p-6 flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!myId) {
    return (
      <div className="min-h-screen bg-gray-100 p-6 flex flex-col items-center justify-center">
        <p className="text-gray-500 mb-4">Please log in to view messages.</p>
        <button 
          onClick={() => navigate("/")}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          Go to Login
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">

      <h1 className="text-2xl md:text-3xl font-bold mb-6">
        Messages
      </h1>

      <div className="space-y-3">

        {chats.map(chat => {

          const goToChat = (e) => {
            e.stopPropagation();
            navigate(`/chat/${chat._id}`);
          };

          const startAudioCall = (e) => {
            e.stopPropagation();

            socket.emit("call-user", {
              to: chat._id,
              from: myId,
              type: "audio"
            });

            navigate(`/call/audio/${chat._id}`);
          };

          const startVideoCall = (e) => {
            e.stopPropagation();

            socket.emit("call-user", {
              to: chat._id,
              from: myId,
              type: "video"
            });

            navigate(`/call/video/${chat._id}`);
          };

          return (
            <div
              key={chat._id}
              onClick={() => navigate(`/chat/${chat._id}`)}
              className="bg-white p-4 rounded-xl shadow cursor-pointer hover:bg-gray-50 transition"
            >
              <div className="flex items-center gap-3">
                {chat.dp ? (
                  <img 
                    src={chat.dp} 
                    alt={chat.name} 
                    className="w-10 h-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-pink-500 text-white flex items-center justify-center font-bold">
                    {chat.name ? chat.name.charAt(0).toUpperCase() : "?"}
                  </div>
                )}
                <h2 className="font-semibold text-sm md:text-base">
                  {chat.name} {chat.surname}
                </h2>
              </div>

              <div className="flex gap-2 mt-4">
                <button
                  onClick={goToChat}
                  className="flex-1 bg-gray-800 py-2 rounded-md text-sm text-white"
                >
                  Message
                </button>

                <button
                  onClick={startAudioCall}
                  className="flex-1 bg-blue-600 py-2 rounded-md text-sm text-white"
                >
                  Audio Call
                </button>

                <button
                  onClick={startVideoCall}
                  className="flex-1 bg-green-600 py-2 rounded-md text-sm text-white"
                >
                  Video Call
                </button>
              </div>

            </div>
          );
        })}

      </div>

    </div>
  );
}
