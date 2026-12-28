import { createContext, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { watchSession } from "../api/Auth/Auth";
import { queryClient } from "../queryClient";
import { can } from "../utils/roles";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null until Firebase answers

  useEffect(() => watchSession(setUser), []);

  // Signed out or no longer allowed: drop all loaded business data
  const allowed = can(user?.user?.role, "dashboard");
  useEffect(() => {
    if (user && !allowed) queryClient.clear();
  }, [user, allowed]);

  return <AuthContext.Provider value={{ user, isLoading: user === null }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) toast.error("Context is used Outside of the Provider");
  return context;
};
