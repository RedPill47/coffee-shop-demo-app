-- Make guest orders policy truly permissive
-- Ensure it works by making it explicit and checking all conditions
-- Remove any role restrictions and make it work for everyone

DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

-- Create a permissive policy (default) that allows guest orders
-- This policy will match when customer_id is NULL and guest_email is provided
-- No role restrictions - works for anon, authenticated, service_role, etc.
-- Policies are permissive by default, no need to specify
CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
    AND LENGTH(TRIM(guest_email)) > 0
  );

