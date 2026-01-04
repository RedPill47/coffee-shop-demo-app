import { useMemo, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/hooks/useI18n";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Leaf, Plus, Search, Coffee } from "lucide-react";
import { formatMoney } from "@/lib/utils/format";
import { useCart, type CartModifier } from "@/hooks/useCart";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { CustomizeItemDialog } from "@/components/CustomizeItemDialog";
import {
  getCustomizationOptions,
  type CustomizationOption,
} from "@/lib/customizations";
import { generateCartItemId } from "@/lib/utils/cart";
import type { Database } from "@/integrations/supabase/types";

type Category = Database["public"]["Tables"]["categories"]["Row"];
type MenuItem = Database["public"]["Tables"]["items"]["Row"] & {
  categories?: { name: string | null } | null;
};

type Bean = { id: string; name: string; price_delta_cents: number; active: boolean };
type BeanCat = { bean_id: string; category_id: string };
type Promotion = {
  id: string;
  name: string;
  description?: string | null;
  discount_type: 'percent' | 'amount';
  value_cents: number;
  percent: number;
  active: boolean;
  start_at: string | null;
  end_at: string | null;
  category_id?: string | null;
  item_id?: string | null;
};

const Menu = () => {
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const { addItem } = useCart();
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [customizationOptions, setCustomizationOptions] = useState<CustomizationOption[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { data: beans } = useQuery({
    queryKey: ["beans"],
    queryFn: async (): Promise<Bean[]> => {
      const { data, error } = await supabase.from('beans').select('*').eq('active', true).order('name');
      if (error) throw error;
      return (data || []) as any;
    }
  });
  const { data: beanCats } = useQuery({
    queryKey: ["bean-cats"],
    queryFn: async (): Promise<BeanCat[]> => {
      const { data, error } = await supabase.from('bean_categories').select('*');
      if (error) throw error;
      return (data || []) as any;
    }
  });

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: async (): Promise<Category[]> => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("active", true)
        .order("position")
        .returns<Category[]>();

      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: items } = useQuery({
    queryKey: ["items", selectedCategory, searchQuery, categories],
    queryFn: async (): Promise<MenuItem[]> => {
      let query = supabase
        .from("items")
        .select("*, categories(name)")
        .eq("active", true);

      if (selectedCategory !== "all") {
        const category = categories?.find((c) => c.slug === selectedCategory);
        if (category) {
          query = query.eq("category_id", category.id);
        } else {
          // If category not found, return empty array to avoid showing wrong items
          return [];
        }
      }

      if (searchQuery) {
        query = query.ilike("name", `%${searchQuery}%`);
      }

      const { data, error } = await query.returns<MenuItem[]>();
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!categories && categories.length > 0,
  });

  const { data: promotions } = useQuery({
    queryKey: ["promotions", selectedCategory],
    queryFn: async (): Promise<Promotion[]> => {
      const { data, error } = await supabase.from('promotions').select('*').eq('active', true);
      if (error) throw error;
      const now = new Date();
      return ((data || []) as any[]).filter((p: any) => {
        const startOk = !p.start_at || new Date(p.start_at) <= now;
        const endOk = !p.end_at || new Date(p.end_at) >= now;
        return startOk && endOk;
      }) as Promotion[];
    },
  });

  const promotionsForItem = (item: MenuItem): Promotion[] => {
    if (!promotions || promotions.length === 0) return [];
    return promotions.filter(p => (p.item_id && p.item_id === item.id) || (p.category_id && p.category_id === item.category_id));
  };

  const applyPromotionsStacked = (priceCents: number, promos: Promotion[]): { discounted: number; combinedLabel: string } => {
    if (!promos || promos.length === 0) return { discounted: priceCents, combinedLabel: '' };
    let current = priceCents;
    promos.filter(p => p.discount_type === 'percent' && (p.percent || 0) > 0).forEach(p => {
      const pct = Math.max(0, p.percent || 0) / 100;
      current = Math.max(0, Math.round(current * (1 - pct)));
    });
    promos.filter(p => p.discount_type === 'amount' && (p.value_cents || 0) > 0).forEach(p => {
      current = Math.max(0, current - Math.max(0, p.value_cents || 0));
    });
    const approxPct = Math.max(0, 100 - Math.round((current / Math.max(1, priceCents)) * 100));
    const totalAmt = priceCents - current;
    const combinedLabel = approxPct > 0 ? `${approxPct}% OFF` : (totalAmt > 0 ? `-${formatMoney(totalAmt)}` : '');
    return { discounted: current, combinedLabel };
  };

  const handleAddToCart = (item: MenuItem) => {
    let options = getCustomizationOptions(item);

    // If beans exist in DB, add/replace Beans option based on category mapping
    // Only apply beans to coffee-related categories
    if (beans && beans.length > 0) {
      const catId = item.category_id as string;
      const allowed = beanCats && beanCats.length > 0 ? 
        beans.filter(b => (beanCats as any).some((bc: BeanCat) => bc.bean_id === b.id && bc.category_id === catId)) : 
        null; // Don't apply beans if no category mapping exists
      
      if (allowed && allowed.length > 0) {
        const choices = allowed.map(b => ({ id: b.id, name: b.name, price: (b.price_delta_cents || 0) / 100 }));
        const beansOption: CustomizationOption = { id: 'beans', name: 'Beans', type: 'single', required: true, defaultValue: choices[0].id, options: choices } as any;
        options = options.filter(o => o.id !== 'beans');
        options.push(beansOption);
      }
    }

    if (options.length === 0) {
      const baseCents = item.price_cents;
      const { discounted } = applyPromotionsStacked(baseCents, promotionsForItem(item));
      const basePrice = baseCents / 100;
      const finalPrice = discounted / 100;
      const productId = String(item.id);
      addItem({
        cartItemId: generateCartItemId(productId, []),
        productId,
        name: item.name,
        basePrice,
        price: finalPrice,
        quantity: 1,
        modifiers: [],
        image_url: item.image_url,
      });
      toast.success(`${item.name} added to cart`);
      return;
    }

    setCustomizationOptions(options);
    setCustomizingItem(item);
    setIsDialogOpen(true);
  };

  const handleCustomizationConfirm = ({
    modifiers,
    totalPrice,
  }: {
    modifiers: CartModifier[];
    totalPrice: number;
  }) => {
    if (!customizingItem) return;

    const basePrice = customizingItem.price_cents / 100;
    const productId = String(customizingItem.id);

    addItem({
      cartItemId: generateCartItemId(productId, modifiers),
      productId,
      name: customizingItem.name,
      basePrice,
      price: totalPrice,
      quantity: 1,
      modifiers,
      image_url: customizingItem.image_url,
    });

    toast.success(`${customizingItem.name} added to cart`);
    setIsDialogOpen(false);
    setCustomizingItem(null);
  };

  const dialogBasePriceCents = useMemo(() => {
    if (!customizingItem) return 0;
    return customizingItem.price_cents;
  }, [customizingItem]);

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <PageHeader title={t.menu.title} subtitle={t.menu.subtitle} crumbs={[{label:t.nav.home, to:'/'},{label:t.nav.menu}]} />

        {/* Search */}
        <div className="mb-6 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            placeholder={t.common.search + ' ' + t.nav.menu.toLowerCase() + '...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Category Tabs */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-8">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="all">{t.menu.allItems}</TabsTrigger>
            {categories?.map((category) => (
              <TabsTrigger key={category.id} value={category.slug}>
                {category.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Items Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items?.map((item) => (
              <Card key={item.id} className="overflow-hidden hover:shadow-large transition-all">
                <div className="aspect-video bg-muted relative overflow-hidden">
                  {item.image_url ? (
                    <img 
                      src={item.image_url} 
                      alt={item.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // Fallback to placeholder if image fails to load
                        (e.target as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                      <Coffee className="h-12 w-12 opacity-50" />
                    </div>
                  )}
                  {(item as any).sold_out && (
                    <Badge className="absolute top-2 left-2 bg-red-600">{t.menu.soldOut}</Badge>
                  )}
                  {item.vegan && (
                    <Badge className="absolute top-2 right-2 bg-green-500">
                      <Leaf className="h-3 w-3 mr-1" />
                      {t.menu.vegan}
                    </Badge>
                  )}
                </div>
              <CardContent className="pt-6">
                <h3 className="text-xl font-semibold mb-2">{item.name}</h3>
                <p className="text-muted-foreground mb-4 text-sm line-clamp-2">
                  {item.description}
                </p>
                
                {item.allergens && item.allergens.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-4">
                    {item.allergens.map((allergen: string) => (
                      <Badge key={allergen} variant="outline" className="text-xs">
                        {allergen}
                      </Badge>
                    ))}
                  </div>
                )}
                
                <div className="flex items-center justify-between">
                  {(() => {
                    const applicable = promotionsForItem(item);
                    if (applicable.length === 0) return (
                      <span className="text-2xl font-bold text-primary">{formatMoney(item.price_cents)}</span>
                    );
                    const { discounted, combinedLabel } = applyPromotionsStacked(item.price_cents, applicable);
                    return (
                      <div className="flex items-center gap-3">
                        <span className="text-xl font-bold text-primary">{formatMoney(discounted)}</span>
                        <span className="text-sm line-through text-muted-foreground">{formatMoney(item.price_cents)}</span>
                        {combinedLabel && (<Badge className="bg-orange-500 hover:bg-orange-500/90">{combinedLabel}</Badge>)}
                      </div>
                    );
                  })()}
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  onClick={() => handleAddToCart(item)}
                  className="w-full gap-2"
                  disabled={(item as any).sold_out}
                >
                  <Plus className="h-4 w-4" />
                  {t.common.addToCart}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>

        {items?.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground text-lg">{t.menu.noItemsFound}</p>
          </div>
        )}
      </div>
      {customizingItem && (
        <CustomizeItemDialog
          open={isDialogOpen}
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) {
              setCustomizingItem(null);
            }
          }}
          itemName={customizingItem.name}
          basePriceCents={dialogBasePriceCents}
          options={customizationOptions}
          promotions={promotionsForItem(customizingItem)}
          onConfirm={handleCustomizationConfirm}
        />
      )}
    </div>
  );
};

export default Menu;
