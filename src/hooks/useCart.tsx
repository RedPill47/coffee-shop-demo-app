import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

export interface CartModifier {
  name: string;
  value: string;
  price: number;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  name: string;
  basePrice: number;
  price: number;
  quantity: number;
  modifiers?: CartModifier[];
  image_url?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const STORAGE_KEY = "ppp_cart_v1";
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as CartItem[];
      return [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore write errors
    }
  }, [items]);

  // Load/merge server cart when user logs in
  useEffect(() => {
    const syncFromServer = async () => {
      if (!user?.id) return;
      const { data } = await supabase
        .from("carts")
        .select("items")
        .eq("user_id", user.id)
        .maybeSingle();
      const serverItems = (data?.items as any[]) || [];
      if (serverItems.length > 0) {
        setItems(serverItems as any);
      } else if (items.length > 0) {
        await supabase
          .from("carts")
          .upsert({ user_id: user.id, items }, { onConflict: "user_id" });
      }
    };
    syncFromServer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const addItem = (item: CartItem) => {
    const MAX_CART_ITEMS = 100;
    const MAX_QTY = 50;
    setItems((prev) => {
      const existing = prev.find((i) => i.cartItemId === item.cartItemId);
      if (existing) {
        const newQty = Math.min(MAX_QTY, existing.quantity + item.quantity);
        if (existing.quantity + item.quantity > MAX_QTY) {
          toast.error(`Max quantity reached (${MAX_QTY})`);
        }
        return prev.map((i) => (i.cartItemId === item.cartItemId ? { ...i, quantity: newQty } : i));
      }
      if (prev.length >= MAX_CART_ITEMS) {
        toast.error("Cart limit reached");
        return prev;
      }
      return [...prev, { ...item, quantity: Math.min(item.quantity, MAX_QTY) }];
    });
  };

  const removeItem = (cartItemId: string) => {
    setItems((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const updateQuantity = (cartItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeItem(cartItemId);
      return;
    }
    const MAX_QTY = 50;
    setItems((prev) =>
      prev.map((item) =>
        item.cartItemId === cartItemId ? { ...item, quantity: Math.min(quantity, MAX_QTY) } : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  // Push updates to server when authenticated
  useEffect(() => {
    const push = async () => {
      if (!user?.id) return;
      await supabase
        .from("carts")
        .upsert({ user_id: user.id, items }, { onConflict: "user_id" });
    };
    push();
  }, [items, user?.id]);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQuantity, clearCart, total }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
