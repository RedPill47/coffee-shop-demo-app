import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";

export default function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const { isAdmin, isManager, isStaff, loading: rolesLoading } = useRoles(user?.id);

  if (loading || rolesLoading) return null; // Let parent skeletons handle
  if (!user) return <Navigate to="/auth" />;
  if (!(isAdmin || isManager || isStaff)) return <Navigate to="/" />;

  return <>{children}</>;
}

