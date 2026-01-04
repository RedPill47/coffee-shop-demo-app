import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCart } from "@/hooks/useCart";
import { generateCartItemId } from "@/lib/utils/cart";
import { formatMoney } from "@/lib/utils/format";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import { Search, Filter } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";

type Bean = {
  id: string;
  name: string;
  origin: string;
  region: string;
  roast: 'light' | 'medium' | 'dark';
  notes: string;
  image: string;
  prices: { size: string; grams: number; cents: number }[];
};

type Equipment = {
  id: string;
  name: string;
  description: string;
  image: string;
  cents: number;
};

const BEANS: Bean[] = [
  {
    id: "ethiopia-yirgacheffe",
    name: "Ethiopia Yirgacheffe",
    origin: "Ethiopia",
    region: "Yirgacheffe",
    roast: "light",
    notes: "Floral, citrus, tea-like body",
    image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=1200&auto=format&fit=crop",
    prices: [
      { size: "250g", grams: 250, cents: 1200 },
      { size: "1kg", grams: 1000, cents: 4000 },
    ],
  },
  {
    id: "colombia-supremo",
    name: "Colombia Supremo",
    origin: "Colombia",
    region: "Huila",
    roast: "medium",
    notes: "Chocolate, caramel, balanced sweetness",
    image: "https://images.unsplash.com/photo-1504630083234-14187a9df0f5?q=80&w=1200&auto=format&fit=crop",
    prices: [
      { size: "250g", grams: 250, cents: 1100 },
      { size: "1kg", grams: 1000, cents: 3800 },
    ],
  },
  {
    id: "brazil-santos",
    name: "Brazil Santos",
    origin: "Brazil",
    region: "Santos",
    roast: "dark",
    notes: "Nutty, low acidity, smooth",
    image: "https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=800&h=600&fit=crop&auto=format&q=80",
    prices: [
      { size: "250g", grams: 250, cents: 1000 },
      { size: "1kg", grams: 1000, cents: 3600 },
    ],
  },
  {
    id: "kenya-aa",
    name: "Kenya AA",
    origin: "Kenya",
    region: "Nyeri",
    roast: "medium",
    notes: "Berry notes, wine-like acidity, full body",
    image: "https://images.unsplash.com/photo-1447933601403-0c6688de566e?q=80&w=1200&auto=format&fit=crop",
    prices: [
      { size: "250g", grams: 250, cents: 1400 },
      { size: "1kg", grams: 1000, cents: 4800 },
    ],
  },
  {
    id: "guatemala-antigua",
    name: "Guatemala Antigua",
    origin: "Guatemala",
    region: "Antigua",
    roast: "medium",
    notes: "Cocoa, spice, smooth finish",
    image: "https://images.unsplash.com/photo-1511920170033-f8396924c348?q=80&w=1200&auto=format&fit=crop",
    prices: [
      { size: "250g", grams: 250, cents: 1150 },
      { size: "1kg", grams: 1000, cents: 3900 },
    ],
  },
  {
    id: "sumatra-mandheling",
    name: "Sumatra Mandheling",
    origin: "Indonesia",
    region: "Sumatra",
    roast: "dark",
    notes: "Earthy, herbal, heavy body",
    image: "https://images.unsplash.com/photo-1442512595331-e89e73853f31?q=80&w=1200&auto=format&fit=crop",
    prices: [
      { size: "250g", grams: 250, cents: 1250 },
      { size: "1kg", grams: 1000, cents: 4200 },
    ],
  },
];

const EQUIPMENT: Equipment[] = [
  {
    id: "v60-dripper",
    name: "Hario V60 Dripper",
    description: "Classic cone dripper for pour-over brews",
    image: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?q=80&w=1200&auto=format&fit=crop",
    cents: 2400,
  },
  {
    id: "french-press",
    name: "French Press (1L)",
    description: "Rich immersion brewing for 2-4 cups",
    image: "https://images.unsplash.com/photo-1455470956270-4cbb357f7052?q=80&w=1200&auto=format&fit=crop",
    cents: 3400,
  },
  {
    id: "hand-grinder",
    name: "Hand Grinder",
    description: "Stainless steel burrs, portable and precise",
    image: "https://images.unsplash.com/photo-1535914254981-b5012eebbd15?q=80&w=1200&auto=format&fit=crop",
    cents: 4900,
  },
];

