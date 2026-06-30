import { useCallback, useEffect, useState } from "react";
import { Plus, Users, Check, X } from "lucide-react";

const API_BASE = "http://localhost:5000";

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

export default function Groups() {
  const [myGroups, setMyGroups] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [discoverGroups, setDiscoverGroups] = useState([]);
  const [friends, setFriends] = useState([]);
  const [joinRequestsByGroup, setJoinRequestsByGroup] = useState({});
  const [expandedGroupId, setExpandedGroupId] = useState(null);
  const [chatGroupId, setChatGroupId] = useState(null);
  const [messagesByGroup, setMessagesByGroup] = useState({});
  const [chatTextByGroup, setChatTextByGroup] = useState({});

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupDescription, setNewGroupDescription] = useState("");
  const [newGroupImageFile, setNewGroupImageFile] = useState(null);
  const [newGroupImagePreview, setNewGroupImagePreview] = useState("");
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [updatingImageGroupId, setUpdatingImageGroupId] = useState("");
  const [editingGroupId, setEditingGroupId] = useState("");
  const [updatingDetailsGroupId, setUpdatingDetailsGroupId] = useState("");
  const [editNameByGroup, setEditNameByGroup] = useState({});
  const [editDescriptionByGroup, setEditDescriptionByGroup] = useState({});
  const [inviteSelection, setInviteSelection] = useState({});
  const [loading, setLoading] = useState(true);

  const getToken = () => localStorage.getItem("token");
  const token = getToken();
  const userData = token ? decodeToken(token) : null;
  const myId = userData?.id;

  const authHeaders = useCallback(() => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`
  }), []);

  const toId = (value) => {
    if (!value) return "";
    if (typeof value === "string") return value;
    if (typeof value === "object" && value._id) return value._id.toString();
    return value.toString();
  };

  const formatTime = (dateString) => {
    if (!dateString) return "";
    return new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  const getGroupInitial = (name) =>
    name && name.trim() ? name.trim().charAt(0).toUpperCase() : "G";

  const handleGroupImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setNewGroupImageFile(null);
      setNewGroupImagePreview("");
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      e.target.value = "";
      return;
    }

    setNewGroupImageFile(file);
    setNewGroupImagePreview(URL.createObjectURL(file));
  };

  const resetCreateForm = () => {
    setNewGroupName("");
    setNewGroupDescription("");
    setNewGroupImageFile(null);
    setNewGroupImagePreview("");
    setShowCreateForm(false);
  };

  const loadData = useCallback(async () => {
    try {
      const [groupsRes, invitesRes, discoverRes, friendsRes] = await Promise.all([
        fetch(`${API_BASE}/api/groups/my`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/groups/invitations`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/groups/discover`, { headers: authHeaders() }),
        fetch(`${API_BASE}/api/auth/friends`, { headers: authHeaders() })
      ]);

      const [groupsData, invitesData, discoverData, friendsData] = await Promise.all([
        groupsRes.json(),
        invitesRes.json(),
        discoverRes.json(),
        friendsRes.json()
      ]);

      setMyGroups(Array.isArray(groupsData) ? groupsData : []);
      setInvitations(Array.isArray(invitesData) ? invitesData : []);
      setDiscoverGroups(Array.isArray(discoverData) ? discoverData : []);
      setFriends(Array.isArray(friendsData) ? friendsData : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const createGroup = async () => {
    if (!newGroupName.trim() || creatingGroup) return;

    try {
      setCreatingGroup(true);

      let imageUrl = "";

      if (newGroupImageFile) {
        const formData = new FormData();
        formData.append("file", newGroupImageFile);

        const uploadRes = await fetch(`${API_BASE}/api/upload`, {
          method: "POST",
          body: formData
        });
        const uploadData = await uploadRes.json();

        if (!uploadRes.ok || !uploadData?.url) {
          alert(uploadData?.message || "Failed to upload group image");
          return;
        }

        imageUrl = uploadData.url;
      }

      const res = await fetch(`${API_BASE}/api/groups`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          name: newGroupName,
          description: newGroupDescription,
          image: imageUrl
        })
      });
      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Failed to create group");
        return;
      }

      resetCreateForm();
      loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setCreatingGroup(false);
    }
  };

  const updateGroupImage = async (groupId, file) => {
    if (!groupId || !file || updatingImageGroupId) return;

    try {
      setUpdatingImageGroupId(groupId);

      const formData = new FormData();
      formData.append("file", file);

      const uploadRes = await fetch(`${API_BASE}/api/upload`, {
        method: "POST",
        body: formData
      });
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok || !uploadData?.url) {
        alert(uploadData?.message || "Failed to upload image");
        return;
      }

      const res = await fetch(`${API_BASE}/api/groups/${groupId}/image`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ image: uploadData.url })
      });
      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Failed to update group image");
        return;
      }

      loadData();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingImageGroupId("");
    }
  };

  const startEditGroup = (group) => {
    setEditingGroupId(group._id);
    setEditNameByGroup((prev) => ({ ...prev, [group._id]: group.name || "" }));
    setEditDescriptionByGroup((prev) => ({
      ...prev,
      [group._id]: group.description || ""
    }));
  };

  const cancelEditGroup = (groupId) => {
    setEditingGroupId((prev) => (prev === groupId ? "" : prev));
  };

  const saveGroupDetails = async (groupId) => {
    const name = editNameByGroup[groupId] || "";
    const description = editDescriptionByGroup[groupId] || "";

    if (!name.trim() || updatingDetailsGroupId) {
      if (!name.trim()) alert("Group name is required");
      return;
    }

    try {
      setUpdatingDetailsGroupId(groupId);

      const res = await fetch(`${API_BASE}/api/groups/${groupId}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          name: name.trim(),
          description
        })
      });
      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Failed to update group");
        return;
      }

      setMyGroups((prev) =>
        prev.map((group) =>
          group._id === groupId
            ? {
                ...group,
                name: data.group?.name ?? name.trim(),
                description: data.group?.description ?? description.trim()
              }
            : group
        )
      );

      setDiscoverGroups((prev) =>
        prev.map((group) =>
          group._id === groupId
            ? {
                ...group,
                name: data.group?.name ?? name.trim(),
                description: data.group?.description ?? description.trim()
              }
            : group
        )
      );

      setInvitations((prev) =>
        prev.map((group) =>
          group._id === groupId
            ? {
                ...group,
                name: data.group?.name ?? name.trim(),
                description: data.group?.description ?? description.trim()
              }
            : group
        )
      );

      setEditingGroupId("");
    } catch (err) {
      console.error(err);
    } finally {
      setUpdatingDetailsGroupId("");
    }
  };

  const sendInvite = async (groupId) => {
    const friendId = inviteSelection[groupId];
    if (!friendId) return;

    try {
      const res = await fetch(`${API_BASE}/api/groups/${groupId}/invite`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ friendId })
      });
      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Failed to send invite");
        return;
      }

      alert("Invitation sent");
      setInviteSelection((prev) => ({ ...prev, [groupId]: "" }));
    } catch (err) {
      console.error(err);
    }
  };

  const respondToInvite = async (groupId, action) => {
    try {
      const res = await fetch(`${API_BASE}/api/groups/${groupId}/invitations/respond`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ action })
      });
      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Failed to update invitation");
        return;
      }

      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const sendJoinRequest = async (groupId) => {
    try {
      const res = await fetch(`${API_BASE}/api/groups/${groupId}/join-request`, {
        method: "POST",
        headers: authHeaders()
      });
      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Failed to send join request");
        return;
      }

      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const loadJoinRequests = async (groupId) => {
    try {
      const res = await fetch(`${API_BASE}/api/groups/${groupId}/join-requests`, {
        headers: authHeaders()
      });
      const data = await res.json();

      if (!Array.isArray(data)) {
        alert(data.message || "Failed to load join requests");
        return;
      }

      setJoinRequestsByGroup((prev) => ({ ...prev, [groupId]: data }));
    } catch (err) {
      console.error(err);
    }
  };

  const reviewJoinRequest = async (groupId, userId, action) => {
    try {
      const res = await fetch(
        `${API_BASE}/api/groups/${groupId}/join-requests/${userId}/review`,
        {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ action })
        }
      );
      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Failed to review request");
        return;
      }

      loadJoinRequests(groupId);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const loadGroupMessages = async (groupId) => {
    try {
      const res = await fetch(`${API_BASE}/api/groups/${groupId}/messages`, {
        headers: authHeaders()
      });
      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Failed to load group messages");
        return;
      }

      setMessagesByGroup((prev) => ({ ...prev, [groupId]: data.messages || [] }));
    } catch (err) {
      console.error(err);
    }
  };

  const sendGroupMessage = async (groupId) => {
    const text = chatTextByGroup[groupId] || "";
    if (!text.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/api/groups/${groupId}/messages`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ text })
      });
      const data = await res.json();

      if (!data.success) {
        alert(data.message || "Failed to send message");
        return;
      }

      setMessagesByGroup((prev) => ({
        ...prev,
        [groupId]: [...(prev[groupId] || []), data.message]
      }));
      setChatTextByGroup((prev) => ({ ...prev, [groupId]: "" }));
    } catch (err) {
      console.error(err);
    }
  };

  const openGroupChat = (groupId) => {
    setChatGroupId(groupId);
    loadGroupMessages(groupId);
  };

  const toggleManagePanel = (groupId) => {
    if (expandedGroupId === groupId) {
      setExpandedGroupId(null);
      return;
    }
    setExpandedGroupId(groupId);
    loadJoinRequests(groupId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 p-6 flex items-center justify-center">
        <p className="text-gray-500">Loading groups...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6 pb-24 mt-[100px]">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl md:text-3xl font-bold">Groups</h1>
        <button
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="w-10 h-10 rounded-full bg-pink-500 text-white flex items-center justify-center hover:bg-pink-600"
          title="Create group"
        >
          <Plus size={20} />
        </button>
      </div>

      {showCreateForm && (
        <div className="bg-white rounded-xl shadow p-4 mb-6 space-y-3">
          <div className="flex items-center gap-3">
            {newGroupImagePreview ? (
              <img
                src={newGroupImagePreview}
                alt="Group preview"
                className="w-14 h-14 rounded-full object-cover"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-pink-500 text-white flex items-center justify-center font-semibold">
                {getGroupInitial(newGroupName)}
              </div>
            )}
            <label className="text-sm">
              <span className="text-gray-700 block mb-1">Group image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleGroupImageChange}
                className="text-sm"
              />
            </label>
          </div>
          <input
            value={newGroupName}
            onChange={(e) => setNewGroupName(e.target.value)}
            placeholder="Group name"
            className="w-full border rounded-lg px-3 py-2 text-sm"
          />
          <textarea
            value={newGroupDescription}
            onChange={(e) => setNewGroupDescription(e.target.value)}
            placeholder="Description (optional)"
            className="w-full border rounded-lg px-3 py-2 text-sm"
            rows={3}
          />
          <button
            onClick={createGroup}
            disabled={creatingGroup}
            className="bg-pink-500 text-white px-4 py-2 rounded-lg text-sm hover:bg-pink-600"
          >
            {creatingGroup ? "Creating..." : "Create Group"}
          </button>
        </div>
      )}

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3">Invitations</h2>
        {invitations.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-4 text-gray-500 text-sm">
            No pending invitations
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {invitations.map((group) => (
              <div key={group._id} className="bg-white rounded-xl shadow p-4">
                <div className="flex items-center gap-3">
                  {group.image ? (
                    <img
                      src={group.image}
                      alt={group.name}
                      className="w-11 h-11 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-pink-500 text-white flex items-center justify-center font-semibold">
                      {getGroupInitial(group.name)}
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
                  Invited by {group.creator?.name || "Admin"} {group.creator?.surname || ""}
                </p>
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => respondToInvite(group._id, "accept")}
                    className="flex items-center gap-1 bg-green-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-green-600"
                  >
                    <Check size={14} />
                    Accept
                  </button>
                  <button
                    onClick={() => respondToInvite(group._id, "reject")}
                    className="flex items-center gap-1 bg-red-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-red-600"
                  >
                    <X size={14} />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-3">My Groups</h2>
        {myGroups.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-4 text-gray-500 text-sm">
            You have not created or joined any group yet
          </div>
        ) : (
          <div className="space-y-4">
            {myGroups.map((group) => (
              <div key={group._id} className="bg-white rounded-xl shadow p-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div className="flex items-center gap-3">
                    {group.image ? (
                      <img
                        src={group.image}
                        alt={group.name}
                        className="w-11 h-11 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-pink-500 text-white flex items-center justify-center font-semibold">
                        {getGroupInitial(group.name)}
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold">{group.name}</h3>
                      <p className="text-sm text-gray-500">{group.description || "No description"}</p>
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                        <Users size={12} />
                        {group.membersCount} members
                      </p>
                    </div>
                  </div>
                  {group.isAdmin && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => openGroupChat(group._id)}
                        className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-blue-700"
                      >
                        Open Chat
                      </button>
                      <button
                        onClick={() => toggleManagePanel(group._id)}
                        className="bg-gray-800 text-white px-3 py-2 rounded-lg text-sm hover:bg-black"
                      >
                        {expandedGroupId === group._id ? "Close" : "Manage"}
                      </button>
                      {editingGroupId === group._id ? (
                        <>
                          <button
                            onClick={() => saveGroupDetails(group._id)}
                            className="bg-emerald-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-emerald-700"
                            disabled={updatingDetailsGroupId === group._id}
                          >
                            {updatingDetailsGroupId === group._id ? "Saving..." : "Save"}
                          </button>
                          <button
                            onClick={() => cancelEditGroup(group._id)}
                            className="bg-gray-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-gray-600"
                            disabled={updatingDetailsGroupId === group._id}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => startEditGroup(group)}
                          className="bg-purple-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-purple-700"
                        >
                          Edit
                        </button>
                      )}
                      <label className="bg-gray-200 text-gray-800 px-3 py-2 rounded-lg text-sm hover:bg-gray-300 cursor-pointer">
                        {updatingImageGroupId === group._id ? "Updating..." : "Edit Image"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={updatingImageGroupId === group._id}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              updateGroupImage(group._id, file);
                            }
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                  )}
                  {!group.isAdmin && (
                    <button
                      onClick={() => openGroupChat(group._id)}
                      className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-blue-700"
                    >
                      Open Chat
                    </button>
                  )}
                </div>

                {group.isAdmin && editingGroupId === group._id && (
                  <div className="mt-3 border-t pt-3 space-y-2">
                    <input
                      value={editNameByGroup[group._id] || ""}
                      onChange={(e) =>
                        setEditNameByGroup((prev) => ({
                          ...prev,
                          [group._id]: e.target.value
                        }))
                      }
                      placeholder="Group name"
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                    <textarea
                      value={editDescriptionByGroup[group._id] || ""}
                      onChange={(e) =>
                        setEditDescriptionByGroup((prev) => ({
                          ...prev,
                          [group._id]: e.target.value
                        }))
                      }
                      placeholder="Description"
                      rows={2}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                )}

                {chatGroupId === group._id && (
                  <div className="mt-4 border-t pt-4">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="font-medium text-sm">Group Chat</h4>
                      <button
                        onClick={() => loadGroupMessages(group._id)}
                        className="text-xs bg-gray-200 px-2 py-1 rounded hover:bg-gray-300"
                      >
                        Refresh
                      </button>
                    </div>

                    <div className="h-56 overflow-y-auto border rounded-lg p-2 bg-gray-50 space-y-2">
                      {(messagesByGroup[group._id] || []).length === 0 ? (
                        <p className="text-sm text-gray-500">No messages yet</p>
                      ) : (
                        (messagesByGroup[group._id] || []).map((message) => (
                          <div key={message._id} className="bg-white border rounded px-2 py-1">
                            <p className="text-xs text-gray-500">
                              {message.sender?.name || "User"} {message.sender?.surname || ""}
                            </p>
                            <p className="text-sm text-gray-800">{message.text}</p>
                            <div className="mt-1 flex justify-between items-center">
                              <p className="text-[11px] text-gray-500">
                                {formatTime(message.createdAt)}
                              </p>
                              {toId(message.sender) === myId && (
                                <p className="text-[11px] text-gray-500">
                                  {(message.seenBy || []).some(
                                    (seenUserId) => toId(seenUserId) !== myId
                                  )
                                    ? "Seen"
                                    : "Sent"}
                                </p>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="mt-2 flex gap-2">
                      <input
                        value={chatTextByGroup[group._id] || ""}
                        onChange={(e) =>
                          setChatTextByGroup((prev) => ({
                            ...prev,
                            [group._id]: e.target.value
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            sendGroupMessage(group._id);
                          }
                        }}
                        placeholder="Type a message"
                        className="flex-1 border rounded-lg px-3 py-2 text-sm"
                      />
                      <button
                        onClick={() => sendGroupMessage(group._id)}
                        className="bg-pink-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-pink-600"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                )}

                {group.isAdmin && expandedGroupId === group._id && (
                  <div className="mt-4 border-t pt-4 space-y-4">
                    <div>
                      <h4 className="font-medium text-sm mb-2">Invite Friend</h4>
                      <div className="flex flex-col md:flex-row gap-2">
                        <select
                          value={inviteSelection[group._id] || ""}
                          onChange={(e) =>
                            setInviteSelection((prev) => ({
                              ...prev,
                              [group._id]: e.target.value
                            }))
                          }
                          className="border rounded-lg px-3 py-2 text-sm flex-1"
                        >
                          <option value="">Select friend</option>
                          {friends.map((friend) => (
                            <option key={friend._id} value={friend._id}>
                              {friend.name} {friend.surname}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => sendInvite(group._id)}
                          className="bg-pink-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-pink-600"
                        >
                          Send Invite
                        </button>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-sm mb-2">Pending Join Requests</h4>
                      {(joinRequestsByGroup[group._id] || []).length === 0 ? (
                        <p className="text-sm text-gray-500">No pending requests</p>
                      ) : (
                        <div className="space-y-2">
                          {(joinRequestsByGroup[group._id] || []).map((request) => (
                            <div
                              key={request.user._id}
                              className="flex justify-between items-center border rounded-lg px-3 py-2"
                            >
                              <span className="text-sm">
                                {request.user.name} {request.user.surname}
                              </span>
                              <div className="flex gap-2">
                                <button
                                  onClick={() =>
                                    reviewJoinRequest(group._id, request.user._id, "accept")
                                  }
                                  className="bg-green-500 text-white px-2 py-1 rounded text-xs hover:bg-green-600"
                                >
                                  Accept
                                </button>
                                <button
                                  onClick={() =>
                                    reviewJoinRequest(group._id, request.user._id, "reject")
                                  }
                                  className="bg-red-500 text-white px-2 py-1 rounded text-xs hover:bg-red-600"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-3">Discover Groups</h2>
        {discoverGroups.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-4 text-gray-500 text-sm">
            No groups available
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {discoverGroups.map((group) => {
              const disabled =
                group.hasPendingInvite || group.joinRequestStatus === "pending";

              const label = group.hasPendingInvite
                ? "Invitation Pending"
                : group.joinRequestStatus === "pending"
                ? "Request Sent"
                : "Request to Join";

              return (
                <div key={group._id} className="bg-white rounded-xl shadow p-4">
                  <div className="flex items-center gap-3">
                    {group.image ? (
                      <img
                        src={group.image}
                        alt={group.name}
                        className="w-11 h-11 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-pink-500 text-white flex items-center justify-center font-semibold">
                        {getGroupInitial(group.name)}
                      </div>
                    )}
                    <div>
                      <h3 className="font-semibold">{group.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">{group.description || "No description"}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {group.membersCount} members
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => sendJoinRequest(group._id)}
                    disabled={disabled}
                    className={`mt-3 px-3 py-2 rounded-lg text-sm ${
                      disabled
                        ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {label}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
