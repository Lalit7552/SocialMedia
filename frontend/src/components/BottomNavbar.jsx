import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, Users, MessageCircle, User } from "lucide-react";

export default function BottomNavbar() {
  const location = useLocation();

  const menu = [
    { name: "Friends", path: "/friends", icon: Home },
    { name: "Chats", path: "/messages", icon: MessageCircle },
    { name: "Groups", path: "/groups", icon: Users },
    { name: "Profile", path: "/profile", icon: User },
  ];

  return (
    // Main Container - Ab thoda lamba hai aura borders smooth hain
    <div className="fixed bottom-0 left-0 w-full md:hidden z-50 px-4 pb-4">
      <div className="bg-white/90 backdrop-blur-lg border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.07)] rounded-full h-20 flex justify-around items-center px-2 relative overflow-hidden">
        
        {/* Sliding Background 'Pill' */}
        {menu.map((item, index) => {
          const isActive = location.pathname === item.path;
          return (
            isActive && (
              <motion.div
                key={`pill-${index}`}
                layoutId="activePill"
                className="absolute h-14 rounded-full bg-[#D90166]"
                transition={{
                  type: "spring",
                  stiffness: 350,
                  damping: 30,
                }}
                // Yeh pill ki width set karta hai taki background cover ho
                style={{
                  width: `calc((100% - 1rem) / ${menu.length} - 8px)`,
                  left: `calc(${index} * (100% - 1rem) / ${menu.length} + 8px)`,
                }}
              />
            )
          );
        })}

        {/* Menu Items */}
        {menu.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link key={item.name} to={item.path} className="flex-1 z-10 no-underline">
              <motion.div
                whileTap={{ scale: 0.9 }}
                className="flex flex-col items-center justify-center h-full relative"
              >
                
                {/* Icon Animation */}
                <motion.div
                  animate={{
                    // Icon active hone par thoda bada hota hai
                    scale: isActive ? 1.15 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className={`p-2 ${
                    isActive ? "text-white" : "text-gray-500"
                  }`}
                >
                  <Icon size={24} strokeWidth={isActive ? 2.5 : 2} />
                </motion.div>

                {/* Text Animation */}
                <motion.span
                  animate={{
                    // Text active hone par white aur bold ho jata hai
                    opacity: isActive ? 1 : 0.7,
                  }}
                  className={`text-[11px] font-medium tracking-wide ${
                    isActive ? "text-white font-semibold" : "text-gray-600"
                  }`}
                >
                  {item.name}
                </motion.span>

              </motion.div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}