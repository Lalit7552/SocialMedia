import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { socket } from "./socket";

import Navbar from "./components/Navbar";


import AuthFlow from "./pages/AuthFlow";
import Friends from "./pages/Friends";
import FriendRequests from "./pages/FriendRequests";
import ProfilePage from "./pages/Profile";
import OtherUserProfile from "./pages/OtherUserProfile";
import MessagesPage from "./pages/MessagesPage";
import ChatPage from "./pages/ChatPage";
import UpdateProfile from "./pages/UpdateProfile";
import AudioCallPage from "./pages/AudioCallPage";
import VideoCallPage from "./pages/VideoCallPage";
import Setting from "./pages/Setting";
import Groups from "./pages/Groups";
import LivePage from "./pages/LivePage";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import DeleteAccount from "./pages/DeleteAccount";

import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminRoute from "./routes/AdminRoute";
import BottomNavbar from "./components/bottomNavbar";

export default function App() {

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [role, setRole] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      setIsLoggedIn(true);

      const payload = JSON.parse(atob(token.split('.')[1]));
      const myId = payload.id;
      const userRole = payload.role;

      setRole(userRole);
      socket.emit("join", myId);
    }
  }, []);

  return (
    <BrowserRouter>

      {/* Top Navbar */}
      {isLoggedIn && role !== "admin" && <Navbar />}

      <Routes>

        <Route
          path="/"
          element={
            isLoggedIn
              ? <Navigate to="/friends" />
              : <AuthFlow setIsLoggedIn={setIsLoggedIn} />
          }
        />

        {/* ADMIN */}
        <Route path="/admin/login" element={<AdminLogin />} />

        <Route
          path="/admin/dashboard"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />

        {/* USER ROUTES */}
        <Route path="/friends" element={isLoggedIn ? <Friends /> : <Navigate to="/" />} />
        <Route path="/request" element={isLoggedIn ? <FriendRequests /> : <Navigate to="/" />} />
        <Route path="/profile" element={isLoggedIn ? <ProfilePage /> : <Navigate to="/" />} />
        <Route path="/user/:id" element={isLoggedIn ? <OtherUserProfile /> : <Navigate to="/" />} />
        <Route path="/messages" element={isLoggedIn ? <MessagesPage /> : <Navigate to="/" />} />
        <Route path="/groups" element={isLoggedIn ? <Groups /> : <Navigate to="/" />} />
        <Route path="/live" element={isLoggedIn ? <LivePage /> : <Navigate to="/" />} />
        <Route path="/chat/:id" element={isLoggedIn ? <ChatPage /> : <Navigate to="/" />} />
        <Route path="/call/audio/:id" element={isLoggedIn ? <AudioCallPage /> : <Navigate to="/" />} />
        <Route path="/call/video/:id" element={isLoggedIn ? <VideoCallPage /> : <Navigate to="/" />} />
        <Route path="/setting" element={isLoggedIn ? <Setting /> : <Navigate to="/" />} />
        <Route path="/update-profile" element={isLoggedIn ? <UpdateProfile /> : <Navigate to="/" />} />
        <Route path="/terms" element={isLoggedIn ? <Terms /> : <Navigate to="/" />} />
        <Route path="/privacy" element={isLoggedIn ? <Privacy /> : <Navigate to="/" />} />
        <Route path="/delete-account" element={isLoggedIn ? <DeleteAccount /> : <Navigate to="/" />} />

      </Routes>

      {/* Mobile Bottom Navbar */}
      {isLoggedIn && role !== "admin" && <BottomNavbar />}

    </BrowserRouter>
  );
}