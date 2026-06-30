import { useEffect, useState } from "react";
import { User, Check, X, Users } from "lucide-react";

export default function FriendRequests() {

  const [friendRequests, setFriendRequests] = useState([]);
  const [friends, setFriends] = useState([]);
  const [showFriends, setShowFriends] = useState(false);
  const [loading, setLoading] = useState(true);

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    const token = getToken();
    fetch("http://localhost:5000/api/auth/friend-requests", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setFriendRequests(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const fetchFriends = () => {
    const token = getToken();
    fetch("http://localhost:5000/api/auth/friends", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setFriends(data))
      .catch(err => console.error(err));
  };

  const handleSeeAllFriends = () => {
    if (!showFriends) fetchFriends();
    setShowFriends(!showFriends);
  };

  const acceptFriendRequest = async (requesterId) => {
    const token = getToken();
    try {
      const res = await fetch("http://localhost:5000/api/auth/accept-friend-request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ requesterId })
      });
      const data = await res.json();
      if (data.success) {
        setFriendRequests(prev => prev.filter(req => req._id !== requesterId));
        const acceptedUser = friendRequests.find(req => req._id === requesterId);
        if (acceptedUser) setFriends(prev => [...prev, acceptedUser]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteFriendRequest = async (requesterId) => {
    const token = getToken();
    try {
      const res = await fetch("http://localhost:5000/api/auth/friend-request", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ requesterId })
      });
      const data = await res.json();
      if (data.success) {
        setFriendRequests(prev => prev.filter(req => req._id !== requesterId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getInitial = (name) => name ? name.charAt(0).toUpperCase() : "";

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 p- flex items-center justify-center">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-20">

      {/* HEADER WITH RED BUTTON */}
      <div className="flex justify-between items-center mb-6">

        <h1 className="text-2xl md:text-3xl font-bold">
          {showFriends ? "Friends" : "Friend Requests"}
        </h1>

        <button
          onClick={handleSeeAllFriends}
          className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm md:text-base font-medium"
        >
          {showFriends ? "Back" : "See All"}
        </button>

      </div>

      {/* FRIEND REQUESTS */}
      {!showFriends && (
        friendRequests.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-8 text-center">
            <User size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 text-lg">No friend requests</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {friendRequests.map((request) => (
              <div key={request._id} className="bg-white p-4 rounded-xl shadow flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  {request.dp ? (
                    <img 
                      src={request.dp} 
                      alt={request.name} 
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-pink-500 text-white flex items-center justify-center font-bold text-lg">
                      {getInitial(request.name)}
                    </div>
                  )}
                  <div>
                    <h2 className="text-sm md:text-base font-semibold">
                      {request.name} {request.surname}
                    </h2>
                    <p className="text-xs md:text-sm text-gray-500">
                      {request.dob ? new Date(request.dob).toLocaleDateString() : "N/A"}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => acceptFriendRequest(request._id)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                  >
                    <Check size={16} />
                    Accept
                  </button>
                  <button
                    onClick={() => deleteFriendRequest(request._id)}
                    className="flex-1 flex items-center justify-center gap-1 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
                  >
                    <X size={16} />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* FRIEND LIST */}
      {showFriends && (
        friends.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-8 text-center">
            <Users size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 text-lg">No friends yet</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {friends.map((friend) => (
              <div key={friend._id} className="bg-white p-4 rounded-xl shadow flex items-center gap-3">
                {friend.dp ? (
                  <img 
                    src={friend.dp} 
                    alt={friend.name} 
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-pink-500 text-white flex items-center justify-center font-bold text-lg">
                    {getInitial(friend.name)}
                  </div>
                )}
                <div>
                  <h2 className="text-sm md:text-base font-semibold">
                    {friend.name} {friend.surname}
                  </h2>
                  <p className="text-xs md:text-sm text-gray-500">
                    {friend.dob ? new Date(friend.dob).toLocaleDateString() : "N/A"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )
      )}

    </div>
  );
}
