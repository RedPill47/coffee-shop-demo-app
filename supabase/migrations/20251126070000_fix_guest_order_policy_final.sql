-- Final fix for guest order policy
-- The issue is that RLS policies are evaluated with OR logic
-- We need to ensure the guest policy explicitly allows anonymous inserts
-- Make it permissive and very explicit

-- Drop all existing guest policies
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

-- Create a permissive policy that explicitly allows guest orders
-- This policy will allow ANY insert where customer_id is NULL and guest_email is provided
-- For INSERT policies, only WITH CHECK is allowed (no USING clause)
CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
    AND guest_email != ''
  );

