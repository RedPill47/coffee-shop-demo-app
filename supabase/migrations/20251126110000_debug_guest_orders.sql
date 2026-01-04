-- Debug and fix guest order policies
-- The issue might be that policies are too restrictive or conflicting
-- Let's create a very simple, permissive policy that definitely works

-- First, let's see what we have and clean up
DROP POLICY IF EXISTS "Users can create own orders" ON public.orders;
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

-- Create a simple policy for authenticated users
CREATE POLICY "Users can create own orders"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = customer_id
  );

-- Create a very simple guest policy - no restrictions except the essential ones
CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  TO anon
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
  );

