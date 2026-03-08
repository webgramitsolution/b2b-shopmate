import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface RFQNotificationRequest {
  type?: "new_rfq" | "rfq_quoted" | "rfq_accepted" | "rfq_rejected";
  to_email?: string;
  recipient_name?: string;
  rfq_number?: string;
  product_name?: string;
  quantity?: number;
  quoted_price?: number;
  buyer_name?: string;
  company_name?: string;
  rfqNumber?: string;
  fullName?: string;
  companyName?: string;
  email?: string;
  phone?: string;
  productName?: string;
  message?: string;
  buyerType?: string;
  itemCount?: number;
}

const getEmailContent = (data: {
  type: string;
  rfq_number: string;
  product_name: string;
  quantity: number;
  buyer_name?: string;
  company_name?: string;
  email?: string;
  phone?: string;
  message?: string;
  item_count?: number;
  quoted_price?: number;
  recipient_name?: string;
}) => {
  const baseStyles = `
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
    max-width: 600px;
    margin: 0 auto;
    padding: 40px 20px;
    background-color: #f8f9fa;
  `;
  
  const cardStyles = `
    background: white;
    border-radius: 12px;
    padding: 32px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  `;

  switch (data.type) {
    case "new_rfq":
      return {
        subject: `New RFQ Request - ${data.rfq_number}`,
        html: `
          <div style="${baseStyles}">
            <div style="${cardStyles}">
              <h1 style="color: #1a1a1a; margin-bottom: 24px;">New RFQ Request 📋</h1>
              <p style="color: #666; font-size: 16px; line-height: 1.6;">A new quote request has been submitted:</p>
              <div style="background: #fef3c7; border-radius: 8px; padding: 16px; margin: 24px 0;">
                <p style="margin: 0 0 8px 0; color: #92400e;"><strong>RFQ Number:</strong> ${data.rfq_number}</p>
                <p style="margin: 0 0 8px 0; color: #92400e;"><strong>Products:</strong> ${data.item_count ? `${data.item_count} products` : data.product_name}</p>
                <p style="margin: 0 0 8px 0; color: #92400e;"><strong>Total Quantity:</strong> ${data.quantity?.toLocaleString() || 0} units</p>
                <p style="margin: 0 0 8px 0; color: #92400e;"><strong>Buyer:</strong> ${data.buyer_name || 'N/A'} (${data.company_name || 'N/A'})</p>
                <p style="margin: 0 0 8px 0; color: #92400e;"><strong>Email:</strong> ${data.email || 'N/A'}</p>
                <p style="margin: 0; color: #92400e;"><strong>Phone:</strong> ${data.phone || 'N/A'}</p>
              </div>
              ${data.message ? `<div style="background: #f3f4f6; border-radius: 8px; padding: 16px; margin: 24px 0;"><p style="margin: 0 0 8px 0; color: #374151;"><strong>Message:</strong></p><p style="margin: 0; color: #6b7280;">${data.message}</p></div>` : ''}
              <p style="color: #666; font-size: 14px;">Please log in to the admin panel to respond.</p>
            </div>
          </div>
        `,
      };

    case "rfq_quoted":
      return {
        subject: `Quote Ready - ${data.rfq_number}`,
        html: `
          <div style="${baseStyles}">
            <div style="${cardStyles}">
              <h1 style="color: #1a1a1a; margin-bottom: 24px;">Your Quote is Ready! 💰</h1>
              <p style="color: #666; font-size: 16px; line-height: 1.6;">Hi ${data.recipient_name || 'there'},<br><br>We've prepared a quote for your request <strong>${data.rfq_number}</strong>.</p>
              <div style="background: #f0fdf4; border-radius: 8px; padding: 16px; margin: 24px 0;">
                <p style="margin: 0 0 8px 0; color: #166534;"><strong>Product:</strong> ${data.product_name}</p>
                <p style="margin: 0 0 8px 0; color: #166534;"><strong>Quantity:</strong> ${data.quantity?.toLocaleString() || 0} units</p>
                <p style="margin: 0; color: #166534; font-size: 18px;"><strong>Quoted Price:</strong> $${data.quoted_price?.toLocaleString() || 'TBD'} per unit</p>
              </div>
              <p style="color: #666; font-size: 14px;">Log in to your dashboard to accept or discuss this quote.</p>
            </div>
          </div>
        `,
      };

    case "rfq_accepted":
      return {
        subject: `RFQ Accepted - ${data.rfq_number}`,
        html: `
          <div style="${baseStyles}">
            <div style="${cardStyles}">
              <h1 style="color: #1a1a1a; margin-bottom: 24px;">Quote Accepted! ✓</h1>
              <p style="color: #666; font-size: 16px; line-height: 1.6;">The quote for RFQ <strong>${data.rfq_number}</strong> has been accepted.</p>
            </div>
          </div>
        `,
      };

    default:
      return {
        subject: `RFQ Update - ${data.rfq_number}`,
        html: `<p>Your RFQ ${data.rfq_number} has been updated.</p>`,
      };
  }
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";

    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: claimsData, error: claimsError } = await authClient.auth.getClaims(authHeader.replace("Bearer ", ""));
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const body: RFQNotificationRequest = await req.json();

    // Normalize the data from different formats
    const normalizedData = {
      type: body.type || "new_rfq",
      rfq_number: String(body.rfq_number || body.rfqNumber || "").slice(0, 50),
      product_name: String(body.product_name || body.productName || "").slice(0, 500),
      quantity: Math.min(Math.max(Number(body.quantity) || 0, 0), 1000000),
      buyer_name: String(body.buyer_name || body.fullName || "").slice(0, 200),
      company_name: String(body.company_name || body.companyName || "").slice(0, 200),
      email: String(body.email || body.to_email || "").slice(0, 255),
      phone: String(body.phone || "").slice(0, 20),
      message: String(body.message || "").slice(0, 2000),
      item_count: body.itemCount,
      quoted_price: body.quoted_price,
      recipient_name: String(body.recipient_name || body.fullName || "").slice(0, 200),
    };

    if (!normalizedData.rfq_number) {
      throw new Error("Missing required field: rfq_number");
    }

    // Validate email format
    const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
    if (normalizedData.email && !emailRegex.test(normalizedData.email)) {
      throw new Error("Invalid email format");
    }

    // Sanitize HTML from text fields
    const stripHtml = (str: string) => str.replace(/<[^>]*>/g, "");
    normalizedData.buyer_name = stripHtml(normalizedData.buyer_name);
    normalizedData.company_name = stripHtml(normalizedData.company_name);
    normalizedData.product_name = stripHtml(normalizedData.product_name);
    normalizedData.message = stripHtml(normalizedData.message);
    normalizedData.recipient_name = stripHtml(normalizedData.recipient_name);

    const { subject, html } = getEmailContent(normalizedData);

    const smtpFrom = Deno.env.get("SMTP_FROM");
    const adminEmail = smtpFrom || Deno.env.get("SMTP_USER") || "";
    const toEmail = body.to_email || adminEmail;

    const smtpHost = Deno.env.get("SMTP_HOST");
    const smtpPort = Deno.env.get("SMTP_PORT") || "465";
    const smtpUser = Deno.env.get("SMTP_USER");
    const smtpPass = Deno.env.get("SMTP_PASS");

    if (!smtpHost || !smtpUser || !smtpPass) {
      throw new Error("Email configuration missing. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS secrets.");
    }

    const client = new SMTPClient({
      connection: {
        hostname: smtpHost,
        port: parseInt(smtpPort),
        tls: true,
        auth: {
          username: smtpUser,
          password: smtpPass,
        },
      },
    });

    await client.send({
      from: adminEmail,
      to: toEmail,
      subject,
      content: "auto",
      html,
    });

    await client.close();

    console.log("RFQ notification sent successfully to:", toEmail);

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending RFQ notification:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  }
});
