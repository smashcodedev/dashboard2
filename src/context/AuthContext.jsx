import { createContext, useContext } from "react";
import { useUser } from "../hooks/Auth/useUser";
import toast from "react-hot-toast";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const { user, isLoading } = useUser();
  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) toast.error("Context is used Outside of the Provider");
  return context;
};
