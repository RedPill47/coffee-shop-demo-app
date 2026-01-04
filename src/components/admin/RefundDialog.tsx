import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { DollarSign, AlertCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/lib/utils/format";

type RefundType = "full" | "partial" | "comp";

interface Order {
  id: string;
  total_cents: number;
  refund_amount_cents?: number;
  refunded?: boolean;
  customer_id?: string | null;
  points_redeemed?: number;
}

interface RefundDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order;
  onRefund: (refundData: {
    refund_type: RefundType;
    amount_cents: number;
    reason: string;
    notes: string;
  }) => Promise<void>;
}

const REFUND_REASONS = [
  "Customer request",
  "Order error",
  "Quality issue",
  "Delay/service issue",
  "Courtesy adjustment",
  "Item unavailable",
  "Other"
];

export function RefundDialog({ open, onOpenChange, order, onRefund }: RefundDialogProps) {
  const [refundType, setRefundType] = useState<RefundType>("full");
  const [partialAmount, setPartialAmount] = useState<string>("");
  const [reason, setReason] = useState<string>(REFUND_REASONS[0]);
  const [customReason, setCustomReason] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [processing, setProcessing] = useState(false);

  const alreadyRefunded = order.refund_amount_cents || 0;
  const remainingAmount = order.total_cents - alreadyRefunded;
  const isFullyRefunded = order.refunded || remainingAmount <= 0;

  const getRefundAmount = (): number => {
    switch (refundType) {
      case "full":
        return remainingAmount;
      case "partial":
      case "comp":
        const amount = parseFloat(partialAmount);
        return isNaN(amount) ? 0 : Math.round(amount * 100);
      default:
        return 0;
    }
  };

  const handleSubmit = async () => {
    const refundAmount = getRefundAmount();
    
    if (refundAmount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }
    
    if (refundAmount > remainingAmount) {
      toast.error("Refund amount cannot exceed remaining order total");
      return;
    }

    const finalReason = reason === "Other" ? customReason : reason;
    
    if (!finalReason.trim()) {
      toast.error("Please provide a reason for the refund");
      return;
    }

    setProcessing(true);
    try {
      await onRefund({
        refund_type: refundType,
        amount_cents: refundAmount,
        reason: finalReason,
        notes: notes.trim(),
      });
      
      toast.success("Refund processed successfully");
      onOpenChange(false);
      
      // Reset form
      setRefundType("full");
      setPartialAmount("");
      setReason(REFUND_REASONS[0]);
      setCustomReason("");
      setNotes("");
    } catch (error: any) {
      toast.error(error?.message || "Failed to process refund");
    } finally {
      setProcessing(false);
    }
  };

  if (isFullyRefunded) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Order Already Refunded</DialogTitle>
          </DialogHeader>
          <Alert>
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription>
              This order has already been fully refunded. Total refunded: {formatMoney(alreadyRefunded)}
            </AlertDescription>
          </Alert>
          <DialogFooter>
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Process Refund
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Order Summary */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Order Total:</span>
              <span className="font-semibold">{formatMoney(order.total_cents)}</span>
            </div>
            {alreadyRefunded > 0 && (
              <>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Already Refunded:</span>
                  <span className="text-red-600 font-semibold">-{formatMoney(alreadyRefunded)}</span>
                </div>
                <div className="border-t pt-2 flex justify-between text-sm">
                  <span className="text-muted-foreground">Remaining:</span>
                  <span className="font-bold">{formatMoney(remainingAmount)}</span>
                </div>
              </>
            )}
            {order.points_redeemed && order.points_redeemed > 0 && (
              <div className="flex justify-between text-sm text-blue-600">
                <span>Loyalty Points Used:</span>
                <span className="font-semibold">{order.points_redeemed} pts</span>
              </div>
            )}
          </div>

          {/* Refund Type */}
          <div className="space-y-3">
            <Label>Refund Type</Label>
            <RadioGroup value={refundType} onValueChange={(v) => setRefundType(v as RefundType)}>
              <div className="flex items-center space-x-2 border rounded-lg p-3">
                <RadioGroupItem value="full" id="full" />
                <Label htmlFor="full" className="flex-1 cursor-pointer">
                  <div className="font-medium">Full Refund</div>
                  <p className="text-sm text-muted-foreground">
                    Refund the entire remaining amount ({formatMoney(remainingAmount)})
                  </p>
                </Label>
              </div>

              <div className="flex items-center space-x-2 border rounded-lg p-3">
                <RadioGroupItem value="partial" id="partial" />
                <Label htmlFor="partial" className="flex-1 cursor-pointer">
                  <div className="font-medium">Partial Refund</div>
                  <p className="text-sm text-muted-foreground">
                    Refund a specific amount for specific items or issues
                  </p>
                </Label>
              </div>

              <div className="flex items-center space-x-2 border rounded-lg p-3">
                <RadioGroupItem value="comp" id="comp" />
                <Label htmlFor="comp" className="flex-1 cursor-pointer">
                  <div className="font-medium">Comp / Courtesy Adjustment</div>
                  <p className="text-sm text-muted-foreground">
                    Complimentary adjustment as goodwill gesture
                  </p>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Amount Input (for partial/comp) */}
          {(refundType === "partial" || refundType === "comp") && (
            <div className="space-y-2">
              <Label htmlFor="amount">Amount (€)</Label>
              <div className="flex items-center gap-2">
                <span className="text-2xl">€</span>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={(remainingAmount / 100).toFixed(2)}
                  value={partialAmount}
                  onChange={(e) => setPartialAmount(e.target.value)}
                  placeholder="0.00"
                  className="text-lg"
                />
              </div>
              {partialAmount && (
                <p className="text-sm text-muted-foreground">
                  Refunding: {formatMoney(getRefundAmount())}
                </p>
              )}
            </div>
          )}

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">Reason *</Label>
            <select
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 border rounded-md"
              aria-label="Refund reason"
            >
              {REFUND_REASONS.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {reason === "Other" && (
            <div className="space-y-2">
              <Label htmlFor="custom-reason">Specify Reason *</Label>
              <Input
                id="custom-reason"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Enter custom reason"
              />
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any additional context or details..."
              rows={3}
            />
          </div>

          {/* Warning */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <strong>Important:</strong> This action will be recorded in the audit log. 
              {order.points_redeemed && order.points_redeemed > 0 && (
                <span> Loyalty points will be refunded proportionally.</span>
              )}
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={processing}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={processing || getRefundAmount() <= 0}>
            {processing ? "Processing..." : `Process Refund (${formatMoney(getRefundAmount())})`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

