import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify user
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: authError } = await userClient.auth.getUser();
    if (authError || !userData.user) {
      return new Response(JSON.stringify({ error: "Invalid authentication" }), {
        status: 401,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    const userId = userData.user.id;
    const adminClient = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const body = await req.json();
    const { items, shipping_address, billing_address, notes, buyer_type } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return new Response(JSON.stringify({ error: "No items provided" }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }

    // Get user's role to determine pricing
    const { data: roleData } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);

    const userRole = roleData?.find((r: any) => r.role === "shop" || r.role === "retail")?.role || "retail";
    const effectiveBuyerType = buyer_type === "shop" && userRole === "shop" ? "shop" : "retail";

    // Fetch all products and variations server-side
    const productIds = [...new Set(items.map((i: any) => i.product_id))];
    const variationIds = items.filter((i: any) => i.variation_id).map((i: any) => i.variation_id);

    const { data: products, error: prodError } = await adminClient
      .from("products")
      .select("id, name, shop_price, retail_price, guest_price, shop_moq, retail_moq, is_active")
      .in("id", productIds);

    if (prodError) throw prodError;

    let variations: any[] = [];
    if (variationIds.length > 0) {
      const { data: varData, error: varError } = await adminClient
        .from("product_variations")
        .select("id, product_id, shop_price, retail_price, guest_price, shop_moq, retail_moq, size, color, is_active")
        .in("id", variationIds);
      if (varError) throw varError;
      variations = varData || [];
    }

    // Calculate prices server-side
    let subtotal = 0;
    const orderItems: any[] = [];

    for (const item of items) {
      const product = products?.find((p: any) => p.id === item.product_id);
      if (!product || !product.is_active) {
        return new Response(JSON.stringify({ error: `Product not found or inactive: ${item.product_id}` }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      }

      let unitPrice: number;
      let variationDetails: string | null = null;
      let moq: number;

      if (item.variation_id) {
        const variation = variations.find((v: any) => v.id === item.variation_id);
        if (!variation || !variation.is_active) {
          return new Response(JSON.stringify({ error: `Variation not found or inactive: ${item.variation_id}` }), {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          });
        }
        unitPrice = effectiveBuyerType === "shop" ? variation.shop_price : variation.retail_price;
        moq = effectiveBuyerType === "shop" ? (variation.shop_moq || 10) : (variation.retail_moq || 1);
        variationDetails = [variation.size, variation.color].filter(Boolean).join(" / ") || null;
      } else {
        unitPrice = effectiveBuyerType === "shop" ? product.shop_price : product.retail_price;
        moq = effectiveBuyerType === "shop" ? (product.shop_moq || 1) : (product.retail_moq || 1);
      }

      const quantity = Math.max(1, Math.floor(Number(item.quantity)));
      if (quantity < moq) {
        return new Response(JSON.stringify({ error: `Minimum order quantity for ${product.name} is ${moq}` }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      }

      const totalPrice = unitPrice * quantity;
      subtotal += totalPrice;

      orderItems.push({
        product_id: item.product_id,
        variation_id: item.variation_id || null,
        product_name: product.name,
        variation_details: variationDetails,
        quantity,
        unit_price: unitPrice,
        total_price: totalPrice,
      });
    }

    const tax = subtotal * 0.1;
    const shippingCost = subtotal > 500 ? 0 : 25;
    const total = subtotal + tax + shippingCost;

    // Create order with server-calculated values
    const { data: order, error: orderError } = await adminClient
      .from("orders")
      .insert({
        user_id: userId,
        buyer_type: effectiveBuyerType,
        subtotal,
        tax,
        shipping: shippingCost,
        total,
        status: "pending",
        shipping_address: shipping_address || null,
        billing_address: billing_address || null,
        notes: notes || null,
      })
      .select()
      .single();

    if (orderError) throw orderError;

    // Insert order items
    const itemsToInsert = orderItems.map((oi: any) => ({
      ...oi,
      order_id: order.id,
    }));

    const { error: itemsError } = await adminClient
      .from("order_items")
      .insert(itemsToInsert);

    if (itemsError) throw itemsError;

    // Create invoice
    const { error: invoiceError } = await adminClient
      .from("invoices")
      .insert({
        order_id: order.id,
        user_id: userId,
        amount: subtotal,
        tax,
        total,
      });

    if (invoiceError) {
      console.error("Invoice creation failed:", invoiceError);
      // Non-fatal: order still created
    }

    // Update coupon usage if provided
    if (body.coupon_id) {
      await adminClient.rpc("increment_coupon_usage" as any, { _coupon_id: body.coupon_id }).catch(() => {});
    }

    return new Response(
      JSON.stringify({
        success: true,
        order: {
          id: order.id,
          order_number: order.order_number,
          total,
          subtotal,
          tax,
          shipping: shippingCost,
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Create order error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to create order" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
