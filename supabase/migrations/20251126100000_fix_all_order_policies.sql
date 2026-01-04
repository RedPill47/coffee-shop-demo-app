-- Comprehensive fix for order insert policies
-- Ensure guest orders work by fixing all related policies

-- Fix "Users can create own orders" to handle NULL cases properly
DROP POLICY IF EXISTS "Users can create own orders" ON public.orders;

CREATE POLICY "Users can create own orders"
  ON public.orders
  FOR INSERT
  WITH CHECK (
    (auth.uid() IS NOT NULL AND auth.uid() = customer_id)
    OR (auth.uid() IS NULL AND customer_id IS NULL AND guest_email IS NOT NULL)
  );

-- Also ensure guest policy exists and is simple
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
    AND LENGTH(TRIM(guest_email)) > 0
  );

