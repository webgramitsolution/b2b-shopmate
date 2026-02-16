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

export function generateGSTInvoice(data: InvoiceData): jsPDF {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  let y = 15;

  // Header - Company Info
  doc.setFillColor(30, 41, 59); // slate-800
  doc.rect(0, 0, pageWidth, 40, "F");
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("VendorHub", margin, 18);
  
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("Industrial B2B Marketplace", margin, 25);
  doc.text("GSTIN: 07AXXXX1234X1Z5 | contact@vendorhub.com | +91 7551120242", margin, 31);
  doc.text("123 Business Street, New Delhi, India - 110001", margin, 37);
  
  // Invoice Title
  y = 45;
  doc.setTextColor(30, 41, 59);
  
  const isGST = !!data.gst_number;
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(isGST ? "GST TAX INVOICE" : "INVOICE", pageWidth - margin, y, { align: "right" });
  
  y += 10;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text(`Invoice No: ${data.invoice_number}`, pageWidth - margin, y, { align: "right" });
  y += 5;
  doc.text(`Order No: ${data.order_number}`, pageWidth - margin, y, { align: "right" });
  y += 5;
  doc.text(`Date: ${data.date}`, pageWidth - margin, y, { align: "right" });
  
  // Bill To
  y = 55;
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("BILL TO:", margin, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(data.buyer_name, margin, y);
  if (data.company_name) { y += 5; doc.text(data.company_name, margin, y); }
  if (data.gst_number) { y += 5; doc.text(`GSTIN: ${data.gst_number}`, margin, y); }
  if (data.buyer_email) { y += 5; doc.text(data.buyer_email, margin, y); }
  if (data.buyer_phone) { y += 5; doc.text(`Phone: ${data.buyer_phone}`, margin, y); }
  
  // Ship To
  if (data.shipping_address) {
    const shipX = pageWidth / 2;
    let sy = 55;
    doc.setFont("helvetica", "bold");
    doc.text("SHIP TO:", shipX, sy);
    sy += 6;
    doc.setFont("helvetica", "normal");
    const addr = data.shipping_address;
    if (addr.address) { doc.text(addr.address, shipX, sy); sy += 5; }
    const cityLine = [addr.city, addr.state, addr.postal_code].filter(Boolean).join(", ");
    if (cityLine) { doc.text(cityLine, shipX, sy); sy += 5; }
    if (addr.country) { doc.text(addr.country, shipX, sy); }
  }
  
  // Items Table
  y = Math.max(y, 90) + 10;
  
  const gstRate = data.gst_percentage || 18;
  const cgstRate = gstRate / 2;
  const sgstRate = gstRate / 2;
  
  // Table Header
  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(margin, y, pageWidth - 2 * margin, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(30, 41, 59);
  
  const cols = isGST
    ? [margin + 2, margin + 70, margin + 85, margin + 100, margin + 118, margin + 138, margin + 158]
    : [margin + 2, margin + 90, margin + 110, margin + 140];
  
  if (isGST) {
    doc.text("Item Description", cols[0], y + 5.5);
    doc.text("Qty", cols[1], y + 5.5);
    doc.text("Rate", cols[2], y + 5.5);
    doc.text("Amount", cols[3], y + 5.5);
    doc.text(`CGST ${cgstRate}%`, cols[4], y + 5.5);
    doc.text(`SGST ${sgstRate}%`, cols[5], y + 5.5);
    doc.text("Total", cols[6], y + 5.5);
  } else {
    doc.text("Item Description", cols[0], y + 5.5);
    doc.text("Qty", cols[1], y + 5.5);
    doc.text("Unit Price", cols[2], y + 5.5);
    doc.text("Total", cols[3], y + 5.5);
  }
  
  y += 8;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  
  data.items.forEach((item, idx) => {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    
    const bgColor = idx % 2 === 0 ? 255 : 248;
    doc.setFillColor(bgColor, bgColor, bgColor);
    doc.rect(margin, y, pageWidth - 2 * margin, 7, "F");
    
    doc.setTextColor(30, 41, 59);
    const itemName = item.name.length > 40 ? item.name.substring(0, 37) + "..." : item.name;
    
    if (isGST) {
      const cgstAmt = item.total_price * (cgstRate / 100);
      const sgstAmt = item.total_price * (sgstRate / 100);
      const lineTotal = item.total_price + cgstAmt + sgstAmt;
      
      doc.text(itemName, cols[0], y + 5);
      doc.text(String(item.quantity), cols[1], y + 5);
      doc.text(`₹${item.unit_price.toLocaleString("en-IN")}`, cols[2], y + 5);
      doc.text(`₹${item.total_price.toLocaleString("en-IN")}`, cols[3], y + 5);
      doc.text(`₹${cgstAmt.toFixed(2)}`, cols[4], y + 5);
      doc.text(`₹${sgstAmt.toFixed(2)}`, cols[5], y + 5);
      doc.text(`₹${lineTotal.toFixed(2)}`, cols[6], y + 5);
    } else {
      doc.text(itemName, cols[0], y + 5);
      doc.text(String(item.quantity), cols[1], y + 5);
      doc.text(`₹${item.unit_price.toLocaleString("en-IN")}`, cols[2], y + 5);
      doc.text(`₹${item.total_price.toLocaleString("en-IN")}`, cols[3], y + 5);
    }
    
    if (item.variation) {
      y += 7;
      doc.setFontSize(6);
      doc.setTextColor(120, 120, 120);
      doc.text(`Variant: ${item.variation}`, cols[0], y + 4);
      doc.setFontSize(8);
    }
    
    y += 7;
  });
  
  // Separator line
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y + 2, pageWidth - margin, y + 2);
  y += 8;
  
  // Summary
  const summaryX = pageWidth - margin - 60;
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  
  doc.text("Subtotal:", summaryX, y);
  doc.setTextColor(30, 41, 59);
  doc.text(`₹${data.subtotal.toLocaleString("en-IN")}`, pageWidth - margin, y, { align: "right" });
  y += 6;
  
  if (isGST) {
    const cgstTotal = data.subtotal * (cgstRate / 100);
    const sgstTotal = data.subtotal * (sgstRate / 100);
    
    doc.setTextColor(100, 100, 100);
    doc.text(`CGST (${cgstRate}%):`, summaryX, y);
    doc.setTextColor(30, 41, 59);
    doc.text(`₹${cgstTotal.toFixed(2)}`, pageWidth - margin, y, { align: "right" });
    y += 6;
    
    doc.setTextColor(100, 100, 100);
    doc.text(`SGST (${sgstRate}%):`, summaryX, y);
    doc.setTextColor(30, 41, 59);
    doc.text(`₹${sgstTotal.toFixed(2)}`, pageWidth - margin, y, { align: "right" });
    y += 6;
  } else {
    doc.setTextColor(100, 100, 100);
    doc.text("Tax:", summaryX, y);
    doc.setTextColor(30, 41, 59);
    doc.text(`₹${data.tax.toLocaleString("en-IN")}`, pageWidth - margin, y, { align: "right" });
    y += 6;
  }
  
  doc.setTextColor(100, 100, 100);
  doc.text("Shipping:", summaryX, y);
  doc.setTextColor(30, 41, 59);
  doc.text(data.shipping === 0 ? "Free" : `₹${data.shipping.toLocaleString("en-IN")}`, pageWidth - margin, y, { align: "right" });
  y += 8;
  
  // Total
  doc.setFillColor(30, 41, 59);
  doc.rect(summaryX - 5, y - 3, pageWidth - margin - summaryX + 5, 10, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL:", summaryX, y + 4);
  doc.text(`₹${data.total.toLocaleString("en-IN")}`, pageWidth - margin, y + 4, { align: "right" });
  
  // Footer
  y += 25;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text("This is a computer-generated invoice and does not require a physical signature.", margin, y);
  y += 4;
  doc.text("Terms: Payment due within 30 days. For queries, contact support@vendorhub.com", margin, y);
  
  return doc;
}
