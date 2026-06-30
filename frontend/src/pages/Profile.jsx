import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { socket } from "../socket";

export default function ProfilePage() {

    const [user, setUser] = useState(null);
    const [showUpload, setShowUpload] = useState(false);
    const [posts, setPosts] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);

    const navigate = useNavigate();
    const dpInputRef = useRef();
    const postInputRef = useRef();

    const getToken = () => localStorage.getItem("token");

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await axios.get("http://localhost:5000/api/auth/me", {
                headers: { Authorization: `Bearer ${getToken()}` }
            });
            setUser(res.data);
            if (res.data.posts) setPosts(res.data.posts);
        } catch (err) {
            console.log(err);
        }
    };

    useEffect(() => {
        if (user?._id) {
            socket.emit("join", user._id);
        }
    }, [user]);

    const handleDpUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("file", file); // ✅ same field

        const res = await axios.post("http://localhost:5000/api/upload", formData);

        await axios.post("http://localhost:5000/api/auth/update-dp", {
            dp: res.data.url
        }, {
            headers: { Authorization: `Bearer ${getToken()}` }
        });

        fetchProfile();
    };

    const submitPost = async () => {
        if (!selectedFile) return alert("Select file first");

        const formData = new FormData();
        formData.append("file", selectedFile); // ✅ FIXED

        try {
            const res = await axios.post("http://localhost:5000/api/upload", formData);

            const fileType = selectedFile.type.startsWith("video") ? "video" : "image";

            await axios.post("http://localhost:5000/api/auth/add-post", {
                url: res.data.url,
                type: fileType
            }, {
                headers: { Authorization: `Bearer ${getToken()}` }
            });

            await fetchProfile();

            setSelectedFile(null);
            setShowUpload(false);

        } catch (err) {
            console.log(err.response?.data);
            alert("Upload failed");
        }
    };

    const startAudioCall = () => {
        if (!user.friends?.length) return alert("No friend to call");

        socket.emit("audio-call", {
            to: user.friends[0],
            from: user._id
        });
    };

    const startVideoCall = () => {
        if (!user.friends?.length) return alert("No friend to call");

        socket.emit("video-call", {
            to: user.friends[0],
            from: user._id
        });
    };

    const goToChat = () => {
        if (!user.friends?.length) return alert("No friend to message");
        navigate(`/chat/${user.friends[0]}`);
    };

    if (!user) return <div className="text-white p-5">Loading...</div>;

    return (
        <div className="bg-black min-h-screen text-white pt-16">

            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
                <button onClick={() => navigate(-1)}>←</button>
                <h1 className="text-lg font-semibold">{user.name}_{user.surname}</h1>
                <Link to="/setting" className="bg-gray-800 p-2 rounded-md">⚙️</Link>
            </div>

            <div className="px-4 py-5">

                <div className="flex items-center gap-4">
                    <div className="relative">
                        <img
                            src={user.dp || "/default.jpg"}
                            className="w-24 h-24 rounded-full border-2 border-pink-500 object-cover"
                            alt="dp"
                        />

                        <button
                            onClick={() => dpInputRef.current.click()}
                            className="absolute bottom-0 right-0 bg-white text-black rounded-full px-2"
                        >📷</button>

                        <input
                            type="file"
                            hidden
                            ref={dpInputRef}
                            onChange={handleDpUpload}
                        />
                    </div>

                    <div className="flex-1">
                        <p className="font-semibold">{user.name} {user.surname}</p>
                        <p className="text-gray-400 text-sm">{user.city}, {user.state}, {user.country}</p>
                        <p className="mt-1 text-sm">Friends: {user.friends?.length}</p>
                    </div>
                </div>

                <button
  onClick={() => navigate('/update-profile')}
  className="mt-4 w-full bg-pink-500 py-2 rounded-md text-sm"
>
  Update Profile
</button>

                {/* <div className="flex gap-2 mt-4">
                    <button onClick={goToChat} className="flex-1 bg-gray-800 py-2 rounded-md text-sm">Message</button>
                    <button onClick={startAudioCall} className="flex-1 bg-blue-600 py-2 rounded-md text-sm">Audio Call</button>
                    <button onClick={startVideoCall} className="flex-1 bg-green-600 py-2 rounded-md text-sm">Video Call</button>
                </div> */}

                <div className="mt-6 grid grid-cols-3 gap-2">
                    {posts.map((p, i) => (
                        p.type === "video"
                            ? <video key={i} src={p.url} className="w-full h-32 object-cover rounded-md" controls />
                            : <img key={i} src={p.url} className="w-full h-32 object-cover rounded-md" />
                    ))}
                </div>

            </div>

            <button
                onClick={() => setShowUpload(true)}
                className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-pink-500 text-2xl shadow-lg"
            >+</button>

            {showUpload && (
                <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center">
                    <div className="bg-gray-900 p-6 rounded-xl">

                        <p className="mb-4">Upload</p>

                        <button
                            onClick={() => postInputRef.current.click()}
                            className="bg-white text-black px-4 py-2 rounded-md w-full"
                        >
                            Select Photo / Video
                        </button>

                        <input
                            type="file"
                            hidden
                            ref={postInputRef}
                            onChange={(e) => setSelectedFile(e.target.files[0])}
                        />

                        <button
                            onClick={submitPost}
                            className="bg-green-500 text-white px-4 py-2 rounded-md mt-3 w-full"
                        >
                            Submit
                        </button>

                        <button
                            onClick={() => setShowUpload(false)}
                            className="block mt-4 text-red-400"
                        >
                            Cancel
                        </button>

                    </div>
                </div>
            )}

        </div>
    );
}