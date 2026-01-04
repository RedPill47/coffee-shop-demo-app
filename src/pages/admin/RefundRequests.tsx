import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import NoAccess from "./NoAccess";
import { MessageSquare, Check, X, Eye, AlertCircle, DollarSign } from "lucide-react";
import { formatMoney } from "@/lib/utils/format";
import { RefundDialog } from "@/components/admin/RefundDialog";

interface RefundRequest {
  id: string;
  order_id: string;
  customer_id: string;
  request_type: string;
  description: string;
  requested_amount_cents: number | null;
  status: 'pending' | 'approved' | 'rejected' | 'processed';
  admin_notes: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

interface Order {
  id: string;
  total_cents: number;
  refund_amount_cents?: number;
  refunded?: boolean;
  customer_id?: string | null;
  points_redeemed?: number;
  items: any;
  created_at: string;
  payment_status: string;
}

export default function RefundRequests() {
  const { user } = useAuth();
  const { isAdmin, isManager, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [requests, setRequests] = useState<RefundRequest[]>([]);
  const [orders, setOrders] = useState<Record<string, Order>>({});
  const [customers, setCustomers] = useState<Record<string, { name: string; email: string }>>({});
  const [loading, setLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<RefundRequest | null>(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [processingRefund, setProcessingRefund] = useState<Order | null>(null);

  useEffect(() => {
    if (isAdmin) {
      loadRefundRequests();
    }
  }, [isAdmin]);

  const loadRefundRequests = async () => {
    setLoading(true);
    try {
      // Load refund requests
      const { data: requestsData, error: requestsError } = await supabase
        .from('refund_requests' as any)
        .select('*')
        .order('created_at', { ascending: false });

      if (requestsError) throw requestsError;
      setRequests(requestsData || []);

      // Load associated orders
      const orderIds = [...new Set((requestsData || []).map((r: any) => r.order_id))];
      if (orderIds.length > 0) {
        const { data: ordersData, error: ordersError } = await supabase
          .from('orders')
          .select('*')
          .in('id', orderIds);

        if (ordersError) throw ordersError;
        
        const ordersMap: Record<string, Order> = {};
        (ordersData || []).forEach((order: any) => {
          ordersMap[order.id] = order;
        });
        setOrders(ordersMap);
      }

      // Load customer profiles
      const customerIds = [...new Set((requestsData || []).map((r: any) => r.customer_id))];
      if (customerIds.length > 0) {
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', customerIds);

        if (profilesError) throw profilesError;
        
        const customersMap: Record<string, { name: string; email: string }> = {};
        (profilesData || []).forEach((profile: any) => {
          customersMap[profile.id] = {
            name: profile.full_name || profile.email,
            email: profile.email,
          };
        });
        setCustomers(customersMap);
      }

    } catch (error: any) {
      toast.error(error?.message || "Failed to load refund requests");
    } finally {
      setLoading(false);
    }
  };

  const updateRequestStatus = async (requestId: string, status: 'approved' | 'rejected', notes: string) => {
    const { error } = await supabase
      .from('refund_requests' as any)
      .update({
        status,
        admin_notes: notes.trim() || null,
        reviewed_by: user?.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', requestId);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Request ${status}`);
    setSelectedRequest(null);
    setAdminNotes("");
    await loadRefundRequests();
  };

  const markAsProcessed = async (requestId: string) => {
    const { error } = await supabase
      .from('refund_requests' as any)
      .update({ status: 'processed' })
      .eq('id', requestId);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Request marked as processed");
    await loadRefundRequests();
  };

  const handleRefundProcessed = async () => {
    if (selectedRequest) {
      await markAsProcessed(selectedRequest.id);
    }
    setProcessingRefund(null);
    setSelectedRequest(null);
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-500',
      approved: 'bg-blue-500',
      processed: 'bg-green-500',
      rejected: 'bg-red-500',
    };
    return <Badge className={colors[status]}>{status}</Badge>;
  };

  const getRequestTypeBadge = (type: string) => {
    return <Badge variant="outline">{type.replace(/_/g, ' ')}</Badge>;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (rolesLoading) {
    return <Card className="p-4"><p>Loading...</p></Card>;
  }

  if (!isAdminOrManager) {
    return <NoAccess />;
  }

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const approvedRequests = requests.filter(r => r.status === 'approved');
  const processedRequests = requests.filter(r => r.status === 'processed');
  const rejectedRequests = requests.filter(r => r.status === 'rejected');

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <MessageSquare className="h-6 w-6" />
            Refund Requests
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Review and process customer refund requests
          </p>
        </div>
        <Button onClick={loadRefundRequests} disabled={loading}>
          {loading ? "Loading..." : "Refresh"}
        </Button>
      </div>

      {/* Summary Stats */}
      {pendingRequests.length > 0 && (
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Pending Requests</AlertTitle>
          <AlertDescription>
            {pendingRequests.length} refund request(s) awaiting your review
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="pending" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pending" className="gap-2">
            Pending
            {pendingRequests.length > 0 && (
              <Badge variant="secondary">{pendingRequests.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="approved" className="gap-2">
            Approved
            {approvedRequests.length > 0 && (
              <Badge variant="secondary">{approvedRequests.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="processed">Processed</TabsTrigger>
          <TabsTrigger value="rejected">Rejected</TabsTrigger>
        </TabsList>

        {/* Pending Tab */}
        <TabsContent value="pending">
          {pendingRequests.length === 0 ? (
            <Alert>
              <AlertDescription>No pending refund requests</AlertDescription>
            </Alert>
          ) : (
            <RequestsTable 
              requests={pendingRequests}
              orders={orders}
              customers={customers}
              onViewDetails={setSelectedRequest}
              showActions={true}
            />
          )}
        </TabsContent>

        {/* Approved Tab */}
        <TabsContent value="approved">
          {approvedRequests.length === 0 ? (
            <Alert>
              <AlertDescription>No approved refund requests awaiting processing</AlertDescription>
            </Alert>
          ) : (
            <RequestsTable 
              requests={approvedRequests}
              orders={orders}
              customers={customers}
              onViewDetails={setSelectedRequest}
              showActions={true}
              onProcessRefund={(request) => {
                const order = orders[request.order_id];
                if (order) {
                  setSelectedRequest(request);
                  setProcessingRefund(order);
                }
              }}
            />
          )}
        </TabsContent>

        {/* Processed Tab */}
        <TabsContent value="processed">
          {processedRequests.length === 0 ? (
            <Alert>
              <AlertDescription>No processed refund requests</AlertDescription>
            </Alert>
          ) : (
            <RequestsTable 
              requests={processedRequests}
              orders={orders}
              customers={customers}
              onViewDetails={setSelectedRequest}
            />
          )}
        </TabsContent>

        {/* Rejected Tab */}
        <TabsContent value="rejected">
          {rejectedRequests.length === 0 ? (
            <Alert>
              <AlertDescription>No rejected refund requests</AlertDescription>
            </Alert>
          ) : (
            <RequestsTable 
              requests={rejectedRequests}
              orders={orders}
              customers={customers}
              onViewDetails={setSelectedRequest}
            />
          )}
        </TabsContent>
      </Tabs>

      {/* View/Review Dialog */}
      {selectedRequest && !processingRefund && (
        <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Refund Request Details
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-6">
              {/* Request Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Status</p>
                  <div className="mt-1">{getStatusBadge(selectedRequest.status)}</div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Issue Type</p>
                  <div className="mt-1">{getRequestTypeBadge(selectedRequest.request_type)}</div>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Customer</p>
                  <p>{customers[selectedRequest.customer_id]?.name || 'Unknown'}</p>
                  <p className="text-xs text-muted-foreground">{customers[selectedRequest.customer_id]?.email}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-muted-foreground">Submitted</p>
                  <p>{formatDate(selectedRequest.created_at)}</p>
                </div>
              </div>

              {/* Order Info */}
              {orders[selectedRequest.order_id] && (
                <div className="bg-muted p-4 rounded-lg">
                  <p className="font-semibold mb-2">Order Details</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>Order ID: <code className="text-xs">{selectedRequest.order_id.slice(0, 8)}</code></div>
                    <div>Total: {formatMoney(orders[selectedRequest.order_id].total_cents)}</div>
                    <div>Date: {formatDate(orders[selectedRequest.order_id].created_at)}</div>
                    <div>Payment: {orders[selectedRequest.order_id].payment_status}</div>
                  </div>
                </div>
              )}

              {/* Customer Description */}
              <div>
                <p className="text-sm font-semibold text-muted-foreground mb-2">Customer Description</p>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">{selectedRequest.description}</p>
                </div>
              </div>

              {/* Admin Notes */}
              {selectedRequest.status === 'pending' && (
                <div>
                  <Label htmlFor="admin-notes">Admin Notes (Optional)</Label>
                  <Textarea
                    id="admin-notes"
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Add notes about your decision..."
                    rows={3}
                  />
                </div>
              )}

              {selectedRequest.admin_notes && (
                <div>
                  <p className="text-sm font-semibold text-muted-foreground mb-2">Admin Notes</p>
                  <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                    <p className="text-sm">{selectedRequest.admin_notes}</p>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              {selectedRequest.status === 'pending' ? (
                <>
                  <Button variant="outline" onClick={() => setSelectedRequest(null)}>
                    Close
                  </Button>
                  <Button 
                    variant="destructive" 
                    onClick={() => updateRequestStatus(selectedRequest.id, 'rejected', adminNotes)}
                    className="gap-2"
                  >
                    <X className="h-4 w-4" />
                    Reject
                  </Button>
                  <Button 
                    onClick={() => updateRequestStatus(selectedRequest.id, 'approved', adminNotes)}
                    className="gap-2"
                  >
                    <Check className="h-4 w-4" />
                    Approve
                  </Button>
                </>
              ) : (
                <Button onClick={() => setSelectedRequest(null)}>Close</Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Process Refund Dialog */}
      {processingRefund && selectedRequest && (
        <RefundDialog
          open={!!processingRefund}
          onOpenChange={(open) => {
            if (!open) {
              setProcessingRefund(null);
            }
          }}
          order={processingRefund}
          onRefund={async (refundData) => {
            // Process the refund using the admin refund system
            const { error } = await (supabase.rpc as any)('process_refund', {
              p_order_id: processingRefund.id,
              p_refund_type: refundData.refund_type,
              p_amount_cents: refundData.amount_cents,
              p_reason: `Customer Request: ${selectedRequest.request_type} - ${refundData.reason}`,
              p_notes: `Original request: ${selectedRequest.description}\n\nAdmin action: ${refundData.notes}`,
            });

            if (error) {
              throw new Error(error.message);
            }

            // Mark request as processed
            await handleRefundProcessed();
          }}
        />
      )}
    </Card>
  );
}

// Helper component for displaying requests table
function RequestsTable({ 
  requests, 
  orders, 
  customers, 
  onViewDetails,
  showActions = false,
  onProcessRefund
}: {
  requests: RefundRequest[];
  orders: Record<string, Order>;
  customers: Record<string, { name: string; email: string }>;
  onViewDetails: (request: RefundRequest) => void;
  showActions?: boolean;
  onProcessRefund?: (request: RefundRequest) => void;
}) {
  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-500',
      approved: 'bg-blue-500',
      processed: 'bg-green-500',
      rejected: 'bg-red-500',
    };
    return <Badge className={colors[status]}>{status}</Badge>;
  };

  return (
    <div className="border rounded-lg">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead>Issue Type</TableHead>
            <TableHead>Order Total</TableHead>
            <TableHead>Submitted</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map(request => (
            <TableRow key={request.id}>
              <TableCell>
                <div>
                  <div className="font-medium">{customers[request.customer_id]?.name || 'Unknown'}</div>
                  <div className="text-xs text-muted-foreground">{customers[request.customer_id]?.email}</div>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="outline">{request.request_type.replace(/_/g, ' ')}</Badge>
              </TableCell>
              <TableCell>
                {orders[request.order_id] ? formatMoney(orders[request.order_id].total_cents) : 'N/A'}
              </TableCell>
              <TableCell className="text-sm">
                {new Date(request.created_at).toLocaleDateString()}
              </TableCell>
              <TableCell>{getStatusBadge(request.status)}</TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => onViewDetails(request)}
                    className="gap-1"
                  >
                    <Eye className="h-3 w-3" />
                    View
                  </Button>
                  {showActions && request.status === 'approved' && onProcessRefund && (
                    <Button 
                      variant="default" 
                      size="sm"
                      onClick={() => onProcessRefund(request)}
                      className="gap-1"
                    >
                      <DollarSign className="h-3 w-3" />
                      Process
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

