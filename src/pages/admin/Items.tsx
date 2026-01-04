import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import NoAccess from "./NoAccess";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar, Clock } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ItemSchedulingDialog } from "@/components/admin/ItemSchedulingDialog";
import { BulkPriceUpdateDialog } from "@/components/admin/BulkPriceUpdateDialog";
import { CSVImportExportDialog } from "@/components/admin/CSVImportExportDialog";
import { PreparationNotesDialog } from "@/components/admin/PreparationNotesDialog";
import { Badge } from "@/components/ui/badge";
import { DollarSign, FileDown, ChefHat } from "lucide-react";

type Item = Database["public"]["Tables"]["items"]["Row"] & { 
  stock_quantity?: number;
  availability_start?: string | null;
  availability_end?: string | null;
  available_days?: string[] | null;
  low_stock_threshold?: number;
  reorder_quantity?: number;
  auto_reorder_enabled?: boolean;
  track_inventory?: boolean;
};
type Category = Database["public"]["Tables"]["categories"]["Row"];

export default function Items() {
  const { user } = useAuth();
  const { isAdmin, isManager, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [tab, setTab] = useState<string>("all");
  const [showAddItem, setShowAddItem] = useState(false);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newItem, setNewItem] = useState<{ name: string; price: string; categoryId: string | null }>({ name: "", price: "", categoryId: null });
  const [newCategory, setNewCategory] = useState<{ name: string; slug: string }>({ name: "", slug: "" });
  const [schedulingItem, setSchedulingItem] = useState<Item | null>(null);
  const [showBulkPriceDialog, setShowBulkPriceDialog] = useState(false);
  const [showCSVDialog, setShowCSVDialog] = useState(false);
  const [preparationItem, setPreparationItem] = useState<Item | null>(null);

  const categoriesById = useMemo(() => Object.fromEntries(categories.map(c => [c.id, c])), [categories]);

  const load = async () => {
    setLoading(true);
    const [{ data: items, error: iErr }, { data: cats, error: cErr }] = await Promise.all([
      supabase.from("items").select("*").order("updated_at", { ascending: false }).limit(200),
      supabase.from("categories").select("*").order("position", { ascending: true }),
    ]);
    if (iErr) toast.error(iErr.message); else setItems((items || []) as Item[]);
    if (cErr) toast.error(cErr.message); else setCategories(cats || []);
    setLoading(false);
  };

  useEffect(() => { if (isAdminOrManager) load(); }, [isAdminOrManager]);

  const updateItem = async (id: string, patch: Partial<Item>) => {
    const payload: any = { ...patch };
    const { error } = await supabase.from("items").update(payload).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Item updated");
    setItems(prev => prev.map(it => it.id === id ? { ...it, ...patch } : it));
  };

  const updateSchedule = async (schedule: { availability_start: string | null; availability_end: string | null; available_days: string[] }) => {
    if (!schedulingItem) return;
    await updateItem(schedulingItem.id, schedule as any);
    setSchedulingItem(null);
  };

  const handleBulkPriceUpdate = async (updates: Array<{ id: string; price_cents: number }>) => {
    const promises = updates.map(({ id, price_cents }) =>
      supabase.from("items").update({ price_cents }).eq("id", id)
    );
    
    const results = await Promise.all(promises);
    const errors = results.filter(r => r.error);
    
    if (errors.length > 0) {
      throw new Error(`Failed to update ${errors.length} item(s)`);
    }
    
    // Refresh items list
    await load();
  };

  const handleCSVImport = async (itemsToImport: any[]) => {
    const { data, error } = await supabase.from("items").insert(itemsToImport);
    
    if (error) {
      throw new Error(error.message);
    }
    
    // Refresh items list
    await load();
  };

  const handleSavePreparationNotes = async (notesData: any) => {
    if (!preparationItem) return;
    await updateItem(preparationItem.id, notesData as any);
    setPreparationItem(null);
  };

  if (rolesLoading) return null;
  if (!isAdminOrManager) return <NoAccess what="Items" />;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Items</h2>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => setShowAddCategory(v => !v)}>{showAddCategory ? 'Close' : 'Add Category'}</Button>
          {tab !== 'beans' && <Button variant="outline" onClick={() => setShowAddItem(v => !v)}>{showAddItem ? 'Close' : 'Add Item'}</Button>}
          {tab !== 'beans' && items.length > 0 && (
            <>
              <Button variant="secondary" onClick={() => setShowBulkPriceDialog(true)} className="gap-2">
                <DollarSign className="h-4 w-4" />
                Bulk Price Update
              </Button>
              <Button variant="secondary" onClick={() => setShowCSVDialog(true)} className="gap-2">
                <FileDown className="h-4 w-4" />
                Import/Export CSV
              </Button>
            </>
          )}
          <Button variant="outline" onClick={load} disabled={loading}>Refresh</Button>
        </div>
      </div>
      <Tabs value={tab} onValueChange={setTab} className="mb-4">
        <TabsList className="flex flex-wrap gap-2">
          <TabsTrigger value="all">All</TabsTrigger>
          {categories.map(c => (
            <TabsTrigger key={c.id} value={c.id}>{c.name}</TabsTrigger>
          ))}
          <TabsTrigger value="beans">Beans</TabsTrigger>
        </TabsList>
      </Tabs>
      {showAddCategory && (
        <div className="mb-4 flex flex-wrap items-end gap-2">
          <div>
            <label className="text-sm text-muted-foreground">Category name</label>
            <Input value={newCategory.name} onChange={(e) => setNewCategory({ name: e.target.value, slug: e.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'') })} placeholder="e.g., Coffee" />
          </div>
          <div>
            <label className="text-sm text-muted-foreground">Slug</label>
            <Input value={newCategory.slug} onChange={(e) => setNewCategory(s => ({ ...s, slug: e.target.value }))} placeholder="coffee" />
          </div>
          <Button onClick={async () => {
            if (!newCategory.name.trim() || !newCategory.slug.trim()) return toast.error('Name and slug required');
            const position = (categories[categories.length - 1]?.position || 0) + 1;
            const { error } = await supabase.from('categories').insert({ name: newCategory.name.trim(), slug: newCategory.slug.trim(), position });
            if (error) return toast.error(error.message);
            toast.success('Category created');
            setNewCategory({ name: '', slug: '' });
            load();
          }}>Create Category</Button>
        </div>
      )}
      {showAddItem && tab !== 'beans' && (
        <div className="mb-4 flex flex-wrap items-end gap-2">
          <div>
            <label className="text-sm text-muted-foreground">Item name</label>
            <Input value={newItem.name} onChange={(e) => setNewItem(s => ({ ...s, name: e.target.value }))} placeholder="e.g., Latte" />
          </div>
          <div>
            <label className="text-sm text-muted-foreground">Price (€)</label>
            <Input value={newItem.price} onChange={(e) => setNewItem(s => ({ ...s, price: e.target.value }))} placeholder="3.50" />
          </div>
          <div>
            <label className="text-sm text-muted-foreground">Category</label>
            <Select value={newItem.categoryId || (tab !== 'all' && tab !== 'beans' ? tab : '')} onValueChange={(v) => setNewItem(s => ({ ...s, categoryId: v }))}>
              <SelectTrigger className="w-[200px]"><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>
                {categories.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={async () => {
            const name = newItem.name.trim();
            const price = parseFloat(newItem.price);
            const categoryId = newItem.categoryId || (tab !== 'all' && tab !== 'beans' ? tab : null);
            if (!name || isNaN(price) || !categoryId) return toast.error('Name, price, and category required');
            const slug = name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
            const { error } = await supabase.from('items').insert({ name, slug, price_cents: Math.round(price*100), category_id: categoryId });
            if (error) return toast.error(error.message);
            toast.success('Item created');
            setNewItem({ name: '', price: '', categoryId: null });
            load();
          }}>Create Item</Button>
        </div>
      )}
      {tab !== 'beans' && (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Image</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Price (€)</TableHead>
            <TableHead>Active</TableHead>
            <TableHead>Stock</TableHead>
            <TableHead>Track Inv.</TableHead>
            <TableHead>Schedule</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items
            .filter(it => tab === 'all' ? true : it.category_id === tab)
            .map((it) => (
            <TableRow key={it.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  {it.image_url ? (
                    <img src={it.image_url} alt={it.name} className="h-12 w-12 object-cover rounded" />
                  ) : (
                    <div className="h-12 w-12 bg-muted rounded flex items-center justify-center text-xs text-muted-foreground">No image</div>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*';
                      input.onchange = async () => {
                        const file = input.files?.[0];
                        if (!file) return;
                        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
                        const path = `items/${it.slug}.${ext}`;
                        const { error: upErr } = await supabase.storage.from('item-images').upload(path, file, { upsert: true, cacheControl: '3600' });
                        if (upErr) return toast.error(upErr.message);
                        const { data: pub } = supabase.storage.from('item-images').getPublicUrl(path);
                        const url = pub?.publicUrl;
                        if (!url) return toast.error('Could not get public URL');
                        await updateItem(it.id, { image_url: url } as any);
                      };
                      input.click();
                    }}
                  >
                    Upload
                  </Button>
                </div>
              </TableCell>
              <TableCell className="font-medium">{it.name}</TableCell>
              <TableCell>{categoriesById[it.category_id]?.name || "—"}</TableCell>
              <TableCell className="max-w-[120px]">
                <Input
                  defaultValue={(it.price_cents / 100).toFixed(2)}
                  onBlur={(e) => {
                    const v = parseFloat(e.target.value);
                    if (isNaN(v)) return;
                    updateItem(it.id, { price_cents: Math.round(v * 100) } as any);
                  }}
                />
              </TableCell>
              <TableCell>
                <Switch
                  checked={it.active}
                  onCheckedChange={(v) => updateItem(it.id, { active: v } as any)}
                />
              </TableCell>
              <TableCell className="max-w-[100px]">
                <Input
                  defaultValue={String((it as any).stock_quantity ?? 0)}
                  onBlur={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (Number.isNaN(v)) return;
                    // Will work after migration adds stock_quantity
                    updateItem(it.id, { stock_quantity: v } as any);
                  }}
                />
              </TableCell>
              <TableCell>
                <Switch
                  checked={!!(it as any).track_inventory}
                  onCheckedChange={(checked) => updateItem(it.id, { track_inventory: checked } as any)}
                  title="Track this item in inventory management"
                />
              </TableCell>
              <TableCell>
                {it.availability_start && it.availability_end ? (
                  <div className="flex flex-col gap-1">
                    <Badge variant="secondary" className="text-xs">
                      <Clock className="h-3 w-3 mr-1" />
                      {it.availability_start} - {it.availability_end}
                    </Badge>
                    {it.available_days && it.available_days.length < 7 && (
                      <span className="text-xs text-muted-foreground">
                        {it.available_days.map(d => d.slice(0, 3)).join(', ')}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground">Always</span>
                )}
              </TableCell>
              <TableCell>
                <div className="flex gap-2 flex-wrap">
                  <Button size="sm" variant="outline" onClick={() => setPreparationItem(it)} className="gap-1" title="Add preparation instructions for staff">
                    <ChefHat className="h-3 w-3" />
                    Recipe
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setSchedulingItem(it)} className="gap-1">
                    <Calendar className="h-3 w-3" />
                    Schedule
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => updateItem(it.id, { sold_out: !(it as any).sold_out } as any)}>
                    {(it as any).sold_out ? 'Available' : 'Sold Out'}
                  </Button>
                  <DeleteItemButton id={it.id} name={it.name} onDeleted={() => setItems(prev => prev.filter(p => p.id !== it.id))} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      )}
      {tab === 'beans' && <BeansSection />}

      {/* Scheduling Dialog */}
      {schedulingItem && (
        <ItemSchedulingDialog
          open={!!schedulingItem}
          onOpenChange={(open) => !open && setSchedulingItem(null)}
          item={schedulingItem}
          onSave={updateSchedule}
        />
      )}

      {/* Bulk Price Update Dialog */}
      <BulkPriceUpdateDialog
        open={showBulkPriceDialog}
        onOpenChange={setShowBulkPriceDialog}
        items={items}
        categories={categories}
        onUpdate={handleBulkPriceUpdate}
      />

      {/* CSV Import/Export Dialog */}
      <CSVImportExportDialog
        open={showCSVDialog}
        onOpenChange={setShowCSVDialog}
        items={items}
        categories={categories}
        onImport={handleCSVImport}
      />

      {/* Preparation Notes Dialog */}
      {preparationItem && (
        <PreparationNotesDialog
          open={!!preparationItem}
          onOpenChange={(open) => !open && setPreparationItem(null)}
          item={preparationItem}
          onSave={handleSavePreparationNotes}
        />
      )}
    </Card>
  );
}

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

function DeleteItemButton({ id, name, onDeleted }: { id: string; name: string; onDeleted: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="destructive">Delete</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete item?</AlertDialogTitle>
          <AlertDialogDescription>
            This cannot be undone. "{name}" will be permanently removed.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={async () => {
            const { error } = await supabase.from('items').delete().eq('id', id);
            if (error) return toast.error(error.message);
            toast.success('Item deleted'); setOpen(false); onDeleted();
          }}>Delete</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function BeansSection() {
  const [beans, setBeans] = useState<{ id: string; name: string; price_delta_cents: number; active: boolean; image_url?: string | null }[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [assignments, setAssignments] = useState<{ bean_id: string; category_id: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState(0);

  const load = async () => {
    setLoading(true);
    const [{ data: b, error: bErr }, { data: c, error: cErr }, { data: bc, error: bcErr }] = await Promise.all([
      supabase.from('beans').select('*').order('name'),
      supabase.from('categories').select('id,name').order('position'),
      supabase.from('bean_categories').select('*'),
    ]);
    if (bErr) toast.error(bErr.message); else setBeans((b || []) as any);
    if (cErr) toast.error(cErr.message); else setCategories((c || []) as any);
    if (bcErr) toast.error(bcErr.message); else setAssignments((bc || []) as any);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const createBean = async () => {
    if (!newName.trim()) return toast.error('Name required');
    const { data, error } = await supabase.from('beans').insert({ name: newName.trim(), price_delta_cents: Math.round(newPrice * 100) }).select('*').single();
    if (error) return toast.error(error.message);
    toast.success('Bean created');
    setNewName(''); setNewPrice(0);
    setBeans(prev => [...prev, data as any]);
  };

  const updateBean = async (id: string, patch: Partial<{ name: string; price_delta_cents: number; active: boolean; image_url?: string | null }>) => {
    const { error } = await supabase.from('beans').update(patch).eq('id', id);
    if (error) return toast.error(error.message);
    setBeans(prev => prev.map(b => b.id === id ? { ...b, ...patch } as any : b));
    toast.success('Updated');
  };

  const toggleAssign = async (beanId: string, categoryId: string, assigned: boolean) => {
    if (assigned) {
      const { error } = await supabase.from('bean_categories').delete().eq('bean_id', beanId).eq('category_id', categoryId);
      if (error) return toast.error(error.message);
      setAssignments(prev => prev.filter(a => !(a.bean_id === beanId && a.category_id === categoryId)));
    } else {
      const { error } = await supabase.from('bean_categories').insert({ bean_id: beanId, category_id: categoryId });
      if (error) return toast.error(error.message);
      setAssignments(prev => [...prev, { bean_id: beanId, category_id: categoryId }]);
    }
  };

  const isAssigned = (beanId: string, categoryId: string) => assignments.some(a => a.bean_id === beanId && a.category_id === categoryId);

  return (
    <div>
      <div className="mb-4 flex gap-2 items-end">
        <div>
          <label className="text-sm text-muted-foreground">Bean name</label>
          <Input placeholder="Bean name" value={newName} onChange={(e) => setNewName(e.target.value)} className="max-w-[240px]" />
        </div>
        <div>
          <label className="text-sm text-muted-foreground">Price delta (€)</label>
          <Input placeholder="0.00" type="number" step="0.01" value={newPrice} onChange={(e) => setNewPrice(parseFloat(e.target.value) || 0)} className="max-w-[160px]" />
        </div>
        <Button onClick={createBean} disabled={loading}>Add</Button>
        <Button variant="outline" onClick={load} disabled={loading}>Refresh</Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Image</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Price Delta</TableHead>
            <TableHead>Active</TableHead>
            <TableHead>Categories</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {beans.map(b => (
            <TableRow key={b.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  {b.image_url ? (
                    <img src={b.image_url} alt={b.name} className="h-12 w-12 object-cover rounded" />
                  ) : (
                    <div className="h-12 w-12 bg-muted rounded flex items-center justify-center text-xs text-muted-foreground">No image</div>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*';
                      input.onchange = async () => {
                        const file = input.files?.[0];
                        if (!file) return;
                        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
                        // Use bean ID for the path since beans don't have slugs
                        const path = `beans/${b.id}.${ext}`;
                        const { error: upErr } = await supabase.storage.from('item-images').upload(path, file, { upsert: true, cacheControl: '3600' });
                        if (upErr) return toast.error(upErr.message);
                        const { data: pub } = supabase.storage.from('item-images').getPublicUrl(path);
                        const url = pub?.publicUrl;
                        if (!url) return toast.error('Could not get public URL');
                        await updateBean(b.id, { image_url: url });
                      };
                      input.click();
                    }}
                  >
                    Upload
                  </Button>
                </div>
              </TableCell>
              <TableCell className="font-medium">
                <Input defaultValue={b.name} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== b.name) updateBean(b.id, { name: v }); }} />
              </TableCell>
              <TableCell className="max-w-[140px]">
                <Input defaultValue={(b.price_delta_cents/100).toFixed(2)} onBlur={(e) => { const v = parseFloat(e.target.value); if (!isNaN(v)) updateBean(b.id, { price_delta_cents: Math.round(v*100) }); }} />
              </TableCell>
              <TableCell>
                <Switch checked={b.active} onCheckedChange={(v) => updateBean(b.id, { active: v })} />
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-2">
                  {categories.map(c => {
                    const assigned = isAssigned(b.id, c.id);
                    return (
                      <Button key={c.id} size="sm" variant={assigned ? 'default' : 'outline'} onClick={() => toggleAssign(b.id, c.id, assigned)}>
                        {c.name}
                      </Button>
                    );
                  })}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
