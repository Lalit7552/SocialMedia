import { useNavigate } from "react-router-dom";

export default function DeleteAccount() {

  const navigate = useNavigate();

  const handleDelete = () => {
    // yaha future me API call lagegi
    localStorage.removeItem("token");
    navigate("/");
    window.location.reload();
  };

  return (
    <div className="bg-black min-h-screen text-white p-4 md:p-6 flex items-center justify-center mt-16">

      <div className="bg-gray-900 p-6 rounded-xl w-full max-w-md text-center">

        <h1 className="text-2xl md:text-3xl font-semibold mb-4 text-red-500">
          Delete Account
        </h1>

        <p className="text-gray-400 text-sm md:text-base mb-6">
          This action is permanent. Your account and all data will be removed.
        </p>

        <button
          onClick={handleDelete}
          className="w-full bg-red-600 hover:bg-red-700 py-3 rounded-lg text-sm md:text-base font-semibold"
        >
          Delete My Account
        </button>

      </div>

    </div>
  );
}