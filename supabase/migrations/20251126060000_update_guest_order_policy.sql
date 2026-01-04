-- Update "Guests can create orders" policy to be more permissive
-- Simplified to only check customer_id IS NULL and guest_email IS NOT NULL
-- This works for both anonymous and authenticated users who want to place guest orders
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
  );

