import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import NoAccess from "./NoAccess";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type RoleRow = Database["public"]["Tables"]["user_roles"]["Row"];
type AppRole = Database["public"]["Enums"]["app_role"];

export default function Customers() {
  const { user } = useAuth();
  const { isAdmin, isManager, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [rolesByUser, setRolesByUser] = useState<Record<string, AppRole[]>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | AppRole>("all");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) toast.error(error.message);
    else setProfiles(data || []);

    const { data: roles, error: rErr } = await supabase
      .from("user_roles")
      .select("user_id, role");
    if (rErr) toast.error(rErr.message);
    else {
      const by: Record<string, AppRole[]> = {};
      (roles || []).forEach((r: RoleRow) => {
        if (!by[r.user_id]) by[r.user_id] = [];
        by[r.user_id].push(r.role);
      });
      setRolesByUser(by);
    }
    setLoading(false);
  };

  useEffect(() => { if (isAdminOrManager) load(); }, [isAdminOrManager]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return profiles.filter((p) => {
      const role = (rolesByUser[p.id]?.[0]) || "customer";
      // Customers page shows only customers
      if (role !== "customer") return false;
      if (roleFilter !== "all" && role !== roleFilter) return false;
      if (!s) return true;
      return (
        (p.email && p.email.toLowerCase().includes(s)) ||
        (p.full_name && p.full_name.toLowerCase().includes(s))
      );
    });
  }, [profiles, rolesByUser, search, roleFilter]);

  if (rolesLoading) return null;
  if (!isAdminOrManager) return <NoAccess what="Customers" />;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold">Customers</h2>
        </div>
        <div className="flex items-center gap-2">
          <Input placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} className="w-[220px]" />
          <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as any)}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Role" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All customers</SelectItem>
              <SelectItem value="customer">Customer</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={load} disabled={loading}>Refresh</Button>
          <Button
            variant="secondary"
            onClick={() => {
              const rows = filtered.map(p => {
                const role = (rolesByUser[p.id]?.[0]) || 'customer';
                return {
                  id: p.id,
                  name: p.full_name || '',
                  email: p.email,
                  role,
                  loyalty_points: p.loyalty_points || 0,
                };
              });
              const header = ['id','name','email','role','loyalty_points'];
              const csv = [header.join(','), ...rows.map(r => header.map(k => JSON.stringify((r as any)[k] ?? '')).join(','))].join('\n');
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'customers.csv';
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Export CSV
          </Button>
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Joined</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Loyalty</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((p) => (
            <TableRow key={p.id}>
              <TableCell>{new Date(p.created_at).toLocaleDateString()}</TableCell>
              <TableCell>{p.full_name || "—"}</TableCell>
              <TableCell>{p.email}</TableCell>
              <TableCell>{(rolesByUser[p.id]?.[0]) || "customer"}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    (p as any).blocked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                  }`}>
                    {(p as any).blocked ? 'Blocked' : 'Active'}
                  </span>
                  <Button 
                    size="sm" 
                    variant={(p as any).blocked ? "default" : "destructive"}
                    onClick={async () => {
                      const action = (p as any).blocked ? 'unblock' : 'block';
                      const { error } = await supabase
                        .from("profiles")
                        .update({ blocked: !(p as any).blocked })
                        .eq("id", p.id);
                      if (error) return toast.error(error.message);
                      toast.success(`Account ${action}ed`);
                      load();
                    }}
                  >
                    {(p as any).blocked ? 'Unblock' : 'Block'}
                  </Button>
                </div>
              </TableCell>
              <TableCell className="space-x-2">
                <span className="font-medium mr-2">{p.loyalty_points}</span>
                <Button size="sm" variant="outline" onClick={async () => {
                  const { error } = await supabase.from("profiles").update({ loyalty_points: Math.max(0, (p.loyalty_points || 0) + 10) }).eq("id", p.id);
                  if (error) return toast.error(error.message);
                  toast.success("Added 10 points");
                  load();
                }}>+10</Button>
                <Button size="sm" variant="outline" onClick={async () => {
                  const { error } = await supabase.from("profiles").update({ loyalty_points: Math.max(0, (p.loyalty_points || 0) - 10) }).eq("id", p.id);
                  if (error) return toast.error(error.message);
                  toast.success("Removed 10 points");
                  load();
                }}>-10</Button>
                <Button size="sm" variant="secondary" onClick={async () => {
                  const { error } = await supabase.from("profiles").update({ loyalty_points: 0 }).eq("id", p.id);
                  if (error) return toast.error(error.message);
                  toast.success("Points reset");
                  load();
                }}>Reset</Button>
                <Button size="sm" variant="ghost" onClick={async () => {
                  const v = prompt("Set loyalty points to:", String(p.loyalty_points || 0));
                  if (v === null) return;
                  const n = parseInt(v, 10);
                  if (Number.isNaN(n) || n < 0) return toast.error("Invalid number");
                  const { error } = await supabase.from("profiles").update({ loyalty_points: n }).eq("id", p.id);
                  if (error) return toast.error(error.message);
                  toast.success("Points updated");
                  load();
                }}>Set…</Button>
              </TableCell>
              
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
