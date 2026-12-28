import { useAuth } from "../../context/AuthContext";
import FullPageLoader from "../../components/Loader";
import { can } from "../../utils/roles";
import WaitingForApproval from "./WaitingForApproval";

/** Shows the page only to roles with this permission; others see the waiting screen. */
export default function AdminRoute({ children, permission = "dashboard" }) {
  const { user, isLoading } = useAuth();

  if (isLoading) return <FullPageLoader />;
  if (!user?.success) return null; // ProtectedRoute sends them to /login
  if (!can(user.user?.role, permission)) return <WaitingForApproval email={user.user?.email} />;

  return children;
}
