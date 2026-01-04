-- Create a simple function to handle guest order creation
-- This bypasses RLS by using SECURITY DEFINER
-- Much simpler than dealing with complex RLS policies

-- Drop the function first to recreate it with correct type
DROP FUNCTION IF EXISTS create_guest_order(JSONB, INTEGER, INTEGER, INTEGER, TEXT, TIMESTAMPTZ, TEXT, TEXT, TEXT);

-- Function to create guest orders
CREATE OR REPLACE FUNCTION create_guest_order(
  p_items JSONB,
  p_subtotal_cents INTEGER,
  p_tax_cents INTEGER,
  p_total_cents INTEGER,
  p_payment_method TEXT,
  p_pickup_time TIMESTAMPTZ,
  p_guest_name TEXT,
  p_guest_email TEXT,
  p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id UUID;
BEGIN
  -- Insert the order directly (bypasses RLS due to SECURITY DEFINER)
  INSERT INTO public.orders (
    customer_id,
    items,
    subtotal_cents,
    tax_cents,
    total_cents,
    payment_method,
    pickup_time,
    notes,
    guest_name,
    guest_email,
    payment_status,
    status
  ) VALUES (
    NULL, -- customer_id is NULL for guests
    p_items,
    p_subtotal_cents,
    p_tax_cents,
    p_total_cents,
    p_payment_method::payment_method,
    p_pickup_time,
    p_notes,
    p_guest_name,
    p_guest_email,
    'unpaid',
    'pending'
  )
  RETURNING id INTO v_order_id;

  RETURN v_order_id;
END;
$$;

-- Grant execute permission to anonymous users
GRANT EXECUTE ON FUNCTION create_guest_order TO anon, authenticated;

-- Now we can simplify or remove the guest order RLS policy
-- Since the function handles it, we can make the policy more restrictive or remove it
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

