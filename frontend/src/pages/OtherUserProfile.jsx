import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { socket } from "../socket";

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

export default function OtherUserProfile() {

  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  const getToken = () => localStorage.getItem("token");
  const token = getToken();
  const userData = token ? decodeToken(token) : null;
  const myId = userData?.id;

  const fetchUser = useCallback(async () => {
    try {
      const res = await axios.get(`http://localhost:5000/api/auth/user/${id}`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      });

      setUser({
        ...res.data,
        posts: res.data.posts || []
      });

    } catch (err) {
      console.log(err);
    }
  }, [id]);

  useEffect(() => {
    if (myId) {
      socket.emit("join", myId);
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchUser();
  }, [myId, fetchUser]);

  const goToChat = () => {
    navigate(`/chat/${user._id}`);
  };

  const startAudioCall = () => {
    if (!user?._id || !myId) return;
    socket.emit("call-user", {
      to: user._id,
      from: myId,
      type: "audio"
    });
    navigate(`/call/audio/${user._id}`);
  };

  const startVideoCall = () => {
    if (!user?._id || !myId) return;
    socket.emit("call-user", {
      to: user._id,
      from: myId,
      type: "video"
    });
    navigate(`/call/video/${user._id}`);
  };

  if (!user) return <div className="text-white p-5">Loading...</div>;

  return (
    <div className="bg-black min-h-screen text-white pt-16">

      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <button onClick={() => navigate(-1)}>←</button>
        <h1 className="text-lg font-semibold">{user.name}_{user.surname}</h1>
      </div>

      <div className="px-4 py-5">

        <div className="flex items-center gap-4">
          <img
            src={user.dp || "/default.jpg"}
            className="w-24 h-24 rounded-full border-2 border-pink-500 object-cover"
            alt="dp"
          />

          <div>
            <p className="font-semibold">{user.name} {user.surname}</p>
            <p className="text-gray-400 text-sm">
              {user.city}, {user.state}, {user.country}
            </p>
            <p className="mt-1 text-sm">
              Friends: {user.friends?.length || 0}
            </p>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            onClick={goToChat}
            className="flex-1 bg-gray-800 py-2 rounded-md text-sm"
          >
            Message
          </button>

          <button
            onClick={startAudioCall}
            className="flex-1 bg-blue-600 py-2 rounded-md text-sm"
          >
            Audio Call
          </button>

          <button
            onClick={startVideoCall}
            className="flex-1 bg-green-600 py-2 rounded-md text-sm"
          >
            Video Call
          </button>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2">
          {user.posts.length > 0 ? (
            user.posts.map((p, i) => (
              p.type === "video"
                ? <video key={i} src={p.url} className="w-full h-32 object-cover rounded-md" controls />
                : <img key={i} src={p.url} className="w-full h-32 object-cover rounded-md" />
            ))
          ) : (
            <p className="col-span-3 text-center text-gray-500 text-sm">
              No posts yet
            </p>
          )}
        </div>

      </div>
    </div>
  );
}
