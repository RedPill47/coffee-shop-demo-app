import { useAuth } from "@/hooks/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PageHeader from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Award, Gift, TrendingUp } from "lucide-react";
import { formatDate } from "@/lib/utils/format";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const Loyalty = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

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

  const { data: ledger } = useQuery({
    queryKey: ["loyalty-ledger", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("loyalty_ledger")
        .select("*")
        .eq("customer_id", user.id)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  // Realtime refresh when ledger or profile updates
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`loyalty-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'loyalty_ledger', filter: `customer_id=eq.${user.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ["loyalty-ledger", user.id] });
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, queryClient]);

  if (!user) {
    return (
      <div className="min-h-screen bg-background py-16">
        <div className="container mx-auto px-4 text-center">
          <Award className="h-24 w-24 mx-auto text-muted-foreground mb-6" />
          <h1 className="text-3xl font-bold mb-4">Join Our Loyalty Program</h1>
          <p className="text-muted-foreground mb-8">
            Sign in to start earning points with every purchase
          </p>
          <Link to="/auth">
            <Button size="lg">Sign In</Button>
          </Link>
        </div>
      </div>
    );
  }

  const pointsValue = profile?.loyalty_points || 0;
  const nextReward = 100 - (pointsValue % 100);

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        <PageHeader title="Loyalty Rewards" crumbs={[{label:'Home', to:'/'},{label:'Loyalty'}]} />

        {/* Points Overview */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="md:col-span-2 bg-gradient-to-br from-primary to-primary/80 text-white border-none">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-4">
                <Award className="h-8 w-8" />
                <div>
                  <p className="text-sm opacity-90">Your Points</p>
                  <h2 className="text-4xl font-bold">{pointsValue}</h2>
                </div>
              </div>
              <div className="mt-6 pt-4 border-t border-white/20">
                <p className="text-sm opacity-90 mb-2">Next Reward</p>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-2 bg-white/20 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-white rounded-full transition-all"
                      style={{ width: `${((pointsValue % 100) / 100) * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium">{nextReward} pts</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-2">
                <Gift className="h-6 w-6 text-primary" />
                <h3 className="font-semibold">How it Works</h3>
              </div>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li>• Earn 10 points per €1 spent</li>
                <li>• 100 points = €5 off</li>
                <li>• Points never expire</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Points History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Points History
            </CardTitle>
          </CardHeader>
          <CardContent>
            {ledger && ledger.length > 0 ? (
              <div className="space-y-4">
                {ledger.map((entry) => (
                  <div key={entry.id} className="flex items-center justify-between py-3 border-b last:border-0">
                    <div>
                      <p className="font-medium">{entry.reason}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDate(entry.created_at)}
                      </p>
                    </div>
                    <Badge variant={entry.points_delta > 0 ? "default" : "secondary"}>
                      {entry.points_delta > 0 ? "+" : ""}{entry.points_delta} pts
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No points history yet. Make your first order to start earning!
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Loyalty;
import { useEffect } from "react";
