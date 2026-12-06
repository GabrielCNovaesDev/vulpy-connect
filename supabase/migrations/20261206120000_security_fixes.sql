-- Security fixes for holes inherited from the Lovable schema.
--
-- 1. register_for_event: browser callers could pass p_payment_status = 'paid'
--    (free registration in paid events) and any p_user_id. Now only the
--    service role (Mercado Pago webhook) sets the status; signed-in users can
--    only register themselves, in free, open events.
-- 2. add_user_xp: anyone could grant any amount of XP to anyone. Now only the
--    service role can call it; the referral reward moved into handle_new_user.
-- 3. perform_checkin: any p_user_id was accepted, at any time. Now users can
--    only check themselves in, with a valid registration, from 2h before the
--    event while it is published/ongoing.
-- 4. Direct INSERT/UPDATE on event_registrations and INSERT on referrals from
--    the browser are no longer allowed (they bypassed the rules above).
-- 5. Internal-only helpers are no longer callable through the public API.

CREATE OR REPLACE FUNCTION public.is_service_role()
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  -- Based on the request JWT only. Don't use current_user: inside SECURITY
  -- DEFINER functions it is the function owner, which would trust every caller.
  SELECT coalesce(auth.role(), '') = 'service_role';
$function$;

-- 1. register_for_event ------------------------------------------------------
CREATE OR REPLACE FUNCTION public.register_for_event(p_event_id uuid, p_user_id uuid, p_payment_status text DEFAULT 'pending'::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event record;
  v_current_count integer;
  v_status text;
BEGIN
  -- Lock the event row to prevent race conditions
  SELECT max_participants, price, status, visibility, study_group_id
    INTO v_event
  FROM events WHERE id = p_event_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  IF public.is_service_role() THEN
    v_status := p_payment_status;
  ELSE
    IF auth.uid() IS NULL OR p_user_id IS DISTINCT FROM auth.uid() THEN
      RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
    END IF;
    IF v_event.status NOT IN ('published', 'ongoing') THEN
      RAISE EXCEPTION 'Event is not open for registration' USING ERRCODE = '42501';
    END IF;
    IF v_event.visibility = 'internal'
       AND NOT (is_group_owner(v_event.study_group_id, auth.uid())
                OR is_group_member(v_event.study_group_id, auth.uid())) THEN
      RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
    END IF;
    IF COALESCE(v_event.price, 0) > 0 THEN
      RAISE EXCEPTION 'Paid events require payment' USING ERRCODE = '42501';
    END IF;
    v_status := 'free';
  END IF;

  SELECT COUNT(*) INTO v_current_count
  FROM event_registrations WHERE event_id = p_event_id;

  IF v_event.max_participants IS NOT NULL AND v_current_count >= v_event.max_participants THEN
    RETURN FALSE;
  END IF;

  INSERT INTO event_registrations (event_id, user_id, payment_status)
  VALUES (p_event_id, p_user_id, v_status)
  ON CONFLICT (event_id, user_id) DO UPDATE
    SET payment_status = EXCLUDED.payment_status
    WHERE public.is_service_role();

  RETURN TRUE;
END;
$function$;

-- 3. perform_checkin ---------------------------------------------------------
CREATE OR REPLACE FUNCTION public.perform_checkin(p_event_id uuid, p_user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event record;
  v_reg record;
BEGIN
  IF NOT public.is_service_role()
     AND (auth.uid() IS NULL OR p_user_id IS DISTINCT FROM auth.uid()) THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  SELECT event_date, status INTO v_event FROM events WHERE id = p_event_id;
  IF NOT FOUND OR v_event.status NOT IN ('published', 'ongoing') THEN
    RETURN FALSE;
  END IF;
  IF now() < v_event.event_date - interval '2 hours' THEN
    RETURN FALSE;
  END IF;

  SELECT payment_status, checked_in INTO v_reg
  FROM event_registrations
  WHERE event_id = p_event_id AND user_id = p_user_id;

  IF NOT FOUND OR COALESCE(v_reg.payment_status, 'pending') = 'pending' THEN
    RETURN FALSE;
  END IF;

  IF v_reg.checked_in THEN
    RETURN TRUE;
  END IF;

  UPDATE event_registrations
  SET checked_in = TRUE, checked_in_at = now()
  WHERE event_id = p_event_id AND user_id = p_user_id;

  PERFORM public.update_user_streak(p_user_id);

  RETURN TRUE;
END;
$function$;

-- 2. Referral reward on signup (replaces the browser call to add_user_xp) ----
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user_type user_type := COALESCE((NEW.raw_user_meta_data ->> 'user_type')::user_type, 'student');
  v_ref_code text := lower(trim(NEW.raw_user_meta_data ->> 'referred_by_code'));
  v_referrer uuid;
BEGIN
  INSERT INTO public.profiles (id, email, full_name, user_type)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email),
    v_user_type
  );

  -- If study_group type, also create study_groups record atomically
  IF v_user_type = 'study_group' THEN
    INSERT INTO public.study_groups (owner_id, name, area)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data ->> 'group_name', 'Novo Grupo'),
      COALESCE(NEW.raw_user_meta_data ->> 'group_area', 'Geral')
    );
  END IF;

  -- Referral: only student signups, only once per account (referred_id is unique)
  IF v_user_type = 'student' AND v_ref_code IS NOT NULL AND v_ref_code <> '' THEN
    BEGIN
      SELECT id INTO v_referrer FROM public.profiles
      WHERE referral_code = v_ref_code AND id <> NEW.id;

      IF v_referrer IS NOT NULL THEN
        INSERT INTO public.referrals (referrer_id, referred_id, xp_rewarded)
        VALUES (v_referrer, NEW.id, true);
        PERFORM public.add_user_xp(v_referrer, 200, 'referral', NEW.id, 'Indicação de novo usuário');
      END IF;
    EXCEPTION WHEN OTHERS THEN
      -- Never block a signup because of a referral problem
      RAISE WARNING 'referral failed for %: %', NEW.id, SQLERRM;
    END;
  END IF;

  RETURN NEW;
END;
$function$;

-- 4. Close direct-write paths ------------------------------------------------
DROP POLICY IF EXISTS "Users can register for events" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can update own registration" ON public.event_registrations;
DROP POLICY IF EXISTS "Referred user can register their referral" ON public.referrals;

-- 5. Internal-only functions: not callable from the public API ---------------
REVOKE EXECUTE ON FUNCTION public.add_user_xp(uuid, integer, text, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.compute_top_viewer(text, date, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.recompute_group_achievements(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_user_streak(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.add_user_xp(uuid, integer, text, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.compute_top_viewer(text, date, date) TO service_role;
GRANT EXECUTE ON FUNCTION public.recompute_group_achievements(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.update_user_streak(uuid) TO service_role;

-- Anonymous visitors don't register or check in.
REVOKE EXECUTE ON FUNCTION public.register_for_event(uuid, uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.perform_checkin(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_for_event(uuid, uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.perform_checkin(uuid, uuid) TO authenticated, service_role;

-- Lint fix: calculate_level had a mutable search_path.
ALTER FUNCTION public.calculate_level(integer) SET search_path TO 'public';
