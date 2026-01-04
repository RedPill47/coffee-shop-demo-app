/**
 * CSV utility functions for importing/exporting data
 */

export interface CSVItem {
  name: string;
  slug: string;
  category: string;
  price: string;
  description?: string;
  allergens?: string;
  vegetarian: string;
  vegan: string;
  active: string;
  stock_quantity?: string;
  availability_start?: string;
  availability_end?: string;
  available_days?: string;
}

/**
 * Convert items array to CSV string
 */
export function itemsToCSV(items: any[], categories: any[]): string {
  const getCategoryName = (categoryId: string) => {
    return categories.find(c => c.id === categoryId)?.name || '';
  };

  // CSV Header
  const headers = [
    'name',
    'slug',
    'category',
    'price',
    'description',
    'allergens',
    'vegetarian',
    'vegan',
    'active',
    'stock_quantity',
    'availability_start',
    'availability_end',
    'available_days'
  ];

  const rows = items.map(item => {
    return [
      escapeCSV(item.name),
      escapeCSV(item.slug),
      escapeCSV(getCategoryName(item.category_id)),
      (item.price_cents / 100).toFixed(2),
      escapeCSV(item.description || ''),
      escapeCSV(Array.isArray(item.allergens) ? item.allergens.join('; ') : ''),
      item.vegetarian ? 'yes' : 'no',
      item.vegan ? 'yes' : 'no',
      item.active ? 'yes' : 'no',
      item.stock_quantity || '0',
      item.availability_start || '',
      item.availability_end || '',
      Array.isArray(item.available_days) ? item.available_days.join('; ') : ''
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

/**
 * Parse CSV string to items array
 */
export function csvToItems(csvContent: string, categories: any[]): CSVItem[] {
  const lines = csvContent.split('\n').filter(line => line.trim());
  
  if (lines.length < 2) {
    throw new Error('CSV file is empty or has no data rows');
  }

  const headers = parseCSVLine(lines[0]);
  const items: CSVItem[] = [];

  // Validate required headers
  const requiredHeaders = ['name', 'category', 'price'];
  const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
  if (missingHeaders.length > 0) {
    throw new Error(`Missing required columns: ${missingHeaders.join(', ')}`);
  }

  // Parse data rows
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = parseCSVLine(line);
    const item: any = {};

    headers.forEach((header, index) => {
      const value = values[index] || '';
      item[header.toLowerCase().replace(/\s+/g, '_')] = value;
    });

    // Validate category exists
    const categoryName = item.category?.trim();
    if (!categoryName) {
      throw new Error(`Row ${i}: Missing category`);
    }

    const category = categories.find(c => 
      c.name.toLowerCase() === categoryName.toLowerCase() ||
      c.slug.toLowerCase() === categoryName.toLowerCase()
    );

    if (!category) {
      throw new Error(`Row ${i}: Unknown category "${categoryName}". Available categories: ${categories.map(c => c.name).join(', ')}`);
    }

    // Validate and parse price
    const price = parseFloat(item.price);
    if (isNaN(price) || price < 0) {
      throw new Error(`Row ${i}: Invalid price "${item.price}"`);
    }

    // Auto-generate slug if not provided
    if (!item.slug) {
      item.slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }

    items.push(item);
  }

  return items;
}

/**
 * Download CSV file
 */
export function downloadCSV(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Escape CSV value (handle commas, quotes, newlines)
 */
function escapeCSV(value: string): string {
  if (!value) return '';
  
  const stringValue = String(value);
  
  // If value contains comma, quote, or newline, wrap in quotes and escape internal quotes
  if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
    return '"' + stringValue.replace(/"/g, '""') + '"';
  }
  
  return stringValue;
}

/**
 * Parse a CSV line respecting quoted values
 */
function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote
        current += '"';
        i++; // Skip next quote
      } else {
        // Toggle quotes
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      // End of field
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  // Add last field
  result.push(current.trim());

  return result;
}

/**
 * Generate CSV template for items
 */
export function generateCSVTemplate(categories: any[]): string {
  const headers = [
    'name',
    'slug',
    'category',
    'price',
    'description',
    'allergens',
    'vegetarian',
    'vegan',
    'active',
    'stock_quantity',
    'availability_start',
    'availability_end',
    'available_days'
  ];

  const exampleRow = [
    'Cappuccino',
    'cappuccino',
    categories[0]?.name || 'Coffee',
    '3.50',
    'Classic Italian coffee with steamed milk',
    'Milk',
    'yes',
    'no',
    'yes',
    '100',
    '',
    '',
    ''
  ].join(',');

  return [headers.join(','), exampleRow].join('\n');
}

