import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import NoAccess from "./NoAccess";

type Order = { id: string; created_at: string; items: any[] };
type Issue = { id: string; created_at: string; type: string; description: string; status: string };

export default function Reports() {
  const { user } = useAuth();
  const { isAdmin, isManager, isStaff, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [tab, setTab] = useState<'sales'|'issues'>('sales');
  const [orders, setOrders] = useState<Order[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [rangeDays, setRangeDays] = useState(30);
  const [newIssue, setNewIssue] = useState<{type: string; description: string}>({ type: 'Missing Ingredient', description: '' });
  const showReporting = isStaff && !isAdminOrManager;

  const loadSales = async () => {
    const from = new Date(); from.setDate(from.getDate() - rangeDays);
    const { data, error } = await supabase
      .from('orders')
      .select('id,created_at,items,status,payment_status')
      .gte('created_at', from.toISOString())
      .eq('payment_status', 'paid')
      .in('status', ['completed', 'ready'])
      .order('created_at', { ascending: false })
      .limit(1000);
    if (error) return toast.error(error.message);
    setOrders((data as any[]) || []);
  };
  const loadIssues = async () => {
    const { data, error } = await supabase.from('issues').select('*').order('created_at', { ascending: false }).limit(200);
    if (error) return toast.error(error.message);
    setIssues((data as any[]) || []);
  };

  useEffect(() => { if (isAdmin) loadSales(); }, [isAdmin, rangeDays]);
  useEffect(() => { if (isAdminOrManager || isStaff) loadIssues(); }, [isAdminOrManager, isStaff]);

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

  // Always compute before early returns to preserve hook order
  const visibleIssues = useMemo(() => {
    if (!isAdminOrManager) return issues;
    return issues.filter(i => /missing/i.test(i.description || '') && !['resolved','ignored'].includes((i.status || '').toLowerCase()));
  }, [issues, isAdminOrManager]);

  if (rolesLoading) return null;
  if (!(isAdminOrManager || isStaff)) return <NoAccess what="Reports" />;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Reports</h2>
        <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
          <TabsList>
            <TabsTrigger value="sales" disabled={!isAdmin}>Top Selling</TabsTrigger>
            <TabsTrigger value="issues">Issues</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {tab === 'sales' && isAdmin && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-sm text-muted-foreground">Range (days)</span>
            <Input className="w-24" type="number" value={rangeDays} onChange={(e) => setRangeDays(parseInt(e.target.value || '30', 10))} />
            <Button variant="outline" onClick={loadSales}>Refresh</Button>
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
        </div>
      )}

      {tab === 'issues' && (
        <div>
          {showReporting && (
            <div className="mb-4">
              <h3 className="font-semibold mb-2">Report an issue</h3>
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label className="text-sm text-muted-foreground">Type</label>
                  <Input value={newIssue.type} onChange={(e) => setNewIssue(s => ({ ...s, type: e.target.value }))} placeholder="Missing Ingredient / Equipment Error / Other" />
                </div>
                <div className="flex-1 min-w-[260px]">
                  <label className="text-sm text-muted-foreground">Description</label>
                  <Input value={newIssue.description} onChange={(e) => setNewIssue(s => ({ ...s, description: e.target.value }))} placeholder="e.g., Oat milk out of stock" />
                </div>
                <Button onClick={async () => {
                  if (!newIssue.type.trim() || !newIssue.description.trim()) return toast.error('Type and description are required');
                if (!user?.id) return toast.error('Not authenticated');
                const { error } = await supabase.from('issues').insert({ reporter_id: user.id, type: newIssue.type.trim(), description: newIssue.description.trim() });
                  if (error) return toast.error(error.message);
                  toast.success('Issue reported'); setNewIssue({ type: 'Missing Ingredient', description: '' }); loadIssues();
                }}>Submit</Button>
              </div>
            </div>
          )}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Status</TableHead>
                {isAdmin && <TableHead>Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleIssues.map((i) => (
                <TableRow key={i.id}>
                  <TableCell>{new Date(i.created_at).toLocaleString()}</TableCell>
                  <TableCell>{i.type}</TableCell>
                  <TableCell className="max-w-[400px] truncate" title={i.description}>{i.description}</TableCell>
                  <TableCell className="capitalize">{i.status}</TableCell>
                  {isAdmin && (
                    <TableCell className="space-x-2">
                      {['open','reviewing','resolved','ignored'].map(st => (
                        <Button key={st} size="sm" variant={i.status===st?'default':'outline'} onClick={async () => {
                          const { error } = await supabase.from('issues').update({ status: st }).eq('id', i.id);
                          if (error) return toast.error(error.message);
                          toast.success('Status updated'); loadIssues();
                        }}>{st}</Button>
                      ))}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
}
