-- Fix payments SELECT policies to be PERMISSIVE (OR logic)
DROP POLICY "Admins can view all payments" ON public.payments;
DROP POLICY "Users can view own payments" ON public.payments;

CREATE POLICY "Admins can view all payments"
ON public.payments FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own payments"
ON public.payments FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Fix profiles SELECT policies to be PERMISSIVE (OR logic)
DROP POLICY "Admins can view all profiles" ON public.profiles;
DROP POLICY "Users can view own profile" ON public.profiles;

CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = id)