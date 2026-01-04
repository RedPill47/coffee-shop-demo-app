-- Revert the tightened customer order insert policy back to original
-- This allows customers to create orders without the strict role check
-- The original policy was simpler and worked for guest checkout

DROP POLICY IF EXISTS "Users can create own orders" ON public.orders;

CREATE POLICY "Users can create own orders"
  ON public.orders
  FOR INSERT
  WITH CHECK (
    auth.uid() = customer_id
  );

-- Ensure "Guests can create orders" policy exists
-- This allows anonymous users (guests) to create orders with guest info
-- Using FOR ALL roles but checking auth.uid() IS NULL in the condition
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NULL
    AND customer_id IS NULL
    AND guest_email IS NOT NULL
  );

