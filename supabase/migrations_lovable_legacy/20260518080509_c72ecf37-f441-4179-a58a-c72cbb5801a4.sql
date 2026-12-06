
-- ============================================================
-- 1. EVENTS: visibility (public/internal)
-- ============================================================
DO $$ BEGIN
  CREATE TYPE public.event_visibility AS ENUM ('public', 'internal');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS visibility public.event_visibility NOT NULL DEFAULT 'public';

CREATE INDEX IF NOT EXISTS idx_events_visibility ON public.events(visibility);

-- Update SELECT policy: internal events only visible to group team
DROP POLICY IF EXISTS "Anyone can view published events" ON public.events;
CREATE POLICY "Public events are viewable by everyone"
ON public.events
FOR SELECT
USING (
  status = ANY (ARRAY['published'::event_status, 'ongoing'::event_status, 'completed'::event_status])
  AND visibility = 'public'
);

CREATE POLICY "Internal events viewable by group team"
ON public.events
FOR SELECT
USING (
  visibility = 'internal'
  AND (
    public.is_group_owner(study_group_id, auth.uid())
    OR public.is_group_member(study_group_id, auth.uid())
  )
);

-- ============================================================
-- 2. GROUP_MEMBERS: add 'member' role + permission helper
-- ============================================================
ALTER TABLE public.group_members
  DROP CONSTRAINT IF EXISTS group_members_role_check;

ALTER TABLE public.group_members
  ADD CONSTRAINT group_members_role_check
  CHECK (role IN ('owner', 'admin', 'member'));

-- New permission: can the user edit group config / manage team / create public events?
CREATE OR REPLACE FUNCTION public.can_manage_group(_group_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.study_groups WHERE id = _group_id AND owner_id = _user_id
  ) OR EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = _group_id AND user_id = _user_id AND role IN ('owner','admin')
  );
$$;

-- Tighten events ALL policy: only owner/admin may write; members keep read via is_group_member
DROP POLICY IF EXISTS "Group owners and admins can manage events" ON public.events;
CREATE POLICY "Group managers can manage events"
ON public.events
FOR ALL
USING (public.can_manage_group(study_group_id, auth.uid()))
WITH CHECK (public.can_manage_group(study_group_id, auth.uid()));

-- ============================================================
-- 3. EVENT_REGISTRATIONS: auto_enrolled flag
-- ============================================================
ALTER TABLE public.event_registrations
  ADD COLUMN IF NOT EXISTS auto_enrolled boolean NOT NULL DEFAULT false;

-- ============================================================
-- 4. EVENT_FOLLOWER_DISCOUNTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.event_follower_discounts (
  event_id uuid PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
  discount_percent integer NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_follower_discounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read follower discounts"
ON public.event_follower_discounts FOR SELECT USING (true);

CREATE POLICY "Group managers can manage follower discounts"
ON public.event_follower_discounts
FOR ALL
USING (EXISTS (
  SELECT 1 FROM public.events e
  WHERE e.id = event_id AND public.can_manage_group(e.study_group_id, auth.uid())
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.events e
  WHERE e.id = event_id AND public.can_manage_group(e.study_group_id, auth.uid())
));

-- ============================================================
-- 5. SEASONAL TITLES (top viewer)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.seasonal_titles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_key text NOT NULL CHECK (title_key IN ('top_day','top_week','top_month','top_year')),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  checkins_count integer NOT NULL DEFAULT 0,
  awarded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (title_key, period_start)
);

ALTER TABLE public.seasonal_titles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view seasonal titles"
ON public.seasonal_titles FOR SELECT USING (true);

CREATE POLICY "Service role can manage seasonal titles"
ON public.seasonal_titles FOR ALL
USING (auth.role() = 'service_role')
WITH CHECK (auth.role() = 'service_role');

CREATE INDEX IF NOT EXISTS idx_seasonal_titles_user ON public.seasonal_titles(user_id);
CREATE INDEX IF NOT EXISTS idx_seasonal_titles_current ON public.seasonal_titles(title_key, period_end DESC);

