import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import NoAccess from "../admin/NoAccess";
import { Clock, CheckCircle, Play, Info, AlertCircle } from "lucide-react";
import { formatMoney } from "@/lib/utils/format";

interface Order {
  id: string;
  created_at: string;
  pickup_time: string | null;
  status: string;
  items: any;
  payment_status: string;
  total_cents: number;
  notes: string | null;
  guest_name: string | null;
}

interface Item {
  id: string;
  name: string;
  preparation_notes: string | null;
  brewing_instructions: any;
  quality_standards: string | null;
  preparation_time_minutes: number;
}

export default function StaffKitchen() {
  const { user } = useAuth();
  const { isAdmin, isManager, isStaff, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<Record<string, Item>>({});
  const [loading, setLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  useEffect(() => {
    if (isStaff || isAdminOrManager) {
      loadActiveOrders();
      loadItems();

      // Subscribe to real-time updates
      const channel = supabase
        .channel('kitchen-orders')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
          loadActiveOrders();
        })
        .subscribe();

      return () => { supabase.removeChannel(channel); };
    }
  }, [isStaff, isAdminOrManager]);

  const loadActiveOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .in('status', ['pending', 'confirmed', 'preparing'])
        .order('created_at', { ascending: true });

      if (error) throw error;
      setOrders(data || []);
    } catch (error: any) {
      toast.error(error?.message || "Failed to load orders");
    }
  };

  const loadItems = async () => {
    try {
      const { data, error } = await supabase
        .from('items')
        .select('id, name, preparation_notes, brewing_instructions, quality_standards, preparation_time_minutes');

      if (error) throw error;

      const itemsMap: Record<string, Item> = {};
      (data || []).forEach((item: any) => {
        itemsMap[item.id] = item;
      });
      setItems(itemsMap);
    } catch (error: any) {
      toast.error(error?.message || "Failed to load items");
    }
  };

  const updateOrderStatus = async (orderId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId);

      if (error) throw error;

      toast.success(`Order ${status}`);
      await loadActiveOrders();
    } catch (error: any) {
      toast.error(error?.message || "Failed to update order");
    }
  };

  if (rolesLoading) {
    return <Card className="p-4"><p>Loading...</p></Card>;
  }

  if (!isStaff && !isAdminOrManager) {
    return <NoAccess />;
  }

  const pendingOrders = orders.filter(o => o.status === 'pending');
  const confirmedOrders = orders.filter(o => o.status === 'confirmed');
  const preparingOrders = orders.filter(o => o.status === 'preparing');

  return (
    <div className="min-h-screen bg-muted/30 p-4 md:p-6">
      {/* Header */}
      <Card className="p-6 mb-6 bg-gradient-to-r from-primary to-primary/80 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">Kitchen Display</h1>
            <p className="text-white/90 text-lg">
              {orders.length} active order{orders.length !== 1 ? 's' : ''}
            </p>
          </div>
          <Button 
            onClick={loadActiveOrders} 
            size="lg"
            variant="secondary"
            className="text-xl px-8 py-6 h-auto"
          >
            Refresh
          </Button>
        </div>
      </Card>

      {/* Alert if no orders */}
      {orders.length === 0 && (
        <Alert className="text-center py-12">
          <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-600" />
          <AlertDescription className="text-2xl font-semibold">
            All caught up! No active orders.
          </AlertDescription>
        </Alert>
      )}

      {/* Orders Grid - Tablet Optimized */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Column */}
        <div className="space-y-4">
          <div className="bg-yellow-500 text-white p-4 rounded-lg text-center">
            <h2 className="text-2xl font-bold">NEW</h2>
            <p className="text-3xl font-bold">{pendingOrders.length}</p>
          </div>
          {pendingOrders.map(order => (
            <OrderCard 
              key={order.id} 
              order={order}
              items={items}
              statusColor="border-yellow-500 bg-yellow-50"
              onViewDetails={() => setSelectedOrder(order)}
              onAction={() => updateOrderStatus(order.id, 'confirmed')}
              actionLabel="Start"
              actionIcon={<Play className="h-6 w-6" />}
            />
          ))}
        </div>

        {/* Confirmed Column */}
        <div className="space-y-4">
          <div className="bg-blue-500 text-white p-4 rounded-lg text-center">
            <h2 className="text-2xl font-bold">IN QUEUE</h2>
            <p className="text-3xl font-bold">{confirmedOrders.length}</p>
          </div>
          {confirmedOrders.map(order => (
            <OrderCard 
              key={order.id} 
              order={order}
              items={items}
              statusColor="border-blue-500 bg-blue-50"
              onViewDetails={() => setSelectedOrder(order)}
              onAction={() => updateOrderStatus(order.id, 'preparing')}
              actionLabel="Prepare"
              actionIcon={<Clock className="h-6 w-6" />}
            />
          ))}
        </div>

        {/* Preparing Column */}
        <div className="space-y-4">
          <div className="bg-purple-500 text-white p-4 rounded-lg text-center">
            <h2 className="text-2xl font-bold">PREPARING</h2>
            <p className="text-3xl font-bold">{preparingOrders.length}</p>
          </div>
          {preparingOrders.map(order => (
            <OrderCard 
              key={order.id} 
              order={order}
              items={items}
              statusColor="border-purple-500 bg-purple-50"
              onViewDetails={() => setSelectedOrder(order)}
              onAction={() => updateOrderStatus(order.id, 'ready')}
              actionLabel="Ready"
              actionIcon={<CheckCircle className="h-6 w-6" />}
            />
          ))}
        </div>
      </div>

      {/* Order Details Dialog */}
      {selectedOrder && (
        <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">Order #{selectedOrder.id.slice(0, 8)}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4 text-lg">
                <div>
                  <p className="text-muted-foreground">Customer</p>
                  <p className="font-semibold">{selectedOrder.guest_name || 'Walk-in'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Time</p>
                  <p className="font-semibold">{new Date(selectedOrder.created_at).toLocaleTimeString()}</p>
                </div>
              </div>

              {selectedOrder.notes && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription className="text-lg">
                    <strong>Special Instructions:</strong> {selectedOrder.notes}
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-3">
                <h3 className="font-semibold text-xl">Items:</h3>
                {Array.isArray(selectedOrder.items) && selectedOrder.items.map((item: any, idx: number) => (
                  <Card key={idx} className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Badge className="text-2xl px-4 py-2">{item.quantity}x</Badge>
                          <span className="text-xl font-semibold">{item.name}</span>
                        </div>
                        {item.modifiers && item.modifiers.length > 0 && (
                          <div className="ml-16 space-y-1">
                            {item.modifiers.map((mod: any, modIdx: number) => (
                              <p key={modIdx} className="text-muted-foreground text-lg">
                                + {mod.name}: {mod.value}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                      {items[item.id] && (items[item.id].preparation_notes || items[item.id].brewing_instructions) && (
                        <Button
                          variant="outline"
                          size="lg"
                          onClick={() => setSelectedItem(items[item.id])}
                          className="gap-2"
                        >
                          <Info className="h-5 w-5" />
                          Recipe
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Item Preparation Instructions Dialog */}
      {selectedItem && (
        <Dialog open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">{selectedItem.name} - Preparation Guide</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 py-4">
              {selectedItem.preparation_notes && (
                <div>
                  <h3 className="font-semibold text-lg mb-2">📝 Preparation Notes</h3>
                  <Card className="p-4 bg-blue-50">
                    <p className="text-lg whitespace-pre-wrap">{selectedItem.preparation_notes}</p>
                  </Card>
                </div>
              )}

              {selectedItem.brewing_instructions && Array.isArray(selectedItem.brewing_instructions) && (
                <div>
                  <h3 className="font-semibold text-lg mb-2">👨‍🍳 Step-by-Step Instructions</h3>
                  <div className="space-y-3">
                    {selectedItem.brewing_instructions.map((step: any, idx: number) => (
                      <Card key={idx} className="p-4 flex items-start gap-4">
                        <div className="bg-primary text-white rounded-full w-12 h-12 flex items-center justify-center text-xl font-bold flex-shrink-0">
                          {step.step}
                        </div>
                        <div className="flex-1">
                          <p className="text-lg font-medium">{step.instruction}</p>
                          {step.duration_seconds && (
                            <p className="text-muted-foreground mt-1">
                              <Clock className="inline h-4 w-4 mr-1" />
                              {step.duration_seconds}s
                            </p>
                          )}
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {selectedItem.quality_standards && (
                <div>
                  <h3 className="font-semibold text-lg mb-2">✓ Quality Standards</h3>
                  <Card className="p-4 bg-green-50">
                    <p className="text-lg whitespace-pre-wrap">{selectedItem.quality_standards}</p>
                  </Card>
                </div>
              )}

              {selectedItem.preparation_time_minutes && (
                <Alert>
                  <Clock className="h-4 w-4" />
                  <AlertDescription className="text-lg">
                    <strong>Estimated Time:</strong> {selectedItem.preparation_time_minutes} minutes
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function OrderCard({ 
  order, 
  items,
  statusColor, 
  onViewDetails, 
  onAction, 
  actionLabel, 
  actionIcon 
}: { 
  order: Order;
  items: Record<string, Item>;
  statusColor: string;
  onViewDetails: () => void;
  onAction: () => void;
  actionLabel: string;
  actionIcon: React.ReactNode;
}) {
  const timeAgo = Math.floor((Date.now() - new Date(order.created_at).getTime()) / 60000);
  const isUrgent = timeAgo > 15;

  return (
    <Card className={`p-6 border-2 ${statusColor} ${isUrgent ? 'ring-4 ring-red-500' : ''}`}>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-2xl font-bold">#{order.id.slice(0, 8)}</p>
            <p className="text-xl text-muted-foreground">{order.guest_name || 'Walk-in'}</p>
          </div>
          <Badge variant={isUrgent ? "destructive" : "secondary"} className="text-lg px-3 py-1">
            {timeAgo}m ago
          </Badge>
        </div>

        {/* Items Count */}
        <div className="bg-white rounded-lg p-4">
          <p className="text-2xl font-semibold">
            {Array.isArray(order.items) ? order.items.reduce((sum: number, item: any) => sum + item.quantity, 0) : 0} items
          </p>
          <div className="mt-2 space-y-1">
            {Array.isArray(order.items) && order.items.slice(0, 3).map((item: any, idx: number) => (
              <p key={idx} className="text-lg text-muted-foreground">
                {item.quantity}x {item.name}
              </p>
            ))}
            {Array.isArray(order.items) && order.items.length > 3 && (
              <p className="text-lg text-muted-foreground">+{order.items.length - 3} more...</p>
            )}
          </div>
        </div>

        {/* Special Notes */}
        {order.notes && (
          <Alert>
            <AlertCircle className="h-5 w-5" />
            <AlertDescription className="text-base">
              {order.notes}
            </AlertDescription>
          </Alert>
        )}

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3">
          <Button 
            variant="outline" 
            size="lg"
            onClick={onViewDetails}
            className="text-xl h-16"
          >
            <Info className="h-6 w-6 mr-2" />
            Details
          </Button>
          <Button 
            size="lg"
            onClick={onAction}
            className="text-xl h-16 gap-2"
          >
            {actionIcon}
            {actionLabel}
          </Button>
        </div>
      </div>
    </Card>
  );
}

