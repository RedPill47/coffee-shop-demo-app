import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { toast } from "sonner";
import { formatMoney } from "@/lib/utils/format";

type UpdateMode = "percentage" | "fixed" | "specific";

interface Item {
  id: string;
  name: string;
  price_cents: number;
  category_id: string;
}

interface Category {
  id: string;
  name: string;
}

interface BulkPriceUpdateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: Item[];
  categories: Category[];
  onUpdate: (updates: Array<{ id: string; price_cents: number }>) => Promise<void>;
}

export function BulkPriceUpdateDialog({ open, onOpenChange, items, categories, onUpdate }: BulkPriceUpdateDialogProps) {
  const [updateMode, setUpdateMode] = useState<UpdateMode>("percentage");
  const [percentageValue, setPercentageValue] = useState<number>(10);
  const [fixedAmount, setFixedAmount] = useState<number>(0.50);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [updating, setUpdating] = useState(false);

  const filteredItems = items.filter(item =>
    categoryFilter === "all" || item.category_id === categoryFilter
  );

  const toggleItem = (itemId: string) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedItems.size === filteredItems.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(filteredItems.map(item => item.id)));
    }
  };

  const calculateNewPrice = (currentPriceCents: number): number => {
    switch (updateMode) {
      case "percentage":
        const multiplier = 1 + (percentageValue / 100);
        return Math.round(currentPriceCents * multiplier);
      case "fixed":
        const fixedCents = Math.round(fixedAmount * 100);
        return Math.max(0, currentPriceCents + fixedCents);
      case "specific":
        // For specific mode, we don't calculate - users enter directly in the table
        return currentPriceCents;
      default:
        return currentPriceCents;
    }
  };

  const handleUpdate = async () => {
    if (selectedItems.size === 0) {
      toast.error("Please select at least one item");
      return;
    }

    const updates = Array.from(selectedItems).map(itemId => {
      const item = items.find(i => i.id === itemId);
      if (!item) return null;
      
      return {
        id: itemId,
        price_cents: calculateNewPrice(item.price_cents),
      };
    }).filter(Boolean) as Array<{ id: string; price_cents: number }>;

    setUpdating(true);
    try {
      await onUpdate(updates);
      toast.success(`Updated ${updates.length} item${updates.length !== 1 ? 's' : ''}`);
      setSelectedItems(new Set());
      onOpenChange(false);
    } catch (error: any) {
      toast.error(error?.message || "Failed to update prices");
    } finally {
      setUpdating(false);
    }
  };

  const getCategoryName = (categoryId: string) => {
    return categories.find(c => c.id === categoryId)?.name || "Unknown";
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Bulk Price Update
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Update Mode */}
          <div className="space-y-3">
            <Label>Update Method</Label>
            <RadioGroup value={updateMode} onValueChange={(v) => setUpdateMode(v as UpdateMode)}>
              <div className="flex items-center space-x-2 border rounded-lg p-3">
                <RadioGroupItem value="percentage" id="percentage" />
                <Label htmlFor="percentage" className="flex-1 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <span className="font-medium">Percentage Change</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Increase or decrease prices by a percentage</p>
                </Label>
                {updateMode === "percentage" && (
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      step="0.1"
                      value={percentageValue}
                      onChange={(e) => setPercentageValue(parseFloat(e.target.value) || 0)}
                      className="w-24"
                    />
                    <span className="text-sm">%</span>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2 border rounded-lg p-3">
                <RadioGroupItem value="fixed" id="fixed" />
                <Label htmlFor="fixed" className="flex-1 cursor-pointer">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-blue-600" />
                    <span className="font-medium">Fixed Amount</span>
                  </div>
                  <p className="text-sm text-muted-foreground">Add or subtract a fixed amount</p>
                </Label>
                {updateMode === "fixed" && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm">€</span>
                    <Input
                      type="number"
                      step="0.01"
                      value={fixedAmount}
                      onChange={(e) => setFixedAmount(parseFloat(e.target.value) || 0)}
                      className="w-24"
                    />
                  </div>
                )}
              </div>
            </RadioGroup>
          </div>

          {/* Category Filter */}
          <div className="space-y-2">
            <Label>Filter by Category</Label>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(cat => (
                  <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Items Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Select Items ({selectedItems.size} selected)</Label>
              <Button variant="ghost" size="sm" onClick={toggleAll}>
                {selectedItems.size === filteredItems.length ? "Deselect All" : "Select All"}
              </Button>
            </div>

            <div className="border rounded-lg max-h-[400px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-background">
                  <TableRow>
                    <TableHead className="w-[50px]"></TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Current Price</TableHead>
                    <TableHead>New Price</TableHead>
                    <TableHead>Change</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.map(item => {
                    const newPrice = calculateNewPrice(item.price_cents);
                    const difference = newPrice - item.price_cents;
                    const percentChange = ((difference / item.price_cents) * 100).toFixed(1);

                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedItems.has(item.id)}
                            onCheckedChange={() => toggleItem(item.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {getCategoryName(item.category_id)}
                        </TableCell>
                        <TableCell>{formatMoney(item.price_cents)}</TableCell>
                        <TableCell className="font-semibold">{formatMoney(newPrice)}</TableCell>
                        <TableCell>
                          <Badge variant={difference > 0 ? "default" : difference < 0 ? "destructive" : "secondary"}>
                            {difference > 0 ? "+" : ""}{formatMoney(Math.abs(difference))} ({difference > 0 ? "+" : ""}{percentChange}%)
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={updating}>
            Cancel
          </Button>
          <Button onClick={handleUpdate} disabled={updating || selectedItems.size === 0}>
            {updating ? "Updating..." : `Update ${selectedItems.size} Item${selectedItems.size !== 1 ? 's' : ''}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

