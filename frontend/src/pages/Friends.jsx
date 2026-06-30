import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Friends() {

  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sentRequests, setSentRequests] = useState({});

  const navigate = useNavigate();

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    const token = getToken();
    Promise.all([
      fetch("http://localhost:5000/api/auth/users", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }).then((res) => res.json()),
      fetch("http://localhost:5000/api/groups/my", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }).then((res) => res.json()),
      fetch("http://localhost:5000/api/groups/discover", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }).then((res) => res.json())
    ])
      .then(([usersData, myGroupsData, discoverGroupsData]) => {
        setUsers(Array.isArray(usersData) ? usersData : []);

        const requestMap = {};
        (Array.isArray(usersData) ? usersData : []).forEach(user => {
          if (user.hasSentRequest || user.isFriend) {
            requestMap[user._id] = true;
          }
        });
        setSentRequests(requestMap);

        const mergedGroups = [
          ...(Array.isArray(myGroupsData) ? myGroupsData : []),
          ...(Array.isArray(discoverGroupsData) ? discoverGroupsData : [])
        ];

        const uniqueGroups = mergedGroups.filter(
          (group, index, self) =>
            index === self.findIndex((other) => other._id === group._id)
        );

        setGroups(uniqueGroups);
        setLoading(false);
      })
      .catch(err => {
        console.log(err);
        setLoading(false);
      });
  }, []);

  const sendFriendRequest = async (recipientId) => {
    const token = getToken();
    try {
      const res = await fetch("http://localhost:5000/api/auth/send-friend-request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ recipientId })
      });
      const data = await res.json();
      if (data.success) {
        setSentRequests(prev => ({ ...prev, [recipientId]: true }));
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getInitial = (name) => {
    return name ? name.charAt(0).toUpperCase() : "";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 p-6 flex items-center justify-center">
        <p className="text-gray-500">Loading users...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6 mt-[50px]">

      <h1 className="text-2xl md:text-3xl font-bold mb-6">
        Users
      </h1>


      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

        {users.map((user) => (
          <div
            key={user._id}
            onClick={() => navigate(`/user/${user._id}`)}   // ✅ PROFILE OPEN
            className="bg-white p-4 rounded-xl shadow flex flex-col gap-3 cursor-pointer hover:scale-105 transition"
          >

            <div className="flex items-center gap-3">
              {user.dp ? (
                <img 
                  src={user.dp} 
                  alt={user.name} 
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-pink-500 text-white flex items-center justify-center font-bold text-lg">
                  {getInitial(user.name)}
                </div>
              )}

              <div>
                <h2 className="text-sm md:text-base font-semibold">
                  {user.name} {user.surname}
                </h2>

                <p className="text-xs md:text-sm text-gray-500">
                  {user.dob ? new Date(user.dob).toLocaleDateString() : "N/A"}
                </p>
              </div>
            </div>

            {/* Friend Request Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();   // ✅ stop card click
                sendFriendRequest(user._id);
              }}
              disabled={sentRequests[user._id] || user.isFriend}
              className={`w-full py-2 px-3 rounded-lg font-medium text-sm transition-all duration-300 
                ${sentRequests[user._id] || user.isFriend
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                  : "bg-pink-500 text-white hover:bg-pink-600 active:scale-95"
                }`}
            >
              {user.isFriend ? "Already Friends" : sentRequests[user._id] ? "Request Sent" : "Send Friend Request"}
            </button>

            {/* Send Message Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/chat/${user._id}`);
              }}
              className="w-full py-2 px-3 rounded-lg font-medium text-sm bg-gray-800 text-white hover:bg-gray-900 active:scale-95 transition-all duration-300"
            >
              Send Message
            </button>

          </div>
        ))}

      </div>
      
      <div className="mb-8 mt-[30px]">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-xl font-semibold">Groups</h2>
          <button
            onClick={() => navigate("/groups")}
            className="text-sm bg-pink-500 text-white px-3 py-1 rounded-lg hover:bg-pink-600"
          >
            Open Groups
          </button>
        </div>

        {groups.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-4 text-sm text-gray-500">
            No groups available
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {groups.map((group) => (
              <div
                key={group._id}
                onClick={() => navigate("/groups")}
                className="bg-white rounded-xl shadow p-4 cursor-pointer hover:shadow-md transition"
              >
                <div className="flex items-center gap-3">
                  {group.image ? (
                    <img
                      src={group.image}
                      alt={group.name}
                      className="w-11 h-11 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-pink-500 text-white flex items-center justify-center font-semibold">
                      {getInitial(group.name) || "G"}
                    </div>
                  )}
                  <div>
                    <h3 className="font-semibold">{group.name}</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      {group.description || "No description"}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Created by {group.creator?.name || "User"} {group.creator?.surname || ""}
                </p>
                <p className="text-xs text-gray-500">
                  {group.membersCount || 0} members
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
