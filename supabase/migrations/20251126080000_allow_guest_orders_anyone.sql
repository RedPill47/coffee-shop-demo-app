-- Alternative approach: Make guest order policy work for anyone
-- Remove all restrictions except the essential ones
-- This should work regardless of authentication state

DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

-- Very permissive policy: allow insert if customer_id is NULL and guest_email exists
-- This works for both authenticated and anonymous users placing guest orders
CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
    AND TRIM(guest_email) != ''
  );

