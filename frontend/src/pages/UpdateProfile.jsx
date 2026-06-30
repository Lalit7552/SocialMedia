// UpdateProfile.jsx (CARD EDIT STYLE)

import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function UpdateProfile() {

  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    surname: "",
    city: "",
    state: "",
    country: ""
  });

  const [editing, setEditing] = useState(false);

  const getToken = () => localStorage.getItem("token");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    const res = await axios.get("http://localhost:5000/api/auth/me", {
      headers: { Authorization: `Bearer ${getToken()}` }
    });

    setForm({
      name: res.data.name || "",
      surname: res.data.surname || "",
      city: res.data.city || "",
      state: res.data.state || "",
      country: res.data.country || ""
    });
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async () => {
    await axios.post("http://localhost:5000/api/auth/update-profile", form, {
      headers: { Authorization: `Bearer ${getToken()}` }
    });

    alert("Profile Updated");
    setEditing(false);
  };

  return (
    <div className="bg-black min-h-screen text-white pt-20 px-4 flex justify-center">

      <div className="w-full max-w-md bg-gray-900 rounded-xl p-6 shadow-lg">

        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-semibold">Profile Info</h2>

          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="bg-pink-500 px-3 py-1 rounded text-sm"
            >
              Edit
            </button>
          )}
        </div>

        {/* NAME */}
        <div className="mb-4">
          <label className="text-sm text-gray-400">Name</label>
          {editing ? (
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              className="w-full mt-1 p-2 bg-gray-800 rounded"
            />
          ) : (
            <p className="mt-1">{form.name}</p>
          )}
        </div>

        {/* SURNAME */}
        <div className="mb-4">
          <label className="text-sm text-gray-400">Surname</label>
          {editing ? (
            <input
              name="surname"
              value={form.surname}
              onChange={handleChange}
              className="w-full mt-1 p-2 bg-gray-800 rounded"
            />
          ) : (
            <p className="mt-1">{form.surname}</p>
          )}
        </div>

        {/* CITY */}
        <div className="mb-4">
          <label className="text-sm text-gray-400">City</label>
          {editing ? (
            <input
              name="city"
              value={form.city}
              onChange={handleChange}
              className="w-full mt-1 p-2 bg-gray-800 rounded"
            />
          ) : (
            <p className="mt-1">{form.city}</p>
          )}
        </div>

        {/* STATE */}
        <div className="mb-4">
          <label className="text-sm text-gray-400">State</label>
          {editing ? (
            <input
              name="state"
              value={form.state}
              onChange={handleChange}
              className="w-full mt-1 p-2 bg-gray-800 rounded"
            />
          ) : (
            <p className="mt-1">{form.state}</p>
          )}
        </div>

        {/* COUNTRY */}
        <div className="mb-6">
          <label className="text-sm text-gray-400">Country</label>
          {editing ? (
            <input
              name="country"
              value={form.country}
              onChange={handleChange}
              className="w-full mt-1 p-2 bg-gray-800 rounded"
            />
          ) : (
            <p className="mt-1">{form.country}</p>
          )}
        </div>

        {editing && (
          <div className="flex gap-2">
            <button
              onClick={handleSubmit}
              className="flex-1 bg-green-500 py-2 rounded"
            >
              Save
            </button>

            <button
              onClick={() => setEditing(false)}
              className="flex-1 bg-gray-700 py-2 rounded"
            >
              Cancel
            </button>
          </div>
        )}

      </div>

    </div>
  );
}