-- ============================================================
-- 6. GROUP ACHIEVEMENTS catalog + earned table
-- ============================================================
CREATE TABLE IF NOT EXISTS public.group_achievements (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  criteria jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.group_achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view group achievement catalog"
ON public.group_achievements FOR SELECT USING (true);

CREATE TABLE IF NOT EXISTS public.study_group_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_group_id uuid NOT NULL REFERENCES public.study_groups(id) ON DELETE CASCADE,
  achievement_id text NOT NULL REFERENCES public.group_achievements(id) ON DELETE CASCADE,
  earned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (study_group_id, achievement_id)
);
ALTER TABLE public.study_group_achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can view group achievements earned"
ON public.study_group_achievements FOR SELECT USING (true);
CREATE POLICY "Service role can grant group achievements"
ON public.study_group_achievements FOR INSERT
WITH CHECK (auth.role() = 'service_role');

-- Seed group achievements
INSERT INTO public.group_achievements (id, name, description, icon, criteria) VALUES
  ('first_event',       'Primeiro Evento',        'Realizou seu primeiro evento concluído',       '🎉', '{"type":"events_completed","count":1}'),
  ('ten_events',        'Organizador Ativo',      'Realizou 10 eventos concluídos',               '🚀', '{"type":"events_completed","count":10}'),
  ('fifty_events',      'Maestro dos Eventos',    'Realizou 50 eventos concluídos',               '🏆', '{"type":"events_completed","count":50}'),
  ('hundred_events',    'Lendário',               'Realizou 100 eventos concluídos',              '👑', '{"type":"events_completed","count":100}'),
  ('hundred_attendees', 'Auditório Cheio',        'Reuniu 100 participantes ao longo da história','👥', '{"type":"total_attendees","count":100}'),
  ('thousand_attendees','Multidão Estudantil',    'Reuniu 1.000 participantes acumulados',        '🌟', '{"type":"total_attendees","count":1000}'),
  ('high_rated_event',  'Excelência Reconhecida', 'Teve um evento avaliado em média 4.8+ (mín 10 avaliações)','⭐','{"type":"high_rated_event","rating":4.8,"min_ratings":10}'),
  ('hundred_certs',     'Formador de Talentos',   'Emitiu 100 certificados',                      '🎓', '{"type":"certificates_issued","count":100}')
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- 7. TRIGGERS
-- ============================================================

-- 7a. Notify followers + auto-enroll team when event published
CREATE OR REPLACE FUNCTION public.handle_event_published()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_group_name text;
BEGIN
  -- Only act when status transitions to 'published'
  IF (TG_OP = 'INSERT' AND NEW.status = 'published')
     OR (TG_OP = 'UPDATE' AND NEW.status = 'published' AND COALESCE(OLD.status::text,'') <> 'published') THEN

    -- Auto-enroll all team members (owner + admins + members) regardless of visibility
    INSERT INTO public.event_registrations (event_id, user_id, payment_status, auto_enrolled)
    SELECT NEW.id, gm.user_id, 'paid', true
    FROM public.group_members gm
    WHERE gm.group_id = NEW.study_group_id
    ON CONFLICT (event_id, user_id) DO NOTHING;

    -- Also enroll the owner explicitly (defensive — they may not be in group_members)
    INSERT INTO public.event_registrations (event_id, user_id, payment_status, auto_enrolled)
    SELECT NEW.id, sg.owner_id, 'paid', true
    FROM public.study_groups sg WHERE sg.id = NEW.study_group_id
    ON CONFLICT (event_id, user_id) DO NOTHING;

    -- Notify followers only for PUBLIC events
    IF NEW.visibility = 'public' THEN
      SELECT name INTO v_group_name FROM public.study_groups WHERE id = NEW.study_group_id;
      INSERT INTO public.notifications (user_id, title, message, type, related_id)
      SELECT gf.user_id,
             'Novo evento de ' || COALESCE(v_group_name,'um grupo que você segue'),
             '"' || NEW.title || '" acabou de ser publicado. Confira!',
             'new_group_event',
             NEW.id
      FROM public.group_followers gf
      WHERE gf.group_id = NEW.study_group_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_event_published ON public.events;
CREATE TRIGGER trg_event_published
AFTER INSERT OR UPDATE OF status ON public.events
FOR EACH ROW EXECUTE FUNCTION public.handle_event_published();

