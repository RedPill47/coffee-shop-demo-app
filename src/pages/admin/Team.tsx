import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import { Copy, Plus, Trash2 } from "lucide-react";
import NoAccess from "./NoAccess";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type RoleRow = Database["public"]["Tables"]["user_roles"]["Row"];
type AppRole = Database["public"]["Enums"]["app_role"];

type InviteCode = {
  id: string;
  code: string;
  role: string;
  created_by: string | null;
  created_at: string;
  expires_at: string;
  used: boolean;
  used_by: string | null;
  used_at: string | null;
  notes: string | null;
};

export default function Team() {
  const { user } = useAuth();
  const { isAdmin, isManager, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [rolesByUser, setRolesByUser] = useState<Record<string, AppRole[]>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | AppRole>("all");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [targetUser, setTargetUser] = useState<Profile | null>(null);
  const [targetRole, setTargetRole] = useState<AppRole | null>(null);
  const [changing, setChanging] = useState(false);
  
  // Invite codes state
  const [inviteCodes, setInviteCodes] = useState<InviteCode[]>([]);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [generateDialogOpen, setGenerateDialogOpen] = useState(false);
  const [newInviteRole, setNewInviteRole] = useState<"staff" | "manager" | "admin">("staff");
  const [newInvitePrefix, setNewInvitePrefix] = useState("INVITE");
  const [newInviteDays, setNewInviteDays] = useState("30");
  const [newInviteNotes, setNewInviteNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [deleteInviteId, setDeleteInviteId] = useState<string | null>(null);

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

  const loadInviteCodes = async () => {
    setInviteLoading(true);
    const { data, error } = await supabase
      .from("staff_invite_codes")
      .select("*")
      .order("created_at", { ascending: false });
    
    if (error) {
      toast.error(error.message);
    } else {
      setInviteCodes(data || []);
    }
    setInviteLoading(false);
  };

  useEffect(() => { 
    if (isAdminOrManager) {
      load();
      loadInviteCodes();
    }
  }, [isAdminOrManager]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return profiles.filter((p) => {
      const role = (rolesByUser[p.id]?.[0]) || "customer";
      if (!(role === "admin" || role === "staff" || role === "manager")) return false;
      if (roleFilter !== "all" && role !== roleFilter) return false;
      if (!s) return true;
      return (
        (p.email && p.email.toLowerCase().includes(s)) ||
        (p.full_name && p.full_name.toLowerCase().includes(s))
      );
    });
  }, [profiles, rolesByUser, search, roleFilter]);

  const generateInviteCode = async () => {
    if (!newInviteRole || !newInviteDays) {
      toast.error("Please fill in all required fields");
      return;
    }

    setGenerating(true);
    try {
      const { data, error } = await supabase.rpc("generate_invite_code", {
        role_input: newInviteRole,
        prefix: newInvitePrefix || "INVITE",
        expires_in_days: parseInt(newInviteDays) || 30,
        notes_input: newInviteNotes || null,
      });

      if (error) throw error;

      toast.success(`Invite code generated: ${data}`);
      setGenerateDialogOpen(false);
      setNewInviteRole("staff");
      setNewInvitePrefix("INVITE");
      setNewInviteDays("30");
      setNewInviteNotes("");
      loadInviteCodes();
    } catch (err: any) {
      toast.error(err.message || "Failed to generate invite code");
    } finally {
      setGenerating(false);
    }
  };

  const copyInviteCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success("Invite code copied to clipboard");
  };

  const deleteInviteCode = async (id: string) => {
    const { error } = await supabase
      .from("staff_invite_codes")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Invite code deleted");
      loadInviteCodes();
      setDeleteInviteId(null);
    }
  };

  if (rolesLoading) return null;
  if (!isAdminOrManager) return <NoAccess what="Team" />;

  return (
    <div className="space-y-4">
      <Tabs defaultValue="team" className="w-full">
        <TabsList>
          <TabsTrigger value="team">Team Members</TabsTrigger>
          <TabsTrigger value="invites">Invite Codes</TabsTrigger>
        </TabsList>

        <TabsContent value="team">
          <Card className="p-4">
      <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
        <h2 className="text-lg font-semibold">Team</h2>
        <div className="flex items-center gap-2">
          <Input placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} className="w-[220px]" />
          <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as any)}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Role" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All team</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="manager">Manager</SelectItem>
              <SelectItem value="staff">Staff</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={load} disabled={loading}>Refresh</Button>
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
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.map((p) => (
            <TableRow key={p.id}>
              <TableCell>{new Date(p.created_at).toLocaleDateString()}</TableCell>
              <TableCell>
                {p.full_name || "—"}
                {p.id === user?.id && (
                  <span className="ml-2 text-xs text-muted-foreground">(You)</span>
                )}
              </TableCell>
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
                    disabled={p.id === user?.id} // Prevent blocking yourself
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
                {((rolesByUser[p.id]?.[0]) === 'staff') && (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={true}
                    >
                      Make Staff
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => { setTargetUser(p); setTargetRole('admin'); setConfirmOpen(true); }}
                    >
                      Make Admin
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => { setTargetUser(p); setTargetRole('customer'); setConfirmOpen(true); }}
                    >
                      Make Customer
                    </Button>
                  </>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change team member role?</AlertDialogTitle>
            <AlertDialogDescription>
              {targetUser ? `${targetUser.full_name || targetUser.email} will become ${targetRole}.` : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={changing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={changing}
              onClick={async () => {
                if (!targetUser || !targetRole) return;
                setChanging(true);
                const { error } = await supabase
                  .from('user_roles')
                  .upsert({ user_id: targetUser.id, role: targetRole }, { onConflict: 'user_id' })
                  .select();
                setChanging(false);
                if (error) {
                  toast.error(error.message);
                } else {
                  toast.success(`Set role: ${targetRole}`);
                  setConfirmOpen(false);
                  setTargetUser(null);
                  setTargetRole(null);
                  load();
                }
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
          </Card>
        </TabsContent>

        <TabsContent value="invites">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Invite Codes</h2>
              <Dialog open={generateDialogOpen} onOpenChange={setGenerateDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Generate New Code
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Generate Invite Code</DialogTitle>
                    <DialogDescription>
                      Create a new invite code for staff, manager, or admin registration.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="role">Role *</Label>
                      <Select value={newInviteRole} onValueChange={(v) => setNewInviteRole(v as any)}>
                        <SelectTrigger id="role">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="staff">Staff</SelectItem>
                          <SelectItem value="manager">Manager</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="prefix">Code Prefix</Label>
                      <Input
                        id="prefix"
                        value={newInvitePrefix}
                        onChange={(e) => setNewInvitePrefix(e.target.value)}
                        placeholder="INVITE"
                      />
                      <p className="text-xs text-muted-foreground">
                        Optional prefix for the invite code (e.g., "CAFE", "INVITE")
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="days">Expires In (Days) *</Label>
                      <Input
                        id="days"
                        type="number"
                        value={newInviteDays}
                        onChange={(e) => setNewInviteDays(e.target.value)}
                        placeholder="30"
                        min="1"
                        max="365"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes (Optional)</Label>
                      <Textarea
                        id="notes"
                        value={newInviteNotes}
                        onChange={(e) => setNewInviteNotes(e.target.value)}
                        placeholder="e.g., For new morning shift manager"
                        rows={3}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setGenerateDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={generateInviteCode} disabled={generating}>
                      {generating ? "Generating..." : "Generate Code"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {inviteLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading invite codes...</div>
            ) : inviteCodes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No invite codes found. Generate one to get started.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Used By</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inviteCodes.map((invite) => (
                    <TableRow key={invite.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <code className="text-sm font-mono bg-muted px-2 py-1 rounded">
                            {invite.code}
                          </code>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => copyInviteCode(invite.code)}
                            className="h-6 w-6 p-0"
                          >
                            <Copy className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={invite.role === "admin" ? "default" : invite.role === "manager" ? "secondary" : "outline"}>
                          {invite.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(invite.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <span className={new Date(invite.expires_at) < new Date() ? "text-destructive" : ""}>
                          {new Date(invite.expires_at).toLocaleDateString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        {invite.used ? (
                          <Badge variant="secondary" className="bg-green-100 text-green-800">
                            Used
                          </Badge>
                        ) : new Date(invite.expires_at) < new Date() ? (
                          <Badge variant="destructive">Expired</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-blue-100 text-blue-800">
                            Active
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {invite.used_by ? (
                          <span className="text-sm text-muted-foreground">
                            {invite.used_at ? new Date(invite.used_at).toLocaleDateString() : "—"}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {invite.notes || "—"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteInviteId(invite.id)}
                          disabled={invite.used}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      <AlertDialog open={deleteInviteId !== null} onOpenChange={(open) => !open && setDeleteInviteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Invite Code?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The invite code will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteInviteId && deleteInviteCode(deleteInviteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
