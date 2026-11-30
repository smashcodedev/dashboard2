import { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import imgs from "../../../public/logo.png";
import user from "../../../public/user.jfif";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Sun,
  Moon,
  LogOut,
  Menu,
  MonitorPauseIcon,
  BandageIcon,
  BoomBox,
  Car,
} from "lucide-react";

const DashboardLayout = () => {
  const [darkMode, setDarkMode] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [darkMode]);

  // Close mobile menu when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);

  const menuItems = [
    { name: "Overview", path: "/", icon: <LayoutDashboard size={18} /> },
    { name: "Inventory", path: "/inventory", icon: <Package size={18} /> },
    { name: "Sales", path: "/sales", icon: <ShoppingCart size={18} /> },
    { name: "Marketing", path: "/marketing", icon: <BandageIcon size={18} /> },
    {
      name: "Payments",
      path: "/payments",
      icon: <MonitorPauseIcon size={18} />,
    },
    { name: "Damags", path: "/damag", icon: <BoomBox size={18} /> },
    { name: "Orders From Website", path: "/websiteOrders", icon: <Car size={18} /> },
    // { name: "Upload", path: "/upload", icon: <Settings size={18} /> },
    // { name: 'Costing', path: '/costing', icon: <Grape size={18} /> },
    // { name: 'inventary', path: '/stocks', icon: <Box size={18} /> },
    // { name: 'Add Sales', path: '/addSales', icon: <ShoppingBagIcon size={18} /> },
  ];

  const activeItem =
    menuItems.find((item) => item.path === location.pathname) || menuItems[0];

  return (
    <div className="min-h-screen flex bg-[#f8fafc]  text-slate-900 dark:text-slate-100 transition-colors duration-300 font-sans">
      {/* MOBILE OVERLAY */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* SIDEBAR */}

      <aside
        className={`
    fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200
    transform transition-transform duration-300 lg:relative lg:translate-x-0
    ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}
  `}
      >
        <div className="flex flex-col h-full p-6">
          {/* Logo / Brand */}
          <div className="flex items-center gap-3 px-2 mb-10">
            <div className="w-9 h-9 bg-green-600 rounded-full flex items-center justify-center text-white shadow-lg ">
              <img src={imgs} className="object-cover rounded-full" alt="" />
              {/* <Package size={20} fill="currentColor" /> */}
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-800">
              Creative Ghar dashboard 2
            </span>
          </div>

          {/* Menu */}
          <nav className="flex-1 space-y-1">
            {menuItems.map((item) => (
              <Link key={item.path} to={item.path} className="relative group">
                <div
                  className={`
              flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
              ${
                location.pathname === item.path
                  ? "text-blue-600 bg-blue-50"
                  : "text-slate-600 hover:bg-slate-50"
              }
            `}
                >
                  {item.icon}
                  <span className="font-semibold text-sm tracking-wide">
                    {item.name}
                  </span>
                  {location.pathname === item.path && (
                    <motion.div
                      layoutId="activeNav"
                      className="absolute left-0 w-1 h-6 bg-blue-600 rounded-r-full"
                    />
                  )}
                </div>
              </Link>
            ))}
          </nav>

          {/* Bottom buttons */}
          <div className="pt-6 border-t border-slate-200 space-y-2">
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="flex items-center gap-3 w-full px-4 py-3 text-slate-600 hover:bg-slate-50 rounded-xl transition-all"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
              <span className="text-sm font-semibold">
                {darkMode ? "Light Mode" : "Dark Mode"}
              </span>
            </button>

            <button className="flex items-center gap-3 w-full px-4 py-3 text-rose-500 hover:bg-rose-50 rounded-xl transition-all">
              <LogOut size={18} />
              <span className="text-sm font-semibold">Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* HEADER */}
        <header className="h-20 flex items-center justify-between px-4 lg:px-10 bg-[#f8fafc]/80  backdrop-blur-md sticky top-0 z-30 border-b border-transparent">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 lg:hidden hover:bg-slate-200 text-slate-600 rounded-lg"
            >
              <Menu size={24} />
            </button>
            <div>
              <h2 className="text-xs uppercase tracking-widest text-slate-600 font-bold mb-0.5">
                Application
              </h2>
              <h1 className="text-xl font-bold text-slate-600">
                {activeItem.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-6">
            <div
              className="w-10 h-10 rounded-full bg-cover bg-center border-4 border-blue-900 cursor-pointer shadow-lg"
              style={{ backgroundImage: `url(${user})` }}
            ></div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-10">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