-- 7b. Auto-enroll new team member into all future published events
CREATE OR REPLACE FUNCTION public.handle_member_added()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.event_registrations (event_id, user_id, payment_status, auto_enrolled)
  SELECT e.id, NEW.user_id, 'paid', true
  FROM public.events e
  WHERE e.study_group_id = NEW.group_id
    AND e.status IN ('published','ongoing')
    AND e.event_date >= now()
  ON CONFLICT (event_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_member_added ON public.group_members;
CREATE TRIGGER trg_member_added
AFTER INSERT ON public.group_members
FOR EACH ROW EXECUTE FUNCTION public.handle_member_added();

-- 7c. Recompute group achievements when an event completes
CREATE OR REPLACE FUNCTION public.recompute_group_achievements(p_group_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_events_done int;
  v_attendees int;
  v_certs int;
  v_has_high_rated boolean;
BEGIN
  SELECT COUNT(*) INTO v_events_done FROM public.events
    WHERE study_group_id = p_group_id AND status = 'completed';

  SELECT COUNT(*) INTO v_attendees FROM public.event_registrations er
    JOIN public.events e ON e.id = er.event_id
    WHERE e.study_group_id = p_group_id AND er.checked_in = true;

  SELECT COUNT(*) INTO v_certs FROM public.certificates c
    JOIN public.events e ON e.id = c.event_id
    WHERE e.study_group_id = p_group_id;

  SELECT EXISTS (
    SELECT 1 FROM public.events e
    JOIN public.event_ratings r ON r.event_id = e.id
    WHERE e.study_group_id = p_group_id
    GROUP BY e.id
    HAVING AVG(r.rating)::numeric >= 4.8 AND COUNT(*) >= 10
  ) INTO v_has_high_rated;

  IF v_events_done >= 1 THEN
    INSERT INTO public.study_group_achievements (study_group_id, achievement_id)
    VALUES (p_group_id, 'first_event') ON CONFLICT DO NOTHING;
  END IF;
  IF v_events_done >= 10 THEN
    INSERT INTO public.study_group_achievements (study_group_id, achievement_id)
    VALUES (p_group_id, 'ten_events') ON CONFLICT DO NOTHING;
  END IF;
  IF v_events_done >= 50 THEN
    INSERT INTO public.study_group_achievements (study_group_id, achievement_id)
    VALUES (p_group_id, 'fifty_events') ON CONFLICT DO NOTHING;
  END IF;
  IF v_events_done >= 100 THEN
    INSERT INTO public.study_group_achievements (study_group_id, achievement_id)
    VALUES (p_group_id, 'hundred_events') ON CONFLICT DO NOTHING;
  END IF;
  IF v_attendees >= 100 THEN
    INSERT INTO public.study_group_achievements (study_group_id, achievement_id)
    VALUES (p_group_id, 'hundred_attendees') ON CONFLICT DO NOTHING;
  END IF;
  IF v_attendees >= 1000 THEN
    INSERT INTO public.study_group_achievements (study_group_id, achievement_id)
    VALUES (p_group_id, 'thousand_attendees') ON CONFLICT DO NOTHING;
  END IF;
  IF v_certs >= 100 THEN
    INSERT INTO public.study_group_achievements (study_group_id, achievement_id)
    VALUES (p_group_id, 'hundred_certs') ON CONFLICT DO NOTHING;
  END IF;
  IF v_has_high_rated THEN
    INSERT INTO public.study_group_achievements (study_group_id, achievement_id)
    VALUES (p_group_id, 'high_rated_event') ON CONFLICT DO NOTHING;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_event_completed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'completed' AND COALESCE(OLD.status::text,'') <> 'completed' THEN
    PERFORM public.recompute_group_achievements(NEW.study_group_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_event_completed ON public.events;
CREATE TRIGGER trg_event_completed
AFTER UPDATE OF status ON public.events
FOR EACH ROW EXECUTE FUNCTION public.handle_event_completed();

-- ============================================================
-- 8. RPC for seasonal title computation (called by edge function)
-- ============================================================
CREATE OR REPLACE FUNCTION public.compute_top_viewer(p_title_key text, p_start date, p_end date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_winner uuid;
  v_count int;
BEGIN
  SELECT er.user_id, COUNT(*) AS c
    INTO v_winner, v_count
  FROM public.event_registrations er
  WHERE er.checked_in = true
    AND er.checked_in_at >= p_start
    AND er.checked_in_at < (p_end + 1)
  GROUP BY er.user_id
  ORDER BY c DESC
  LIMIT 1;

  IF v_winner IS NOT NULL THEN
    INSERT INTO public.seasonal_titles (title_key, user_id, period_start, period_end, checkins_count)
    VALUES (p_title_key, v_winner, p_start, p_end, v_count)
    ON CONFLICT (title_key, period_start) DO UPDATE
      SET user_id = EXCLUDED.user_id,
          checkins_count = EXCLUDED.checkins_count,
          awarded_at = now();
  END IF;
END;
$$;