export default function Retail() {
  const { t } = useI18n();
  const { addItem } = useCart();
  const [grind, setGrind] = useState<Record<string, string>>({});
  const [size, setSize] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [roastFilter, setRoastFilter] = useState<string>("all");

  // Get unique countries for filter
  const countries = useMemo(() => {
    const uniqueCountries = Array.from(new Set(BEANS.map(b => b.origin))).sort();
    return uniqueCountries;
  }, []);

  // Filter beans based on search and filters
  const filteredBeans = useMemo(() => {
    return BEANS.filter(bean => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesSearch = 
          bean.name.toLowerCase().includes(query) ||
          bean.origin.toLowerCase().includes(query) ||
          bean.region.toLowerCase().includes(query) ||
          bean.notes.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }
      
      // Country filter
      if (countryFilter !== "all" && bean.origin !== countryFilter) {
        return false;
      }
      
      // Roast filter
      if (roastFilter !== "all" && bean.roast !== roastFilter) {
        return false;
      }
      
      return true;
    });
  }, [searchQuery, countryFilter, roastFilter]);

  const promotions = useMemo(() => ({ list: [] as { discount_type: 'percent'|'amount'; value_cents: number; percent: number }[] }), []);
  // Load active global promotions (no item_id/category_id)
  useMemo(() => {
    (async () => {
      const { data } = await (supabase as any).from('promotions').select('*').eq('active', true);
      const now = new Date();
      const list = ((data || []) as any[]).filter(p => (!p.item_id && !p.category_id) && (!p.start_at || new Date(p.start_at) <= now) && (!p.end_at || new Date(p.end_at) >= now));
      (promotions as any).list = list;
    })();
  }, [promotions]);

  const applyPromos = (cents: number) => {
    const promos = promotions.list;
    if (!promos || promos.length === 0) return { discounted: cents, label: '' };
    let current = cents;
    promos.filter((p: any) => p.discount_type === 'percent' && (p.percent || 0) > 0).forEach((p: any) => {
      const pct = Math.max(0, p.percent || 0) / 100;
      current = Math.max(0, Math.round(current * (1 - pct)));
    });
    promos.filter((p: any) => p.discount_type === 'amount' && (p.value_cents || 0) > 0).forEach((p: any) => {
      current = Math.max(0, current - Math.max(0, p.value_cents || 0));
    });
    const approxPct = Math.max(0, 100 - Math.round((current / Math.max(1, cents)) * 100));
    const label = approxPct > 0 ? `${approxPct}% OFF` : '';
    return { discounted: current, label };
  };

  const addBeanToCart = (bean: Bean) => {
    const chosenSize = size[bean.id] || bean.prices[0].size;
    const price = bean.prices.find((p) => p.size === chosenSize) || bean.prices[0];
    const grindType = grind[bean.id] || "whole";

    const name = `${bean.name} (${chosenSize}${grindType !== "whole" ? ", " + grindType : ""})`;
    const discounted = applyPromos(price.cents).discounted;
    const cartId = generateCartItemId(`retail:${bean.id}`, [{ name: "size", value: chosenSize, price: price.cents / 100 }, { name: "grind", value: grindType, price: 0 }]);
    addItem({
      cartItemId: cartId,
      productId: `retail:${bean.id}:${chosenSize}:${grindType}`,
      name,
      basePrice: price.cents / 100,
      price: discounted / 100,
      quantity: 1,
      modifiers: [
        { name: "Size", value: chosenSize, price: price.cents / 100 },
        { name: "Grind", value: grindType === "whole" ? "Whole bean" : grindType, price: 0 },
      ],
      image_url: bean.image,
    });
    toast.success(`${bean.name} added to cart`);
  };

  const addEquipmentToCart = (equip: Equipment) => {
    const cartId = generateCartItemId(`equip:${equip.id}`, []);
    const discounted = applyPromos(equip.cents).discounted;
    addItem({
      cartItemId: cartId,
      productId: `equip:${equip.id}`,
      name: equip.name,
      basePrice: equip.cents / 100,
      price: discounted / 100,
      quantity: 1,
      modifiers: [],
      image_url: equip.image,
    });
    toast.success(`${equip.name} added to cart`);
  };

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <PageHeader title={t.shop.title} subtitle={t.shop.subtitle} crumbs={[{label:t.nav.home, to:'/'},{label:t.nav.shop}]} />

        {/* Beans */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-semibold">{t.shop.coffeeBeans}</h2>
          <Badge variant="secondary">{filteredBeans.length} {filteredBeans.length === 1 ? 'bean' : 'beans'}</Badge>
        </div>

        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder={t.common.search + ' ' + t.shop.coffeeBeans.toLowerCase() + '...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-muted-foreground">{t.common.filter}:</span>
            </div>
            
            {/* Country Filter */}
            <Select value={countryFilter} onValueChange={setCountryFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder={t.shop.allCountries} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t.shop.allCountries}</SelectItem>
                {countries.map(country => (
                  <SelectItem key={country} value={country}>{country}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Roast Level Filter */}
            <Tabs value={roastFilter} onValueChange={setRoastFilter}>
              <TabsList>
                <TabsTrigger value="all">{t.shop.allRoasts}</TabsTrigger>
                <TabsTrigger value="light">{t.shop.lightRoast}</TabsTrigger>
                <TabsTrigger value="medium">{t.shop.mediumRoast}</TabsTrigger>
                <TabsTrigger value="dark">{t.shop.darkRoast}</TabsTrigger>
              </TabsList>
            </Tabs>

            {/* Clear Filters */}
            {(searchQuery || countryFilter !== "all" || roastFilter !== "all") && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => {
                  setSearchQuery("");
                  setCountryFilter("all");
                  setRoastFilter("all");
                }}
              >
                {t.common.clearFilters}
              </Button>
            )}
          </div>
        </div>

        {/* Beans Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
          {filteredBeans.map((b) => (
            <Card key={b.id} className="overflow-hidden">
              <div className="aspect-video bg-muted relative overflow-hidden">
                <img 
                  src={b.image} 
                  alt={b.name} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    // Fallback to placeholder if image fails to load
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
              <CardHeader>
                <div className="flex items-start justify-between mb-2">
                <CardTitle className="leading-tight">{b.name}</CardTitle>
                  <Badge variant="outline" className="capitalize">{b.roast}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{b.origin}, {b.region}</p>
                <p className="text-sm text-muted-foreground mt-1">{b.notes}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">{t.shop.bagSize}</div>
                    <Select value={size[b.id] || b.prices[0].size} onValueChange={(v) => setSize((s) => ({ ...s, [b.id]: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {b.prices.map((p) => (
                          <SelectItem key={p.size} value={p.size}>{p.size} • {formatMoney(p.cents)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground mb-1">{t.shop.grind}</div>
                    <Select value={grind[b.id] || "whole"} onValueChange={(v) => setGrind((g) => ({ ...g, [b.id]: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="whole">{t.shop.wholeBean}</SelectItem>
                        <SelectItem value="espresso">{t.shop.espresso}</SelectItem>
                        <SelectItem value="filter">{t.shop.filter}</SelectItem>
                        <SelectItem value="french-press">{t.shop.frenchPress}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {(() => {
                  const chosenSize = size[b.id] || b.prices[0].size;
                  const base = (b.prices.find(p => p.size === chosenSize) || b.prices[0]).cents;
                  const { discounted, label } = applyPromos(base);
                  return (
                    <div className="flex items-center justify-between">
                      {label ? (
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-semibold">{formatMoney(discounted)}</span>
                          <span className="text-sm line-through text-muted-foreground">{formatMoney(base)}</span>
                          <Badge className="bg-orange-500 hover:bg-orange-500/90">{label}</Badge>
                        </div>
                      ) : (
                        <span className="text-lg font-semibold">{formatMoney(base)}</span>
                      )}
                    </div>
                  );
                })()}
                <Button className="w-full" onClick={() => addBeanToCart(b)}>{t.common.addToCart}</Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Empty State */}
        {filteredBeans.length === 0 && (
          <div className="text-center py-12 mb-10">
            <p className="text-muted-foreground text-lg mb-4">{t.shop.noBeans}</p>
            <Button 
              variant="outline"
              onClick={() => {
                setSearchQuery("");
                setCountryFilter("all");
                setRoastFilter("all");
              }}
            >
              {t.common.clearFilters}
            </Button>
          </div>
        )}

        {/* Equipment */}
        <h2 className="text-2xl font-semibold mb-4">{t.shop.equipment}</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {EQUIPMENT.map((e) => (
            <Card key={e.id} className="overflow-hidden">
              <div className="aspect-video bg-muted">
                <img src={e.image} alt={e.name} className="w-full h-full object-cover" />
              </div>
              <CardHeader>
                <CardTitle className="leading-tight">{e.name}</CardTitle>
                <p className="text-sm text-muted-foreground">{e.description}</p>
              </CardHeader>
              <CardContent className="space-y-3">
                {(() => {
                  const { discounted, label } = applyPromos(e.cents);
                  return label ? (
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold">{formatMoney(discounted)}</span>
                      <span className="text-sm line-through text-muted-foreground">{formatMoney(e.cents)}</span>
                      <Badge className="bg-orange-500 hover:bg-orange-500/90">{label}</Badge>
                    </div>
                  ) : (
                    <div className="text-lg font-semibold">{formatMoney(e.cents)}</div>
                  );
                })()}
                <Button className="w-full" onClick={() => addEquipmentToCart(e)}>{t.common.addToCart}</Button>
              </CardContent>
            </Card>
          ))}
        </div>

        
      </div>
    </div>
  );
}
