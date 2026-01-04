import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useRoles } from "@/hooks/useRoles";
import NoAccess from "./NoAccess";
import { AlertTriangle, TrendingDown, Package, RefreshCcw, Settings } from "lucide-react";
import { formatMoney } from "@/lib/utils/format";

interface LowStockItem {
  id: string;
  name: string;
  category_name: string;
  stock_quantity: number;
  low_stock_threshold: number;
  reorder_quantity: number;
  auto_reorder_enabled: boolean;
  stock_status: 'out_of_stock' | 'critical' | 'low' | 'normal';
  suggested_order_quantity: number;
}

interface ReorderSuggestion {
  item_id: string;
  item_name: string;
  current_stock: number;
  avg_daily_sales: number;
  days_until_stockout: number | null;
  suggested_reorder_qty: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
}

export default function Inventory() {
  const { user } = useAuth();
  const { isAdmin, isManager, loading: rolesLoading } = useRoles(user?.id);
  const isAdminOrManager = isAdmin || isManager;
  const [lowStockItems, setLowStockItems] = useState<LowStockItem[]>([]);
  const [reorderSuggestions, setReorderSuggestions] = useState<ReorderSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [daysLookback, setDaysLookback] = useState(7);

  useEffect(() => {
    if (isAdmin) {
      loadInventoryData();
    }
  }, [isAdmin]);

  const loadInventoryData = async () => {
    setLoading(true);
    try {
      // Load low stock items
      const { data: lowStock, error: lowStockError } = await supabase
        .from('low_stock_items' as any)
        .select('*');

      if (lowStockError) throw lowStockError;
      setLowStockItems((lowStock as any) || []);

      // Load reorder suggestions
      const { data: suggestions, error: suggestionsError } = await (supabase.rpc as any)('calculate_reorder_suggestions', { days_lookback: daysLookback });

      if (suggestionsError) throw suggestionsError;
      setReorderSuggestions((suggestions as any) || []);

    } catch (error: any) {
      toast.error(error?.message || "Failed to load inventory data");
    } finally {
      setLoading(false);
    }
  };

  const updateItemThreshold = async (itemId: string, field: string, value: number | boolean) => {
    const { error } = await supabase
      .from('items')
      .update({ [field]: value })
      .eq('id', itemId);

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success("Updated");
    await loadInventoryData();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'out_of_stock':
        return <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" />Out of Stock</Badge>;
      case 'critical':
        return <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" />Critical</Badge>;
      case 'low':
        return <Badge className="bg-orange-500 gap-1"><TrendingDown className="h-3 w-3" />Low Stock</Badge>;
      default:
        return <Badge variant="secondary">Normal</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'critical':
        return <Badge variant="destructive">Critical</Badge>;
      case 'high':
        return <Badge className="bg-orange-500">High</Badge>;
      case 'medium':
        return <Badge className="bg-yellow-500">Medium</Badge>;
      default:
        return <Badge variant="secondary">Low</Badge>;
    }
  };

  if (rolesLoading) {
    return <Card className="p-4"><p>Loading...</p></Card>;
  }

  if (!isAdminOrManager) {
    return <NoAccess />;
  }

  const criticalCount = lowStockItems.filter(item => item.stock_status === 'out_of_stock' || item.stock_status === 'critical').length;
  const lowCount = lowStockItems.filter(item => item.stock_status === 'low').length;

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Package className="h-6 w-6" />
            Inventory Management
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Monitor stock levels and manage reorder suggestions</p>
        </div>
        <Button onClick={loadInventoryData} disabled={loading} className="gap-2">
          <RefreshCcw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Alert Summary */}
      {(criticalCount > 0 || lowCount > 0) && (
        <Alert variant={criticalCount > 0 ? "destructive" : "default"} className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Inventory Alerts</AlertTitle>
          <AlertDescription>
            {criticalCount > 0 && (
              <span className="font-semibold">{criticalCount} item(s) critically low or out of stock. </span>
            )}
            {lowCount > 0 && (
              <span>{lowCount} item(s) below threshold.</span>
            )}
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="alerts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="alerts" className="gap-2">
            <AlertTriangle className="h-4 w-4" />
            Low Stock Alerts
            {lowStockItems.length > 0 && (
              <Badge variant="secondary" className="ml-2">{lowStockItems.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="suggestions" className="gap-2">
            <TrendingDown className="h-4 w-4" />
            Reorder Suggestions
            {reorderSuggestions.length > 0 && (
              <Badge variant="secondary" className="ml-2">{reorderSuggestions.length}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        {/* Low Stock Alerts Tab */}
        <TabsContent value="alerts">
          <Alert className="mb-4">
            <Package className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <strong>💡 Tip:</strong> Only items marked as "Track Inventory" in the Items page will appear here. 
              Enable inventory tracking for raw materials (beans, milk, syrups) and retail products, 
              but not for prepared drinks (espresso, cappuccino, etc.).
            </AlertDescription>
          </Alert>

          {lowStockItems.length === 0 ? (
            <Alert>
              <Package className="h-4 w-4" />
              <AlertTitle>All Good!</AlertTitle>
              <AlertDescription>
                No tracked items are currently below their stock threshold. 
                {lowStockItems.length === 0 && " Make sure to enable 'Track Inventory' for items you want to monitor."}
              </AlertDescription>
            </Alert>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Status</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Current Stock</TableHead>
                    <TableHead>Threshold</TableHead>
                    <TableHead>Reorder Qty</TableHead>
                    <TableHead>Suggested Order</TableHead>
                    <TableHead>Auto-Reorder</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStockItems.map(item => (
                    <TableRow key={item.id}>
                      <TableCell>{getStatusBadge(item.stock_status)}</TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{item.category_name}</TableCell>
                      <TableCell>
                        <span className={item.stock_quantity <= 0 ? 'text-red-600 font-semibold' : ''}>
                          {item.stock_quantity}
                        </span>
                      </TableCell>
                      <TableCell>{item.low_stock_threshold}</TableCell>
                      <TableCell>{item.reorder_quantity}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono">
                          +{item.suggested_order_quantity}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={item.auto_reorder_enabled}
                          onCheckedChange={(checked) => 
                            updateItemThreshold(item.id, 'auto_reorder_enabled', checked)
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* Reorder Suggestions Tab */}
        <TabsContent value="suggestions">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Label htmlFor="days-lookback">Sales Analysis Period:</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="days-lookback"
                  type="number"
                  min="1"
                  max="90"
                  value={daysLookback}
                  onChange={(e) => setDaysLookback(parseInt(e.target.value) || 7)}
                  className="w-20"
                />
                <span className="text-sm text-muted-foreground">days</span>
                <Button variant="outline" size="sm" onClick={loadInventoryData}>
                  Recalculate
                </Button>
              </div>
            </div>

            {reorderSuggestions.length === 0 ? (
              <Alert>
                <Package className="h-4 w-4" />
                <AlertTitle>No Reorder Suggestions</AlertTitle>
                <AlertDescription>
                  All items have adequate stock levels based on recent sales data.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Priority</TableHead>
                      <TableHead>Item</TableHead>
                      <TableHead>Current Stock</TableHead>
                      <TableHead>Avg Daily Sales</TableHead>
                      <TableHead>Days Until Stockout</TableHead>
                      <TableHead>Suggested Reorder</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reorderSuggestions.map(suggestion => (
                      <TableRow key={suggestion.item_id}>
                        <TableCell>{getPriorityBadge(suggestion.priority)}</TableCell>
                        <TableCell className="font-medium">{suggestion.item_name}</TableCell>
                        <TableCell>
                          <span className={suggestion.current_stock <= 0 ? 'text-red-600 font-semibold' : ''}>
                            {suggestion.current_stock}
                          </span>
                        </TableCell>
                        <TableCell>{suggestion.avg_daily_sales.toFixed(1)}</TableCell>
                        <TableCell>
                          {suggestion.days_until_stockout !== null ? (
                            <span className={suggestion.days_until_stockout < 3 ? 'text-red-600 font-semibold' : ''}>
                              {suggestion.days_until_stockout.toFixed(1)} days
                            </span>
                          ) : (
                            <span className="text-muted-foreground">N/A</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="default" className="font-mono text-base">
                            {suggestion.suggested_reorder_qty} units
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            <Alert>
              <AlertDescription className="text-xs">
                <strong>💡 How it works:</strong> Reorder suggestions are calculated based on average daily sales 
                over the selected period. The suggested quantity ensures at least 7 days of stock based on current demand.
              </AlertDescription>
            </Alert>
          </div>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings">
          <div className="space-y-4">
            <Alert>
              <Settings className="h-4 w-4" />
              <AlertTitle>Inventory Threshold Settings</AlertTitle>
              <AlertDescription>
                Configure stock thresholds and reorder quantities for individual items in the Items management page.
                Each item can have custom threshold values and auto-reorder settings.
              </AlertDescription>
            </Alert>

            <Alert className="bg-blue-50 border-blue-200">
              <Package className="h-4 w-4 text-blue-600" />
              <AlertTitle className="text-blue-900">What Items Should Track Inventory?</AlertTitle>
              <AlertDescription className="text-blue-800 space-y-2">
                <p><strong>✅ DO Track:</strong></p>
                <ul className="list-disc list-inside ml-4">
                  <li>Raw materials (coffee beans, milk, sugar)</li>
                  <li>Consumables (cups, lids, napkins, straws)</li>
                  <li>Retail products (bags of beans, merchandise)</li>
                  <li>Syrups and flavorings</li>
                </ul>
                <p className="mt-2"><strong>❌ DON'T Track:</strong></p>
                <ul className="list-disc list-inside ml-4">
                  <li>Prepared drinks (espresso, cappuccino, latte)</li>
                  <li>Menu items that are made to order</li>
                  <li>Services or experiences</li>
                </ul>
                <p className="mt-2 text-xs">
                  <strong>Tip:</strong> Go to Items → Toggle "Track Inv." for each item you want to monitor.
                </p>
              </AlertDescription>
            </Alert>
          </div>
        </TabsContent>
      </Tabs>
    </Card>
  );
}

