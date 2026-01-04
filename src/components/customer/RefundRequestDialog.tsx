import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/lib/utils/format";

interface Order {
  id: string;
  total_cents: number;
  created_at: string;
  items: any;
  refunded?: boolean;
  refund_amount_cents?: number;
}

interface RefundRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order;
  onSubmit: (requestData: {
    request_type: string;
    description: string;
    requested_amount_cents: number | null;
  }) => Promise<void>;
}

const REQUEST_TYPES = [
  { value: 'quality_issue', label: 'Quality Issue', description: 'The product quality was not satisfactory' },
  { value: 'wrong_order', label: 'Wrong Order', description: 'I received the wrong items' },
  { value: 'missing_items', label: 'Missing Items', description: 'Some items were missing from my order' },
  { value: 'cold_food', label: 'Cold/Temperature Issue', description: 'The food/drink was not at the right temperature' },
  { value: 'late_delivery', label: 'Late/Delayed', description: 'The order took too long' },
  { value: 'not_as_described', label: 'Not as Described', description: 'The item was different from what was described' },
  { value: 'other', label: 'Other Issue', description: 'Something else went wrong' },
];

export function RefundRequestDialog({ open, onOpenChange, order, onSubmit }: RefundRequestDialogProps) {
  const [requestType, setRequestType] = useState<string>(REQUEST_TYPES[0].value);
  const [description, setDescription] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!description.trim()) {
      toast.error("Please describe what went wrong");
      return;
    }

    if (description.trim().length < 20) {
      toast.error("Please provide more details (at least 20 characters)");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        request_type: requestType,
        description: description.trim(),
        requested_amount_cents: null, // Request full refund for now (can be adjusted by admin)
      });
      
      toast.success("Refund request submitted successfully");
      onOpenChange(false);
      
      // Reset form
      setRequestType(REQUEST_TYPES[0].value);
      setDescription("");
    } catch (error: any) {
      toast.error(error?.message || "Failed to submit refund request");
    } finally {
      setSubmitting(false);
    }
  };

  const isFullyRefunded = order.refunded || (order.refund_amount_cents && order.refund_amount_cents >= order.total_cents);

  if (isFullyRefunded) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Order Already Refunded</DialogTitle>
          </DialogHeader>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This order has already been fully refunded. If you have additional concerns, please contact support.
            </AlertDescription>
          </Alert>
          <DialogFooter>
            <Button onClick={() => onOpenChange(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // Check if order is too old (e.g., more than 30 days)
  const orderDate = new Date(order.created_at);
  const daysSinceOrder = Math.floor((Date.now() - orderDate.getTime()) / (1000 * 60 * 60 * 24));
  const isTooOld = daysSinceOrder > 30;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Request Refund
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Order Summary */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Order Date:</span>
              <span>{new Date(order.created_at).toLocaleDateString()}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Order Total:</span>
              <span className="font-semibold">{formatMoney(order.total_cents)}</span>
            </div>
            {order.refund_amount_cents && order.refund_amount_cents > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Already Refunded:</span>
                <span className="text-red-600 font-semibold">-{formatMoney(order.refund_amount_cents)}</span>
              </div>
            )}
          </div>

          {isTooOld && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                This order is over 30 days old. Refund requests for older orders may require additional review.
              </AlertDescription>
            </Alert>
          )}

          {/* Issue Type */}
          <div className="space-y-3">
            <Label>What went wrong?</Label>
            <RadioGroup value={requestType} onValueChange={setRequestType}>
              {REQUEST_TYPES.map(type => (
                <div key={type.value} className="flex items-center space-x-2 border rounded-lg p-3 hover:bg-muted/50 cursor-pointer">
                  <RadioGroupItem value={type.value} id={type.value} />
                  <Label htmlFor={type.value} className="flex-1 cursor-pointer">
                    <div className="font-medium">{type.label}</div>
                    <p className="text-sm text-muted-foreground">{type.description}</p>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">
              Please describe the issue in detail *
              <span className="text-sm text-muted-foreground ml-2">(min. 20 characters)</span>
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell us what happened with your order. The more details you provide, the faster we can help..."
              rows={5}
              className="resize-none"
            />
            <div className="text-xs text-muted-foreground text-right">
              {description.length} characters
            </div>
          </div>

          {/* Info Alert */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <strong>What happens next:</strong>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Our team will review your request within 24-48 hours</li>
                <li>We may contact you for additional information</li>
                <li>If approved, the refund will be processed to your original payment method</li>
                <li>You'll receive an email confirmation when your request is reviewed</li>
              </ul>
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={submitting || description.length < 20}>
            {submitting ? "Submitting..." : "Submit Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

