-- ============================================================================
-- 1) Restrict profiles.email exposure
-- ============================================================================
-- Drop the public SELECT policy that lets anonymous visitors enumerate emails
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Authenticated users can view non-sensitive profile data (still includes email
-- column because RLS is row-level, but we mitigate at query level via RPCs +
-- by removing anonymous access)
CREATE POLICY "Authenticated users can view profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);

-- Owners can always see their own profile (including via anon if needed)
CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- ============================================================================
-- 2) RPC: lookup a profile by email (for inviting admins to a group)
--    Only group owners may call it; returns minimal info.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.find_profile_by_email(p_email text)
RETURNS TABLE(id uuid, full_name text, email text, avatar_url text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Only allow callers who own at least one study group to look up by email
  IF NOT EXISTS (SELECT 1 FROM public.study_groups WHERE owner_id = auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT p.id, p.full_name, p.email, p.avatar_url
  FROM public.profiles p
  WHERE lower(p.email) = lower(p_email)
  LIMIT 1;
END;
$$;

GRANT EXECUTE ON FUNCTION public.find_profile_by_email(text) TO authenticated;

-- ============================================================================
-- 3) RPC: get participant emails for an event (for group owners/admins to
--    send certificate emails). Authorization scoped to the event's group.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_event_participant_contacts(p_event_id uuid)
RETURNS TABLE(id uuid, full_name text, email text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_group_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT study_group_id INTO v_group_id FROM public.events WHERE id = p_event_id;
  IF v_group_id IS NULL THEN
    RAISE EXCEPTION 'Event not found';
  END IF;

  IF NOT (public.is_group_owner(v_group_id, auth.uid())
       OR public.is_group_member(v_group_id, auth.uid())) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  RETURN QUERY
  SELECT p.id, p.full_name, p.email
  FROM public.profiles p
  JOIN public.event_registrations er ON er.user_id = p.id
  WHERE er.event_id = p_event_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_event_participant_contacts(uuid) TO authenticated;

-- ============================================================================
-- 4) Restrict user_activity ALL policy to service_role only
-- ============================================================================
DROP POLICY IF EXISTS "System can manage activity" ON public.user_activity;

CREATE POLICY "Service role can manage activity"
ON public.user_activity
FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

-- The existing "Users can view own activity" SELECT policy remains in place.

-- ============================================================================
-- 5) Realtime authorization: restrict realtime.messages to scoped channels
-- ============================================================================
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

-- Authenticated users may subscribe to event_chat-{event_id} channels only
-- if they're registered for that event OR are owner/member of the event's group.
CREATE POLICY "Event chat subscribers"
ON realtime.messages
FOR SELECT
TO authenticated
USING (
  CASE
    WHEN topic LIKE 'event-chat-%' THEN
      EXISTS (
        SELECT 1
        FROM public.event_registrations er
        WHERE er.user_id = auth.uid()
          AND er.event_id::text = substring(topic from 12)
      )
      OR EXISTS (
        SELECT 1
        FROM public.events e
        WHERE e.id::text = substring(topic from 12)
          AND (
            public.is_group_owner(e.study_group_id, auth.uid())
            OR public.is_group_member(e.study_group_id, auth.uid())
          )
      )
    -- Allow other postgres_changes channels (event_comments, notifications, etc.)
    -- Postgres-changes broadcasts already filter via the underlying table's RLS.
    ELSE true
  END
);

CREATE POLICY "Event chat broadcasters"
ON realtime.messages
FOR INSERT
TO authenticated
WITH CHECK (
  CASE
    WHEN topic LIKE 'event-chat-%' THEN
      EXISTS (
        SELECT 1
        FROM public.event_registrations er
        WHERE er.user_id = auth.uid()
          AND er.event_id::text = substring(topic from 12)
      )
      OR EXISTS (
        SELECT 1
        FROM public.events e
        WHERE e.id::text = substring(topic from 12)
          AND (
            public.is_group_owner(e.study_group_id, auth.uid())
            OR public.is_group_member(e.study_group_id, auth.uid())
          )
      )
    ELSE true
  END
);
