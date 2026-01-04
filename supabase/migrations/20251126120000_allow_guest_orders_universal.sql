-- Universal fix: Allow guest orders for ANY role (anon or authenticated)
-- The issue might be that Supabase client has a session even when user appears logged out
-- So we make the policy work for both anon and authenticated roles

-- Clean up all existing policies
DROP POLICY IF EXISTS "Users can create own orders" ON public.orders;
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;

-- Policy 1: Authenticated users creating their own orders
CREATE POLICY "Users can create own orders"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND auth.uid() = customer_id
  );

-- Policy 2: Guest orders (works for both anon and authenticated users)
-- This allows ANYONE to create an order with customer_id = NULL and guest_email
CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
    AND guest_email != ''
  );

