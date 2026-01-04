import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { formatMoney } from "@/lib/utils/format";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CreditCard, Banknote, Calendar, Clock } from "lucide-react";
import PageHeader from "@/components/PageHeader";

const checkoutSchema = z.object({
  pickupTime: z.string().min(1, "Please select a pickup time"),
  paymentMethod: z.enum(["card", "cash"]),
  notes: z.string().optional(),
  // Allow empty string when the guest fields are hidden for signed-in users
  guestName: z.union([z.string().min(1, "Name is required"), z.literal("")]).optional(),
  guestEmail: z.union([z.string().email("Invalid email"), z.literal("")]).optional(),
});

type CheckoutValues = z.infer<typeof checkoutSchema>;

const Checkout = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const { items, total, clearCart } = useCart();
  const { user } = useAuth();
  const { isAdmin, isManager, isStaff } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [availablePoints, setAvailablePoints] = useState<number>(0);
  const [redeemPoints, setRedeemPoints] = useState<number>(0);

  const form = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      paymentMethod: "card",
      pickupTime: "",
      notes: "",
      guestName: "",
      guestEmail: "",
    },
  });

  const taxRate = 0.1;
  const subtotal = total * 100;
  const tax = Math.round(subtotal * taxRate);
  const totalWithTax = subtotal + tax;
  const maxRedeemByTotal = Math.floor(totalWithTax / 5); // 1 point = 5 cents
  const usablePoints = Math.max(0, Math.min(availablePoints, maxRedeemByTotal));
  const appliedPoints = user ? Math.max(0, Math.min(redeemPoints, usablePoints)) : 0;
  const loyaltyDiscountCents = appliedPoints * 5;
  const finalTotalCents = Math.max(0, totalWithTax - loyaltyDiscountCents);

  const toLocalInputValue = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = d.getFullYear();
    const mm = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    const hh = pad(d.getHours());
    const mi = pad(d.getMinutes());
    return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
  };

    // Load available points for logged-in customers
  useEffect(() => {
    (async () => {
      if (!user) { setAvailablePoints(0); return; }
      const { data } = await supabase.from('profiles').select('loyalty_points').eq('id', user.id).single();
      setAvailablePoints((data?.loyalty_points as number) || 0);
    })();
  }, [user?.id]);

    const onInvalid = (errors: any) => {
    try {
      const firstKey = Object.keys(errors)[0];
      const first = (firstKey ? (errors as any)[firstKey] : null);
      const msg = first?.message || 'Please complete required fields';
      toast.error(msg);
    } catch {
      toast.error('Please complete required fields');
    }
  };const onSubmit = async (values: CheckoutValues) => {
    if (isAdminOrManager || isStaff) {
      toast.error("Team members cannot place customer orders. Use Admin > Orders.");
      navigate("/admin/orders");
      return;
    }
    if (!user) {
      if (!values.guestName || !values.guestName.trim()) {
        toast.error("Please enter your name");
        return;
      }
      if (!values.guestEmail || !values.guestEmail.trim()) {
        toast.error("Please enter your email");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const orderItems = items.map((item) => ({
        product_id: item.productId,
        cart_item_id: item.cartItemId,
        name: item.name,
        quantity: item.quantity,
        price_cents: Math.round(item.price * 100),
        base_price_cents: Math.round(item.basePrice * 100),
        modifiers: item.modifiers?.map((modifier) => ({
          name: modifier.name,
          value: modifier.value,
          price_cents: Math.round(modifier.price * 100),
        })),
      }));

      // For guest checkout, ensure we're using anonymous access
      const orderData = {
        customer_id: user ? user.id : null,
        items: orderItems,
        subtotal_cents: subtotal,
        tax_cents: tax,
        total_cents: finalTotalCents,
        payment_method: values.paymentMethod,
        pickup_time: values.pickupTime,
        notes: values.notes,
        points_redeemed: appliedPoints,
        guest_name: user ? null : (values.guestName || null),
        guest_email: user ? null : (values.guestEmail || null),
        payment_status: "unpaid",
        status: "pending" as const,
      };

      let data, error;

      if (!user) {
        // Use RPC function for guest orders (bypasses RLS)
        const { data: orderData, error: rpcError } = await supabase.rpc('create_guest_order' as any, {
          p_items: orderItems,
          p_subtotal_cents: subtotal,
          p_tax_cents: tax,
          p_total_cents: finalTotalCents,
          p_payment_method: values.paymentMethod,
          p_pickup_time: values.pickupTime,
          p_guest_name: values.guestName || null,
          p_guest_email: values.guestEmail || null,
          p_notes: values.notes || null,
        });

        if (rpcError) {
          error = rpcError;
        } else if (orderData) {
          // Function returns the full order as JSONB
          data = orderData as any;
        }
      } else {
        // For logged-in users, use direct insert
        const result = await supabase
          .from("orders")
          .insert(orderData)
          .select()
          .single();
        data = result.data;
        error = result.error;
      }

      if (error) throw error;
      // For logged-in customers, redeem points now
      if (user && appliedPoints > 0) {
        const { error: rErr } = await supabase.rpc('redeem_points_for_order', { p_points: appliedPoints, p_order: data.id });
        if (rErr) toast.error(rErr.message);
      }

      // For guests, account linking can award points later

      clearCart();
      toast.success(`Order placed!`);
      // Pass order data through navigation state to avoid RLS issues
      if (values.paymentMethod === "card") {
        navigate(`/pay/${data.id}`, { state: { order: data } });
      } else {
        navigate(`/order-success/${data.id}`, { state: { order: data } });
      }
    } catch (error: any) {
      console.error("Order insert failed", error);
      const msg = (error?.message) || (error?.details) || (typeof error === "string" ? error : "Failed to place order");
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    navigate("/cart");
    return null;
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <PageHeader title="Checkout" crumbs={[{label:'Home', to:'/'},{label:'Checkout'}]} />

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Checkout Form */}
          <div className="lg:col-span-2">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-6">
                {user && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Loyalty Points</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="text-sm text-muted-foreground">Available: {availablePoints} pts (100 pts = €5)</div>
                      <div>
                        <label className="text-sm text-muted-foreground">Redeem points</label>
                        <Input type="number" min={0} value={redeemPoints}
                          onChange={(e) => {
                            const value = parseInt(e.target.value || '0', 10);
                            if (value > usablePoints) {
                              if (value > availablePoints) {
                                toast.error("You don't have enough points in your account");
                              } else {
                                toast.error(`You can only redeem up to ${usablePoints} points for this order (order total: ${formatMoney(totalWithTax)})`);
                              }
                              setRedeemPoints(usablePoints);
                            } else {
                              setRedeemPoints(Math.max(0, value));
                            }
                          }}
                          placeholder={`Up to ${usablePoints}`} />
                        <div className="text-xs text-muted-foreground mt-1">Discount: {formatMoney(loyaltyDiscountCents)}</div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="text-xs text-muted-foreground mr-1">Use:</span>
                        <Button type="button" variant="outline" size="sm" disabled={usablePoints < 10} onClick={() => { 
                          if (usablePoints < 10) { 
                            if (availablePoints < 10) {
                              toast.error("You don't have enough points in your account");
                            } else {
                              toast.error(`You can only redeem up to ${usablePoints} points for this order`);
                            }
                            return; 
                          } 
                          setRedeemPoints(10); 
                        }}>10</Button>
                        <Button type="button" variant="outline" size="sm" disabled={usablePoints < 50} onClick={() => { 
                          if (usablePoints < 50) { 
                            if (availablePoints < 50) {
                              toast.error("You don't have enough points in your account");
                            } else {
                              toast.error(`You can only redeem up to ${usablePoints} points for this order`);
                            }
                            return; 
                          } 
                          setRedeemPoints(50); 
                        }}>50</Button>
                        <Button type="button" variant="outline" size="sm" disabled={usablePoints < 100} onClick={() => { 
                          if (usablePoints < 100) { 
                            if (availablePoints < 100) {
                              toast.error("You don't have enough points in your account");
                            } else {
                              toast.error(`You can only redeem up to ${usablePoints} points for this order`);
                            }
                            return; 
                          } 
                          setRedeemPoints(100); 
                        }}>100</Button>
                        <Button type="button" variant="outline" size="sm" disabled={usablePoints < 200} onClick={() => { 
                          if (usablePoints < 200) { 
                            if (availablePoints < 200) {
                              toast.error("You don't have enough points in your account");
                            } else {
                              toast.error(`You can only redeem up to ${usablePoints} points for this order`);
                            }
                            return; 
                          } 
                          setRedeemPoints(200); 
                        }}>200</Button>
                        <Button type="button" variant="outline" size="sm" disabled={usablePoints === 0} onClick={() => setRedeemPoints(usablePoints)}>Max</Button>
                        <Button type="button" variant="ghost" size="sm" onClick={() => setRedeemPoints(0)}>Clear</Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {!user && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Guest Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">

                      <FormField
                        control={form.control}
                        name="guestName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Your full name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="guestEmail"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input type="email" placeholder="you@example.com" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <p className="text-xs text-muted-foreground">Provide your email so you can create an account later and link this order.</p>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="h-5 w-5" />
                      Pickup Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-muted-foreground flex items-center gap-1"><Clock className="h-4 w-4" /> Quick select:</span>
                      <Button type="button" variant="outline" size="sm" onClick={() => {
                        const now = new Date();
                        form.setValue('pickupTime', toLocalInputValue(now), { shouldValidate: true });
                      }}>Now</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => {
                        const in1h = new Date();
                        in1h.setHours(in1h.getHours() + 1);
                        form.setValue('pickupTime', toLocalInputValue(in1h), { shouldValidate: true });
                      }}>In 1 hour</Button>
                      <Button type="button" variant="ghost" size="sm" onClick={() => form.setValue('pickupTime', '', { shouldValidate: true })}>Clear</Button>
                    </div>
                    <FormField
                      control={form.control}
                      name="pickupTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-base">Pickup Time</FormLabel>
                          <FormControl>
                            <Input
                              type="datetime-local"
                              min={toLocalInputValue(new Date())}
                              {...field}
                            />
                          </FormControl>
                          <p className="text-xs text-muted-foreground">Choose a date and time, or use the quick options above.</p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Special Instructions (Optional)</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Any special requests or dietary requirements..."
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Payment Method</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <FormField
                      control={form.control}
                      name="paymentMethod"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="space-y-3"
                            >
                              <div className="flex items-center space-x-3 border rounded-lg p-4 cursor-pointer hover:bg-muted/50">
                                <RadioGroupItem value="card" id="card" />
                                <label htmlFor="card" className="flex items-center gap-2 cursor-pointer flex-1">
                                  <CreditCard className="h-5 w-5 text-primary" />
                                  <div>
                                    <p className="font-medium">Card Payment</p>
                                    <p className="text-sm text-muted-foreground">Pay now with credit/debit card</p>
                                  </div>
                                </label>
                              </div>

                              <div className="flex items-center space-x-3 border rounded-lg p-4 cursor-pointer hover:bg-muted/50">
                                <RadioGroupItem value="cash" id="cash" />
                                <label htmlFor="cash" className="flex items-center gap-2 cursor-pointer flex-1">
                                  <Banknote className="h-5 w-5 text-primary" />
                                  <div>
                                    <p className="font-medium">Cash on Pickup</p>
                                    <p className="text-sm text-muted-foreground">Pay when you collect your order</p>
                                  </div>
                                </label>
                              </div>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? "Placing Order..." : "Place Order"}
                </Button>
              </form>
            </Form>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {items.map((item) => (
                  <div key={item.cartItemId} className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {item.quantity}x {item.name}
                      </span>
                      <span className="font-medium">
                        {formatMoney(Math.round(item.price * item.quantity * 100))}
                      </span>
                    </div>
                    {item.modifiers && item.modifiers.length > 0 && (
                      <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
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
                  </div>
                ))}

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatMoney(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Tax (10%)</span>
                    <span>{formatMoney(tax)}</span>
                  </div>
                  {user && appliedPoints > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Loyalty discount ({appliedPoints} pts)</span>
                      <span>-{formatMoney(loyaltyDiscountCents)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between text-lg font-bold">
                    <span>Total</span>
                    <span className="text-primary">{formatMoney(finalTotalCents)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;


















