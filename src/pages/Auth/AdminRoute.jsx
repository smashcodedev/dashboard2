import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useEffect } from "react";
import FullPageLoader from "../../components/Loader";

export default function AdminRoute({ children }) {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading) {
      if (!user?.success) {
        // Not logged in
        navigate("/login", { replace: true });
      } else if (user?.user?.role !== "admin") {
        console.log(user);
        // Logged in but not admin
        navigate("/login", { replace: true });
      }
    }
  }, [isLoading, user, navigate]);

  if (isLoading) return <FullPageLoader />
  if (!user?.success || user?.user?.role !== "admin") return null;

  return children;
}
