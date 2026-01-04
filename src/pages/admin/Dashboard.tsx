import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { formatMoney } from "@/lib/utils/format";
import { useAuth } from "@/hooks/useAuth";

export default function Dashboard() {
  const { user } = useAuth();
  const [todaysCount, setTodaysCount] = useState<number>(0);
  const [openCount, setOpenCount] = useState<number>(0);
  const [revenue, setRevenue] = useState<number>(0);
  const [customers, setCustomers] = useState<number>(0);

  useEffect(() => {
    (async () => {
      const start = new Date();
      start.setHours(0,0,0,0);
      const { count: todayCnt } = await supabase
        .from("orders")
        .select("id", { count: 'exact', head: true })
        .gte("created_at", start.toISOString());
      setTodaysCount(todayCnt || 0);

      const { count: openCnt } = await supabase
        .from("orders")
        .select("id", { count: 'exact', head: true })
        .in("status", ["pending", "confirmed", "preparing", "ready"]);
      setOpenCount(openCnt || 0);

      const { data: todayOrders } = await supabase
        .from("orders")
        .select("total_cents")
        .gte("created_at", start.toISOString())
        .eq("payment_status", "paid")
        .in("status", ["completed", "ready"]);
      const rev = (todayOrders || []).reduce((s, o) => s + (o.total_cents || 0), 0);
      setRevenue(rev);

      const { count: cust } = await supabase
        .from("profiles")
        .select("id", { count: 'exact', head: true });
      setCustomers(cust || 0);
    })();
  }, [user?.id]);

  return (
    <div className="grid gap-4 grid-cols-1 md:grid-cols-4">
      <Card className="p-4">
        <div className="text-sm text-muted-foreground">Today’s Orders</div>
        <div className="text-2xl font-semibold">{todaysCount}</div>
      </Card>
      <Card className="p-4">
        <div className="text-sm text-muted-foreground">Open Orders</div>
        <div className="text-2xl font-semibold">{openCount}</div>
      </Card>
      <Card className="p-4">
        <div className="text-sm text-muted-foreground">Today Revenue</div>
        <div className="text-2xl font-semibold">{formatMoney(revenue)}</div>
      </Card>
      <Card className="p-4">
        <div className="text-sm text-muted-foreground">Total Customers</div>
        <div className="text-2xl font-semibold">{customers}</div>
      </Card>
    </div>
  );
}
