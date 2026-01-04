import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/utils/format";
import OrderBuilder, { type OrderLine } from "./OrderBuilder";
import { RefundDialog } from "@/components/admin/RefundDialog";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

type Order = Database["public"]["Tables"]["orders"]["Row"];
type OrderStatus = Database["public"]["Enums"]["order_status"];

const STATUS: OrderStatus[] = ["pending", "confirmed", "preparing", "ready", "completed", "cancelled"];

export default function Orders() {
  const { user } = useAuth();
  const { isAdmin, isManager, isStaff } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [viewOrder, setViewOrder] = useState<Order | null>(null);
  const [editOrder, setEditOrder] = useState<Order | null>(null);
  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [tab, setTab] = useState<"active" | "archive">("active");
  const [customers, setCustomers] = useState<Record<string, { name: string; email: string }>>({});
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [refundOrder, setRefundOrder] = useState<Order | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) {
      toast.error(error.message);
    } else {
      const list = data || [];
      setOrders(list);
      const ids = Array.from(new Set(list.map(o => o.customer_id).filter(Boolean))) as string[];
      if (ids.length > 0) {
        const { data: profs } = await supabase.from('profiles').select('id, full_name, email').in('id', ids as any);
        const map: Record<string, { name: string; email: string }> = {};
        (profs || []).forEach((p: any) => {
          map[p.id] = { name: p.full_name || '', email: p.email };
        });
        setCustomers(map);
      } else {
        setCustomers({});
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const updateStatus = async (id: string, status: OrderStatus) => {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Order updated");
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
  };

  const togglePaid = async (id: string, paid: boolean) => {
    const { error } = await supabase.from("orders").update({ payment_status: paid ? "paid" : "unpaid" }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(paid ? "Marked as paid" : "Marked as unpaid");
    setOrders(prev => prev.map(o => o.id === id ? { ...o, payment_status: paid ? "paid" : "unpaid" } : o));
  };

  const markCompleted = async (id: string) => {
    await updateStatus(id, 'completed');
    // No additional action needed; filter tabs handle archive visibility
  };

  const deleteOrder = async (order: Order) => {
    const { error } = await supabase.from('orders').delete().eq('id', order.id);
    if (error) return toast.error(error.message);
    toast.success('Order deleted');
    setOrders(prev => prev.filter(o => o.id !== order.id));
  };

  const handleRefund = async (refundData: {
    refund_type: string;
    amount_cents: number;
    reason: string;
    notes: string;
  }) => {
    if (!refundOrder) return;

    const { data, error } = await (supabase.rpc as any)('process_refund', {
      p_order_id: refundOrder.id,
      p_refund_type: refundData.refund_type,
      p_amount_cents: refundData.amount_cents,
      p_reason: refundData.reason,
      p_notes: refundData.notes || null,
    });

    if (error) {
      throw new Error(error.message);
    }

    // Refresh orders
    await load();
    setRefundOrder(null);
  };

  const saveOrderItems = async (order: Order, lines: OrderLine[]) => {
    const subtotal = lines.reduce((s, l) => s + l.price_cents * l.quantity, 0);
    const tax = Math.round(subtotal * 0.1);
    const total = subtotal + tax;
    const { error } = await supabase.from("orders").update({
      items: lines,
      subtotal_cents: subtotal,
      tax_cents: tax,
      total_cents: total,
    }).eq("id", order.id);
    if (error) return toast.error(error.message);
    toast.success("Order items updated");
    setOrders(prev => prev.map(o => o.id === order.id ? { ...o, items: lines as any, subtotal_cents: subtotal, tax_cents: tax, total_cents: total } : o));
    setEditOrder(null);
  };

  const createOrderFromLines = async (lines: OrderLine[], guest?: { name?: string; email?: string }) => {
    const subtotal = lines.reduce((s, l) => s + l.price_cents * l.quantity, 0);
    const tax = Math.round(subtotal * 0.1);
    const total = subtotal + tax;
    const { data, error } = await supabase.from("orders").insert({
      customer_id: null,
      items: lines,
      subtotal_cents: subtotal,
      tax_cents: tax,
      total_cents: total,
      payment_method: "cash",
      payment_status: "unpaid",
      status: "pending",
      guest_name: guest?.name || null,
      guest_email: guest?.email || null,
    }).select("*").single();
    if (error) return toast.error(error.message);
    toast.success("Order created");
    setOrders(prev => data ? [data as Order, ...prev] : prev);
    setCreateOpen(false);
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Orders</h2>
        <div className="space-x-2">
          <Button variant="secondary" onClick={() => setCreateOpen(true)}>New Walk-in Order</Button>
          <Button variant="outline" onClick={load} disabled={loading}>Refresh</Button>
        </div>
      </div>
      <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="mb-3">
        <TabsList>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="archive">Archive</TabsTrigger>
        </TabsList>
      </Tabs>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Created</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Total</TableHead>
            <TableHead>Payment</TableHead>
            <TableHead>Customer</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders
            .filter(o => tab === "active" ? (o.status !== "completed" && o.status !== "cancelled") : (o.status === "completed" || o.status === "cancelled"))
            .map((o) => (
            <TableRow key={o.id}>
              <TableCell>{new Date(o.created_at).toLocaleString()}</TableCell>
              <TableCell className="font-medium capitalize">{o.status}</TableCell>
              <TableCell>
                <div className="flex flex-col gap-1">
                  <span>{formatMoney(o.total_cents)}</span>
                  {(o as any).refunded && (
                    <Badge variant="destructive" className="text-xs">Refunded</Badge>
                  )}
                  {(o as any).refund_amount_cents > 0 && !(o as any).refunded && (
                    <Badge variant="secondary" className="text-xs">
                      Partial: {formatMoney((o as any).refund_amount_cents)}
                    </Badge>
                  )}
                </div>
              </TableCell>
              <TableCell>{o.payment_status}</TableCell>
              <TableCell>
                {o.customer_id ? (
                  <div className="text-sm font-medium">{customers[o.customer_id]?.name || 'Customer'}</div>
                ) : (
                  <div className="text-sm font-medium">{(o as any).guest_name || 'Walk-in'}</div>
                )}
              </TableCell>
              <TableCell className="space-x-2">
                <Button size="sm" variant="outline" onClick={() => setViewOrder(o)}>View</Button>
                {(isAdminOrManager || (isStaff && o.status !== 'completed' && o.status !== 'cancelled')) && (
                  <Button size="sm" onClick={() => setEditOrder(o)}>Edit</Button>
                )}
                {(isAdminOrManager || (isStaff && o.status !== 'completed' && o.status !== 'cancelled')) && (
                  <Button size="sm" variant="secondary" onClick={() => togglePaid(o.id, o.payment_status !== "paid")}>
                    {o.payment_status === "paid" ? "Mark Unpaid" : "Mark Paid"}
                  </Button>
                )}
                {(isAdminOrManager || (isStaff && o.status !== 'completed' && o.status !== 'cancelled')) && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="outline">Mark as…</Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {STATUS.map((s) => (
                        <DropdownMenuItem key={s} onClick={() => updateStatus(o.id, s)} className="capitalize">
                          {s}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
                {(o.payment_status !== 'paid') && (isAdminOrManager || isStaff) && (
                  <Button size="sm" variant="outline" onClick={() => { window.location.href = `/pay/${o.id}`; }}>Collect Card</Button>
                )}
                {isAdmin && o.payment_status === 'paid' && !(o as any).refunded && (
                  <Button size="sm" variant="outline" className="text-orange-600" onClick={() => setRefundOrder(o)}>
                    Refund
                  </Button>
                )}
                {isAdmin && (
                  <Button size="sm" variant="destructive" onClick={() => setDeleteTarget(o)}>Delete</Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* View dialog */}
      <Dialog open={!!viewOrder} onOpenChange={(v) => !v && setViewOrder(null)}>
        <DialogContent className="max-w-5xl">
          <DialogHeader>
            <DialogTitle>Order Details</DialogTitle>
          </DialogHeader>
          {viewOrder && (
            <div className="space-y-6">
              <div className="space-y-1 text-base text-muted-foreground">
                <div className="font-medium text-lg text-foreground">Order #{viewOrder.id.slice(0, 8)}</div>
                <div>{new Date(viewOrder.created_at).toLocaleString()}</div>
                {viewOrder.pickup_time && (
                  <div className="text-foreground font-semibold">Pickup: {new Date(viewOrder.pickup_time).toLocaleString()}</div>
                )}
                <div>Status: {viewOrder.status}</div>
                <div>Payment: {viewOrder.payment_method} • {viewOrder.payment_status}</div>
              </div>

              {/* Customer info */}
              <div className="border rounded-lg p-3 bg-muted/40">
                {viewOrder.customer_id ? (
                  <div className="text-sm">
                    <div className="font-medium">{customers[viewOrder.customer_id]?.name || 'Customer'}</div>
                    {customers[viewOrder.customer_id]?.email && (
                      <div className="text-muted-foreground">{customers[viewOrder.customer_id]?.email}</div>
                    )}
                  </div>
                ) : (
                  <div className="text-sm">
                    <div className="font-medium">{(viewOrder as any).guest_name || 'Walk-in customer'}</div>
                    {(viewOrder as any).guest_email && (
                      <div className="text-muted-foreground">{(viewOrder as any).guest_email}</div>
                    )}
                  </div>
                )}
              </div>
              <Separator />

              <div className="space-y-4">
                {Array.isArray(viewOrder.items) && (viewOrder.items as any[]).length > 0 ? (
                  (viewOrder.items as any[]).map((it, idx) => (
                    <div key={idx} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="text-xl font-semibold">{it.quantity}x {it.name}</div>
                        <div className="text-xl font-semibold">{formatMoney(it.price_cents * it.quantity)}</div>
                      </div>
                      {it.modifiers && it.modifiers.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-sm font-medium">Modifiers</div>
                          <ul className="list-disc pl-5 text-base">
                            {it.modifiers.map((m: any, i: number) => (
                              <li key={i}>
                                {m.name}: {m.value}
                                {m.price_cents ? (
                                  <span className="text-muted-foreground"> (+{formatMoney(m.price_cents)})</span>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-muted-foreground">No items</div>
                )}
              </div>

              {viewOrder.notes && (
                <div className="text-base"><span className="font-medium">Notes:</span> {viewOrder.notes}</div>
              )}

              <Separator />
              <div className="text-right space-y-1 text-lg">
                <div>Subtotal: {formatMoney(viewOrder.subtotal_cents)}</div>
                <div>Tax: {formatMoney(viewOrder.tax_cents)}</div>
                <div className="font-semibold">Total: {formatMoney(viewOrder.total_cents)}</div>
              </div>

              {/* Actions under content to avoid close button overlap */}
              <div className="flex justify-end">
                <Button size="sm" variant="outline" onClick={() => {
                  const v = viewOrder; if (!v) return;
                  const w = window.open('', '_blank');
                  if (!w) return;
                  const items = Array.isArray(v.items) ? (v.items as any[]) : [];
                  const html = `<!doctype html><html><head><meta charset=\"utf-8\"/><title>Order ${v.id.slice(0,8)}</title>
                    <style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding:24px} h1{font-size:20px;margin:0 0 8px} .meta{color:#555;margin-bottom:12px} .item{border:1px solid #ddd;border-radius:8px;padding:12px;margin:8px 0} .row{display:flex;justify-content:space-between;font-weight:600} ul{margin:8px 0 0 20px} .tot{margin-top:12px;text-align:right} .tot div{margin:2px 0}</style>
                    </head><body>
                    <h1>Order #${v.id.slice(0,8)}</h1>
                    <div class="meta">${new Date(v.created_at).toLocaleString()}${v.pickup_time ? ` • Pickup: ${new Date(v.pickup_time).toLocaleString()}` : ''} • Status: ${v.status} • Payment: ${v.payment_method} • ${v.payment_status}</div>
                    ${v.customer_id ? `<div class=\"meta\"><strong>Customer:</strong> ${(customers[v.customer_id]?.name||'Customer')} (${customers[v.customer_id]?.email || v.customer_id})</div>` : `<div class=\"meta\">Walk-in customer</div>`}
                    ${items.map((it: any) => `<div class=\"item\"><div class=\"row\"><div>${it.quantity}x ${it.name}</div><div>${(it.price_cents/100*it.quantity).toFixed(2)}€</div></div>${it.modifiers && it.modifiers.length ? `<div><strong>Modifiers</strong><ul>${it.modifiers.map((m:any)=>`<li>${m.name}: ${m.value}${m.price_cents?` (+${(m.price_cents/100).toFixed(2)}€)`:''}</li>`).join('')}</ul></div>`:''}</div>`).join('')}
                    <div class="tot"><div>Subtotal: ${(v.subtotal_cents/100).toFixed(2)}€</div><div>Tax: ${(v.tax_cents/100).toFixed(2)}€</div><div><strong>Total: ${(v.total_cents/100).toFixed(2)}€</strong></div></div>
                    <script>window.onload=()=>{window.print();}</script>
                    </body></html>`;
                  w.document.write(html);
                  w.document.close();
                }}>Print</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit (builder) */}
      {editOrder && (
        <OrderBuilder
          open={!!editOrder}
          onOpenChange={(v) => { if (!v) setEditOrder(null); }}
          title={`Edit Order #${editOrder.id.slice(0,8)}`}
          initialItems={(editOrder.items as any) as OrderLine[]}
          onSave={(lines) => saveOrderItems(editOrder, lines)}
        />
      )}

      {/* Create */}
      <OrderBuilder
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSave={createOrderFromLines}
        title="New Walk-in Order"
        captureGuest
      />

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(v) => { if (!v) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete order?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The order will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (deleteTarget) { deleteOrder(deleteTarget); setDeleteTarget(null);} }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Refund Dialog */}
      {refundOrder && (
        <RefundDialog
          open={!!refundOrder}
          onOpenChange={(open) => !open && setRefundOrder(null)}
          order={refundOrder}
          onRefund={handleRefund}
        />
      )}
    </Card>
  );
}
