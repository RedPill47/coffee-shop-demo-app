import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/utils/format";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { CustomizeItemDialog } from "@/components/CustomizeItemDialog";
import type { CartModifier } from "@/hooks/useCart";
import { getCustomizationOptions, type CustomizationOption } from "@/lib/customizations";

type Category = Database["public"]["Tables"]["categories"]["Row"];
type MenuItem = Database["public"]["Tables"]["items"]["Row"];
type Bean = { id: string; name: string; price_delta_cents: number; active: boolean };
type BeanCat = { bean_id: string; category_id: string };

export type OrderLineModifier = { name: string; value: string; price_cents: number };
export type OrderLine = {
  product_id: string;
  name: string;
  quantity: number;
  price_cents: number;
  base_price_cents: number;
  modifiers?: OrderLineModifier[];
};

export default function OrderBuilder({
  open,
  onOpenChange,
  initialItems,
  onSave,
  title = "Build Order",
  captureGuest = false,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initialItems?: OrderLine[];
  onSave: (items: OrderLine[], guest?: { name?: string; email?: string }) => void;
  title?: string;
  captureGuest?: boolean;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<OrderLine[]>(initialItems || []);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [customizationOptions, setCustomizationOptions] = useState<CustomizationOption[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [initialModsForDialog, setInitialModsForDialog] = useState<CartModifier[] | undefined>(undefined);
  const [beans, setBeans] = useState<Bean[]>([]);
  const [beanCats, setBeanCats] = useState<BeanCat[]>([]);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");

  useEffect(() => {
    if (!open) return;
    (async () => {
      const { data: cats } = await supabase.from("categories").select("*").eq("active", true).order("position");
      setCategories(cats || []);
      const { data: it } = await supabase.from("items").select("*").eq("active", true);
      setItems(it || []);
      const [{ data: b }, { data: bc }] = await Promise.all([
        supabase.from('beans').select('*').eq('active', true).order('name'),
        supabase.from('bean_categories').select('*'),
      ]);
      setBeans((b || []) as any);
      setBeanCats((bc || []) as any);
      setLines(initialItems || []);
    })();
  }, [open]);

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (selectedCategory !== "all" && it.category_id !== (categories.find(c => c.slug === selectedCategory)?.id || it.category_id)) return false;
      if (search && !it.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [items, selectedCategory, search, categories]);

  const addMenuItem = (it: MenuItem) => {
    let options = getCustomizationOptions(it);
    // Only apply beans to coffee-related categories
    if (beans && beans.length > 0) {
      const allowed = beanCats && beanCats.length > 0 ? 
        beans.filter(b => (beanCats as any).some((bc: BeanCat) => bc.bean_id === b.id && bc.category_id === it.category_id)) : 
        null; // Don't apply beans if no category mapping exists
      
      if (allowed && allowed.length > 0) {
        const choices = allowed.map(b => ({ id: b.id, name: b.name, price: (b.price_delta_cents || 0) / 100 }));
        const beansOption: CustomizationOption = { id: 'beans', name: 'Beans', type: 'single', required: true, defaultValue: choices[0].id, options: choices } as any;
        options = options.filter(o => o.id !== 'beans');
        options.push(beansOption);
      }
    }
    if (options.length === 0) {
      const base = it.price_cents;
      const line: OrderLine = {
        product_id: it.id,
        name: it.name,
        quantity: 1,
        base_price_cents: base,
        price_cents: base,
        modifiers: [],
      };
      setLines((prev) => [...prev, line]);
      return;
    }
    setCustomizationOptions(options);
    setCustomizingItem(it);
    setInitialModsForDialog(undefined);
    setEditingIndex(null);
    setIsDialogOpen(true);
  };

  const onConfirmCustomization = ({ modifiers, totalPrice }: { modifiers: { name: string; value: string; price: number }[]; totalPrice: number }) => {
    if (!customizingItem) return;
    const base = customizingItem.price_cents;
    const newMods = modifiers.map((m) => ({ name: m.name, value: m.value, price_cents: Math.round(m.price * 100) }));
    if (editingIndex !== null) {
      setLines((prev) => prev.map((p, i) => i === editingIndex ? {
        ...p,
        base_price_cents: base,
        price_cents: Math.round(totalPrice * 100),
        modifiers: newMods,
      } : p));
    } else {
      const line: OrderLine = {
        product_id: customizingItem.id,
        name: customizingItem.name,
        quantity: 1,
        base_price_cents: base,
        price_cents: Math.round(totalPrice * 100),
        modifiers: newMods,
      };
      setLines((prev) => [...prev, line]);
    }
    setIsDialogOpen(false);
    setCustomizingItem(null);
    setEditingIndex(null);
    setInitialModsForDialog(undefined);
  };

  const subtotal = lines.reduce((sum, l) => sum + l.price_cents * l.quantity, 0);
  const tax = Math.round(subtotal * 0.1);
  const total = subtotal + tax;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="mb-3 flex gap-2">
              <Input placeholder="Search menu..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-3">
              <TabsList className="overflow-x-auto">
                <TabsTrigger value="all">All</TabsTrigger>
                {categories.map((c) => (
                  <TabsTrigger key={c.id} value={c.slug}>{c.name}</TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <div className="grid grid-cols-1 gap-2 max-h-[50vh] overflow-auto pr-2">
              {filtered.map((it) => (
                <Card key={it.id} className="p-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{it.name}</div>
                    <div className="text-sm text-muted-foreground">{formatMoney(it.price_cents)}</div>
                  </div>
                  <Button size="sm" onClick={() => addMenuItem(it)}>Add</Button>
                </Card>
              ))}
            </div>
          </div>
          <div>
            <Card className="p-3">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Item</TableHead>
                      <TableHead>Qty</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lines.map((l, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="align-top">
                          <div className="font-medium">{l.name}</div>
                          {l.modifiers && l.modifiers.length > 0 && (
                            <div className="text-xs text-muted-foreground">
                              {l.modifiers.map((m, i) => (
                                <span key={i}>{m.name}: {m.value}{i < (l.modifiers?.length || 0) - 1 ? ', ' : ''}</span>
                              ))}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button size="sm" variant="outline" onClick={() => setLines(prev => prev.map((p, i) => i === idx ? { ...p, quantity: Math.max(1, p.quantity - 1) } : p))}>-</Button>
                            <span>{l.quantity}</span>
                            <Button size="sm" variant="outline" onClick={() => setLines(prev => prev.map((p, i) => i === idx ? { ...p, quantity: p.quantity + 1 } : p))}>+</Button>
                          </div>
                        </TableCell>
                        <TableCell>{formatMoney(l.price_cents * l.quantity)}</TableCell>
                        <TableCell className="space-x-2">
                          <Button size="sm" variant="outline" onClick={() => {
                            const it = items.find((it) => it.id === l.product_id);
                            if (!it) return;
                            setCustomizationOptions(getCustomizationOptions(it));
                            setCustomizingItem(it);
                            // convert existing modifiers to CartModifier[] (price in euros)
                            const initMods: CartModifier[] | undefined = l.modifiers?.map(m => ({ name: m.name, value: m.value, price: (m.price_cents || 0) / 100 })) as any;
                            setInitialModsForDialog(initMods);
                            setEditingIndex(idx);
                            setIsDialogOpen(true);
                          }}>Customize</Button>
                          <Button size="sm" variant="ghost" onClick={() => setLines(prev => prev.filter((_, i) => i !== idx))}>Remove</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {captureGuest && (
                  <div className="mb-4 space-y-2">
                    <div className="text-sm text-muted-foreground">Walk-in Customer (optional)</div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <Input placeholder="Customer name" value={guestName} onChange={(e) => setGuestName(e.target.value)} />
                      <Input placeholder="Customer email (optional)" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} />
                    </div>
                  </div>
                )}
                <div className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between"><span>Subtotal</span><span>{formatMoney(subtotal)}</span></div>
                  <div className="flex justify-between"><span>Tax</span><span>{formatMoney(tax)}</span></div>
                  <div className="flex justify-between font-semibold"><span>Total</span><span>{formatMoney(total)}</span></div>
                </div>
                <Button className="w-full mt-3" onClick={() => onSave(lines, captureGuest ? { name: guestName, email: guestEmail } : undefined)} disabled={lines.length === 0}>Save</Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {customizingItem && (
          <CustomizeItemDialog
            open={isDialogOpen}
            onOpenChange={(o) => { setIsDialogOpen(o); if (!o) setCustomizingItem(null); }}
            itemName={customizingItem.name}
            basePriceCents={customizingItem.price_cents}
            options={customizationOptions}
            onConfirm={onConfirmCustomization}
            initialModifiers={initialModsForDialog}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
