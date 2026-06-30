import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X, Heart, MessageCircle, Users, Video, User } from "lucide-react";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const menuItems = [
    { name: "Home", icon: Users, path: "/friends" },
    { name: "Messages", icon: MessageCircle, path: "/messages" },
    { name: "Request", icon: MessageCircle, path: "/request" },
    { name: "Group chats", icon: Users, path: "/groups" },
    { name: "Live stream", icon: Video, path: "/live" },
    { name: "Profile", icon: User, path: "/profile" },
  ];

  const bottomMenu = [
    { name: "Home", icon: Users, path: "/friends" },
    { name: "Chat", icon: MessageCircle, path: "/messages" },
    { name: "Live", icon: Video, path: "/live" },
    { name: "Profile", icon: User, path: "/profile" },
  ];

  return (
    <>
      {/* Top Navbar */}
      <nav
        className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
          scrolled ? "bg-white shadow-sm border-b" : ""
        }`}
        style={!scrolled ? { backgroundColor: "#ff69b4" } : {}}
      >
        <div className="w-full mx-auto px-6">
          <div className="flex items-center justify-between h-16">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2">
              <Heart
                className={scrolled ? "text-[#ff69b4]" : "text-white"}
                size={26}
              />
              <span
                className={`text-xl font-semibold ${
                  scrolled ? "text-black" : "text-white"
                }`}
              >
                Naughty Talk
              </span>
            </Link>

            {/* Scrolling Text (Desktop Only) */}
            <div className="hidden md:flex flex-1 overflow-hidden mx-6">
              <div className="whitespace-nowrap animate-slide">
                <span
                  className={`font-medium ${
                    scrolled ? "text-gray-600" : "text-white"
                  }`}
                >
                  👋 Welcome to Bolo Jii ❤️ Make Friends • Chat • Go Live 🚀 Stay Connected
                </span>
              </div>
            </div>

            {/* Desktop Menu */}
            <div className="hidden md:flex gap-3 font-medium">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 transform
                    ${
                      isActive
                        ? "bg-[#D90166] text-white scale-105 shadow-md animate-active"
                        : scrolled
                        ? "text-gray-700 hover:bg-[#D90166]/10 hover:scale-105"
                        : "text-white hover:bg-white/20 hover:scale-105"
                    }`}
                  >
                    <Icon size={16} />
                    {item.name}
                  </Link>
                );
              })}
            </div>

            {/* Mobile Menu Button */}
            <div className="md:hidden text-white">
              {open ? (
                <X size={26} onClick={() => setOpen(false)} />
              ) : (
                <Menu size={26} onClick={() => setOpen(true)} />
              )}
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {open && (
          <div className="md:hidden bg-white px-5 pb-5">
            <div className="flex flex-col gap-3 mt-4 font-medium">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;

                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300
                    ${
                      isActive
                        ? "bg-[#D90166] text-white animate-active"
                        : "text-gray-700"
                    }`}
                  >
                    <Icon size={16} />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom Navbar (Mobile Only) */}
      {/* <div className="fixed bottom-0 left-0 w-full bg-white border-t shadow-md md:hidden z-50">
        <div className="flex justify-around items-center h-14">
          {bottomMenu.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex flex-col items-center text-xs transition-all duration-200
                ${isActive ? "text-[#D90166]" : "text-gray-500"}`}
              >
                <Icon size={20} />
                <span>{item.name}</span>
                {isActive && (
                  <div className="w-1 h-1 bg-[#D90166] rounded-full mt-1"></div>
                )}
              </Link>
            );
          })}
        </div>
      </div> */}

      {/* Animations */}
      <style>
        {`
        .animate-slide {
          display: inline-block;
          padding-left: 100%;
          animation: slide 12s linear infinite;
        }

        @keyframes slide {
          0% { transform: translateX(0); }
          40% { transform: translateX(-50%); }
          60% { transform: translateX(-50%); }
          100% { transform: translateX(-100%); }
        }

        .animate-active {
          animation: pop 0.3s ease;
        }

        @keyframes pop {
          0% { transform: scale(0.9); opacity: 0.6; }
          100% { transform: scale(1); opacity: 1; }
        }
        `}
      </style>
    </>
  );
}