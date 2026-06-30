import { useCallback, useEffect, useRef, useState } from "react";
import { socket } from "../socket";

// Dynamic API_BASE based on environment
const getApiBase = () => {
  const hostname = window.location.hostname;
  // In production (not localhost), use the current host's API
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
    return `${window.location.protocol}//${hostname}`;
  }
  // In development, use localhost
  return "http://localhost:5000";
};

const API_BASE = getApiBase();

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

const formatTime = (dateString) =>
  new Date(dateString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function LivePage() {
  const token = localStorage.getItem("token");
  const userData = token ? decodeToken(token) : null;
  const myId = userData?.id;

  const [friendsLives, setFriendsLives] = useState([]);
  const [myLiveSession, setMyLiveSession] = useState(null);
  const [watchingSession, setWatchingSession] = useState(null);
  const [liveNotifications, setLiveNotifications] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [status, setStatus] = useState("");
  const [isStartingLive, setIsStartingLive] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const hostPeersRef = useRef({});
  const viewerPeerRef = useRef(null);

  const authHeaders = useCallback(
    () => ({
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    }),
    [token]
  );

  const activeSessionId = myLiveSession?._id || watchingSession?._id || null;

  const stopAllMedia = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
  };

  const closeAllPeers = () => {
    Object.values(hostPeersRef.current).forEach((peer) => peer.close());
    hostPeersRef.current = {};
    if (viewerPeerRef.current) {
      viewerPeerRef.current.close();
      viewerPeerRef.current = null;
    }
  };

  const fetchFriendsLives = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/live/friends`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success) {
        setFriendsLives(data.sessions || []);
      }
    } catch (err) {
      console.error(err);
    }
  }, [authHeaders]);

  const fetchMyActiveLive = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/live/my-active`, { headers: authHeaders() });
      const data = await res.json();
      if (data.success && data.session) {
        setMyLiveSession(data.session);
      }
    } catch (err) {
      console.error(err);
    }
  }, [authHeaders]);

  useEffect(() => {
    if (!myId) return;
    socket.emit("join", myId);
    fetchFriendsLives();
    fetchMyActiveLive();
  }, [myId, fetchFriendsLives, fetchMyActiveLive]);

  useEffect(() => {
    const handleNotification = ({ sessionId, host }) => {
      setLiveNotifications((prev) => [{ sessionId, host }, ...prev].slice(0, 10));
      fetchFriendsLives();
    };

    const handleJoinDenied = ({ message }) => {
      alert(message || "Cannot join this live session");
    };

    const handleViewerJoined = async ({ sessionId, viewerId }) => {
      if (!myLiveSession || myLiveSession._id !== sessionId || !localStreamRef.current) return;

      const peer = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
      });

      hostPeersRef.current[viewerId] = peer;

      localStreamRef.current.getTracks().forEach((track) => {
        peer.addTrack(track, localStreamRef.current);
      });

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("live-ice-candidate", {
            to: viewerId,
            from: myId,
            sessionId,
            candidate: event.candidate
          });
        }
      };

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      socket.emit("live-offer", {
        to: viewerId,
        from: myId,
        sessionId,
        offer
      });
    };

    const handleLiveOffer = async ({ from, sessionId, offer }) => {
      if (!watchingSession || watchingSession._id !== sessionId) return;

      const peer = new RTCPeerConnection({
        iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
      });
      viewerPeerRef.current = peer;

      peer.ontrack = (event) => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
      };

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("live-ice-candidate", {
            to: from,
            from: myId,
            sessionId,
            candidate: event.candidate
          });
        }
      };

      await peer.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);

      socket.emit("live-answer", {
        to: from,
        from: myId,
        sessionId,
        answer
      });
    };

    const handleLiveAnswer = async ({ from, sessionId, answer }) => {
      if (!myLiveSession || myLiveSession._id !== sessionId) return;
      const peer = hostPeersRef.current[from];
      if (!peer) return;
      await peer.setRemoteDescription(new RTCSessionDescription(answer));
    };

    const handleLiveIceCandidate = async ({ from, sessionId, candidate }) => {
      if (myLiveSession && myLiveSession._id === sessionId) {
        const peer = hostPeersRef.current[from];
        if (peer) {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } else if (watchingSession && watchingSession._id === sessionId && viewerPeerRef.current) {
        await viewerPeerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
      }
    };

    const handleLiveChatMessage = (message) => {
      if (activeSessionId && message.sessionId === activeSessionId) {
        setChatMessages((prev) => [...prev, message]);
      }
    };

    const handleLiveEnded = ({ sessionId }) => {
      if (myLiveSession && myLiveSession._id === sessionId) {
        setMyLiveSession(null);
      }
      if (watchingSession && watchingSession._id === sessionId) {
        setWatchingSession(null);
        setChatMessages([]);
      }
      closeAllPeers();
      stopAllMedia();
      setStatus("Live session ended");
      fetchFriendsLives();
    };

    socket.on("friend-live-notification", handleNotification);
    socket.on("live-join-denied", handleJoinDenied);
    socket.on("live-viewer-joined", handleViewerJoined);
    socket.on("live-offer", handleLiveOffer);
    socket.on("live-answer", handleLiveAnswer);
    socket.on("live-ice-candidate", handleLiveIceCandidate);
    socket.on("live-chat-message", handleLiveChatMessage);
    socket.on("live-ended", handleLiveEnded);

    return () => {
      socket.off("friend-live-notification", handleNotification);
      socket.off("live-join-denied", handleJoinDenied);
      socket.off("live-viewer-joined", handleViewerJoined);
      socket.off("live-offer", handleLiveOffer);
      socket.off("live-answer", handleLiveAnswer);
      socket.off("live-ice-candidate", handleLiveIceCandidate);
      socket.off("live-chat-message", handleLiveChatMessage);
      socket.off("live-ended", handleLiveEnded);
    };
  }, [myId, myLiveSession, watchingSession, activeSessionId, fetchFriendsLives]);

  const startLive = async () => {
    try {
      setIsStartingLive(true);
      setStatus("Starting camera...");
      
      // Check if media devices are supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus("Camera not supported in this browser");
        setIsStartingLive(false);
        return;
      }

      // Check if we are in a secure context (required for getUserMedia in production)
      if (!window.isSecureContext) {
        setStatus("Camera access requires HTTPS. Please ensure the site is served over HTTPS.");
        setIsStartingLive(false);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: "user"
        }, 
        audio: true 
      });
      
      localStreamRef.current = stream;
      
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        // Ensure video plays properly in all browsers
        await localVideoRef.current.play().catch(e => console.log("Auto-play note:", e));
      }

      setStatus("Connecting to server...");

      const res = await fetch(`${API_BASE}/api/live/start`, {
        method: "POST",
        headers: authHeaders()
      });
      const data = await res.json();

      if (!data.success) {
        // Stop the stream if server fails
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach(track => track.stop());
          localStreamRef.current = null;
        }
        if (localVideoRef.current) localVideoRef.current.srcObject = null;
        setStatus(data.message || "Unable to start live");
        setIsStartingLive(false);
        return;
      }

      setMyLiveSession(data.session);
      setWatchingSession(null);
      setChatMessages([]);
      setStatus("You are live now");
      setIsStartingLive(false);

      socket.emit("start-live-session", {
        sessionId: data.session._id,
        hostId: myId
      });
    } catch (err) {
      console.error("Start live error:", err);
      
      // Clean up stream on error
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
        localStreamRef.current = null;
      }
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setStatus("Camera/Microphone permission denied. Please allow access in browser settings.");
      } else if (err.name === 'NotFoundError') {
        setStatus("No camera or microphone found. Please check your device connections.");
      } else if (err.name === 'NotReadableError') {
        setStatus("Camera or microphone is already in use by another application.");
      } else if (err.name === 'OverconstrainedError') {
        setStatus("Camera constraints not supported. Please check your device.");
      } else {
        setStatus("Camera/Mic permission denied or start failed. Check console for details.");
      }
      setIsStartingLive(false);
    }
  };

  const endMyLive = async () => {
    if (!myLiveSession) return;
    try {
      await fetch(`${API_BASE}/api/live/end/${myLiveSession._id}`, {
        method: "POST",
        headers: authHeaders()
      });
      socket.emit("end-live-session", {
        sessionId: myLiveSession._id,
        hostId: myId
      });
    } catch (err) {
      console.error(err);
    } finally {
      setMyLiveSession(null);
      setChatMessages([]);
      closeAllPeers();
      stopAllMedia();
      fetchFriendsLives();
      setStatus("Live ended");
    }
  };

  const joinLive = async (session) => {
    if (!myId) return;
    setWatchingSession(session);
    setMyLiveSession(null);
    setChatMessages([]);
    closeAllPeers();
    stopAllMedia();

    socket.emit("join-live-session", {
      sessionId: session._id,
      viewerId: myId
    });
    setStatus(`Joining ${session.host?.name || "friend"}'s live...`);
  };

  const leaveWatching = () => {
    setWatchingSession(null);
    setChatMessages([]);
    closeAllPeers();
    stopAllMedia();
    setStatus("Left live session");
  };

  const sendChatMessage = () => {
    if (!activeSessionId || !chatText.trim()) return;
    socket.emit("live-chat-message", {
      sessionId: activeSessionId,
      senderId: myId,
      text: chatText.trim()
    });
    setChatText("");
  };

  return (
    <div className="min-h-screen bg-gray-100 p-6 pb-24 mt-[90px]">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <h1 className="text-2xl md:text-3xl font-bold">Live</h1>
          {!myLiveSession ? (
            <button
              onClick={startLive}
              disabled={isStartingLive}
              className={`bg-red-600 text-white px-5 py-2 rounded-lg hover:bg-red-700 ${isStartingLive ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isStartingLive ? 'Starting...' : 'Go Live'}
            </button>
          ) : (
            <button
              onClick={endMyLive}
              className="bg-gray-800 text-white px-5 py-2 rounded-lg hover:bg-black"
            >
              End Live
            </button>
          )}
        </div>

        {status && <p className="text-sm text-gray-600 mb-4">{status}</p>}

        {(myLiveSession || watchingSession) && (
          <div className="bg-white rounded-xl shadow p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              {myLiveSession ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-[320px] bg-black rounded-lg object-cover"
                />
              ) : (
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="w-full h-[320px] bg-black rounded-lg object-cover"
                />
              )}
            </div>

            <div className="border rounded-lg p-3 bg-gray-50 flex flex-col">
              <h3 className="font-semibold mb-2">Live Chat</h3>
              <div className="flex-1 max-h-[220px] overflow-y-auto space-y-2 mb-2">
                {chatMessages.length === 0 ? (
                  <p className="text-sm text-gray-500">No messages yet</p>
                ) : (
                  chatMessages.map((msg, index) => (
                    <div key={`${msg.createdAt}-${index}`} className="bg-white border rounded p-2">
                      <p className="text-xs text-gray-500">
                        {msg.sender?.name || "User"} {msg.sender?.surname || ""} •{" "}
                        {formatTime(msg.createdAt)}
                      </p>
                      <p className="text-sm">{msg.text}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="flex gap-2">
                <input
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") sendChatMessage();
                  }}
                  className="flex-1 border rounded-lg px-2 py-2 text-sm"
                  placeholder="Send live message"
                />
                <button
                  onClick={sendChatMessage}
                  className="bg-pink-500 text-white px-3 rounded-lg text-sm"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        )}

        {watchingSession && (
          <button
            onClick={leaveWatching}
            className="mb-6 bg-gray-700 text-white px-4 py-2 rounded-lg"
          >
            Leave Live
          </button>
        )}

        <section className="mb-6">
          <h2 className="text-xl font-semibold mb-3">Live Notifications</h2>
          {liveNotifications.length === 0 ? (
            <div className="bg-white rounded-xl shadow p-4 text-sm text-gray-500">
              No live notifications yet
            </div>
          ) : (
            <div className="space-y-2">
              {liveNotifications.map((item, index) => (
                <div
                  key={`${item.sessionId}-${index}`}
                  className="bg-white rounded-xl shadow p-3 flex justify-between items-center"
                >
                  <p className="text-sm">
                    {item.host?.name || "Friend"} {item.host?.surname || ""} is live now
                  </p>
                  <button
                    onClick={() => joinLive({ _id: item.sessionId, host: item.host })}
                    className="bg-blue-600 text-white px-3 py-1 rounded-lg text-sm"
                  >
                    Join
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Friends Live Now</h2>
          {friendsLives.length === 0 ? (
            <div className="bg-white rounded-xl shadow p-4 text-sm text-gray-500">
              No friend is live right now
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {friendsLives.map((session) => (
                <div key={session._id} className="bg-white rounded-xl shadow p-4">
                  <div className="flex items-center gap-3 mb-3">
                    {session.host?.dp ? (
                      <img
                        src={session.host.dp}
                        alt={session.host.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-pink-500 text-white flex items-center justify-center font-semibold">
                        {(session.host?.name || "?").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <p className="font-semibold">
                        {session.host?.name || "Friend"} {session.host?.surname || ""}
                      </p>
                      <p className="text-xs text-gray-500">Live now</p>
                    </div>
                  </div>
                  <button
                    onClick={() => joinLive(session)}
                    className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm"
                  >
                    Join Live
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
