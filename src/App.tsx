import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { CartProvider } from "@/hooks/useCart";
import { AccessibilityProvider } from "@/hooks/useAccessibility";
import { I18nProvider } from "@/hooks/useI18n";
import { Navbar } from "@/components/Navbar";
import { AccessibilityPanel } from "@/components/AccessibilityPanel";
import Home from "./pages/Home";
import Menu from "./pages/Menu";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Auth from "./pages/Auth";
import Loyalty from "./pages/Loyalty";
import Account from "./pages/Account";
import NotFound from "./pages/NotFound";
import AdminRoute from "@/components/AdminRoute";
import RoleEnforcer from "@/components/RoleEnforcer";
import Footer from "@/components/Footer";
import AdminLayout from "@/pages/admin/AdminLayout";
import Dashboard from "@/pages/admin/Dashboard";
import Orders from "@/pages/admin/Orders";
import Items from "@/pages/admin/Items";
import Inventory from "@/pages/admin/Inventory";
import RefundRequests from "@/pages/admin/RefundRequests";
import AuditLog from "@/pages/admin/AuditLog";
import Customers from "@/pages/admin/Customers";
import Team from "@/pages/admin/Team";
import ShiftNotes from "@/pages/staff/ShiftNotes";
import StaffKitchen from "@/pages/staff/StaffKitchen";
import Payment from "./pages/Payment";
import Retail from "./pages/Retail";
import StaffAuth from "./pages/StaffAuth";
import Sales from "@/pages/admin/Sales";
import Issues from "@/pages/admin/Issues";
import Promotions from "@/pages/admin/Promotions";
import OrderSuccess from "@/pages/OrderSuccess";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
    <I18nProvider>
    <AccessibilityProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <RoleEnforcer />
            <Navbar />
            <AccessibilityPanel />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/menu" element={<Menu />} />
              <Route path="/shop" element={<Retail />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/pay/:id" element={<Payment />} />
              <Route path="/order-success/:id" element={<OrderSuccess />} />
              <Route path="/staff-auth" element={<StaffAuth />} />
              <Route path="/loyalty" element={<Loyalty />} />
              <Route path="/account" element={<Account />} />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminLayout />
                  </AdminRoute>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="orders" element={<Orders />} />
                <Route path="kitchen" element={<StaffKitchen />} />
                <Route path="shift-notes" element={<ShiftNotes />} />
                <Route path="refund-requests" element={<RefundRequests />} />
                <Route path="sales" element={<Sales />} />
                <Route path="issues" element={<Issues />} />
                <Route path="promotions" element={<Promotions />} />
                <Route path="items" element={<Items />} />
                <Route path="inventory" element={<Inventory />} />
                <Route path="audit-log" element={<AuditLog />} />
                <Route path="customers" element={<Customers />} />
                <Route path="team" element={<Team />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
            <Footer />
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
    </AccessibilityProvider>
    </I18nProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
