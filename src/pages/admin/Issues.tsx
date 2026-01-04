import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import NoAccess from "./NoAccess";

type Issue = { id: string; created_at: string; type: string; description: string; status: string; item_id?: string };
type Item = { id: string; name: string; category_id: string; sold_out?: boolean; stock_quantity?: number };
type Category = { id: string; name: string; slug?: string };
type Bean = { id: string; name: string; active: boolean };

export default function Issues() {
  const { user } = useAuth();
  const { isAdmin, isManager, isStaff, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(false);
  const [newIssue, setNewIssue] = useState<{type: string; description: string}>({ type: 'Missing Ingredient', description: '' });
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [ingredient, setIngredient] = useState<string>('Oat Milk');
  const [ingredientNote, setIngredientNote] = useState<string>('');
  const [beans, setBeans] = useState<Bean[]>([]);
  const [ingredientSearch, setIngredientSearch] = useState('');
  const [ingredientGroup, setIngredientGroup] = useState<'all'|'Milk'|'Beans'|'Flavors'|'Packaging'>('all');
  const showReporting = isStaff && !isAdmin;
  const [adminIssuesTab, setAdminIssuesTab] = useState<'active'|'archive'>('active');
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await (supabase as any).from('issues').select('*').order('created_at', { ascending: false }).limit(200);
    setLoading(false);
    if (error) return toast.error(error.message);
    setIssues((data as any[]) || []);
  };

  useEffect(() => { if (isAdminOrManager || isStaff) load(); }, [isAdminOrManager, isStaff]);
  useEffect(() => {
    (async () => {
      if (!(isAdminOrManager || isStaff)) return;
      const [{ data: its }, { data: cats }] = await Promise.all([
        supabase.from('items').select('id,name,category_id,modifiers,active').order('name'),
        supabase.from('categories').select('id,name,slug').order('position'),
      ]);
      setItems((its as any) || []);
      setCategories((cats as any) || []);
      const { data: b } = await (supabase as any).from('beans').select('id,name,active').eq('active', true).order('name');
      setBeans((b as any) || []);
    })();
  }, [isAdmin, isStaff]);

  const beverageIds = useMemo(() => new Set(
    categories
      .filter(c => /coffee|tea|drink|beverage/i.test(`${c.name ?? ''} ${c.slug ?? ''}`))
      .map(c => c.id)
  ), [categories]);

  const coffeeIngredientRows = useMemo(() => {
    const rows: { group: 'Milk'|'Beans'|'Flavors'|'Packaging'; name: string }[] = [];
    const pushGroup = (group: 'Milk'|'Beans'|'Flavors'|'Packaging', list: string[]) => list.forEach(n => rows.push({ group, name: n }));
    pushGroup('Milk', ['Whole Milk','Skim Milk','Oat Milk','Almond Milk','Soy Milk']);
    if (beans.length > 0) pushGroup('Beans', beans.map(b => b.name));
    pushGroup('Flavors', ['Vanilla Syrup','Caramel Syrup','Hazelnut Syrup','Mocha Sauce','Pumpkin Spice']);
    pushGroup('Packaging', ['Cups 8oz','Cups 12oz','Cups 16oz','Lids','Sleeves','Napkins','Sugar']);
    return rows;
  }, [beans]);

  const filteredCoffeeRows = useMemo(() => {
    const s = ingredientSearch.trim().toLowerCase();
    return coffeeIngredientRows.filter(r => (ingredientGroup==='all' || r.group===ingredientGroup) && (!s || r.name.toLowerCase().includes(s)));
  }, [coffeeIngredientRows, ingredientGroup, ingredientSearch]);

  const filteredItems = useMemo(() => {
    const s = search.trim().toLowerCase();
    return items.filter(it => !beverageIds.has(it.category_id) && (catFilter==='all' || it.category_id===catFilter) && (!s || it.name.toLowerCase().includes(s)));
  }, [items, search, catFilter, beverageIds]);

  // Always compute before any early returns to preserve hook order
  const visibleIssues = useMemo(() => {
    if (!isAdminOrManager) return issues;
    const st = (s?: string) => (s || '').toLowerCase();
    if (adminIssuesTab === 'archive') {
      return issues.filter(i => ['resolved','ignored'].includes(st(i.status)));
    }
    // Active tab: focus on unresolved items that are marked missing
    return issues.filter(i => /missing/i.test(i.description || '') && !['resolved','ignored'].includes(st(i.status)));
  }, [issues, isAdmin, adminIssuesTab]);

  if (rolesLoading) return null;
  if (!(isAdminOrManager || isStaff)) return <NoAccess what="Issues" />;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Issues</h2>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Tabs value={adminIssuesTab} onValueChange={(v)=>setAdminIssuesTab(v as any)}>
              <TabsList>
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="archive">Archive</TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          <Button variant="outline" onClick={load} disabled={loading}>Refresh</Button>
        </div>
      </div>

      {/* Create (staff only) */}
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
              const { error } = await (supabase as any).from('issues').insert({ reporter_id: user.id, type: newIssue.type.trim(), description: newIssue.description.trim() });
              if (error) return toast.error(error.message);
              toast.success('Issue reported'); setNewIssue({ type: 'Missing Ingredient', description: '' }); load();
            }}>Submit</Button>
          </div>
        </div>
      )}

      {/* Quick missing/low report (staff only) */}
      {showReporting && (
      <div className="mb-6">
        <h3 className="font-semibold mb-2">Quick stock report (food & non-coffee)</h3>
        <div className="flex flex-wrap items-end gap-2 mb-3">
          <div>
            <label className="text-sm text-muted-foreground">Search items</label>
            <Input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Filter by name" />
          </div>
          <div>
            <label className="text-sm text-muted-foreground">Category</label>
            <select className="h-10 px-3 border rounded-md bg-background" value={catFilter} onChange={(e)=>setCatFilter(e.target.value)} aria-label="Filter by category">
              <option value="all">All</option>
              {categories.filter(c => !beverageIds.has(c.id)).map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredItems.map((it) => (
              <TableRow key={it.id}>
                <TableCell className="font-medium">{it.name}</TableCell>
                <TableCell>{categories.find(c => c.id===it.category_id)?.name || 'â€”'}</TableCell>
                <TableCell className="space-x-2">
                  <Button size="sm" variant="destructive" onClick={async () => {
                    if (!user?.id) return toast.error('Not authenticated');
                    const { error } = await (supabase as any).from('issues').insert({ reporter_id: user.id, type: 'Inventory', description: 'Missing', item_id: it.id });
                    if (error) return toast.error(error.message); toast.success('Reported missing'); load();
                  }}>Missing</Button>
                  <Button size="sm" variant="outline" onClick={async () => {
                    const qty = prompt(`How much is left for ${it.name}? (optional)`);
                    const desc = qty && qty.trim() ? `Low stock (${qty.trim()} left)` : 'Low stock';
                    if (!user?.id) return toast.error('Not authenticated');
                    const { error } = await (supabase as any).from('issues').insert({ reporter_id: user.id, type: 'Inventory', description: desc, item_id: it.id });
                    if (error) return toast.error(error.message); toast.success('Reported low stock'); load();
                  }}>Low</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      )}

      {/* Quick ingredient report (staff only) */}
      {showReporting && (
      <div className="mb-6">
        <h3 className="font-semibold mb-2">Coffee ingredients</h3>
        <div className="flex flex-wrap items-end gap-2 mb-3">
          <div>
            <label className="text-sm text-muted-foreground">Search</label>
            <Input value={ingredientSearch} onChange={(e)=>setIngredientSearch(e.target.value)} placeholder="Filter by ingredient" />
          </div>
          <div>
            <label className="text-sm text-muted-foreground">Group</label>
            <select className="h-10 px-3 border rounded-md bg-background" value={ingredientGroup} onChange={(e)=>setIngredientGroup(e.target.value as any)} aria-label="Filter by ingredient group">
              {['all','Milk','Beans','Flavors','Packaging'].map(g => (<option key={g} value={g}>{g}</option>))}
            </select>
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ingredient</TableHead>
              <TableHead>Group</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCoffeeRows.map((row, idx) => (
              <TableRow key={`${row.group}-${row.name}-${idx}`}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell>{row.group}</TableCell>
                <TableCell className="space-x-2">
                  <Button size="sm" variant="destructive" onClick={async () => {
                    const { error } = await (supabase as any).from('issues').insert({ reporter_id: user.id, type: 'Ingredient', description: `${row.name} — Missing` });
                    if (error) return toast.error(error.message); toast.success('Reported missing'); load();
                  }}>Missing</Button>
                  <Button size="sm" variant="outline" onClick={async () => {
                    const qty = prompt(`How much is left for ${row.name}? (optional)`);
                    const desc = qty && qty.trim() ? `${row.name} â€” Low (${qty.trim()} left)` : `${row.name} â€” Low`;
                    const { error } = await (supabase as any).from('issues').insert({ reporter_id: user.id, type: 'Ingredient', description: desc });
                    if (error) return toast.error(error.message); toast.success('Reported low'); load();
                  }}>Low</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* Custom ingredient */}
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="text-sm text-muted-foreground">Other ingredient</label>
            <Input value={ingredient} onChange={(e)=>setIngredient(e.target.value)} placeholder="e.g., Cocoa Powder" />
          </div>
          <div className="flex-1 min-w-[260px]">
            <label className="text-sm text-muted-foreground">Note (optional)</label>
            <Input value={ingredientNote} onChange={(e)=>setIngredientNote(e.target.value)} placeholder="e.g., only 2 cartons left" />
          </div>
          <Button onClick={async () => {
            const i = ingredient.trim();
            if (!i) return toast.error('Ingredient required');
            const desc = ingredientNote?.trim() ? `${i} â€” ${ingredientNote.trim()}` : i;
            const { error } = await (supabase as any).from('issues').insert({ reporter_id: user.id, type: 'Ingredient', description: desc });
            if (error) return toast.error(error.message); toast.success('Ingredient issue reported'); setIngredientNote(''); load();
          }}>Report</Button>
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
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visibleIssues.map((i) => (
            <TableRow key={i.id}>
              <TableCell>{new Date(i.created_at).toLocaleString()}</TableCell>
              <TableCell>{i.type}</TableCell>
              <TableCell className="max-w-[400px] truncate" title={i.description}>{i.description}</TableCell>
              <TableCell className="capitalize">{i.status}</TableCell>
              <TableCell className="space-x-2">
                <Button size="sm" variant="secondary" onClick={() => setSelectedIssue(i)}>View</Button>
                {isAdmin && (
                  <>
                    {['open','reviewing','resolved','ignored'].map(st => (
                      <Button key={st} size="sm" variant={i.status===st?'default':'outline'} onClick={async () => {
                        const { error } = await (supabase as any).from('issues').update({ status: st }).eq('id', i.id);
                        if (error) return toast.error(error.message);
                        toast.success('Status updated'); load();
                      }}>{st}</Button>
                    ))}
                  </>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={!!selectedIssue} onOpenChange={(o) => !o && setSelectedIssue(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Issue Details</DialogTitle>
            {selectedIssue && (
              <DialogDescription>
                Created: {new Date(selectedIssue.created_at).toLocaleString()}
              </DialogDescription>
            )}
          </DialogHeader>
          {selectedIssue && (
            <div className="space-y-2">
              <div><span className="text-sm text-muted-foreground">Type:</span> <span className="font-medium">{selectedIssue.type}</span></div>
              <div><span className="text-sm text-muted-foreground">Status:</span> <span className="capitalize font-medium">{selectedIssue.status}</span></div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Description</div>
                <div className="whitespace-pre-wrap break-words">{selectedIssue.description}</div>
              </div>
              {selectedIssue.item_id && (
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Item</div>
                  <div className="font-medium">{items.find(it => it.id === selectedIssue.item_id)?.name || 'Unknown item'}</div>
                </div>
              )}
              <div>
                <div className="text-sm text-muted-foreground mb-1">Comments</div>
                <div className="text-sm">No comments</div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function IngredientRow({ name, onReport, reporterId }: { name: string; onReport: () => void; reporterId: string }) {
  return (
    <div className="flex items-center gap-2 border rounded px-2 py-1">
      <div className="font-medium text-sm">{name}</div>
      <Button size="sm" variant="destructive" onClick={async () => {
        const { error } = await (supabase as any).from('issues').insert({ reporter_id: reporterId, type: 'Ingredient', description: `${name} — Missing` });
        if (error) return toast.error(error.message); toast.success('Reported missing'); onReport();
      }}>Missing</Button>
      <Button size="sm" variant="outline" onClick={async () => {
        const qty = prompt(`How much is left for ${name}? (optional)`);
        const desc = qty && qty.trim() ? `${name} — Low (${qty.trim()} left)` : `${name} — Low`;
        const { error } = await (supabase as any).from('issues').insert({ reporter_id: reporterId, type: 'Ingredient', description: desc });
        if (error) return toast.error(error.message); toast.success('Reported low'); onReport();
      }}>Low</Button>
    </div>
  );
}


