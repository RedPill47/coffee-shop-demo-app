-- Verify RLS is enabled and fix guest order policy
-- The issue might be that RLS is not enabled, or the policy syntax is wrong

-- First, ensure RLS is enabled on orders table
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Drop ALL existing INSERT policies to start completely fresh
DROP POLICY IF EXISTS "Users can create own orders" ON public.orders;
DROP POLICY IF EXISTS "Guests can create orders" ON public.orders;
DROP POLICY IF EXISTS "Admins and staff can create orders" ON public.orders;

-- Policy 1: Guest orders - MUST work for anon role
-- Explicitly specify TO anon to ensure it works
CREATE POLICY "Guests can create orders"
  ON public.orders
  FOR INSERT
  TO anon
  WITH CHECK (
    customer_id IS NULL
    AND guest_email IS NOT NULL
    AND guest_email != ''
  );

-- Policy 2: Authenticated users creating their own orders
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

-- Policy 3: Admins/staff/manager can create orders
CREATE POLICY "Admins and staff can create orders"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin') 
    OR has_role(auth.uid(), 'staff')
    OR has_role(auth.uid(), 'manager')
  );

