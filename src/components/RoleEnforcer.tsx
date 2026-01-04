import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";

export default function RoleEnforcer() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, isManager, isStaff, loading: rolesLoading } = useRoles(user?.id);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    // Don't enforce anything while auth or roles are loading
    if (authLoading || rolesLoading) return;
    
    // Never interfere with auth pages - let them handle their own navigation
    const isAuth = location.pathname === "/auth" || location.pathname === "/staff-auth";
    if (isAuth) return;
    
    // Only enforce routes for authenticated staff/admin/manager users
    if (user && (isStaff || isAdmin || isManager)) {
      // Allow staff/admin/manager to view: admin area, account page, and payment page
      const isPayment = location.pathname.startsWith("/pay/");
      const allowed = location.pathname.startsWith("/admin") || location.pathname === "/account" || isPayment;
      if (!allowed) {
        navigate("/admin/orders", { replace: true });
      }
    }
  }, [user, isStaff, isAdmin, isManager, authLoading, rolesLoading, location.pathname, navigate]);

  return null;
}
