CREATE OR REPLACE FUNCTION public.persist_checkout(
  order_data jsonb, items_data jsonb, coupon_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  saved_order public.orders;
  coupon public.coupons;
  cart_subtotal numeric;
  tax_amount numeric;
  shipping_amount numeric;
  discount numeric := 0;
  eligible_subtotal numeric;
BEGIN
  SELECT sum(item.unit_price * item.quantity)
  INTO cart_subtotal
  FROM jsonb_to_recordset(items_data) AS item(unit_price numeric, quantity integer);

  IF cart_subtotal IS NULL OR cart_subtotal < 0 THEN
    RAISE EXCEPTION 'Invalid checkout items';
  END IF;

  tax_amount := round(cart_subtotal * 0.10, 2);
  shipping_amount := CASE WHEN cart_subtotal > 500 THEN 0 ELSE 25 END;

  IF coupon_id IS NOT NULL THEN
    SELECT * INTO coupon FROM public.coupons WHERE id = coupon_id FOR UPDATE;
    SELECT coalesce(sum(item.unit_price * item.quantity), 0)
    INTO eligible_subtotal
    FROM jsonb_to_recordset(items_data) AS item(product_id uuid, unit_price numeric, quantity integer)
    JOIN public.products AS product ON product.id = item.product_id
    WHERE coupon.category_id IS NULL OR product.category_id = coupon.category_id;

    IF coupon.id IS NULL OR coupon.is_active IS DISTINCT FROM true
       OR coupon.starts_at > now() OR coupon.expires_at <= now()
       OR coalesce(coupon.used_count, 0) >= coupon.usage_limit
       OR cart_subtotal < coalesce(coupon.min_order_amount, 0)
       OR eligible_subtotal <= 0 THEN
      RAISE EXCEPTION USING ERRCODE = 'P2001', MESSAGE = 'This coupon is no longer available for your cart.';
    END IF;

    discount := CASE WHEN coupon.discount_type = 'percentage'
      THEN eligible_subtotal * coupon.discount_value / 100
      ELSE coupon.discount_value END;
    discount := round(greatest(0, least(discount, eligible_subtotal, coupon.max_discount_amount)), 2);
    UPDATE public.coupons SET used_count = coalesce(used_count, 0) + 1 WHERE id = coupon_id;
  END IF;

  INSERT INTO public.orders (user_id, buyer_type, subtotal, tax, shipping, total, status,
                            shipping_address, billing_address, notes)
  VALUES ((order_data->>'user_id')::uuid, (order_data->>'buyer_type')::public.app_role,
          cart_subtotal, tax_amount, shipping_amount, cart_subtotal + tax_amount + shipping_amount - discount,
          'pending', order_data->'shipping_address', order_data->'billing_address', order_data->>'notes')
  RETURNING * INTO saved_order;

  INSERT INTO public.order_items (order_id, product_id, variation_id, product_name,
                                  variation_details, quantity, unit_price, total_price)
  SELECT saved_order.id, product_id, variation_id, product_name,
         variation_details, quantity, unit_price, unit_price * quantity
  FROM jsonb_to_recordset(items_data) AS item(product_id uuid, variation_id uuid, product_name text,
                                         variation_details text, quantity integer, unit_price numeric);

  INSERT INTO public.invoices (order_id, user_id, amount, tax, total)
  VALUES (saved_order.id, saved_order.user_id, saved_order.subtotal, saved_order.tax, saved_order.total);

  RETURN jsonb_build_object('id', saved_order.id, 'order_number', saved_order.order_number,
    'subtotal', saved_order.subtotal, 'tax', saved_order.tax, 'shipping', saved_order.shipping,
    'total', saved_order.total, 'discount', discount);
END;
$$;

REVOKE ALL ON FUNCTION public.persist_checkout(jsonb, jsonb, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.persist_checkout(jsonb, jsonb, uuid) TO service_role;

DROP POLICY IF EXISTS "Users can create orders" ON public.orders;
DROP POLICY IF EXISTS "Users can insert order items" ON public.order_items;

CREATE INDEX IF NOT EXISTS idx_invoices_order ON public.invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_user_created ON public.invoices(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rfq_items_rfq ON public.rfq_items(rfq_id);
