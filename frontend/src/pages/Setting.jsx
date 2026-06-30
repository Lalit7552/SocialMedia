import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Setting() {

  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  const options = [
    { name: "Update Profile", action: () => navigate("/profile") },
    { name: "Terms & Conditions", action: () => navigate("/terms") },
    { name: "Privacy Policy", action: () => navigate("/privacy") },
    { name: "Delete Account", action: () => navigate("/delete-account") }
  ];

  const logoutOption = {
    name: "Logout",
    action: () => {
      localStorage.removeItem("token");
      navigate("/");
      window.location.reload();
    }
  };

  const filtered = options.filter(item =>
    item.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-black min-h-screen text-white p-4 md:p-6 mt-15">

      {/* Search Box */}
      <input
        type="text"
        placeholder="Search settings..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-2 mb-6 outline-none"
      />

      {/* Normal Options */}
      <div className="space-y-3">
        {filtered.map((item, index) => (
          <div
            key={index}
            onClick={item.action}
            className="bg-gray-900 hover:bg-gray-800 transition cursor-pointer px-4 py-3 rounded-lg flex justify-between items-center"
          >
            <span className="text-sm md:text-base">{item.name}</span>
            <span>›</span>
          </div>
        ))}
      </div>

      {/* Logout Button */}
      <div className="mt-8">
        <div
          onClick={logoutOption.action}
          className="bg-red-600 hover:bg-red-700 transition cursor-pointer px-4 py-3 rounded-lg flex justify-between items-center"
        >
          <span className="text-sm md:text-base font-semibold">
            {logoutOption.name}
          </span>
          <span>›</span>
        </div>
      </div>

    </div>
  );
}