import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import PageHeader from "@/components/PageHeader";
import { useCart } from "@/hooks/useCart";
import { formatMoney } from "@/lib/utils/format";
import { Minus, Plus, Trash2, ShoppingBag, Coffee } from "lucide-react";
import { useI18n } from "@/hooks/useI18n";

const Cart = () => {
  const { t } = useI18n();
  const { items, removeItem, updateQuantity, total, clearCart } = useCart();

  const taxRate = 0.1; // 10% tax
  const subtotal = total * 100; // Convert to cents
  const tax = Math.round(subtotal * taxRate);
  const totalWithTax = subtotal + tax;

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-background py-16">
        <div className="container mx-auto px-4 text-center">
          <ShoppingBag className="h-24 w-24 mx-auto text-muted-foreground mb-6" />
          <h1 className="text-3xl font-bold mb-4">{t.cart.emptyCart}</h1>
          <p className="text-muted-foreground mb-8">
            {t.menu.subtitle}
          </p>
          <Link to="/menu">
            <Button size="lg">{t.cart.continueShopping}</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center justify-between mb-8">
          <PageHeader title={t.cart.title} crumbs={[{label:t.nav.home, to:'/'},{label:t.nav.cart}]} />
          <Button variant="ghost" onClick={clearCart} className="text-destructive h-10">{t.common.delete} {t.nav.cart}</Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <Card key={item.cartItemId}>
                <CardContent className="pt-6">
                  <div className="flex gap-4">
                    <div className="w-24 h-24 bg-muted rounded-lg flex-shrink-0 overflow-hidden relative">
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
                          <Coffee className="h-8 w-8 opacity-50" />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg mb-1">{item.name}</h3>
                      <p className="text-muted-foreground text-sm">
                        {formatMoney(Math.round(item.price * 100))} each
                      </p>
                      {item.modifiers && item.modifiers.length > 0 && (
                        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                          {item.modifiers.map((modifier) => (
                            <li key={`${item.cartItemId}-${modifier.name}-${modifier.value}`}>
                              {modifier.name}: {modifier.value}
                              {modifier.price > 0 && (
                                <span className="ml-1">
                                  (+{formatMoney(Math.round(modifier.price * 100))})
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="flex items-center gap-3 mt-4">
                        <div className="flex items-center border rounded-lg">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                            className="h-8 w-8"
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="px-4 font-medium">{item.quantity}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                            className="h-8 w-8"
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeItem(item.cartItemId)}
                          className="text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <p className="font-bold text-lg">
                        {formatMoney(Math.round(item.price * item.quantity * 100))}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardContent className="pt-6">
                <h2 className="text-xl font-bold mb-4">Order Summary</h2>
                
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">{formatMoney(subtotal)}</span>
                  </div>
                  
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax (10%)</span>
                    <span className="font-medium">{formatMoney(tax)}</span>
                  </div>
                  
                  <Separator />
                  
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-primary">{formatMoney(totalWithTax)}</span>
                  </div>
                </div>
              </CardContent>
              
              <CardFooter className="flex-col gap-3">
                <Link to="/checkout" className="w-full">
                  <Button size="lg" className="w-full">
                    Proceed to Checkout
                  </Button>
                </Link>
                <Link to="/menu" className="w-full">
                  <Button variant="outline" size="lg" className="w-full">
                    Continue Shopping
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
