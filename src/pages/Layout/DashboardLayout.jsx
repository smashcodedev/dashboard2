import { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useQueryClient, useIsFetching } from "@tanstack/react-query";
import { useLiveSync } from "../../hooks/Live/useLiveSync";
import { useTheme } from "../../hooks/useTheme";
import { motion, AnimatePresence } from "framer-motion";
import imgs from "../../../public/logo.png";
import Avatar from "../../components/Avatar";
import { SignOut } from "../../api/Auth/Auth";
import { useAuth } from "../../context/AuthContext";
import { ROLES, personName } from "../../utils/roles";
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
  RefreshCw,
  UserCheck,
  History,
} from "lucide-react";

const DashboardLayout = () => {
  const queryClient = useQueryClient();
  const fetching = useIsFetching() > 0;
  useLiveSync(true);
  const { dark: darkMode, toggle: toggleTheme } = useTheme();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const me = useAuth()?.user?.user;
  const myName = personName(me);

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
    { name: "Order Cohorts", path: "/cohort", icon: <LayoutDashboard size={18} /> },
    { name: "Orders From Website", path: "/websiteOrders", icon: <Car size={18} /> },
    { name: "Approve Users", path: "/approve-users", icon: <UserCheck size={18} /> },
    { name: "Trace User", path: "/trace-user", icon: <History size={18} /> },
    // { name: "Upload", path: "/upload", icon: <Settings size={18} /> },
    // { name: 'Costing', path: '/costing', icon: <Grape size={18} /> },
    // { name: 'inventary', path: '/stocks', icon: <Box size={18} /> },
    // { name: 'Add Sales', path: '/addSales', icon: <ShoppingBagIcon size={18} /> },
  ];

  const activeItem =
    menuItems.find((item) => item.path === location.pathname) || menuItems[0];

  return (
    <div className="min-h-screen flex bg-page text-slate-900 transition-colors duration-300 font-sans">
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
            <div className="w-11 h-11 shrink-0 rounded-2xl bg-white ring-1 ring-slate-200 shadow-md flex items-center justify-center overflow-hidden">
              <img src={imgs} className="w-8 h-8 object-contain" alt="Creative Ghar logo" />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="text-lg font-extrabold tracking-tight text-slate-800 truncate">
                Creative Ghar
              </p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-slate-500">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Dashboard 2
              </p>
            </div>
          </div>

          {/* Menu */}
          <nav className="flex-1 space-y-1 overflow-y-auto">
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
              onClick={toggleTheme}
              className="flex items-center gap-3 w-full px-4 py-3 text-slate-600 hover:bg-slate-50 rounded-xl transition-all"
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
              <span className="text-sm font-semibold">
                {darkMode ? "Light Mode" : "Dark Mode"}
              </span>
            </button>

            <button onClick={() => SignOut()} className="flex items-center gap-3 w-full px-4 py-3 text-rose-500 hover:bg-rose-50 rounded-xl transition-all">
              <LogOut size={18} />
              <span className="text-sm font-semibold">Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* HEADER */}
        <header className="h-20 flex items-center justify-between px-4 lg:px-10 bg-page/80  backdrop-blur-md sticky top-0 z-30 border-b border-transparent">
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
                {location.pathname === "/make-super-admin" ? "Super admin" : activeItem.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-6">
            <button onClick={toggleTheme} title={darkMode ? "Switch to light mode" : "Switch to dark mode"} aria-label="Toggle light or dark mode" data-testid="theme-toggle" className="flex items-center justify-center w-10 h-10 rounded-lg bg-white border text-slate-600 hover:bg-slate-100">
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button onClick={() => queryClient.invalidateQueries()} title="Reload the latest data" data-testid="refresh-button" className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white border text-sm font-semibold text-slate-600 hover:bg-slate-100">
              <RefreshCw size={16} className={fetching ? "animate-spin" : ""} /> Refresh
            </button>
            <div className="flex items-center gap-2 min-w-0" data-testid="signed-in-user" title={me?.email}>
              <Avatar name={myName} size="w-10 h-10 text-sm" />
              <span className="hidden sm:block leading-tight">
                <span className="block max-w-[10rem] truncate text-sm font-semibold text-slate-600">{myName}</span>
                <span className="block text-xs text-slate-500">{ROLES[me?.role]?.label}</span>
              </span>
            </div>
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
