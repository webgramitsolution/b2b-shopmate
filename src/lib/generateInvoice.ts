import { jsPDF } from "jspdf";

interface InvoiceItem {
  name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  variation?: string;
  hsn?: string;
}

interface InvoiceData {
  invoice_number: string;
  order_number: string;
  date: string;
  buyer_name: string;
  buyer_email?: string;
  buyer_phone?: string;
  company_name?: string;
  gst_number?: string;
  shipping_address?: {
    address?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    country?: string;
  };
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  gst_percentage?: number;
  shipping: number;
  total: number;
}

function drawLine(doc: jsPDF, x1: number, y: number, x2: number, color = [200, 200, 200]) {
  doc.setDrawColor(color[0], color[1], color[2]);
  doc.setLineWidth(0.3);
  doc.line(x1, y, x2, y);
}

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function generateGSTInvoice(data: InvoiceData): jsPDF {
  const doc = new jsPDF();
  const pw = doc.internal.pageSize.getWidth();
  const m = 14; // margin
  let y = 0;

  const isGST = !!data.gst_number;
  const gstRate = data.gst_percentage || 18;
  const cgstRate = gstRate / 2;
  const sgstRate = gstRate / 2;

  // ─── HEADER BAND ───
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pw, 38, "F");

  // Accent stripe
  doc.setFillColor(249, 115, 22); // orange-500
  doc.rect(0, 38, pw, 2.5, "F");

  // Company name
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text("VendorHub", m, 16);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text("Industrial B2B Marketplace", m, 23);
  doc.text("GSTIN: 07AXXXX1234X1Z5 | CIN: U12345DL2024PTC000000", m, 28);
  doc.text("123 Business Street, New Delhi, India - 110001 | +91 7551120242 | contact@vendorhub.com", m, 33);

  // Invoice type badge on right
  doc.setFillColor(249, 115, 22);
  const badgeText = isGST ? "GST TAX INVOICE" : "TAX INVOICE";
  const badgeW = doc.getTextWidth(badgeText) + 14;
  doc.roundedRect(pw - m - badgeW, 8, badgeW, 10, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text(badgeText, pw - m - badgeW / 2, 14.5, { align: "center" });

  // ─── INVOICE META ───
  y = 48;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139); // slate-500

  const metaX = pw - m;
  doc.text(`Invoice No:`, metaX - 55, y);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text(data.invoice_number, metaX, y, { align: "right" });

  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text(`Order No:`, metaX - 55, y);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text(data.order_number, metaX, y, { align: "right" });

  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text(`Date:`, metaX - 55, y);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text(data.date, metaX, y, { align: "right" });

  // ─── BILL TO / SHIP TO ───
  y = 48;
  // Bill To box
  doc.setFillColor(248, 250, 252); // slate-50
  doc.roundedRect(m, y, (pw - 2 * m - 6) / 2, 40, 2, 2, "F");
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(m, y, (pw - 2 * m - 6) / 2, 40, 2, 2, "S");

  const boxW = (pw - 2 * m - 6) / 2;
  let by = y + 6;
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(249, 115, 22);
  doc.text("BILL TO", m + 5, by);
  by += 5;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);
  doc.text(data.buyer_name, m + 5, by);
  by += 4.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  if (data.company_name) { doc.text(data.company_name, m + 5, by); by += 4; }
  if (data.gst_number) { doc.text(`GSTIN: ${data.gst_number}`, m + 5, by); by += 4; }
  if (data.buyer_email) { doc.text(data.buyer_email, m + 5, by); by += 4; }
  if (data.buyer_phone) { doc.text(`Ph: ${data.buyer_phone}`, m + 5, by); by += 4; }

  // Ship To box
  const shipX = m + boxW + 6;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(shipX, y, boxW, 40, 2, 2, "F");
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(shipX, y, boxW, 40, 2, 2, "S");

  if (data.shipping_address) {
    let sy = y + 6;
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(249, 115, 22);
    doc.text("SHIP TO", shipX + 5, sy);
    sy += 5;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text(data.buyer_name, shipX + 5, sy);
    sy += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    const addr = data.shipping_address;
    if (addr.address) { doc.text(addr.address, shipX + 5, sy); sy += 4; }
    const cityLine = [addr.city, addr.state, addr.postal_code].filter(Boolean).join(", ");
    if (cityLine) { doc.text(cityLine, shipX + 5, sy); sy += 4; }
    if (addr.country) { doc.text(addr.country, shipX + 5, sy); }
  }

  // ─── ITEMS TABLE ───
  y = 95;

  // Table header
  doc.setFillColor(15, 23, 42);
  doc.rect(m, y, pw - 2 * m, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");

  const cols = isGST
    ? { desc: m + 3, hsn: m + 68, qty: m + 85, rate: m + 100, amt: m + 118, cgst: m + 136, sgst: m + 153, total: m + 168 }
    : { desc: m + 3, qty: m + 100, rate: m + 120, total: m + 155 };

  if (isGST) {
    doc.text("ITEM DESCRIPTION", cols.desc, y + 6);
    doc.text("HSN", cols.hsn!, y + 6);
    doc.text("QTY", cols.qty, y + 6);
    doc.text("RATE", cols.rate, y + 6);
    doc.text("AMOUNT", cols.amt!, y + 6);
    doc.text(`CGST ${cgstRate}%`, cols.cgst!, y + 6);
    doc.text(`SGST ${sgstRate}%`, cols.sgst!, y + 6);
    doc.text("TOTAL", cols.total, y + 6);
  } else {
    doc.text("ITEM DESCRIPTION", cols.desc, y + 6);
    doc.text("QTY", cols.qty, y + 6);
    doc.text("UNIT PRICE", cols.rate, y + 6);
    doc.text("TOTAL", cols.total, y + 6);
  }

  y += 9;

  // Table rows
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);

  data.items.forEach((item, idx) => {
    if (y > 255) { doc.addPage(); y = 20; }

    const rowH = item.variation ? 13 : 8;
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(m, y, pw - 2 * m, rowH, "F");
    }

    doc.setTextColor(15, 23, 42);
    const itemName = item.name.length > 35 ? item.name.substring(0, 32) + "..." : item.name;

    if (isGST) {
      const cgstAmt = item.total_price * (cgstRate / 100);
      const sgstAmt = item.total_price * (sgstRate / 100);
      const lineTotal = item.total_price + cgstAmt + sgstAmt;

      doc.setFont("helvetica", "bold");
      doc.text(itemName, cols.desc, y + 5.5);
      doc.setFont("helvetica", "normal");
      doc.text(item.hsn || "-", cols.hsn!, y + 5.5);
      doc.text(String(item.quantity), cols.qty, y + 5.5);
      doc.text(formatINR(item.unit_price), cols.rate, y + 5.5);
      doc.text(formatINR(item.total_price), cols.amt!, y + 5.5);
      doc.text(formatINR(cgstAmt), cols.cgst!, y + 5.5);
      doc.text(formatINR(sgstAmt), cols.sgst!, y + 5.5);
      doc.setFont("helvetica", "bold");
      doc.text(formatINR(lineTotal), cols.total, y + 5.5);
    } else {
      doc.setFont("helvetica", "bold");
      doc.text(itemName, cols.desc, y + 5.5);
      doc.setFont("helvetica", "normal");
      doc.text(String(item.quantity), cols.qty, y + 5.5);
      doc.text(formatINR(item.unit_price), cols.rate, y + 5.5);
      doc.setFont("helvetica", "bold");
      doc.text(formatINR(item.total_price), cols.total, y + 5.5);
    }

    if (item.variation) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`Variant: ${item.variation}`, cols.desc, y + 10);
      doc.setFontSize(7.5);
    }

    y += rowH;
  });

  // Bottom line of table
  drawLine(doc, m, y, pw - m, [15, 23, 42]);

  // ─── SUMMARY ───
  y += 8;
  const sumX = pw - m - 70;
  const valX = pw - m;

  const drawSummaryRow = (label: string, value: string, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(bold ? 9 : 8);
    doc.setTextColor(bold ? 15 : 100, bold ? 23 : 116, bold ? 42 : 139);
    doc.text(label, sumX, y);
    doc.setTextColor(15, 23, 42);
    doc.text(value, valX, y, { align: "right" });
    y += bold ? 7 : 5.5;
  };

  drawSummaryRow("Subtotal", formatINR(data.subtotal));

  if (isGST) {
    const cgstTotal = data.subtotal * (cgstRate / 100);
    const sgstTotal = data.subtotal * (sgstRate / 100);
    drawSummaryRow(`CGST @ ${cgstRate}%`, formatINR(cgstTotal));
    drawSummaryRow(`SGST @ ${sgstRate}%`, formatINR(sgstTotal));
  } else {
    drawSummaryRow("Tax", formatINR(data.tax));
  }

  drawSummaryRow("Shipping", data.shipping === 0 ? "FREE" : formatINR(data.shipping));

  y += 2;
  // Total bar
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(sumX - 5, y - 3, valX - sumX + 10, 12, 2, 2, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL", sumX, y + 5);
  doc.text(formatINR(data.total), valX + 2, y + 5, { align: "right" });

  // ─── AMOUNT IN WORDS ───
  y += 20;
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(100, 116, 139);
  doc.text("Amount in Words:", m, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(15, 23, 42);
  doc.text(numberToWords(Math.round(data.total)) + " Rupees Only", m + 30, y);

  // ─── TERMS & BANK DETAILS ───
  y += 12;
  drawLine(doc, m, y, pw - m, [226, 232, 240]);
  y += 6;

  // Bank details
  doc.setFontSize(7);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(249, 115, 22);
  doc.text("BANK DETAILS", m, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(71, 85, 105);
  doc.text("Bank: State Bank of India | A/C: 123456789012 | IFSC: SBIN0001234 | Branch: Connaught Place, Delhi", m, y);

  // Terms
  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setTextColor(249, 115, 22);
  doc.text("TERMS & CONDITIONS", m, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(71, 85, 105);
  doc.text("1. Payment due within 30 days from invoice date.", m, y); y += 4;
  doc.text("2. Goods once sold will not be taken back or exchanged.", m, y); y += 4;
  doc.text("3. Interest @ 18% p.a. will be charged on delayed payments.", m, y); y += 4;
  doc.text("4. Subject to Delhi jurisdiction only.", m, y);

  // Signature area
  y += 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text("For VendorHub", pw - m - 40, y);
  y += 12;
  drawLine(doc, pw - m - 55, y, pw - m, [15, 23, 42]);
  y += 4;
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 116, 139);
  doc.text("Authorized Signatory", pw - m - 40, y);

  // Footer
  const footerY = doc.internal.pageSize.getHeight() - 8;
  doc.setFillColor(248, 250, 252);
  doc.rect(0, footerY - 4, pw, 12, "F");
  drawLine(doc, 0, footerY - 4, pw, [226, 232, 240]);
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  doc.text("This is a computer-generated invoice and does not require a physical signature.", pw / 2, footerY, { align: "center" });

  return doc;
}

function numberToWords(num: number): string {
  if (num === 0) return "Zero";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convert(n: number): string {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " and " + convert(n % 100) : "");
    if (n < 100000) return convert(Math.floor(n / 1000)) + " Thousand" + (n % 1000 ? " " + convert(n % 1000) : "");
    if (n < 10000000) return convert(Math.floor(n / 100000)) + " Lakh" + (n % 100000 ? " " + convert(n % 100000) : "");
    return convert(Math.floor(n / 10000000)) + " Crore" + (n % 10000000 ? " " + convert(n % 10000000) : "");
  }
  return convert(num);
}
