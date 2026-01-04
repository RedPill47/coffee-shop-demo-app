/**
 * Utility functions for generating and downloading receipts/invoices
 */

import { formatMoney, formatDate, formatTime } from './format';

type OrderItem = {
  name: string;
  quantity: number;
  price_cents: number;
  base_price_cents?: number;
  modifiers?: Array<{
    name: string;
    value: string;
    price_cents: number;
  }>;
};

type Order = {
  id: string;
  created_at: string;
  pickup_time?: string | null;
  status: string;
  payment_method: string;
  payment_status: string;
  items: OrderItem[];
  subtotal_cents: number;
  tax_cents: number;
  total_cents: number;
  points_earned?: number;
  points_redeemed?: number;
  notes?: string | null;
};

type Customer = {
  name?: string | null;
  email?: string | null;
  id?: string;
};

const COMPANY_INFO = {
  name: "Café Aroma",
  address: "123 Coffee Street",
  city: "Dublin",
  postcode: "D02 XY45",
  country: "Ireland",
  vat: "IE1234567T",
  phone: "+353 1 234 5678",
  email: "info@perkpointpro.ie"
};

/**
 * Generate an HTML receipt/invoice for an order
 */
export function generateReceiptHTML(order: Order, customer?: Customer): string {
  const orderDate = new Date(order.created_at);
  const orderNumber = order.id.slice(0, 8).toUpperCase();
  
  // Calculate tax rate (assuming 10% as per checkout)
  const taxRate = order.subtotal_cents > 0 
    ? (order.tax_cents / order.subtotal_cents * 100).toFixed(1)
    : '10.0';

  const items = Array.isArray(order.items) ? order.items : [];

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice ${orderNumber}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      padding: 40px 20px;
      max-width: 800px;
      margin: 0 auto;
      color: #333;
      line-height: 1.6;
    }
    .header {
      border-bottom: 3px solid #2563eb;
      padding-bottom: 20px;
      margin-bottom: 30px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .company-info h1 {
      color: #2563eb;
      font-size: 28px;
      margin-bottom: 8px;
    }
    .company-info p {
      margin: 2px 0;
      color: #666;
      font-size: 14px;
    }
    .invoice-info {
      text-align: right;
    }
    .invoice-info h2 {
      color: #2563eb;
      font-size: 24px;
      margin-bottom: 8px;
    }
    .invoice-info p {
      margin: 4px 0;
      font-size: 14px;
    }
    .invoice-info .invoice-number {
      font-weight: bold;
      font-size: 16px;
      color: #333;
    }
    .customer-info {
      background: #f8f9fa;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .customer-info h3 {
      margin-bottom: 10px;
      color: #2563eb;
      font-size: 16px;
    }
    .customer-info p {
      margin: 4px 0;
      font-size: 14px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 30px 0;
    }
    th {
      background: #2563eb;
      color: white;
      padding: 12px;
      text-align: left;
      font-weight: 600;
      font-size: 14px;
    }
    td {
      padding: 12px;
      border-bottom: 1px solid #e5e7eb;
      font-size: 14px;
    }
    tr:hover {
      background: #f9fafb;
    }
    .item-name {
      font-weight: 500;
    }
    .modifiers {
      font-size: 12px;
      color: #666;
      margin-top: 4px;
      padding-left: 12px;
    }
    .modifiers-item {
      margin: 2px 0;
    }
    .text-right {
      text-align: right;
    }
    .totals {
      margin-top: 30px;
      display: flex;
      justify-content: flex-end;
    }
    .totals-box {
      width: 350px;
      border: 2px solid #e5e7eb;
      border-radius: 8px;
      overflow: hidden;
    }
    .totals-row {
      display: flex;
      justify-content: space-between;
      padding: 12px 20px;
      border-bottom: 1px solid #e5e7eb;
      font-size: 14px;
    }
    .totals-row:last-child {
      border-bottom: none;
    }
    .totals-row.subtotal {
      background: #f9fafb;
    }
    .totals-row.tax {
      background: #f9fafb;
    }
    .totals-row.discount {
      background: #dcfce7;
      color: #166534;
      font-weight: 500;
    }
    .totals-row.total {
      background: #2563eb;
      color: white;
      font-weight: bold;
      font-size: 18px;
    }
    .footer {
      margin-top: 50px;
      padding-top: 20px;
      border-top: 2px solid #e5e7eb;
      text-align: center;
      color: #666;
      font-size: 13px;
    }
    .footer p {
      margin: 8px 0;
    }
    .vat-notice {
      background: #fef3c7;
      border: 1px solid #fbbf24;
      border-radius: 6px;
      padding: 12px;
      margin: 20px 0;
      font-size: 13px;
    }
    .order-notes {
      background: #eff6ff;
      border-left: 4px solid #2563eb;
      padding: 12px 16px;
      margin: 20px 0;
      font-size: 14px;
    }
    .order-notes strong {
      color: #2563eb;
    }
    @media print {
      body { padding: 20px; }
      tr:hover { background: transparent; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="company-info">
      <h1>${COMPANY_INFO.name}</h1>
      <p>${COMPANY_INFO.address}</p>
      <p>${COMPANY_INFO.city}, ${COMPANY_INFO.postcode}</p>
      <p>${COMPANY_INFO.country}</p>
      <p>VAT: ${COMPANY_INFO.vat}</p>
      <p>Tel: ${COMPANY_INFO.phone}</p>
      <p>Email: ${COMPANY_INFO.email}</p>
    </div>
    <div class="invoice-info">
      <h2>INVOICE / RECEIPT</h2>
      <p class="invoice-number">Order #${orderNumber}</p>
      <p><strong>Date:</strong> ${formatDate(order.created_at)}</p>
      <p><strong>Time:</strong> ${formatTime(order.created_at)}</p>
      ${order.pickup_time ? `<p><strong>Pickup:</strong> ${formatDate(order.pickup_time)} ${formatTime(order.pickup_time)}</p>` : ''}
    </div>
  </div>

  <div class="customer-info">
    <h3>Customer Information</h3>
    ${customer?.name ? `<p><strong>Name:</strong> ${customer.name}</p>` : ''}
    ${customer?.email ? `<p><strong>Email:</strong> ${customer.email}</p>` : ''}
    ${customer?.id ? `<p><strong>Customer ID:</strong> ${customer.id.slice(0, 8)}</p>` : '<p>Guest Customer</p>'}
    <p><strong>Payment Method:</strong> ${order.payment_method === 'card' ? 'Card Payment' : 'Cash on Pickup'}</p>
    <p><strong>Status:</strong> ${order.payment_status === 'paid' ? '✓ PAID' : 'UNPAID'}</p>
  </div>

  ${order.notes ? `
  <div class="order-notes">
    <strong>Special Instructions:</strong><br>
    ${order.notes}
  </div>
  ` : ''}

  <table>
    <thead>
      <tr>
        <th style="width: 50%;">Item</th>
        <th style="width: 10%; text-align: center;">Qty</th>
        <th style="width: 20%; text-align: right;">Unit Price</th>
        <th style="width: 20%; text-align: right;">Total</th>
      </tr>
    </thead>
    <tbody>
      ${items.map(item => `
        <tr>
          <td>
            <div class="item-name">${item.name}</div>
            ${item.modifiers && item.modifiers.length > 0 ? `
              <div class="modifiers">
                ${item.modifiers.map(mod => `
                  <div class="modifiers-item">
                    • ${mod.name}: ${mod.value}${mod.price_cents > 0 ? ` (+${formatMoney(mod.price_cents)})` : ''}
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </td>
          <td class="text-right" style="text-align: center;">${item.quantity}</td>
          <td class="text-right">${formatMoney(item.price_cents)}</td>
          <td class="text-right"><strong>${formatMoney(item.price_cents * item.quantity)}</strong></td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-box">
      <div class="totals-row subtotal">
        <span>Subtotal:</span>
        <span>${formatMoney(order.subtotal_cents)}</span>
      </div>
      <div class="totals-row tax">
        <span>VAT (${taxRate}%):</span>
        <span>${formatMoney(order.tax_cents)}</span>
      </div>
      ${order.points_redeemed && order.points_redeemed > 0 ? `
        <div class="totals-row discount">
          <span>Loyalty Discount (${order.points_redeemed} pts):</span>
          <span>-${formatMoney(order.points_redeemed * 5)}</span>
        </div>
      ` : ''}
      <div class="totals-row total">
        <span>TOTAL:</span>
        <span>${formatMoney(order.total_cents)}</span>
      </div>
    </div>
  </div>

  <div class="vat-notice">
    <strong>VAT Notice:</strong> This invoice includes Value Added Tax (VAT) at ${taxRate}% as required by Irish tax law.
    VAT Amount: ${formatMoney(order.tax_cents)} | Net Amount: ${formatMoney(order.subtotal_cents)}
  </div>

  ${order.points_earned && order.points_earned > 0 ? `
  <div style="background: #dcfce7; border: 1px solid #86efac; border-radius: 6px; padding: 12px; margin: 20px 0; text-align: center;">
    <strong style="color: #166534;">🎉 You earned ${order.points_earned} loyalty points with this order!</strong>
  </div>
  ` : ''}

  <div class="footer">
    <p><strong>Thank you for your order!</strong></p>
    <p>For questions or concerns, please contact us at ${COMPANY_INFO.email} or ${COMPANY_INFO.phone}</p>
    <p style="margin-top: 12px; font-size: 11px; color: #999;">
      This document serves as both an invoice and receipt for your order.
      Generated on ${new Date().toLocaleString()}
    </p>
  </div>
</body>
</html>`;
}

/**
 * Download a receipt as HTML file
 */
export function downloadReceipt(order: Order, customer?: Customer): void {
  const html = generateReceiptHTML(order, customer);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `receipt-${order.id.slice(0, 8)}-${formatDate(order.created_at).replace(/\//g, '-')}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Print a receipt (opens in new window)
 */
export function printReceipt(order: Order, customer?: Customer): void {
  const html = generateReceiptHTML(order, customer);
  const printWindow = window.open('', '_blank');
  
  if (!printWindow) {
    alert('Please allow pop-ups to print receipts');
    return;
  }
  
  printWindow.document.write(html);
  printWindow.document.close();
  
  // Wait for content to load before printing
  printWindow.onload = () => {
    printWindow.print();
  };
}

