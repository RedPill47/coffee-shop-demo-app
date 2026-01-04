import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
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

type Promotion = { id: string; name: string; description: string | null; discount_type: 'percent'|'amount'; value_cents: number; percent: number; active: boolean; start_at: string|null; end_at: string|null; category_id?: string|null; item_id?: string|null };
type Category = { id: string; name: string; slug?: string };
type Item = { id: string; name: string; category_id: string };

export default function Promotions() {
  const [rows, setRows] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState<Partial<Promotion>>({ name: '', discount_type: 'percent', percent: 10, value_cents: 0, active: true, category_id: null, item_id: null });
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<Item[]>([]);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('promotions').select('*').order('created_at', { ascending: false });
    if (error) toast.error(error.message); else setRows((data as any[]) || []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);
  useEffect(() => {
    (async () => {
      const [{ data: cats }, { data: its }] = await Promise.all([
        supabase.from('categories').select('id,name,slug').order('position'),
        supabase.from('items').select('id,name,category_id').order('name'),
      ]);
      setCategories((cats as any) || []);
      setItems((its as any) || []);
    })();
  }, []);

  const create = async () => {
    if (!draft.name?.trim()) return toast.error('Name required');
    const payload: any = { name: draft.name?.trim(), description: draft.description || null, discount_type: draft.discount_type || 'percent', percent: draft.percent || 0, value_cents: draft.value_cents || 0, active: draft.active ?? true, start_at: draft.start_at || null, end_at: draft.end_at || null, category_id: draft.category_id || null, item_id: draft.item_id || null };
    const { error } = await supabase.from('promotions').insert(payload);
    if (error) return toast.error(error.message);
    toast.success('Promotion created'); setDraft({ name: '', discount_type: 'percent', percent: 10, value_cents: 0, active: true, category_id: null, item_id: null }); load();
  };

  const update = async (id: string, patch: Partial<Promotion>) => {
    const { error } = await supabase.from('promotions').update(patch).eq('id', id);
    if (error) return toast.error(error.message);
    setRows(prev => prev.map(r => r.id === id ? { ...r, ...patch } as any : r));
    toast.success('Updated');
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Promotions</h2>
        <Button variant="outline" onClick={load} disabled={loading}>Refresh</Button>
      </div>

      {/* Create */}
      <div className="mb-4 grid grid-cols-1 md:grid-cols-8 gap-2 items-end">
        <div className="md:col-span-2">
          <label className="text-sm text-muted-foreground">Name</label>
          <Input value={draft.name || ''} onChange={(e) => setDraft(d => ({ ...d, name: e.target.value }))} placeholder="Winter Specials" />
        </div>
        <div className="md:col-span-2">
          <label className="text-sm text-muted-foreground">Description</label>
          <Input value={draft.description || ''} onChange={(e) => setDraft(d => ({ ...d, description: e.target.value }))} placeholder="10% off americanos" />
        </div>
        <div>
          <label className="text-sm text-muted-foreground">Type</label>
          <Select value={(draft.discount_type as any) || 'percent'} onValueChange={(v) => setDraft(d => ({ ...d, discount_type: v as any }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="percent">Percent</SelectItem>
              <SelectItem value="amount">Amount (€)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-sm text-muted-foreground">Value</label>
          {draft.discount_type === 'percent' ? (
            <Input type="number" step="0.01" value={draft.percent as any || 0} onChange={(e) => setDraft(d => ({ ...d, percent: parseFloat(e.target.value) || 0 }))} />
          ) : (
            <Input type="number" step="0.01" value={(draft.value_cents as any)/100 || 0} onChange={(e) => setDraft(d => ({ ...d, value_cents: Math.round((parseFloat(e.target.value)||0)*100) }))} />
          )}
        </div>
        <div>
          <label className="text-sm text-muted-foreground">Target Category (optional)</label>
          <Select value={draft.category_id || ''} onValueChange={(val) => setDraft(d => ({ ...d, category_id: val || null, item_id: null }))}>
            <SelectTrigger><SelectValue placeholder="All categories" /></SelectTrigger>
            <SelectContent>
              {categories.map(c => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-sm text-muted-foreground">Target Item (optional)</label>
          <Select value={draft.item_id || ''} onValueChange={(val) => setDraft(d => ({ ...d, item_id: val || null, category_id: null }))}>
            <SelectTrigger><SelectValue placeholder="All items" /></SelectTrigger>
            <SelectContent>
              {items.map(it => (<SelectItem key={it.id} value={it.id}>{it.name}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button onClick={create}>Create</Button>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Value</TableHead>
            <TableHead>Active</TableHead>
            <TableHead>Target</TableHead>
            <TableHead>Window</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">
                <Input defaultValue={r.name} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== r.name) update(r.id, { name: v }); }} />
              </TableCell>
              <TableCell className="capitalize">{r.discount_type}</TableCell>
              <TableCell>
                {r.discount_type === 'percent' ? (
                  <Input defaultValue={(r.percent || 0).toString()} onBlur={(e) => { const v = parseFloat(e.target.value)||0; update(r.id, { percent: v }); }} />
                ) : (
                  <Input defaultValue={((r.value_cents||0)/100).toFixed(2)} onBlur={(e) => { const v = parseFloat(e.target.value)||0; update(r.id, { value_cents: Math.round(v*100) }); }} />
                )}
              </TableCell>
              <TableCell>
                <Switch checked={r.active} onCheckedChange={(v) => update(r.id, { active: v })} />
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-2 items-center">
                  <Select value={r.category_id || ''} onValueChange={(val) => update(r.id, { category_id: val || null, item_id: null })}>
                    <SelectTrigger className="min-w-[180px]"><SelectValue placeholder="Category" /></SelectTrigger>
                    <SelectContent>
                      {categories.map(c => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
                    </SelectContent>
                  </Select>
                  <span className="text-xs text-muted-foreground">or</span>
                  <Select value={r.item_id || ''} onValueChange={(val) => update(r.id, { item_id: val || null, category_id: null })}>
                    <SelectTrigger className="min-w-[220px]"><SelectValue placeholder="Item" /></SelectTrigger>
                    <SelectContent>
                      {items.map(it => (<SelectItem key={it.id} value={it.id}>{it.name}</SelectItem>))}
                    </SelectContent>
                  </Select>
                  {(!r.item_id && !r.category_id) && (<span className="text-xs text-muted-foreground">All items</span>)}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Input type="datetime-local" defaultValue={r.start_at ? new Date(r.start_at).toISOString().slice(0,16) : ''} onBlur={(e) => update(r.id, { start_at: e.target.value ? new Date(e.target.value).toISOString() as any : null })} />
                  <Input type="datetime-local" defaultValue={r.end_at ? new Date(r.end_at).toISOString().slice(0,16) : ''} onBlur={(e) => update(r.id, { end_at: e.target.value ? new Date(e.target.value).toISOString() as any : null })} />
                </div>
              </TableCell>
              <TableCell>
                <DeletePromotion id={r.id} name={r.name} onDeleted={() => setRows(prev => prev.filter(x => x.id !== r.id))} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}

function DeletePromotion({ id, name, onDeleted }: { id: string; name: string; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="destructive">Delete</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete promotion?</AlertDialogTitle>
          <AlertDialogDescription>
            This cannot be undone. "{name}" will be permanently removed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={async () => {
            const { error } = await supabase.from('promotions').delete().eq('id', id);
            if (error) return toast.error(error.message);
            onDeleted(); setOpen(false);
          }}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
