import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Download, Upload, FileText, AlertCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { itemsToCSV, csvToItems, downloadCSV, generateCSVTemplate } from "@/lib/utils/csv";

interface CSVImportExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: any[];
  categories: any[];
  onImport: (items: any[]) => Promise<void>;
}

export function CSVImportExportDialog({ open, onOpenChange, items, categories, onImport }: CSVImportExportDialogProps) {
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const handleExport = () => {
    try {
      const csv = itemsToCSV(items, categories);
      const timestamp = new Date().toISOString().split('T')[0];
      downloadCSV(csv, `items-export-${timestamp}.csv`);
      toast.success(`Exported ${items.length} items`);
    } catch (error: any) {
      toast.error(error?.message || "Failed to export CSV");
    }
  };

  const handleDownloadTemplate = () => {
    try {
      const template = generateCSVTemplate(categories);
      downloadCSV(template, 'items-template.csv');
      toast.success('Template downloaded');
    } catch (error: any) {
      toast.error(error?.message || "Failed to download template");
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportError(null);
    setImportSuccess(null);
    setImportProgress(0);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const csvContent = e.target?.result as string;
        
        // Parse CSV
        setImportProgress(20);
        const parsedItems = csvToItems(csvContent, categories);
        
        if (parsedItems.length === 0) {
          throw new Error('No valid items found in CSV');
        }

        // Prepare items for database
        setImportProgress(40);
        const itemsToInsert = parsedItems.map(item => {
          const category = categories.find(c =>
            c.name.toLowerCase() === item.category.toLowerCase() ||
            c.slug.toLowerCase() === item.category.toLowerCase()
          );

          return {
            name: item.name,
            slug: item.slug || item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
            category_id: category.id,
            price_cents: Math.round(parseFloat(item.price) * 100),
            description: item.description || null,
            allergens: item.allergens ? item.allergens.split(';').map(a => a.trim()).filter(Boolean) : [],
            vegetarian: item.vegetarian?.toLowerCase() === 'yes',
            vegan: item.vegan?.toLowerCase() === 'yes',
            active: item.active?.toLowerCase() !== 'no',
            stock_quantity: parseInt(item.stock_quantity || '0', 10),
            availability_start: item.availability_start || null,
            availability_end: item.availability_end || null,
            available_days: item.available_days ? item.available_days.split(';').map(d => d.trim().toLowerCase()).filter(Boolean) : null,
          };
        });

        // Import items
        setImportProgress(60);
        setImporting(true);
        await onImport(itemsToInsert);
        
        setImportProgress(100);
        setImportSuccess(`Successfully imported ${itemsToInsert.length} items`);
        toast.success(`Imported ${itemsToInsert.length} items`);
        
        // Reset file input
        event.target.value = '';
        
        // Close dialog after short delay
        setTimeout(() => {
          onOpenChange(false);
          setImportSuccess(null);
        }, 2000);
        
      } catch (error: any) {
        setImportError(error?.message || 'Failed to import CSV');
        toast.error(error?.message || 'Failed to import CSV');
        event.target.value = '';
      } finally {
        setImporting(false);
        setImportProgress(0);
      }
    };

    reader.onerror = () => {
      setImportError('Failed to read file');
      toast.error('Failed to read file');
      event.target.value = '';
    };

    reader.readAsText(file);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            CSV Import/Export
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="export" className="mt-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="export">Export</TabsTrigger>
            <TabsTrigger value="import">Import</TabsTrigger>
          </TabsList>

          {/* Export Tab */}
          <TabsContent value="export" className="space-y-4">
            <div className="bg-muted p-4 rounded-lg space-y-3">
              <h3 className="font-semibold">Export Current Items</h3>
              <p className="text-sm text-muted-foreground">
                Export all {items.length} items to a CSV file. You can edit the file in Excel or Google Sheets and import it back.
              </p>
              <Button onClick={handleExport} className="w-full gap-2">
                <Download className="h-4 w-4" />
                Export {items.length} Items to CSV
              </Button>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
              <h3 className="font-semibold text-blue-900">Download Template</h3>
              <p className="text-sm text-blue-800">
                Download a CSV template with the correct format and an example row. Use this as a starting point for creating new items.
              </p>
              <Button onClick={handleDownloadTemplate} variant="outline" className="w-full gap-2">
                <FileText className="h-4 w-4" />
                Download Template
              </Button>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                <strong>CSV Format:</strong> The CSV file includes: name, slug, category, price, description, allergens, vegetarian, vegan, active, stock_quantity, and availability schedule.
              </AlertDescription>
            </Alert>
          </TabsContent>

          {/* Import Tab */}
          <TabsContent value="import" className="space-y-4">
            <div className="bg-muted p-4 rounded-lg space-y-3">
              <h3 className="font-semibold">Import Items from CSV</h3>
              <p className="text-sm text-muted-foreground">
                Upload a CSV file to add or update items. The file must include: name, category, and price columns.
              </p>

              <div className="space-y-2">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileSelect}
                  disabled={importing}
                  aria-label="Upload CSV file"
                  className="block w-full text-sm text-muted-foreground
                    file:mr-4 file:py-2 file:px-4
                    file:rounded-md file:border-0
                    file:text-sm file:font-semibold
                    file:bg-primary file:text-primary-foreground
                    hover:file:bg-primary/90
                    disabled:opacity-50 disabled:cursor-not-allowed"
                />
                
                {importing && (
                  <div className="space-y-2">
                    <Progress value={importProgress} className="w-full" />
                    <p className="text-xs text-center text-muted-foreground">
                      Importing items... {importProgress}%
                    </p>
                  </div>
                )}
              </div>

              {importError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{importError}</AlertDescription>
                </Alert>
              )}

              {importSuccess && (
                <Alert className="bg-green-50 border-green-200">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">{importSuccess}</AlertDescription>
                </Alert>
              )}
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs space-y-2">
                <p><strong>Important Notes:</strong></p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Category names must match exactly (case-insensitive)</li>
                  <li>Prices should be in decimal format (e.g., 3.50)</li>
                  <li>Boolean fields: use "yes" or "no"</li>
                  <li>Allergens: separate multiple with semicolons</li>
                  <li>Days: monday, tuesday, wednesday, thursday, friday, saturday, sunday</li>
                </ul>
              </AlertDescription>
            </Alert>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

