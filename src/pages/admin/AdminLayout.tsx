import { Link, Outlet, useLocation } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";

export default function AdminLayout() {
  const location = useLocation();
  const { user } = useAuth();
  const { isAdmin, isManager, isStaff } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const isActive = (path: string) => location.pathname === path;
  const links = [
    { to: "/admin", label: "Dashboard" },
    { to: "/admin/orders", label: "Orders" },
    // Staff-specific features
    ...((isAdminOrManager || isStaff) ? [
      { to: "/admin/kitchen", label: "Kitchen Display" },
      { to: "/admin/shift-notes", label: "Shift Notes" }
    ] : []),
    ...(isAdminOrManager ? [{ to: "/admin/refund-requests", label: "Refund Requests" }] : []),
    // Reports visible to both admin/manager and staff (issues + sales)
    ...(isAdminOrManager ? [{ to: "/admin/sales", label: "Sales" }] : []),
    ...((isAdminOrManager || isStaff) ? [{ to: "/admin/issues", label: "Issues" }] : []),
    ...(isAdminOrManager ? [{ to: "/admin/items", label: "Items" }] : []),
    ...(isAdminOrManager ? [{ to: "/admin/inventory", label: "Inventory" }] : []),
    ...(isAdminOrManager ? [{ to: "/admin/promotions", label: "Promotions" }] : []),
    ...(isAdminOrManager ? [{ to: "/admin/audit-log", label: "Audit Log" }] : []),
    ...(isAdminOrManager ? [{ to: "/admin/customers", label: "Customers" }] : []),
    ...(isAdminOrManager ? [{ to: "/admin/team", label: "Team" }] : []),
  ];

  return (
    <div className="container mx-auto px-4 py-6">
      <Card className="p-4 mb-4">
        <div className="flex flex-wrap gap-4">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`text-sm font-medium ${isActive(l.to) ? "text-primary" : "text-muted-foreground"}`}
            >
              {l.label}
            </Link>
          ))}
        </div>
      </Card>
      <Separator className="mb-4" />
      <Outlet />
    </div>
  );
}
