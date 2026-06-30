import AdminSidebar from "../pages/AdminSidebar";

export default function AdminDashboard() {
  return (
    <div className="flex min-h-screen">

      {/* Sidebar */}
      <AdminSidebar />

      {/* Dashboard Content */}
      <div className="flex-1 p-6">
        <h1 className="text-2xl">Welcome Admin Dashboard</h1>
      </div>

    </div>
  );
}