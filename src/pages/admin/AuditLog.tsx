import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import NoAccess from "./NoAccess";
import { Shield, Search, Eye, Calendar } from "lucide-react";
import { formatMoney } from "@/lib/utils/format";

interface AuditLogEntry {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  actor_id: string;
  actor_email: string;
  changes: any;
  metadata: any;
  created_at: string;
}

export default function AuditLog() {
  const { user } = useAuth();
  const { isAdmin, isManager, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [entityTypeFilter, setEntityTypeFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  useEffect(() => {
    if (isAdmin) {
      loadAuditLogs();
    }
  }, [isAdmin]);

  const loadAuditLogs = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('audit_log' as any)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      const { data, error } = await query;

      if (error) throw error;
      setLogs(data || []);
    } catch (error: any) {
      toast.error(error?.message || "Failed to load audit logs");
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = !searchQuery || 
      log.actor_email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.entity_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesEntityType = entityTypeFilter === "all" || log.entity_type === entityTypeFilter;
    const matchesAction = actionFilter === "all" || log.action === actionFilter;
    
    return matchesSearch && matchesEntityType && matchesAction;
  });

  const getActionBadge = (action: string) => {
    const colors: Record<string, string> = {
      'full_refund': 'bg-red-500',
      'partial_refund': 'bg-orange-500',
      'comp_applied': 'bg-blue-500',
      'created': 'bg-green-500',
      'updated': 'bg-yellow-500',
      'deleted': 'bg-red-600',
    };

    const color = colors[action] || 'bg-gray-500';
    return <Badge className={color}>{action.replace(/_/g, ' ')}</Badge>;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(date);
  };

  if (rolesLoading) {
    return <Card className="p-4"><p>Loading...</p></Card>;
  }

  if (!isAdminOrManager) {
    return <NoAccess />;
  }

  const entityTypes = [...new Set(logs.map(l => l.entity_type))];
  const actions = [...new Set(logs.map(l => l.action))];

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="h-6 w-6" />
            Audit Log
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Track all financial adjustments and sensitive operations
          </p>
        </div>
        <Button onClick={loadAuditLogs} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </Button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by email, ID, or action..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <Select value={entityTypeFilter} onValueChange={setEntityTypeFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Filter by entity type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Entity Types</SelectItem>
            {entityTypes.map(type => (
              <SelectItem key={type} value={type}>{type}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={actionFilter} onValueChange={setActionFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Filter by action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            {actions.map(action => (
              <SelectItem key={action} value={action}>{action.replace(/_/g, ' ')}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card className="p-4 bg-muted">
          <div className="text-2xl font-bold">{logs.length}</div>
          <div className="text-sm text-muted-foreground">Total Entries</div>
        </Card>
        <Card className="p-4 bg-red-50">
          <div className="text-2xl font-bold text-red-600">
            {logs.filter(l => l.action.includes('refund')).length}
          </div>
          <div className="text-sm text-muted-foreground">Refunds</div>
        </Card>
        <Card className="p-4 bg-blue-50">
          <div className="text-2xl font-bold text-blue-600">
            {logs.filter(l => l.action === 'comp_applied').length}
          </div>
          <div className="text-sm text-muted-foreground">Comps</div>
        </Card>
        <Card className="p-4 bg-green-50">
          <div className="text-2xl font-bold text-green-600">
            {[...new Set(logs.map(l => l.actor_id))].length}
          </div>
          <div className="text-sm text-muted-foreground">Unique Actors</div>
        </Card>
      </div>

      {/* Audit Log Table */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Timestamp</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Entity Type</TableHead>
              <TableHead>Entity ID</TableHead>
              <TableHead>Actor</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredLogs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No audit log entries found
                </TableCell>
              </TableRow>
            ) : (
              filteredLogs.map(log => (
                <TableRow key={log.id} className="hover:bg-muted/50">
                  <TableCell className="text-sm font-mono whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3 w-3 text-muted-foreground" />
                      {formatDate(log.created_at)}
                    </div>
                  </TableCell>
                  <TableCell>{getActionBadge(log.action)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{log.entity_type}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {log.entity_id.substring(0, 8)}...
                  </TableCell>
                  <TableCell className="text-sm">{log.actor_email}</TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedLog(log)}
                      className="gap-2"
                    >
                      <Eye className="h-3 w-3" />
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Detail Dialog */}
      {selectedLog && (
        <Dialog open={!!selectedLog} onOpenChange={() => setSelectedLog(null)}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Audit Log Details
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Timestamp</p>
                  <p className="font-mono">{formatDate(selectedLog.created_at)}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Action</p>
                  <div className="mt-1">{getActionBadge(selectedLog.action)}</div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Entity Type</p>
                  <p>{selectedLog.entity_type}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Entity ID</p>
                  <p className="font-mono text-xs break-all">{selectedLog.entity_id}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Actor</p>
                  <p>{selectedLog.actor_email}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Actor ID</p>
                  <p className="font-mono text-xs break-all">{selectedLog.actor_id}</p>
                </div>
              </div>

              {/* Changes */}
              {selectedLog.changes && (
                <div>
                  <p className="text-sm font-semibold text-muted-foreground mb-2">Changes</p>
                  <div className="bg-muted p-4 rounded-lg space-y-2">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Before:</p>
                      <pre className="text-xs bg-background p-2 rounded overflow-x-auto">
                        {JSON.stringify(selectedLog.changes.before, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">After:</p>
                      <pre className="text-xs bg-background p-2 rounded overflow-x-auto">
                        {JSON.stringify(selectedLog.changes.after, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              )}

              {/* Metadata */}
              {selectedLog.metadata && (
                <div>
                  <p className="text-sm font-semibold text-muted-foreground mb-2">Additional Context</p>
                  <div className="bg-muted p-4 rounded-lg">
                    {selectedLog.metadata.refund_id && (
                      <div className="mb-2">
                        <span className="text-sm font-semibold">Refund ID:</span>
                        <span className="ml-2 font-mono text-xs">{selectedLog.metadata.refund_id}</span>
                      </div>
                    )}
                    {selectedLog.metadata.refund_type && (
                      <div className="mb-2">
                        <span className="text-sm font-semibold">Refund Type:</span>
                        <Badge className="ml-2">{selectedLog.metadata.refund_type}</Badge>
                      </div>
                    )}
                    {selectedLog.metadata.amount_cents !== undefined && (
                      <div className="mb-2">
                        <span className="text-sm font-semibold">Amount:</span>
                        <span className="ml-2 font-semibold text-lg">
                          {formatMoney(selectedLog.metadata.amount_cents)}
                        </span>
                      </div>
                    )}
                    {selectedLog.metadata.reason && (
                      <div className="mb-2">
                        <span className="text-sm font-semibold">Reason:</span>
                        <span className="ml-2">{selectedLog.metadata.reason}</span>
                      </div>
                    )}
                    {selectedLog.metadata.notes && (
                      <div className="mb-2">
                        <span className="text-sm font-semibold">Notes:</span>
                        <p className="ml-2 text-sm text-muted-foreground">{selectedLog.metadata.notes}</p>
                      </div>
                    )}
                    {selectedLog.metadata.points_refunded !== undefined && selectedLog.metadata.points_refunded > 0 && (
                      <div className="mb-2">
                        <span className="text-sm font-semibold">Points Refunded:</span>
                        <span className="ml-2 text-blue-600 font-semibold">
                          {selectedLog.metadata.points_refunded} pts
                        </span>
                      </div>
                    )}
                    <details className="mt-4">
                      <summary className="text-xs text-muted-foreground cursor-pointer">
                        View Raw Metadata
                      </summary>
                      <pre className="text-xs bg-background p-2 rounded overflow-x-auto mt-2">
                        {JSON.stringify(selectedLog.metadata, null, 2)}
                      </pre>
                    </details>
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  );
}

