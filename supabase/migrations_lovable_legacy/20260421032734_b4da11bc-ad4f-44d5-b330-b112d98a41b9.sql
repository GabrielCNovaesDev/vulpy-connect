
-- 1. PROFILES: restrict sensitive columns
-- Drop overly permissive policy
DROP POLICY IF EXISTS "Authenticated users can view profiles" ON public.profiles;

-- Owner can still see everything (already exists: "Users can view own profile")
-- Add a policy for authenticated users to view profiles, but revoke sensitive columns at column level
CREATE POLICY "Authenticated users can view public profile fields"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- Revoke column-level SELECT on sensitive fields from authenticated, keep for owner via separate policy
REVOKE SELECT (email, newsletter_enabled, newsletter_areas, referral_code) ON public.profiles FROM authenticated;
REVOKE SELECT (email, newsletter_enabled, newsletter_areas, referral_code) ON public.profiles FROM anon;

-- Grant non-sensitive columns to authenticated users
GRANT SELECT (id, full_name, avatar_url, user_type, main_course, linkedin_url, github_url, created_at, updated_at)
ON public.profiles TO authenticated;

-- Owner needs full access to their own row - granted via service_role and the existing "Users can view own profile" policy
-- We need to grant sensitive columns back, but only the owner policy will allow row access
GRANT SELECT (email, newsletter_enabled, newsletter_areas, referral_code) ON public.profiles TO authenticated;

-- Better approach: use two policies and column grants don't help with RLS row filtering for SELECT *
-- Instead, drop and recreate with explicit column restriction via a SECURITY DEFINER view approach
-- Revert column grants
GRANT SELECT ON public.profiles TO authenticated;

-- Drop the broad policy and replace with column-aware approach using two policies
DROP POLICY IF EXISTS "Authenticated users can view public profile fields" ON public.profiles;

-- Policy 1: Owner sees everything (already exists as "Users can view own profile")
-- Policy 2: Other authenticated users see profiles but app must select only public columns
-- Since PostgreSQL RLS doesn't filter columns, use column-level privileges
REVOKE ALL ON public.profiles FROM authenticated;
REVOKE ALL ON public.profiles FROM anon;

GRANT SELECT (id, full_name, avatar_url, user_type, main_course, linkedin_url, github_url, created_at, updated_at)
ON public.profiles TO authenticated;
GRANT INSERT, UPDATE ON public.profiles TO authenticated;

-- Owner-specific access to sensitive cols requires a separate path: use a SECURITY DEFINER function
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS public.profiles
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM public.profiles WHERE id = auth.uid();
$$;

GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;

-- Re-add a SELECT policy for authenticated users (column privileges will gate sensitive fields)
CREATE POLICY "Authenticated users can view profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- 2. USER_XP: restrict writes to service role
DROP POLICY IF EXISTS "System can insert user_xp" ON public.user_xp;
DROP POLICY IF EXISTS "System can update user_xp" ON public.user_xp;

CREATE POLICY "Service role can insert user_xp"
ON public.user_xp
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Service role can update user_xp"
ON public.user_xp
FOR UPDATE
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

-- 3. NOTIFICATIONS: restrict inserts
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;

CREATE POLICY "Service role can insert notifications"
ON public.notifications
FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- 4. REALTIME: replace ELSE true with ELSE false
DROP POLICY IF EXISTS "event_chat_subscribers" ON realtime.messages;
DROP POLICY IF EXISTS "event_chat_broadcasters" ON realtime.messages;

CREATE POLICY "event_chat_subscribers"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  CASE
    WHEN realtime.topic() LIKE 'event-chat-%' THEN
      EXISTS (
        SELECT 1 FROM public.event_registrations er
        WHERE er.user_id = auth.uid()
          AND er.event_id::text = substring(realtime.topic() from 12)
      )
      OR EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id::text = substring(realtime.topic() from 12)
          AND (public.is_group_owner(e.study_group_id, auth.uid())
            OR public.is_group_member(e.study_group_id, auth.uid()))
      )
    ELSE false
  END
);

CREATE POLICY "event_chat_broadcasters"
ON realtime.messages
FOR INSERT
TO authenticated
WITH CHECK (
  CASE
    WHEN realtime.topic() LIKE 'event-chat-%' THEN
      EXISTS (
        SELECT 1 FROM public.event_registrations er
        WHERE er.user_id = auth.uid()
          AND er.event_id::text = substring(realtime.topic() from 12)
      )
      OR EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id::text = substring(realtime.topic() from 12)
          AND (public.is_group_owner(e.study_group_id, auth.uid())
            OR public.is_group_member(e.study_group_id, auth.uid()))
      )
    ELSE false
  END
);
