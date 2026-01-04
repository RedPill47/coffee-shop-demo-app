import { useEffect, useState } from "react";
import { useParams, useNavigate, Link, useLocation } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { downloadReceipt, printReceipt } from "@/lib/utils/receipt";
import { calculateOrderETA, formatETA } from "@/lib/utils/eta";
import { Download, Printer, Clock, X } from "lucide-react";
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

export default function OrderSuccess() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [order, setOrder] = useState<any | null>(location.state?.order || null);
  const [password, setPassword] = useState("");
  const [linking, setLinking] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  useEffect(() => {
    // If order wasn't passed via state, try to fetch it (for logged-in users)
    if (!order && id && user) {
      (async () => {
        const { data, error } = await supabase.from('orders').select('*').eq('id', id).single();
        if (error) { toast.error(error.message); return; }
        setOrder(data);
      })();
    }
  }, [id, user, order]);

  if (!order) return null;

  const etaInfo = calculateOrderETA(order);

  return (
    <div className="container mx-auto px-4 py-10 max-w-xl">
      <Card>
        <CardHeader>
          <CardTitle>✓ Order Placed Successfully!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm">Your order was placed successfully. Order ID: <span className="font-mono">{order.id}</span></p>
          
          {/* ETA Display */}
          {etaInfo.status !== 'completed' && etaInfo.status !== 'cancelled' && (
            <div className={`p-3 rounded-lg flex items-center gap-3 ${
              etaInfo.status === 'ready' 
                ? 'bg-green-50 border border-green-200' 
                : etaInfo.status === 'preparing'
                ? 'bg-blue-50 border border-blue-200'
                : 'bg-yellow-50 border border-yellow-200'
            }`}>
              <Clock className={`h-6 w-6 ${
                etaInfo.status === 'ready' ? 'text-green-600' : 
                etaInfo.status === 'preparing' ? 'text-blue-600' : 'text-yellow-600'
              }`} />
              <div className="flex-1">
                <p className={`font-semibold ${
                  etaInfo.status === 'ready' ? 'text-green-800' : 
                  etaInfo.status === 'preparing' ? 'text-blue-800' : 'text-yellow-800'
                }`}>
                  {etaInfo.message}
                </p>
                {etaInfo.eta && etaInfo.status !== 'ready' && (
                  <p className={`text-sm ${
                    etaInfo.status === 'preparing' ? 'text-blue-700' : 'text-yellow-700'
                  }`}>
                    Estimated ready time: {formatETA(etaInfo.eta)}
                  </p>
                )}
              </div>
            </div>
          )}
          
          {/* Receipt Download Options */}
          <div className="flex gap-2 items-center w-full">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                downloadReceipt(order, user ? {
                  name: profile?.full_name,
                  email: profile?.email,
                  id: user.id
                } : {
                  name: order.guest_name,
                  email: order.guest_email
                });
                toast.success('Receipt downloaded');
              }}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Download Receipt
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => {
                printReceipt(order, user ? {
                  name: profile?.full_name,
                  email: profile?.email,
                  id: user.id
                } : {
                  name: order.guest_name,
                  email: order.guest_email
                });
              }}
              className="gap-2"
            >
              <Printer className="h-4 w-4" />
              Print
            </Button>
            {order.status === 'pending' && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2 ml-auto">
                    <X className="h-4 w-4" />
                    Cancel Order
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. Your order will be moved to cancelled status.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep Order</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={async () => {
                        const { error } = await supabase
                          .from('orders')
                          .update({ status: 'cancelled' })
                          .eq('id', order.id);
                        if (error) {
                          toast.error(error.message);
                          return;
                        }
                        toast.success('Order cancelled');
                        setOrder({ ...order, status: 'cancelled' });
                      }}
                    >
                      Cancel Order
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
          
          <Separator />
          {!user && order.guest_email ? (
            <div className="space-y-2">
              <p className="text-sm">Create an account to save this and future orders.</p>
              <div>
                <label className="text-xs text-muted-foreground">Email</label>
                <Input value={order.guest_email} disabled />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Password</label>
                <Input type="password" value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Choose a password" />
              </div>
              <Button disabled={linking || !password} onClick={async () => {
                try {
                  setLinking(true);
                  const email = String(order.guest_email);
                  const fullName = order.guest_name || email.split('@')[0];
                  const { error: signErr } = await supabase.auth.signUp({
                    email,
                    password,
                    options: { data: { full_name: fullName } }
                  });
                  if (signErr) { toast.error(signErr.message); setLinking(false); return; }
                  await (supabase as any).rpc('link_guest_orders', { p_email: email });
                  toast.success('Account created and orders linked');
                  navigate('/account');
                } catch (e: any) {
                  toast.error(e?.message || 'Failed to create account');
                } finally {
                  setLinking(false);
                }
              }}>Create Account & Link Orders</Button>
              <p className="text-xs text-muted-foreground">Or <Link to="/" className="underline">continue browsing</Link>.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex gap-2">
                <Button onClick={()=>navigate('/account')}>View Order Details</Button>
                <Button variant="outline" onClick={()=>navigate('/menu')}>Browse Menu</Button>
              </div>
              <p className="text-xs text-muted-foreground text-center">
                You can track your order status in your account
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

