
-- Fix: restrict xp_transactions INSERT to service role
DROP POLICY IF EXISTS "System can insert transactions" ON public.xp_transactions;
CREATE POLICY "Service role can insert transactions"
ON public.xp_transactions
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- Fix: drop legacy realtime.messages policies that fall back to ELSE true
DROP POLICY IF EXISTS "Event chat subscribers" ON realtime.messages;
DROP POLICY IF EXISTS "Event chat broadcasters" ON realtime.messages;
