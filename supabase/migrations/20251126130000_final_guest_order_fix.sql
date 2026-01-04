-- Final comprehensive fix for guest orders
-- Ensure all policies work together correctly
-- The key is making sure guest orders work regardless of auth state

-- Drop all existing INSERT policies to start fresh
DROP POLICY IF EXISTS "Users can create own orders" ON public.orders;
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;
DROP POLICY IF EXISTS "Admins and staff can create orders" ON public.orders;

-- Policy 1: Authenticated customers creating their own orders
CREATE POLICY "Users can create own orders"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND customer_id IS NOT NULL
    AND auth.uid() = customer_id
    AND guest_email IS NULL
  );

-- Policy 2: Guest orders - works for ANYONE (anon or authenticated)
-- This is the key policy for guest checkout
CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
    AND TRIM(guest_email) != ''
  );

-- Policy 3: Admins and staff can create orders (recreate the original)
CREATE POLICY "Admins and staff can create orders"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin') 
    OR has_role(auth.uid(), 'staff')
    OR has_role(auth.uid(), 'manager')
  );

