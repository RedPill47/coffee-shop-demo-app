import { Link, useLocation } from "react-router-dom";
import { Coffee, ShoppingCart, User, Menu as MenuIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { useI18n } from "@/hooks/useI18n";

export const Navbar = () => {
  const location = useLocation();
  const { items } = useCart();
  const { user } = useAuth();
  const { isAdmin, isManager, isStaff, loading: rolesLoading } = useRoles(user?.id);
  const { t } = useI18n();

  const cartItemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  const isActive = (path: string) => location.pathname === path;

  // Default to customer nav, show staff/admin/manager nav only when confirmed
  const navLinks = (() => {
    if (!rolesLoading && isManager) return [{ to: "/admin", label: "Manager" }];
    if (!rolesLoading && isAdmin) return [{ to: "/admin", label: t.nav.admin }];
    if (!rolesLoading && isStaff) return [{ to: "/admin", label: t.nav.staff }];
    return [
      { to: "/", label: t.nav.home },
      { to: "/menu", label: t.nav.menu },
      { to: "/shop", label: t.nav.shop },
      { to: "/loyalty", label: t.nav.loyalty },
    ];
  })();
  
  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 transition-transform hover:scale-105">
          <Coffee className="h-6 w-6 text-primary" />
          <span className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            Café Aroma
          </span>
        </Link>
        
        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`text-sm font-medium transition-colors hover:text-primary ${
                isActive(link.to) ? "text-primary" : "text-muted-foreground"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
        
        {/* Actions */}
        <div className="flex items-center gap-2">
          {!(isStaff || isAdmin || isManager) && (
            <Link to="/cart">
              <Button variant="ghost" size="icon" className="relative">
                <ShoppingCart className="h-5 w-5" />
                {cartItemCount > 0 && (
                  <Badge 
                    variant="default" 
                    className="absolute -right-1 -top-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs"
                  >
                    {cartItemCount}
                  </Badge>
                )}
              </Button>
            </Link>
          )}
          
          <Link to={user ? "/account" : "/auth"}>
            <Button variant="ghost" size="icon">
              <User className="h-5 w-5" />
            </Button>
          </Link>
          
          {/* Mobile Menu */}
          <Sheet>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon">
                <MenuIcon className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent>
              <div className="flex flex-col gap-4 mt-8">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`text-lg font-medium transition-colors hover:text-primary ${
                      isActive(link.to) ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
                {(isStaff && !isAdmin && !isManager) && (
                  <span className="mt-6 text-xs text-muted-foreground">Staff mode</span>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
};
