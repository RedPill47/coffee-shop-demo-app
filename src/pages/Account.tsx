import { useNavigate, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import PageHeader from "@/components/PageHeader";
import { LogOut, Package, Award, User, Download, Printer, Clock, MessageSquare, X } from "lucide-react";
import { RefundRequestDialog } from "@/components/customer/RefundRequestDialog";
import { formatMoney, formatDate, formatTime } from "@/lib/utils/format";
import { toast } from "sonner";
import { downloadReceipt, printReceipt } from "@/lib/utils/receipt";
import { calculateOrderETA, formatETA } from "@/lib/utils/eta";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const Account = () => {
  const { user, signOut, loading: authLoading } = useAuth();
  const { isStaff, isAdmin, isManager, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const isCustomer = !(isStaff || isAdminOrManager);
  const navigate = useNavigate();
  const [refundRequestOrder, setRefundRequestOrder] = useState<any | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: orders } = useQuery({
    queryKey: ["my-orders", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false })
        .limit(5);
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && isCustomer,
  });

  const { data: refundRequests } = useQuery({
    queryKey: ["my-refund-requests", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("refund_requests" as any)
        .select("*")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!user && isCustomer,
  });

  // Realtime updates for user's orders
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`orders-customer-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `customer_id=eq.${user.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ["my-orders", user.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, queryClient]);

  const handleSignOut = async () => {
    await signOut();
    // Navigation is handled by signOut based on user role
  };

  const handleSubmitRefundRequest = async (requestData: {
    request_type: string;
    description: string;
    requested_amount_cents: number | null;
  }) => {
    if (!refundRequestOrder || !user) return;

    const { error } = await supabase
      .from("refund_requests" as any)
      .insert({
        order_id: refundRequestOrder.id,
        customer_id: user.id,
        request_type: requestData.request_type,
        description: requestData.description,
        requested_amount_cents: requestData.requested_amount_cents,
        status: 'pending',
      });

    if (error) {
      throw new Error(error.message);
    }

    // Refresh refund requests
    queryClient.invalidateQueries({ queryKey: ["my-refund-requests", user.id] });
  };

  // Wait for auth and roles to load before rendering to prevent flash of wrong content
  if (authLoading || rolesLoading) return null;
  if (!user) { return <Navigate to="/auth" replace />; }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-yellow-500",
      confirmed: "bg-blue-500",
      preparing: "bg-purple-500",
      ready: "bg-green-500",
      completed: "bg-gray-500",
      cancelled: "bg-red-500",
    };
    return colors[status] || "bg-gray-500";
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center justify-between mb-8">
          <PageHeader
            title={isAdminOrManager ? (isManager ? "Manager Account" : "Admin Account") : (isStaff ? "Staff Account" : "My Account")}
            crumbs={[{label:'Home', to:'/'},{label:'Account'}]}
          />
          <Button variant="outline" onClick={handleSignOut} className="gap-2 h-10">
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Profile Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Role</p>
                <p className="font-medium">
                  <Badge variant="secondary">{isAdminOrManager ? (isManager ? 'Manager' : 'Admin') : (isStaff ? 'Staff' : 'Customer')}</Badge>
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium">{profile?.full_name || "Not set"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{profile?.email}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Phone</p>
                <p className="font-medium">{profile?.phone || "Not set"}</p>
              </div>
            </CardContent>
          </Card>

          {isCustomer && (
            <Card className="bg-gradient-to-br from-primary to-primary/80 text-white border-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5" />
                  Loyalty Points
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-5xl font-bold mb-2">{profile?.loyalty_points || 0}</p>
                <p className="text-sm opacity-90">
                  = {formatMoney(Math.floor((profile?.loyalty_points || 0) / 20) * 100)} in rewards
                </p>
                <Button 
                  variant="secondary" 
                  className="w-full mt-4"
                  onClick={() => navigate("/loyalty")}
                >
                  View Details
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {isCustomer && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Recent Orders
              </CardTitle>
            </CardHeader>
            <CardContent>
              {orders && orders.length > 0 ? (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const etaInfo = calculateOrderETA(order as any);
                    return (
                    <div key={order.id} className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-semibold">Order #{order.id.slice(0, 8)}</p>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(order.created_at)} at {formatTime(order.created_at)}
                          </p>
                        </div>
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                      </div>
                      
                      {/* ETA Display for active orders */}
                      {etaInfo.status !== 'completed' && etaInfo.status !== 'cancelled' && (
                        <div className={`mb-3 p-3 rounded-lg flex items-center gap-2 ${
                          etaInfo.status === 'ready' 
                            ? 'bg-green-50 border border-green-200 text-green-800' 
                            : etaInfo.status === 'preparing'
                            ? 'bg-blue-50 border border-blue-200 text-blue-800'
                            : 'bg-yellow-50 border border-yellow-200 text-yellow-800'
                        }`}>
                          <Clock className="h-5 w-5" />
                          <div className="flex-1">
                            <p className="font-semibold text-sm">{etaInfo.message}</p>
                            {etaInfo.eta && etaInfo.status !== 'ready' && (
                              <p className="text-xs opacity-80">Estimated ready: {formatETA(etaInfo.eta)}</p>
                            )}
                          </div>
                        </div>
                      )}
                      
                      <Separator className="my-3" />
                      
                      {/* Order Items */}
                      <div className="space-y-2 mb-3">
                        <p className="text-sm font-medium text-muted-foreground">Items:</p>
                        {Array.isArray(order.items) ? (
                          <div className="space-y-1">
                            {order.items.map((item: any, index: number) => (
                              <div key={index} className="text-sm">
                                <div className="flex justify-between">
                                  <span>{item.quantity}x {item.name}</span>
                                  <span>{formatMoney((item.price_cents || 0) * item.quantity)}</span>
                                </div>
                                {item.modifiers && item.modifiers.length > 0 && (
                                  <div className="text-xs text-muted-foreground ml-4">
                                    {item.modifiers.map((mod: any, modIndex: number) => (
                                      <div key={modIndex}>
                                        {mod.name}: {mod.value}
                                        {mod.price_cents > 0 && ` (+${formatMoney(mod.price_cents)})`}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">No items found</p>
                        )}
                      </div>

                      {/* Order Details */}
                      <div className="space-y-1 text-sm text-muted-foreground mb-3">
                        {order.pickup_time && (
                          <div>📅 Pickup: {formatDate(order.pickup_time)} at {formatTime(order.pickup_time)}</div>
                        )}
                        <div>💳 Payment: {order.payment_method} • {order.payment_status}</div>
                        {order.points_earned > 0 && (
                          <div className="text-green-600">⭐ Earned {order.points_earned} loyalty points</div>
                        )}
                        {order.points_redeemed > 0 && (
                          <div className="text-blue-600">🎁 Redeemed {order.points_redeemed} loyalty points</div>
                        )}
                        {order.notes && (
                          <div>📝 Note: {order.notes}</div>
                        )}
                      </div>
                      
                      <Separator className="my-3" />
                      
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">
                          {Array.isArray(order.items) ? order.items.length : 0} items
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">{formatMoney(order.total_cents)}</p>
                          {order.points_redeemed > 0 && (
                            <p className="text-xs text-blue-600">-{formatMoney(order.points_redeemed * 5)} discount applied</p>
                          )}
                        </div>
                      </div>

                      {/* Refund Request Status */}
                      {(() => {
                        const refundRequest = ((refundRequests as any) || []).find((rr: any) => rr.order_id === order.id);
                        if (refundRequest) {
                          const statusColors: Record<string, string> = {
                            pending: 'bg-yellow-50 border-yellow-200 text-yellow-800',
                            approved: 'bg-blue-50 border-blue-200 text-blue-800',
                            processed: 'bg-green-50 border-green-200 text-green-800',
                            rejected: 'bg-red-50 border-red-200 text-red-800',
                          };
                          return (
                            <div className={`mt-3 p-3 rounded-lg border ${statusColors[refundRequest.status] || 'bg-gray-50 border-gray-200'}`}>
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-semibold text-sm">Refund Request: {refundRequest.status}</span>
                                <Badge variant="outline">{refundRequest.request_type.replace(/_/g, ' ')}</Badge>
                              </div>
                              <p className="text-xs opacity-90 mb-2">{refundRequest.description}</p>
                              {refundRequest.admin_notes && (
                                <div className="text-xs opacity-80 border-t pt-2 mt-2">
                                  <strong>Admin Response:</strong> {refundRequest.admin_notes}
                                </div>
                              )}
                              <p className="text-xs opacity-70 mt-1">
                                Submitted {formatDate(refundRequest.created_at)}
                              </p>
                            </div>
                          );
                        }
                        return null;
                      })()}

                      {/* Receipt Download & Print & Refund Request & Cancel */}
                      <div className="mt-3 flex gap-2 items-center w-full">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            downloadReceipt(order as any, {
                              name: profile?.full_name,
                              email: profile?.email,
                              id: user?.id
                            });
                            toast.success('Receipt downloaded');
                          }}
                          className="gap-2"
                        >
                          <Download className="h-4 w-4" />
                          Download Receipt
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            printReceipt(order as any, {
                              name: profile?.full_name,
                              email: profile?.email,
                              id: user?.id
                            });
                          }}
                          className="gap-2"
                        >
                          <Printer className="h-4 w-4" />
                          Print
                        </Button>
                        {/* Request Refund button for paid orders that aren't fully refunded and don't have pending requests */}
                        {order.payment_status === 'paid' && 
                         !(order as any).refunded && 
                         !(((refundRequests as any) || []).find((rr: any) => rr.order_id === order.id && rr.status === 'pending')) && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setRefundRequestOrder(order)}
                            className="gap-2 text-orange-600 border-orange-300 hover:bg-orange-50"
                          >
                            <MessageSquare className="h-4 w-4" />
                            Request Refund
                          </Button>
                        )}
                        {/* Cancel action for pending orders */}
                        {order.status === 'pending' && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm" className="gap-2 ml-auto">
                                <X className="h-4 w-4" />
                                Cancel Order
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This action cannot be undone. Your order will be moved to cancelled status.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Keep Order</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={async () => {
                                    const { error } = await supabase
                                      .from('orders')
                                      .update({ status: 'cancelled' })
                                      .eq('id', order.id);
                                    if (error) return toast.error(error.message);

                                    // Refresh orders list
                                    queryClient.invalidateQueries({ queryKey: ["my-orders", user?.id] });

                                    // Show appropriate success message based on points redeemed
                                    if (order.points_redeemed > 0) {
                                      toast.success(`Order cancelled. ${order.points_redeemed} loyalty points have been refunded to your account.`);
                                    } else {
                                      toast.success('Order cancelled');
                                    }
                                  }}
                                >
                                  Confirm Cancel
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </div>
                  );
                  })}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  No orders yet. Browse our menu to get started!
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Refund Request Dialog */}
        {refundRequestOrder && (
          <RefundRequestDialog
            open={!!refundRequestOrder}
            onOpenChange={(open) => !open && setRefundRequestOrder(null)}
            order={refundRequestOrder}
            onSubmit={handleSubmitRefundRequest}
          />
        )}
      </div>
    </div>
  );
};

export default Account;



