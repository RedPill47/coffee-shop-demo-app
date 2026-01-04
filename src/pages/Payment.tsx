import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { toast } from "sonner";
import { formatMoney } from "@/lib/utils/format";

function luhnValid(num: string): boolean {
  const s = num.replace(/\s+/g, "");
  if (!/^\d{12,19}$/.test(s)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = s.length - 1; i >= 0; i--) {
    let d = parseInt(s[i], 10);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export default function Payment() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { isAdmin, isManager, isStaff } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [loading, setLoading] = useState(!location.state?.order);
  const [order, setOrder] = useState<any | null>(location.state?.order || null);
  const [linking, setLinking] = useState(false);
  const [linkPassword, setLinkPassword] = useState("");
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // If order wasn't passed via state, try to fetch it (for logged-in users)
    if (!order && id && user) {
      (async () => {
        setLoading(true);
        const { data, error } = await supabase.from('orders').select('*').eq('id', id).single();
        if (error) {
          toast.error(error.message);
          setLoading(false);
          return;
        }
        setOrder(data);
        setLoading(false);
      })();
    } else if (order) {
      setLoading(false);
    }
  }, [id, user, order]);

  const totalLabel = useMemo(() => order ? formatMoney(order.total_cents) : '—', [order]);

  const submitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;

    // Basic validation only; replace with Stripe/Klarna SDK later
    if (!name.trim()) return toast.error('Cardholder name required');
    if (!luhnValid(number)) return toast.error('Invalid card number');
    if (!/^\d{2}\/(\d{2}|\d{4})$/.test(expiry)) return toast.error('Expiry must be MM/YY');
    if (!/^\d{3,4}$/.test(cvc)) return toast.error('Invalid CVC');

    setSubmitting(true);
    try {
      // Mark as paid (card). For customers, an RLS policy enables marking own card orders as paid.
      const { error } = await supabase
        .from('orders')
        .update({ payment_method: 'card', payment_status: 'paid' })
        .eq('id', order.id);
      if (error) throw error;
      toast.success('Payment recorded');
      navigate(isAdminOrManager || isStaff ? '/admin/orders' : '/account');
    } catch (err: any) {
      toast.error(err?.message || 'Payment failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return null;
  if (!order) return <div className="container mx-auto px-4 py-10">Order not found.</div>;

  const items: any[] = Array.isArray(order.items) ? order.items : [];

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Card Payment</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={submitPayment}>
              <div>
                <label className="text-sm text-muted-foreground">Cardholder Name</label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" />
              </div>
              <div>
                <label className="text-sm text-muted-foreground">Card Number</label>
                <Input value={number} onChange={(e) => setNumber(e.target.value)} placeholder="4242 4242 4242 4242" />
              </div>
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-sm text-muted-foreground">Expiry (MM/YY)</label>
                  <Input value={expiry} onChange={(e) => setExpiry(e.target.value)} placeholder="12/26" />
                </div>
                <div className="w-28">
                  <label className="text-sm text-muted-foreground">CVC</label>
                  <Input value={cvc} onChange={(e) => setCvc(e.target.value)} placeholder="123" />
                </div>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">Amount</div>
                <div className="text-lg font-semibold">{totalLabel}</div>
              </div>
              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? 'Processing…' : 'Pay Now'}
              </Button>
              <p className="text-xs text-muted-foreground">This is a placeholder form. Integrate Stripe, Klarna, or another provider here later.</p>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Order Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((it: any, idx: number) => (
                  <TableRow key={idx}>
                    <TableCell>
                      <div className="font-medium">{it.name}</div>
                      {it.modifiers && it.modifiers.length > 0 && (
                        <ul className="list-disc pl-5 text-xs text-muted-foreground">
                          {it.modifiers.map((m: any, i: number) => (
                            <li key={i}>{m.name}: {m.value}</li>
                          ))}
                        </ul>
                      )}
                    </TableCell>
                    <TableCell>{it.quantity}</TableCell>
                    <TableCell>{formatMoney((it.price_cents || 0) * it.quantity)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Separator className="my-3" />
            <div className="text-right space-y-1 text-sm">
              <div>Subtotal: {formatMoney(order.subtotal_cents)}</div>
              <div>Tax: {formatMoney(order.tax_cents)}</div>
              <div className="font-semibold">Total: {formatMoney(order.total_cents)}</div>
            </div>

            {!user && order?.guest_email && (
              <>
                <Separator className="my-4" />
                <div className="space-y-2">
                  <p className="text-sm">Create an account to save this and future orders.</p>
                  <div>
                    <label className="text-xs text-muted-foreground">Email</label>
                    <Input value={order.guest_email} disabled />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Password</label>
                    <Input type="password" value={linkPassword} onChange={(e)=>setLinkPassword(e.target.value)} placeholder="Choose a password" />
                  </div>
                  <Button disabled={linking || !linkPassword} onClick={async () => {
                    try {
                      setLinking(true);
                      const email = String(order.guest_email);
                      const fullName = order.guest_name || email.split('@')[0];
                      const { error: signErr } = await supabase.auth.signUp({
                        email,
                        password: linkPassword,
                        options: { data: { full_name: fullName } }
                      });
                      if (signErr) { toast.error(signErr.message); setLinking(false); return; }
                      // Link historical guest orders to the new account
                      await supabase.rpc('link_guest_orders', { p_email: email });
                      toast.success('Account created and orders linked');
                      navigate('/account');
                    } catch (e: any) {
                      toast.error(e?.message || 'Failed to create account');
                    } finally {
                      setLinking(false);
                    }
                  }}>Create Account & Link Orders</Button>
                  <p className="text-xs text-muted-foreground">You can also continue as a guest without creating an account.</p>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
