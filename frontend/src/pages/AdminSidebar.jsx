import { NavLink, useNavigate } from "react-router-dom";

export default function AdminSidebar() {

  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/admin/login");
  };

  return (
    <div className="w-64 h-screen bg-gray-900 text-white p-5 flex flex-col justify-between">

      <div>

        <h2 className="text-2xl mb-6">Admin Panel</h2>

        <nav className="flex flex-col gap-4">

          <NavLink 
            to="/admin/dashboard"
            className="hover:bg-gray-700 p-2 rounded"
          >
            Dashboard
          </NavLink>

          <NavLink 
            to="/admin/users"
            className="hover:bg-gray-700 p-2 rounded"
          >
            Users
          </NavLink>

          <NavLink 
            to="/admin/reports"
            className="hover:bg-gray-700 p-2 rounded"
          >
            Reports
          </NavLink>

          <NavLink 
            to="/admin/settings"
            className="hover:bg-gray-700 p-2 rounded"
          >
            Settings
          </NavLink>

        </nav>

      </div>

      {/* Logout Button */}
      <button
        onClick={handleLogout}
        className="bg-red-500 hover:bg-red-600 p-2 rounded mt-6"
      >
        Logout
      </button>

    </div>
  );
}