-- Ultra-simple guest order policy
-- Remove all complexity and just allow guest orders if the conditions are met
-- This should definitely work

-- Drop and recreate guest policy with absolute minimum conditions
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

-- Simplest possible policy: if customer_id is NULL and guest_email exists, allow it
-- No role restrictions, no auth.uid() checks - just the data conditions
CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
  );

