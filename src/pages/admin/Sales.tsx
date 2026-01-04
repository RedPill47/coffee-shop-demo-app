import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import NoAccess from "./NoAccess";

type Order = { id: string; created_at: string; items: any[] };

export default function Sales() {
  const { user } = useAuth();
  const { isAdmin, isManager, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [orders, setOrders] = useState<Order[]>([]);
  const [rangeDays, setRangeDays] = useState(30);
  const [loading, setLoading] = useState(false);

  const loadSales = async () => {
    setLoading(true);
    const from = new Date(); from.setDate(from.getDate() - rangeDays);
    const { data, error } = await supabase
      .from('orders')
      .select('id,created_at,items,status,payment_status')
      .gte('created_at', from.toISOString())
      .eq('payment_status', 'paid')
      .in('status', ['completed', 'ready'])
      .order('created_at', { ascending: false })
      .limit(1000);
    setLoading(false);
    if (error) return toast.error(error.message);
    setOrders((data as any[]) || []);
  };

  useEffect(() => { if (isAdminOrManager) loadSales(); }, [isAdminOrManager, rangeDays]);

  const topSelling = useMemo(() => {
    const map: Record<string, { name: string; qty: number; revenue: number }> = {};
    for (const o of orders) {
      const lines = Array.isArray(o.items) ? o.items : [];
      for (const it of lines) {
        const key = it.product_id || it.name;
        if (!map[key]) map[key] = { name: it.name, qty: 0, revenue: 0 };
        map[key].qty += it.quantity || 0;
        map[key].revenue += (it.price_cents || 0) * (it.quantity || 0);
      }
    }
    return Object.values(map).sort((a,b) => b.qty - a.qty);
  }, [orders]);

  if (rolesLoading) return null;
  if (!isAdminOrManager) return <NoAccess what="Sales" />;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Top Selling Items</h2>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Range (days)</span>
          <Input className="w-24" type="number" value={rangeDays} onChange={(e) => setRangeDays(parseInt(e.target.value || '30', 10))} />
          <Button variant="outline" onClick={loadSales} disabled={loading}>Refresh</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead>Qty</TableHead>
            <TableHead>Revenue (€)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {topSelling.map((r, idx) => (
            <TableRow key={idx}>
              <TableCell className="font-medium">{r.name}</TableCell>
              <TableCell>{r.qty}</TableCell>
              <TableCell>{(r.revenue/100).toFixed(2)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="mt-3">
        <Button variant="secondary" onClick={() => {
          const header = ['Item','Qty','RevenueCents'];
          const csv = [header.join(','), ...topSelling.map(r => [JSON.stringify(r.name), r.qty, r.revenue].join(','))].join('\n');
          const blob = new Blob([csv], { type:'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'top-selling.csv'; a.click(); URL.revokeObjectURL(url);
        }}>Export CSV</Button>
      </div>
    </Card>
  );
}

