import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { socket } from "../socket";

export default function VideoCallPage() {
  const { id } = useParams();
  const isCaller = window.location.search.includes("call=true");
  const hasJoined = window.location.search.includes("join=true");

  const localVideo = useRef(null);
  const remoteVideo = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);

  const [status, setStatus] = useState("Starting Camera...");

  const stopTracks = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }

    if (localVideo.current?.srcObject) {
      localVideo.current.srcObject = null;
    }

    if (remoteVideo.current?.srcObject) {
      remoteVideo.current.srcObject = null;
    }

    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }
  };

  const createAndSendOffer = async () => {
    if (!peerRef.current) return;
    const offer = await peerRef.current.createOffer();
    await peerRef.current.setLocalDescription(offer);
    socket.emit("offer", { to: id, offer });
    setStatus("Connecting...");
  };

  const startCall = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    localStreamRef.current = stream;
    if (localVideo.current) {
      localVideo.current.srcObject = stream;
    }

    peerRef.current = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
    });

    stream.getTracks().forEach((track) => {
      peerRef.current.addTrack(track, stream);
    });

    peerRef.current.ontrack = (event) => {
      if (remoteVideo.current) {
        remoteVideo.current.srcObject = event.streams[0];
      }
      setStatus("Connected");
    };

    peerRef.current.onicecandidate = (event) => {
      if (!event.candidate) return;
      socket.emit("ice-candidate", {
        to: id,
        candidate: event.candidate
      });
    };
  };

  useEffect(() => {
    let isMounted = true;

    const onCallEnded = () => {
      stopTracks();
      window.location.href = "/messages";
    };

    const onCallRejected = () => {
      if (!isCaller) return;
      stopTracks();
      alert("Call Rejected");
      window.location.href = "/messages";
    };

    const onOffer = async ({ offer }) => {
      if (isCaller || !peerRef.current) return;
      await peerRef.current.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerRef.current.createAnswer();
      await peerRef.current.setLocalDescription(answer);
      socket.emit("answer", { to: id, answer });
    };

    const onAnswer = async ({ answer }) => {
      if (!isCaller || !peerRef.current) return;
      await peerRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      setStatus("Connected");
    };

    const onIceCandidate = async ({ candidate }) => {
      if (!candidate || !peerRef.current) return;
      await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
    };

    const onCallAccepted = async () => {
      if (!isCaller || !peerRef.current) return;
      await createAndSendOffer();
    };

    const init = async () => {
      try {
        if (!isCaller && !hasJoined) {
          setStatus("Waiting for call accept...");
          return;
        }

        await startCall();
        if (!isMounted) return;

        if (isCaller) {
          setStatus("Ringing...");
        } else {
          setStatus("Connecting...");
        }
      } catch {
        if (isMounted) {
          setStatus("Camera Permission Denied");
        }
      }
    };

    socket.on("call-ended", onCallEnded);
    socket.on("call-rejected", onCallRejected);
    socket.on("offer", onOffer);
    socket.on("answer", onAnswer);
    socket.on("ice-candidate", onIceCandidate);
    socket.on("call-accepted", onCallAccepted);

    init();

    return () => {
      isMounted = false;
      socket.off("call-ended", onCallEnded);
      socket.off("call-rejected", onCallRejected);
      socket.off("offer", onOffer);
      socket.off("answer", onAnswer);
      socket.off("ice-candidate", onIceCandidate);
      socket.off("call-accepted", onCallAccepted);
      stopTracks();
    };
  }, [hasJoined, id, isCaller]);

  const endCall = () => {
    socket.emit("end-call", { to: id });
    stopTracks();
    window.location.href = "/messages";
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white gap-4">
      <video ref={localVideo} autoPlay muted className="w-64 h-40 bg-gray-800 rounded-lg" />
      <video ref={remoteVideo} autoPlay className="w-64 h-40 bg-gray-800 rounded-lg" />

      <div className="bg-green-600 px-4 py-2 rounded-lg">
        {status}
      </div>

      <button
        onClick={endCall}
        className="bg-red-600 px-6 py-2 rounded-lg"
      >
        End Call
      </button>
    </div>
  );
}
