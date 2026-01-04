-- Fix "Guests can create orders" policy to work for all roles
-- Remove the TO anon restriction so it works regardless of how the client connects
-- Make it permissive and explicit about guest orders
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
  );

