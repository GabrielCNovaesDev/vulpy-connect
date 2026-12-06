-- Full schema dump of public schema (generated 2026-12-06)
-- Reference/bootstrap script for a fresh database. Do NOT re-apply on the current database.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- ===== ENUM TYPES =====
CREATE TYPE public.event_modality AS ENUM ('presencial', 'online', 'hibrido');
CREATE TYPE public.event_status AS ENUM ('draft', 'published', 'ongoing', 'completed', 'cancelled');
CREATE TYPE public.event_visibility AS ENUM ('public', 'internal');
CREATE TYPE public.user_type AS ENUM ('student', 'study_group');

-- ===== TABLES =====
CREATE TABLE public.achievements (
  id text NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  category text NOT NULL,
  xp_reward integer DEFAULT 100 NOT NULL,
  criteria jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.certificates (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  validation_id text DEFAULT concat('VULPY-', upper("substring"((gen_random_uuid())::text, 1, 8))) NOT NULL,
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  issued_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.email_send_log (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  message_id text,
  template_name text NOT NULL,
  recipient_email text NOT NULL,
  status text NOT NULL,
  error_message text,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.email_send_state (
  id integer DEFAULT 1 NOT NULL,
  retry_after_until timestamp with time zone,
  batch_size integer DEFAULT 10 NOT NULL,
  send_delay_ms integer DEFAULT 200 NOT NULL,
  auth_email_ttl_minutes integer DEFAULT 15 NOT NULL,
  transactional_email_ttl_minutes integer DEFAULT 60 NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.email_unsubscribe_tokens (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  token text NOT NULL,
  email text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  used_at timestamp with time zone
);
CREATE TABLE public.event_chat (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  message text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.event_comments (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  content text NOT NULL,
  parent_id uuid,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.event_follower_discounts (
  event_id uuid NOT NULL,
  discount_percent integer NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.event_ratings (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  rating integer NOT NULL,
  comment text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.event_registrations (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  event_id uuid NOT NULL,
  user_id uuid NOT NULL,
  payment_status text DEFAULT 'pending'::text,
  registered_at timestamp with time zone DEFAULT now() NOT NULL,
  checked_in boolean DEFAULT false,
  checked_in_at timestamp with time zone,
  reminder_sent_at timestamp with time zone,
  auto_enrolled boolean DEFAULT false NOT NULL
);
CREATE TABLE public.event_templates (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  study_group_id uuid NOT NULL,
  name text NOT NULL,
  title text,
  description text,
  area text,
  tags text[],
  modality text,
  workload_hours numeric,
  price numeric DEFAULT 0,
  max_participants integer,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.event_waitlist (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  event_id uuid NOT NULL,
  "position" integer NOT NULL,
  notified boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.events (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  study_group_id uuid NOT NULL,
  title text NOT NULL,
  description text,
  cover_image_url text,
  area text NOT NULL,
  tags text[] DEFAULT '{}'::text[],
  modality event_modality DEFAULT 'online'::event_modality NOT NULL,
  event_date timestamp with time zone NOT NULL,
  location text,
  transmission_link text,
  workload_hours integer DEFAULT 1 NOT NULL,
  price numeric(10,2) DEFAULT 0 NOT NULL,
  max_participants integer,
  status event_status DEFAULT 'draft'::event_status NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  visibility event_visibility DEFAULT 'public'::event_visibility NOT NULL,
  faq jsonb DEFAULT '[]'::jsonb NOT NULL
);
CREATE TABLE public.group_achievements (
  id text NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  criteria jsonb NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.group_followers (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  group_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.group_members (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  group_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text DEFAULT 'admin'::text NOT NULL,
  invited_by uuid,
  joined_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.newsletter_logs (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  sent_week text NOT NULL,
  events_count integer DEFAULT 0 NOT NULL,
  sent_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.notifications (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL,
  related_id uuid,
  read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.profiles (
  id uuid NOT NULL,
  email text NOT NULL,
  full_name text NOT NULL,
  user_type user_type DEFAULT 'student'::user_type NOT NULL,
  main_course text,
  avatar_url text,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  linkedin_url text,
  github_url text,
  newsletter_enabled boolean DEFAULT true NOT NULL,
  newsletter_areas text[] DEFAULT '{}'::text[] NOT NULL,
  referral_code text
);
CREATE TABLE public.referrals (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  referrer_id uuid NOT NULL,
  referred_id uuid NOT NULL,
  xp_rewarded boolean DEFAULT false NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.seasonal_titles (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  title_key text NOT NULL,
  user_id uuid NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  checkins_count integer DEFAULT 0 NOT NULL,
  awarded_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.study_group_achievements (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  study_group_id uuid NOT NULL,
  achievement_id text NOT NULL,
  earned_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.study_groups (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  owner_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  logo_url text,
  area text NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.suppressed_emails (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  email text NOT NULL,
  reason text NOT NULL,
  metadata jsonb,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.user_achievements (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  achievement_id text NOT NULL,
  earned_at timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE public.user_activity (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  activity_date date NOT NULL,
  events_participated integer DEFAULT 0 NOT NULL,
  xp_earned integer DEFAULT 0 NOT NULL
);
CREATE TABLE public.user_xp (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  total_xp integer DEFAULT 0 NOT NULL,
  level integer DEFAULT 1 NOT NULL,
  created_at timestamp with time zone DEFAULT now() NOT NULL,
  updated_at timestamp with time zone DEFAULT now() NOT NULL,
  current_streak integer DEFAULT 0 NOT NULL,
  longest_streak integer DEFAULT 0 NOT NULL,
  last_activity_week text
);
CREATE TABLE public.xp_transactions (
  id uuid DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL,
  source_type text NOT NULL,
  source_id uuid,
  xp_amount integer NOT NULL,
  description text,
  created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- ===== PRIMARY KEY / UNIQUE / CHECK CONSTRAINTS =====
ALTER TABLE public.achievements ADD CONSTRAINT achievements_pkey PRIMARY KEY (id);
ALTER TABLE public.certificates ADD CONSTRAINT certificates_event_id_user_id_key UNIQUE (event_id, user_id);
ALTER TABLE public.certificates ADD CONSTRAINT certificates_validation_id_key UNIQUE (validation_id);
ALTER TABLE public.certificates ADD CONSTRAINT certificates_pkey PRIMARY KEY (id);
ALTER TABLE public.email_send_log ADD CONSTRAINT email_send_log_pkey PRIMARY KEY (id);
ALTER TABLE public.email_send_log ADD CONSTRAINT email_send_log_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'sent'::text, 'suppressed'::text, 'failed'::text, 'bounced'::text, 'complained'::text, 'dlq'::text])));
ALTER TABLE public.email_send_state ADD CONSTRAINT email_send_state_pkey PRIMARY KEY (id);
ALTER TABLE public.email_send_state ADD CONSTRAINT email_send_state_id_check CHECK ((id = 1));
ALTER TABLE public.email_unsubscribe_tokens ADD CONSTRAINT email_unsubscribe_tokens_email_key UNIQUE (email);
ALTER TABLE public.email_unsubscribe_tokens ADD CONSTRAINT email_unsubscribe_tokens_token_key UNIQUE (token);
ALTER TABLE public.email_unsubscribe_tokens ADD CONSTRAINT email_unsubscribe_tokens_pkey PRIMARY KEY (id);
ALTER TABLE public.event_chat ADD CONSTRAINT event_chat_pkey PRIMARY KEY (id);
ALTER TABLE public.event_chat ADD CONSTRAINT event_chat_message_check CHECK (((char_length(message) <= 1000) AND (char_length(message) > 0)));
ALTER TABLE public.event_comments ADD CONSTRAINT event_comments_pkey PRIMARY KEY (id);
ALTER TABLE public.event_comments ADD CONSTRAINT event_comments_content_check CHECK (((char_length(content) > 0) AND (char_length(content) <= 500)));
ALTER TABLE public.event_follower_discounts ADD CONSTRAINT event_follower_discounts_pkey PRIMARY KEY (event_id);
ALTER TABLE public.event_follower_discounts ADD CONSTRAINT event_follower_discounts_discount_percent_check CHECK (((discount_percent > 0) AND (discount_percent <= 100)));
ALTER TABLE public.event_ratings ADD CONSTRAINT event_ratings_event_id_user_id_key UNIQUE (event_id, user_id);
ALTER TABLE public.event_ratings ADD CONSTRAINT event_ratings_pkey PRIMARY KEY (id);
ALTER TABLE public.event_ratings ADD CONSTRAINT event_ratings_rating_check CHECK (((rating >= 1) AND (rating <= 5)));
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_event_id_user_id_key UNIQUE (event_id, user_id);
ALTER TABLE public.event_registrations ADD CONSTRAINT unique_event_user_registration UNIQUE (event_id, user_id);
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_pkey PRIMARY KEY (id);
ALTER TABLE public.event_templates ADD CONSTRAINT event_templates_pkey PRIMARY KEY (id);
ALTER TABLE public.event_waitlist ADD CONSTRAINT event_waitlist_user_id_event_id_key UNIQUE (user_id, event_id);
ALTER TABLE public.event_waitlist ADD CONSTRAINT event_waitlist_pkey PRIMARY KEY (id);
ALTER TABLE public.events ADD CONSTRAINT events_pkey PRIMARY KEY (id);
ALTER TABLE public.events ADD CONSTRAINT check_max_participants CHECK (((max_participants IS NULL) OR (max_participants > 0)));
ALTER TABLE public.events ADD CONSTRAINT check_price CHECK ((price >= (0)::numeric));
ALTER TABLE public.events ADD CONSTRAINT check_workload_hours CHECK (((workload_hours > 0) AND (workload_hours <= 1000)));
ALTER TABLE public.group_achievements ADD CONSTRAINT group_achievements_pkey PRIMARY KEY (id);
ALTER TABLE public.group_followers ADD CONSTRAINT group_followers_group_id_user_id_key UNIQUE (group_id, user_id);
ALTER TABLE public.group_followers ADD CONSTRAINT group_followers_pkey PRIMARY KEY (id);
ALTER TABLE public.group_members ADD CONSTRAINT group_members_group_id_user_id_key UNIQUE (group_id, user_id);
ALTER TABLE public.group_members ADD CONSTRAINT group_members_pkey PRIMARY KEY (id);
ALTER TABLE public.group_members ADD CONSTRAINT group_members_role_check CHECK ((role = ANY (ARRAY['owner'::text, 'admin'::text, 'member'::text])));
ALTER TABLE public.newsletter_logs ADD CONSTRAINT newsletter_logs_user_id_sent_week_key UNIQUE (user_id, sent_week);
ALTER TABLE public.newsletter_logs ADD CONSTRAINT newsletter_logs_pkey PRIMARY KEY (id);
ALTER TABLE public.notifications ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_referral_code_key UNIQUE (referral_code);
ALTER TABLE public.profiles ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);
ALTER TABLE public.referrals ADD CONSTRAINT referrals_referred_id_key UNIQUE (referred_id);
ALTER TABLE public.referrals ADD CONSTRAINT referrals_pkey PRIMARY KEY (id);
ALTER TABLE public.referrals ADD CONSTRAINT referrals_check CHECK ((referrer_id <> referred_id));
ALTER TABLE public.seasonal_titles ADD CONSTRAINT seasonal_titles_title_key_period_start_key UNIQUE (title_key, period_start);
ALTER TABLE public.seasonal_titles ADD CONSTRAINT seasonal_titles_pkey PRIMARY KEY (id);
ALTER TABLE public.seasonal_titles ADD CONSTRAINT seasonal_titles_title_key_check CHECK ((title_key = ANY (ARRAY['top_day'::text, 'top_week'::text, 'top_month'::text, 'top_year'::text])));
ALTER TABLE public.study_group_achievements ADD CONSTRAINT study_group_achievements_study_group_id_achievement_id_key UNIQUE (study_group_id, achievement_id);
ALTER TABLE public.study_group_achievements ADD CONSTRAINT study_group_achievements_pkey PRIMARY KEY (id);
ALTER TABLE public.study_groups ADD CONSTRAINT study_groups_pkey PRIMARY KEY (id);
ALTER TABLE public.suppressed_emails ADD CONSTRAINT suppressed_emails_email_key UNIQUE (email);
ALTER TABLE public.suppressed_emails ADD CONSTRAINT suppressed_emails_pkey PRIMARY KEY (id);
ALTER TABLE public.suppressed_emails ADD CONSTRAINT suppressed_emails_reason_check CHECK ((reason = ANY (ARRAY['unsubscribe'::text, 'bounce'::text, 'complaint'::text])));
ALTER TABLE public.user_achievements ADD CONSTRAINT user_achievements_user_id_achievement_id_key UNIQUE (user_id, achievement_id);
ALTER TABLE public.user_achievements ADD CONSTRAINT user_achievements_pkey PRIMARY KEY (id);
ALTER TABLE public.user_activity ADD CONSTRAINT user_activity_user_id_activity_date_key UNIQUE (user_id, activity_date);
ALTER TABLE public.user_activity ADD CONSTRAINT user_activity_pkey PRIMARY KEY (id);
ALTER TABLE public.user_xp ADD CONSTRAINT user_xp_user_id_key UNIQUE (user_id);
ALTER TABLE public.user_xp ADD CONSTRAINT user_xp_pkey PRIMARY KEY (id);
ALTER TABLE public.xp_transactions ADD CONSTRAINT xp_transactions_pkey PRIMARY KEY (id);

-- ===== FOREIGN KEYS =====
ALTER TABLE public.certificates ADD CONSTRAINT certificates_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
ALTER TABLE public.certificates ADD CONSTRAINT certificates_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.event_chat ADD CONSTRAINT event_chat_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
ALTER TABLE public.event_chat ADD CONSTRAINT event_chat_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.event_comments ADD CONSTRAINT event_comments_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
ALTER TABLE public.event_comments ADD CONSTRAINT event_comments_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES event_comments(id) ON DELETE CASCADE;
ALTER TABLE public.event_comments ADD CONSTRAINT event_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.event_follower_discounts ADD CONSTRAINT event_follower_discounts_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
ALTER TABLE public.event_ratings ADD CONSTRAINT event_ratings_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
ALTER TABLE public.event_ratings ADD CONSTRAINT event_ratings_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.event_templates ADD CONSTRAINT event_templates_study_group_id_fkey FOREIGN KEY (study_group_id) REFERENCES study_groups(id) ON DELETE CASCADE;
ALTER TABLE public.event_waitlist ADD CONSTRAINT event_waitlist_event_id_fkey FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE;
ALTER TABLE public.event_waitlist ADD CONSTRAINT event_waitlist_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.events ADD CONSTRAINT events_study_group_id_fkey FOREIGN KEY (study_group_id) REFERENCES study_groups(id) ON DELETE CASCADE;
ALTER TABLE public.group_followers ADD CONSTRAINT group_followers_group_id_fkey FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE;
ALTER TABLE public.group_followers ADD CONSTRAINT group_followers_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.group_members ADD CONSTRAINT group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES study_groups(id) ON DELETE CASCADE;
ALTER TABLE public.group_members ADD CONSTRAINT group_members_invited_by_fkey FOREIGN KEY (invited_by) REFERENCES profiles(id);
ALTER TABLE public.group_members ADD CONSTRAINT group_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.newsletter_logs ADD CONSTRAINT newsletter_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.referrals ADD CONSTRAINT referrals_referred_id_fkey FOREIGN KEY (referred_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.referrals ADD CONSTRAINT referrals_referrer_id_fkey FOREIGN KEY (referrer_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.seasonal_titles ADD CONSTRAINT seasonal_titles_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.study_group_achievements ADD CONSTRAINT study_group_achievements_achievement_id_fkey FOREIGN KEY (achievement_id) REFERENCES group_achievements(id) ON DELETE CASCADE;
ALTER TABLE public.study_group_achievements ADD CONSTRAINT study_group_achievements_study_group_id_fkey FOREIGN KEY (study_group_id) REFERENCES study_groups(id) ON DELETE CASCADE;
ALTER TABLE public.study_groups ADD CONSTRAINT study_groups_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES profiles(id) ON DELETE CASCADE;
ALTER TABLE public.user_achievements ADD CONSTRAINT user_achievements_achievement_id_fkey FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE;

-- ===== INDEXES =====
CREATE INDEX idx_email_send_log_created ON public.email_send_log USING btree (created_at DESC);
CREATE INDEX idx_email_send_log_message ON public.email_send_log USING btree (message_id);
CREATE UNIQUE INDEX idx_email_send_log_message_sent_unique ON public.email_send_log USING btree (message_id) WHERE (status = 'sent'::text);
CREATE INDEX idx_email_send_log_recipient ON public.email_send_log USING btree (recipient_email);
CREATE INDEX idx_unsubscribe_tokens_token ON public.email_unsubscribe_tokens USING btree (token);
CREATE INDEX idx_event_chat_event_id_created_at ON public.event_chat USING btree (event_id, created_at);
CREATE INDEX idx_event_comments_event_id ON public.event_comments USING btree (event_id);
CREATE INDEX idx_event_comments_parent_id ON public.event_comments USING btree (parent_id);
CREATE INDEX idx_event_registrations_checked_in ON public.event_registrations USING btree (event_id, checked_in);
CREATE INDEX idx_event_registrations_reminder_pending ON public.event_registrations USING btree (event_id) WHERE (reminder_sent_at IS NULL);
CREATE INDEX idx_event_templates_group ON public.event_templates USING btree (study_group_id);
CREATE INDEX idx_event_waitlist_event_position ON public.event_waitlist USING btree (event_id, "position");
CREATE INDEX idx_events_visibility ON public.events USING btree (visibility);
CREATE INDEX idx_group_members_group_id ON public.group_members USING btree (group_id);
CREATE INDEX idx_group_members_user_id ON public.group_members USING btree (user_id);
CREATE INDEX idx_newsletter_logs_user_week ON public.newsletter_logs USING btree (user_id, sent_week);
CREATE INDEX idx_notifications_read ON public.notifications USING btree (user_id, read);
CREATE INDEX idx_notifications_user_id ON public.notifications USING btree (user_id);
CREATE INDEX idx_referrals_referrer ON public.referrals USING btree (referrer_id);
CREATE INDEX idx_seasonal_titles_current ON public.seasonal_titles USING btree (title_key, period_end DESC);
CREATE INDEX idx_seasonal_titles_user ON public.seasonal_titles USING btree (user_id);
CREATE INDEX idx_suppressed_emails_email ON public.suppressed_emails USING btree (email);
CREATE INDEX idx_user_achievements_user_id ON public.user_achievements USING btree (user_id);
CREATE INDEX idx_user_activity_user_date ON public.user_activity USING btree (user_id, activity_date DESC);
CREATE INDEX idx_user_xp_total_xp ON public.user_xp USING btree (total_xp DESC);
CREATE INDEX idx_user_xp_user_id ON public.user_xp USING btree (user_id);
CREATE INDEX idx_xp_transactions_created_at ON public.xp_transactions USING btree (created_at DESC);
CREATE INDEX idx_xp_transactions_user_id ON public.xp_transactions USING btree (user_id);

-- ===== FUNCTIONS =====
CREATE OR REPLACE FUNCTION public.add_owner_as_group_member()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (group_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.add_user_xp(p_user_id uuid, p_xp_amount integer, p_source_type text, p_source_id uuid DEFAULT NULL::uuid, p_description text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_new_total INTEGER;
  v_new_level INTEGER;
BEGIN
  -- Inserir ou atualizar user_xp
  INSERT INTO user_xp (user_id, total_xp, level)
  VALUES (p_user_id, p_xp_amount, calculate_level(p_xp_amount))
  ON CONFLICT (user_id) DO UPDATE
  SET total_xp = user_xp.total_xp + p_xp_amount,
      level = calculate_level(user_xp.total_xp + p_xp_amount)
  RETURNING total_xp, level INTO v_new_total, v_new_level;
  
  -- Registrar transação
  INSERT INTO xp_transactions (user_id, source_type, source_id, xp_amount, description)
  VALUES (p_user_id, p_source_type, p_source_id, p_xp_amount, p_description);
  
  -- Atualizar atividade diária
  INSERT INTO user_activity (user_id, activity_date, xp_earned)
  VALUES (p_user_id, CURRENT_DATE, p_xp_amount)
  ON CONFLICT (user_id, activity_date) DO UPDATE
  SET xp_earned = user_activity.xp_earned + p_xp_amount;
  
  RETURN v_new_total;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.calculate_level(xp integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT GREATEST(1, floor(sqrt(xp::numeric / 100)) + 1)::INTEGER;
$function$
;

CREATE OR REPLACE FUNCTION public.can_manage_group(_group_id uuid, _user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.study_groups WHERE id = _group_id AND owner_id = _user_id
  ) OR EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = _group_id AND user_id = _user_id AND role IN ('owner','admin')
  );
$function$
;

CREATE OR REPLACE FUNCTION public.compute_top_viewer(p_title_key text, p_start date, p_end date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.delete_email(queue_name text, message_id bigint)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  RETURN pgmq.delete(queue_name, message_id);
EXCEPTION WHEN undefined_table THEN
  RETURN FALSE;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.email_queue_dispatch()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pgmq.q_auth_emails)
     AND NOT EXISTS (SELECT 1 FROM pgmq.q_transactional_emails) THEN
    BEGIN
      -- Serialize disarm against email_queue_wake on a shared advisory lock, then
      -- re-read under it: an enqueue racing the unschedule either committed (we
      -- see its row and leave the cron) or waits and re-arms after we commit.
      PERFORM pg_catalog.pg_advisory_xact_lock(7700000000000001);
      IF EXISTS (SELECT 1 FROM pgmq.q_auth_emails)
         OR EXISTS (SELECT 1 FROM pgmq.q_transactional_emails) THEN
        RETURN;
      END IF;
      PERFORM cron.unschedule('process-email-queue');
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'email_queue_dispatch: cron unschedule failed: %', SQLERRM;
    END;
    RETURN;
  END IF;

  IF (SELECT retry_after_until FROM public.email_send_state WHERE id = 1) > now() THEN
    RETURN;
  END IF;

  PERFORM net.http_post(
    url := 'https://xpsihbqkkzfkvqdbaewz.supabase.co/functions/v1/process-email-queue',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Lovable-Context', 'cron',
      'Authorization', 'Bearer ' || (
        SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'email_queue_service_role_key'
      )
    ),
    body := '{}'::jsonb
  );
END;
$function$
;

CREATE OR REPLACE FUNCTION public.email_queue_wake()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  -- Runs inside the enqueue transaction; the outer handler guarantees nothing
  -- below can roll back the customer's email. Shared advisory lock serializes
  -- arming against email_queue_dispatch's disarm.
  PERFORM pg_catalog.pg_advisory_xact_lock(7700000000000001);
  IF NOT EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'process-email-queue') THEN
    BEGIN
      PERFORM cron.schedule('process-email-queue', '5 seconds', $cron$ SELECT public.email_queue_dispatch(); $cron$);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'email_queue_wake: cron schedule failed: %', SQLERRM;
    END;
  END IF;

  BEGIN
    PERFORM net.http_post(
      url := 'https://xpsihbqkkzfkvqdbaewz.supabase.co/functions/v1/process-email-queue',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Lovable-Context', 'cron',
        'Authorization', 'Bearer ' || (
          SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'email_queue_service_role_key'
        )
      ),
      body := '{}'::jsonb
    );
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'email_queue_wake failed (enqueue preserved): %', SQLERRM;
  RETURN NULL;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.enqueue_email(queue_name text, payload jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  RETURN pgmq.send(queue_name, payload);
EXCEPTION WHEN undefined_table THEN
  PERFORM pgmq.create(queue_name);
  RETURN pgmq.send(queue_name, payload);
END;
$function$
;

CREATE OR REPLACE FUNCTION public.find_profile_by_email(p_email text)
 RETURNS TABLE(id uuid, full_name text, email text, avatar_url text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.generate_referral_code()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.referral_code IS NULL THEN
    NEW.referral_code := lower(substring(replace(NEW.id::text, '-', ''), 1, 8));
  END IF;
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.get_event_participant_contacts(p_event_id uuid)
 RETURNS TABLE(id uuid, full_name text, email text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.get_my_profile()
 RETURNS profiles
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT * FROM public.profiles WHERE id = auth.uid();
$function$
;

CREATE OR REPLACE FUNCTION public.handle_event_completed()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'completed' AND COALESCE(OLD.status::text,'') <> 'completed' THEN
    PERFORM public.recompute_group_achievements(NEW.study_group_id);
  END IF;
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_event_published()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_group_name text;
  v_status text;
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.status = 'published')
     OR (TG_OP = 'UPDATE' AND NEW.status = 'published' AND COALESCE(OLD.status::text,'') <> 'published') THEN

    v_status := CASE WHEN COALESCE(NEW.price,0) > 0 THEN 'comp' ELSE 'free' END;

    INSERT INTO public.event_registrations (event_id, user_id, payment_status, auto_enrolled)
    SELECT NEW.id, gm.user_id, v_status, true
    FROM public.group_members gm
    WHERE gm.group_id = NEW.study_group_id
    ON CONFLICT (event_id, user_id) DO NOTHING;

    INSERT INTO public.event_registrations (event_id, user_id, payment_status, auto_enrolled)
    SELECT NEW.id, sg.owner_id, v_status, true
    FROM public.study_groups sg WHERE sg.id = NEW.study_group_id
    ON CONFLICT (event_id, user_id) DO NOTHING;

    SELECT name INTO v_group_name FROM public.study_groups WHERE id = NEW.study_group_id;

    -- Members of the group always get notified, internal or public
    INSERT INTO public.notifications (user_id, title, message, type, related_id)
    SELECT gm.user_id,
           CASE WHEN NEW.visibility = 'internal'
             THEN 'Novo evento interno de ' || COALESCE(v_group_name, 'seu grupo')
             ELSE 'Novo evento de ' || COALESCE(v_group_name, 'seu grupo') END,
           '"' || NEW.title || '" foi publicado. Você já está inscrito(a)!',
           'new_group_event',
           NEW.id
    FROM public.group_members gm
    WHERE gm.group_id = NEW.study_group_id;

    IF NEW.visibility = 'public' THEN
      INSERT INTO public.notifications (user_id, title, message, type, related_id)
      SELECT gf.user_id,
             'Novo evento de ' || COALESCE(v_group_name,'um grupo que você segue'),
             '"' || NEW.title || '" acabou de ser publicado. Confira!',
             'new_group_event',
             NEW.id
      FROM public.group_followers gf
      WHERE gf.group_id = NEW.study_group_id
        AND NOT EXISTS (
          SELECT 1 FROM public.group_members gm
          WHERE gm.group_id = NEW.study_group_id AND gm.user_id = gf.user_id
        );
    END IF;
  END IF;
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_member_added()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.event_registrations (event_id, user_id, payment_status, auto_enrolled)
  SELECT e.id, NEW.user_id,
         CASE WHEN COALESCE(e.price,0) > 0 THEN 'comp' ELSE 'free' END,
         true
  FROM public.events e
  WHERE e.study_group_id = NEW.group_id
    AND e.status IN ('published','ongoing')
    AND e.event_date >= now()
  ON CONFLICT (event_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, user_type)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data ->> 'user_type')::user_type, 'student')
  );
  
  -- If study_group type, also create study_groups record atomically
  IF COALESCE((NEW.raw_user_meta_data ->> 'user_type')::user_type, 'student') = 'study_group' THEN
    INSERT INTO public.study_groups (owner_id, name, area)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data ->> 'group_name', 'Novo Grupo'),
      COALESCE(NEW.raw_user_meta_data ->> 'group_area', 'Geral')
    );
  END IF;
  
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.is_group_member(_group_id uuid, _user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = _group_id AND user_id = _user_id
  );
$function$
;

CREATE OR REPLACE FUNCTION public.is_group_owner(_group_id uuid, _user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.study_groups
    WHERE id = _group_id AND owner_id = _user_id
  );
$function$
;

CREATE OR REPLACE FUNCTION public.move_to_dlq(source_queue text, dlq_name text, message_id bigint, payload jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE new_id BIGINT;
BEGIN
  SELECT pgmq.send(dlq_name, payload) INTO new_id;
  PERFORM pgmq.delete(source_queue, message_id);
  RETURN new_id;
EXCEPTION WHEN undefined_table THEN
  BEGIN
    PERFORM pgmq.create(dlq_name);
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;
  SELECT pgmq.send(dlq_name, payload) INTO new_id;
  BEGIN
    PERFORM pgmq.delete(source_queue, message_id);
  EXCEPTION WHEN undefined_table THEN
    NULL;
  END;
  RETURN new_id;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.notify_group_member_added()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_group_name text;
BEGIN
  SELECT name INTO v_group_name FROM public.study_groups WHERE id = NEW.group_id;

  IF NEW.role <> 'owner' THEN
    INSERT INTO public.notifications (user_id, title, message, type, related_id)
    VALUES (
      NEW.user_id,
      'Você entrou em ' || COALESCE(v_group_name, 'um grupo de estudo'),
      CASE WHEN NEW.role = 'admin'
        THEN 'Você agora é administrador(a) do grupo e pode gerenciar eventos.'
        ELSE 'Você agora faz parte da equipe do grupo e será inscrito(a) automaticamente nos eventos.'
      END,
      'group_member_added',
      NEW.group_id
    );
  END IF;
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.notify_on_certificate()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event_title TEXT;
BEGIN
  -- Get event title
  SELECT title INTO v_event_title FROM events WHERE id = NEW.event_id;
  
  -- Create notification for the user
  INSERT INTO notifications (user_id, title, message, type, related_id)
  VALUES (
    NEW.user_id,
    'Certificado disponível!',
    'Seu certificado do evento "' || v_event_title || '" está pronto.',
    'certificate_ready',
    NEW.id
  );
  
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.notify_on_registration()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_event_title TEXT;
BEGIN
  -- Get event title
  SELECT title INTO v_event_title FROM events WHERE id = NEW.event_id;
  
  -- Create notification for the user
  INSERT INTO notifications (user_id, title, message, type, related_id)
  VALUES (
    NEW.user_id,
    'Inscrição confirmada!',
    'Sua inscrição no evento "' || v_event_title || '" foi confirmada.',
    'registration_confirmed',
    NEW.event_id
  );
  
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.perform_checkin(p_event_id uuid, p_user_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_registration_exists BOOLEAN;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM event_registrations 
    WHERE event_id = p_event_id AND user_id = p_user_id
  ) INTO v_registration_exists;
  
  IF NOT v_registration_exists THEN
    RETURN FALSE;
  END IF;
  
  UPDATE event_registrations 
  SET checked_in = TRUE, checked_in_at = now()
  WHERE event_id = p_event_id AND user_id = p_user_id;
  
  PERFORM public.update_user_streak(p_user_id);
  
  RETURN TRUE;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.read_email_batch(queue_name text, batch_size integer, vt integer)
 RETURNS TABLE(msg_id bigint, read_ct integer, message jsonb)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  RETURN QUERY SELECT r.msg_id, r.read_ct, r.message FROM pgmq.read(queue_name, vt, batch_size) r;
EXCEPTION WHEN undefined_table THEN
  PERFORM pgmq.create(queue_name);
  RETURN;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.recompute_group_achievements(p_group_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.register_for_event(p_event_id uuid, p_user_id uuid, p_payment_status text DEFAULT 'pending'::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_max_participants INTEGER;
  v_current_count INTEGER;
BEGIN
  -- Lock the event row to prevent race conditions
  SELECT max_participants INTO v_max_participants
  FROM events WHERE id = p_event_id FOR UPDATE;
  
  -- Get current registration count
  SELECT COUNT(*) INTO v_current_count
  FROM event_registrations WHERE event_id = p_event_id;
  
  -- Check if limit reached
  IF v_max_participants IS NOT NULL AND v_current_count >= v_max_participants THEN
    RETURN FALSE;
  END IF;
  
  -- Insert registration (ignore conflicts for idempotency)
  INSERT INTO event_registrations (event_id, user_id, payment_status)
  VALUES (p_event_id, p_user_id, p_payment_status)
  ON CONFLICT (event_id, user_id) DO NOTHING;
  
  RETURN TRUE;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.update_user_streak(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  current_week text := to_char(now(), 'IYYY-IW');
  last_week text;
  expected_last_week text;
BEGIN
  -- Ensure user_xp row exists
  INSERT INTO user_xp (user_id, total_xp, level)
  VALUES (p_user_id, 0, 1)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT last_activity_week INTO last_week
  FROM user_xp WHERE user_id = p_user_id;

  expected_last_week := to_char(now() - interval '7 days', 'IYYY-IW');

  IF last_week = current_week THEN
    RETURN;
  ELSIF last_week = expected_last_week THEN
    UPDATE user_xp
    SET current_streak = current_streak + 1,
        longest_streak = GREATEST(longest_streak, current_streak + 1),
        last_activity_week = current_week
    WHERE user_id = p_user_id;
  ELSE
    UPDATE user_xp
    SET current_streak = 1,
        longest_streak = GREATEST(longest_streak, 1),
        last_activity_week = current_week
    WHERE user_id = p_user_id;
  END IF;
END;
$function$
;


-- ===== TRIGGERS =====
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
CREATE TRIGGER on_certificate_issued AFTER INSERT ON public.certificates FOR EACH ROW EXECUTE FUNCTION notify_on_certificate();
CREATE TRIGGER on_event_registration AFTER INSERT ON public.event_registrations FOR EACH ROW EXECUTE FUNCTION notify_on_registration();
CREATE TRIGGER trg_event_completed AFTER UPDATE OF status ON public.events FOR EACH ROW EXECUTE FUNCTION handle_event_completed();
CREATE TRIGGER trg_event_published AFTER INSERT OR UPDATE OF status ON public.events FOR EACH ROW EXECUTE FUNCTION handle_event_published();
CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_member_added AFTER INSERT ON public.group_members FOR EACH ROW EXECUTE FUNCTION handle_member_added();
CREATE TRIGGER trg_notify_group_member_added AFTER INSERT ON public.group_members FOR EACH ROW EXECUTE FUNCTION notify_group_member_added();
CREATE TRIGGER set_referral_code BEFORE INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION generate_referral_code();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER trg_add_owner_as_group_member AFTER INSERT ON public.study_groups FOR EACH ROW EXECUTE FUNCTION add_owner_as_group_member();
CREATE TRIGGER update_study_groups_updated_at BEFORE UPDATE ON public.study_groups FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_xp_updated_at BEFORE UPDATE ON public.user_xp FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ===== ROW LEVEL SECURITY =====
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_send_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_send_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_unsubscribe_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_chat ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_follower_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_waitlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_followers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seasonal_titles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_group_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppressed_emails ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_xp ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;

-- ===== GRANTS =====

-- ===== POLICIES (public + storage.objects + realtime.messages) =====
CREATE POLICY "Anyone can view achievements" ON public.achievements AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Anyone can validate certificates" ON public.certificates AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Group owners and admins can issue certificates" ON public.certificates AS PERMISSIVE FOR INSERT TO public WITH CHECK ((EXISTS ( SELECT 1
   FROM events e
  WHERE ((e.id = certificates.event_id) AND (is_group_owner(e.study_group_id, auth.uid()) OR is_group_member(e.study_group_id, auth.uid()))))));
CREATE POLICY "Users can view own certificates" ON public.certificates AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "Service role can insert send log" ON public.email_send_log AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Service role can read send log" ON public.email_send_log AS PERMISSIVE FOR SELECT TO public USING ((auth.role() = 'service_role'::text));
CREATE POLICY "Service role can update send log" ON public.email_send_log AS PERMISSIVE FOR UPDATE TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Service role can manage send state" ON public.email_send_state AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Service role can insert tokens" ON public.email_unsubscribe_tokens AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Service role can mark tokens as used" ON public.email_unsubscribe_tokens AS PERMISSIVE FOR UPDATE TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Service role can read tokens" ON public.email_unsubscribe_tokens AS PERMISSIVE FOR SELECT TO public USING ((auth.role() = 'service_role'::text));
CREATE POLICY "Registered users and group team can read chat" ON public.event_chat AS PERMISSIVE FOR SELECT TO public USING (((event_id IN ( SELECT er.event_id
   FROM event_registrations er
  WHERE (er.user_id = auth.uid()))) OR (event_id IN ( SELECT e.id
   FROM events e
  WHERE (is_group_owner(e.study_group_id, auth.uid()) OR is_group_member(e.study_group_id, auth.uid()))))));
CREATE POLICY "Registered users and group team can send messages" ON public.event_chat AS PERMISSIVE FOR INSERT TO public WITH CHECK (((auth.uid() = user_id) AND ((event_id IN ( SELECT er.event_id
   FROM event_registrations er
  WHERE (er.user_id = auth.uid()))) OR (event_id IN ( SELECT e.id
   FROM events e
  WHERE (is_group_owner(e.study_group_id, auth.uid()) OR is_group_member(e.study_group_id, auth.uid())))))));
CREATE POLICY "Users can delete own chat messages" ON public.event_chat AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Authenticated users can comment" ON public.event_comments AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Comments are public readable" ON public.event_comments AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Users can delete own comments" ON public.event_comments AS PERMISSIVE FOR DELETE TO authenticated USING ((auth.uid() = user_id));
CREATE POLICY "Anyone can read follower discounts" ON public.event_follower_discounts AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Group managers can manage follower discounts" ON public.event_follower_discounts AS PERMISSIVE FOR ALL TO public USING ((EXISTS ( SELECT 1
   FROM events e
  WHERE ((e.id = event_follower_discounts.event_id) AND can_manage_group(e.study_group_id, auth.uid()))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM events e
  WHERE ((e.id = event_follower_discounts.event_id) AND can_manage_group(e.study_group_id, auth.uid())))));
CREATE POLICY "Users can delete own ratings" ON public.event_ratings AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can rate events they attended" ON public.event_ratings AS PERMISSIVE FOR INSERT TO public WITH CHECK (((auth.uid() = user_id) AND (EXISTS ( SELECT 1
   FROM (event_registrations er
     JOIN events e ON ((er.event_id = e.id)))
  WHERE ((er.event_id = event_ratings.event_id) AND (er.user_id = auth.uid()) AND (e.status = 'completed'::event_status))))));
CREATE POLICY "Users can update own ratings" ON public.event_ratings AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can view all ratings" ON public.event_ratings AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Group owners and admins can view event registrations" ON public.event_registrations AS PERMISSIVE FOR SELECT TO public USING ((EXISTS ( SELECT 1
   FROM events e
  WHERE ((e.id = event_registrations.event_id) AND (is_group_owner(e.study_group_id, auth.uid()) OR is_group_member(e.study_group_id, auth.uid()))))));
CREATE POLICY "Users can register for events" ON public.event_registrations AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can update own registration" ON public.event_registrations AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can view own registrations" ON public.event_registrations AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "Group owners and admins can manage templates" ON public.event_templates AS PERMISSIVE FOR ALL TO public USING ((is_group_owner(study_group_id, auth.uid()) OR is_group_member(study_group_id, auth.uid()))) WITH CHECK ((is_group_owner(study_group_id, auth.uid()) OR is_group_member(study_group_id, auth.uid())));
CREATE POLICY "Group owners and admins can view waitlist" ON public.event_waitlist AS PERMISSIVE FOR SELECT TO public USING ((event_id IN ( SELECT e.id
   FROM events e
  WHERE (is_group_owner(e.study_group_id, auth.uid()) OR is_group_member(e.study_group_id, auth.uid())))));
CREATE POLICY "Users can manage their own waitlist entries" ON public.event_waitlist AS PERMISSIVE FOR ALL TO public USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Group managers can manage events" ON public.events AS PERMISSIVE FOR ALL TO public USING (can_manage_group(study_group_id, auth.uid())) WITH CHECK (can_manage_group(study_group_id, auth.uid()));
CREATE POLICY "Internal events viewable by group team" ON public.events AS PERMISSIVE FOR SELECT TO public USING (((visibility = 'internal'::event_visibility) AND (is_group_owner(study_group_id, auth.uid()) OR is_group_member(study_group_id, auth.uid()))));
CREATE POLICY "Public events are viewable by everyone" ON public.events AS PERMISSIVE FOR SELECT TO public USING (((status = ANY (ARRAY['published'::event_status, 'ongoing'::event_status, 'completed'::event_status])) AND (visibility = 'public'::event_visibility)));
CREATE POLICY "Anyone can view group achievement catalog" ON public.group_achievements AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Anyone can view followers count" ON public.group_followers AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Users can follow groups" ON public.group_followers AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = user_id));
CREATE POLICY "Users can unfollow groups" ON public.group_followers AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Anyone can view group memberships" ON public.group_members AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Group owners can manage members" ON public.group_members AS PERMISSIVE FOR ALL TO public USING (is_group_owner(group_id, auth.uid())) WITH CHECK (is_group_owner(group_id, auth.uid()));
CREATE POLICY "Members can view other members of their groups" ON public.group_members AS PERMISSIVE FOR SELECT TO public USING (is_group_member(group_id, auth.uid()));
CREATE POLICY "Members can view their own membership" ON public.group_members AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "Service role manages newsletter logs" ON public.newsletter_logs AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Users can view own newsletter logs" ON public.newsletter_logs AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "Service role can insert notifications" ON public.notifications AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Users can delete own notifications" ON public.notifications AS PERMISSIVE FOR DELETE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can update own notifications" ON public.notifications AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = user_id));
CREATE POLICY "Users can view own notifications" ON public.notifications AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "Authenticated users can view profiles" ON public.profiles AS PERMISSIVE FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = id));
CREATE POLICY "Users can update own profile" ON public.profiles AS PERMISSIVE FOR UPDATE TO public USING ((auth.uid() = id));
CREATE POLICY "Users can view own profile" ON public.profiles AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = id));
CREATE POLICY "Referred user can register their referral" ON public.referrals AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.uid() = referred_id));
CREATE POLICY "Users can view their referrals as referred" ON public.referrals AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = referred_id));
CREATE POLICY "Users can view their referrals as referrer" ON public.referrals AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = referrer_id));
CREATE POLICY "Anyone can view seasonal titles" ON public.seasonal_titles AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Service role can manage seasonal titles" ON public.seasonal_titles AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Anyone can view group achievements earned" ON public.study_group_achievements AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Service role can grant group achievements" ON public.study_group_achievements AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Anyone can view study groups" ON public.study_groups AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Owners can manage their study groups" ON public.study_groups AS PERMISSIVE FOR ALL TO public USING ((auth.uid() = owner_id));
CREATE POLICY "Service role can insert suppressed emails" ON public.suppressed_emails AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Service role can read suppressed emails" ON public.suppressed_emails AS PERMISSIVE FOR SELECT TO public USING ((auth.role() = 'service_role'::text));
CREATE POLICY "System can insert user_achievements" ON public.user_achievements AS PERMISSIVE FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Users can view all user_achievements" ON public.user_achievements AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Service role can manage activity" ON public.user_activity AS PERMISSIVE FOR ALL TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Users can view own activity" ON public.user_activity AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY "Service role can insert user_xp" ON public.user_xp AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Service role can update user_xp" ON public.user_xp AS PERMISSIVE FOR UPDATE TO public USING ((auth.role() = 'service_role'::text)) WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Users can view all xp for ranking" ON public.user_xp AS PERMISSIVE FOR SELECT TO public USING (true);
CREATE POLICY "Service role can insert transactions" ON public.xp_transactions AS PERMISSIVE FOR INSERT TO public WITH CHECK ((auth.role() = 'service_role'::text));
CREATE POLICY "Users can view own transactions" ON public.xp_transactions AS PERMISSIVE FOR SELECT TO public USING ((auth.uid() = user_id));
CREATE POLICY event_chat_broadcasters ON realtime.messages AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (
CASE
    WHEN (realtime.topic() ~~ 'event-chat-%'::text) THEN ((EXISTS ( SELECT 1
       FROM event_registrations er
      WHERE ((er.user_id = auth.uid()) AND ((er.event_id)::text = SUBSTRING(realtime.topic() FROM 12))))) OR (EXISTS ( SELECT 1
       FROM events e
      WHERE (((e.id)::text = SUBSTRING(realtime.topic() FROM 12)) AND (is_group_owner(e.study_group_id, auth.uid()) OR is_group_member(e.study_group_id, auth.uid()))))))
    ELSE false
END);
CREATE POLICY event_chat_subscribers ON realtime.messages AS PERMISSIVE FOR SELECT TO authenticated USING (
CASE
    WHEN (realtime.topic() ~~ 'event-chat-%'::text) THEN ((EXISTS ( SELECT 1
       FROM event_registrations er
      WHERE ((er.user_id = auth.uid()) AND ((er.event_id)::text = SUBSTRING(realtime.topic() FROM 12))))) OR (EXISTS ( SELECT 1
       FROM events e
      WHERE (((e.id)::text = SUBSTRING(realtime.topic() FROM 12)) AND (is_group_owner(e.study_group_id, auth.uid()) OR is_group_member(e.study_group_id, auth.uid()))))))
    ELSE false
END);
CREATE POLICY "Anyone can view avatars" ON storage.objects AS PERMISSIVE FOR SELECT TO public USING ((bucket_id = 'avatars'::text));
CREATE POLICY "Users can delete own avatar" ON storage.objects AS PERMISSIVE FOR DELETE TO public USING (((bucket_id = 'avatars'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));
CREATE POLICY "Users can update own avatar" ON storage.objects AS PERMISSIVE FOR UPDATE TO public USING (((bucket_id = 'avatars'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));
CREATE POLICY "Users can upload own avatar" ON storage.objects AS PERMISSIVE FOR INSERT TO public WITH CHECK (((bucket_id = 'avatars'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])));

-- ===== STORAGE BUCKETS =====
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('avatars', 'avatars', true, NULL, NULL) ON CONFLICT (id) DO NOTHING;

-- ===== REALTIME PUBLICATION =====
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_chat;
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_comments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- ===== PG_CRON JOBS =====
-- Replace <PROJECT_URL> and <SERVICE_KEY> before running (secrets intentionally omitted).
SELECT cron.schedule('assign-seasonal-titles-daily', '0 3 * * *', $cron$
  SELECT net.http_post(
    url := '<PROJECT_URL>/functions/v1/assign-seasonal-titles',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer <SERVICE_KEY>'),
    body := '{}'::jsonb
  );
$cron$);
SELECT cron.schedule('send-event-reminders', '*/15 * * * *', $cron$
  SELECT net.http_post(
    url := '<PROJECT_URL>/functions/v1/send-event-reminders',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer <SERVICE_KEY>'),
    body := '{}'::jsonb
  ) AS request_id;
$cron$);
SELECT cron.schedule('weekly-newsletter', '0 8 * * 1', $cron$
  SELECT net.http_post(
    url := '<PROJECT_URL>/functions/v1/send-newsletter',
    headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer <SERVICE_KEY>'),
    body := jsonb_build_object('triggered_at', now())
  ) AS request_id;
$cron$);
-- Note: 'process-email-queue' is scheduled on demand by public.email_queue_wake().

-- ===== CATALOG / CONFIG DATA =====
-- achievements
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"adm_analista","name":"Analista de Dados","description":"Participe de evento de Análise de Dados","icon":"📈","category":"administracao","xp_reward":200,"criteria":{"type": "subcategory", "value": "analise-dados"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"adm_ceo","name":"Mentalidade CEO","description":"Acumule 5000 XP em Administração","icon":"💼","category":"administracao","xp_reward":500,"criteria":{"type": "xp_course", "value": 5000, "course": "administracao"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"adm_empreendedor","name":"Empreendedor Visionário","description":"Participe de evento de Empreendedorismo","icon":"🚀","category":"administracao","xp_reward":200,"criteria":{"type": "subcategory", "value": "empreendedorismo"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"adm_gestor","name":"Gestor Estratégico","description":"Acumule 2000 XP em Administração","icon":"📊","category":"administracao","xp_reward":200,"criteria":{"type": "xp_course", "value": 2000, "course": "administracao"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"adm_lider","name":"Líder Nato","description":"Participe de evento de Liderança","icon":"👔","category":"administracao","xp_reward":150,"criteria":{"type": "subcategory", "value": "lideranca"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"adm_marketeiro","name":"Mestre do Marketing","description":"Participe de evento de Marketing","icon":"📣","category":"administracao","xp_reward":150,"criteria":{"type": "subcategory", "value": "marketing-adm"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"adm_negociador","name":"Negociador Habilidoso","description":"Participe de evento de Negociação","icon":"🤝","category":"administracao","xp_reward":150,"criteria":{"type": "subcategory", "value": "negociacao"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"avaliador_ativo","name":"Avaliador Ativo","description":"Avalie 5 eventos","icon":"⭐","category":"general","xp_reward":100,"criteria":{"type": "ratings_count", "value": 5},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"calouro_determinado","name":"Calouro Determinado","description":"Acumule 500 XP iniciais","icon":"🌱","category":"general","xp_reward":100,"criteria":{"type": "xp_total", "value": 500},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"curriculo_progresso","name":"Currículo em Progresso","description":"Obtenha 3 certificados","icon":"📜","category":"general","xp_reward":150,"criteria":{"type": "certificates_count", "value": 3},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"dir_defensor_direitos","name":"Defensor dos Direitos","description":"Participe de evento sobre Direitos Humanos","icon":"🕊️","category":"direito","xp_reward":150,"criteria":{"type": "subcategory", "value": "direitos-humanos"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"dir_estrategista_legal","name":"Estrategista Legal","description":"Complete 5 eventos de Direito","icon":"📋","category":"direito","xp_reward":250,"criteria":{"type": "course_events", "value": 5, "course": "direito"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"dir_etica_advocacia","name":"Ética na Advocacia","description":"Participe de evento sobre Ética Profissional","icon":"🎓","category":"direito","xp_reward":150,"criteria":{"type": "subcategory", "value": "etica-profissional-dir"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"dir_guardiao_justica","name":"Guardião da Justiça","description":"Acumule 2000 XP em eventos de Direito","icon":"⚖️","category":"direito","xp_reward":200,"criteria":{"type": "xp_course", "value": 2000, "course": "direito"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"dir_jurista_supremo","name":"Jurista Supremo","description":"Acumule 5000 XP em Direito","icon":"👨‍⚖️","category":"direito","xp_reward":500,"criteria":{"type": "xp_course", "value": 5000, "course": "direito"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"dir_mente_constitucional","name":"Mente Constitucional","description":"Participe de evento de Direito Constitucional","icon":"📖","category":"direito","xp_reward":150,"criteria":{"type": "subcategory", "value": "constitucional"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"dir_pratica_forense","name":"Prática Forense","description":"Participe de evento de Prática Jurídica","icon":"🏛️","category":"direito","xp_reward":200,"criteria":{"type": "subcategory", "value": "pratica-juridica"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"enf_cuidador","name":"Cuidador Dedicado","description":"Acumule 2000 XP em Enfermagem","icon":"💉","category":"enfermagem","xp_reward":200,"criteria":{"type": "xp_course", "value": 2000, "course": "enfermagem"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"enf_emergencista","name":"Enfermeiro de Emergência","description":"Participe de evento de Emergência","icon":"🚨","category":"enfermagem","xp_reward":200,"criteria":{"type": "subcategory", "value": "emergencia-enf"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"enf_etica","name":"Ética no Cuidado","description":"Participe de evento sobre Ética Profissional","icon":"🩺","category":"enfermagem","xp_reward":150,"criteria":{"type": "subcategory", "value": "etica-enf"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"enf_obstetra","name":"Apoio à Vida","description":"Participe de evento de Obstetrícia","icon":"🤰","category":"enfermagem","xp_reward":150,"criteria":{"type": "subcategory", "value": "obstetricia"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"enf_paliativo","name":"Cuidados Humanizados","description":"Participe de evento sobre Cuidados Paliativos","icon":"🤲","category":"enfermagem","xp_reward":150,"criteria":{"type": "subcategory", "value": "cuidados-paliativos"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"enf_supremo","name":"Mestre Enfermeiro","description":"Acumule 5000 XP em Enfermagem","icon":"👩‍⚕️","category":"enfermagem","xp_reward":500,"criteria":{"type": "xp_course", "value": 5000, "course": "enfermagem"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"enf_uti","name":"Especialista em UTI","description":"Participe de evento de UTI","icon":"🏥","category":"enfermagem","xp_reward":200,"criteria":{"type": "subcategory", "value": "uti-enf"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"eng_automacao","name":"Mestre da Automação","description":"Participe de evento de Automação","icon":"🤖","category":"engenharia","xp_reward":200,"criteria":{"type": "subcategory", "value": "automacao"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"eng_calculista","name":"Mente Calculista","description":"Participe de evento de Cálculo","icon":"🧮","category":"engenharia","xp_reward":150,"criteria":{"type": "subcategory", "value": "calculo"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"eng_construtor","name":"Construtor do Futuro","description":"Acumule 2000 XP em Engenharia","icon":"⚙️","category":"engenharia","xp_reward":200,"criteria":{"type": "xp_course", "value": 2000, "course": "engenharia"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"eng_inovador","name":"Inovador Técnico","description":"Complete 5 eventos de Engenharia","icon":"💡","category":"engenharia","xp_reward":250,"criteria":{"type": "course_events", "value": 5, "course": "engenharia"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"eng_projetista","name":"Projetista Habilidoso","description":"Participe de evento de Projetos","icon":"📐","category":"engenharia","xp_reward":150,"criteria":{"type": "subcategory", "value": "projetos"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"eng_supremo","name":"Engenheiro Supremo","description":"Acumule 5000 XP em Engenharia","icon":"🏗️","category":"engenharia","xp_reward":500,"criteria":{"type": "xp_course", "value": 5000, "course": "engenharia"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"eng_sustentavel","name":"Engenheiro Sustentável","description":"Participe de evento sobre Sustentabilidade","icon":"🌍","category":"engenharia","xp_reward":150,"criteria":{"type": "subcategory", "value": "sustentabilidade"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"explorador_conhecimento","name":"Explorador do Conhecimento","description":"Participe de eventos em 3 áreas diferentes","icon":"🧭","category":"general","xp_reward":200,"criteria":{"type": "unique_areas", "value": 3},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"frequencia_exemplar","name":"Frequência Exemplar","description":"Faça check-in em 10 eventos","icon":"✅","category":"general","xp_reward":200,"criteria":{"type": "checkins_count", "value": 10},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"maratonista","name":"Maratonista","description":"Acumule 50 horas em um mês","icon":"🏃","category":"general","xp_reward":300,"criteria":{"type": "monthly_hours", "value": 50},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"med_autoridade_terapeutica","name":"Autoridade Terapêutica","description":"Acumule 5000 XP em Medicina","icon":"👨‍⚕️","category":"medicina","xp_reward":500,"criteria":{"type": "xp_course", "value": 5000, "course": "medicina"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"med_conduta_clinica","name":"Conduta Clínica","description":"Participe de evento sobre Ética Médica","icon":"⚕️","category":"medicina","xp_reward":150,"criteria":{"type": "subcategory", "value": "etica-medica"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"med_guardiao_vida","name":"Guardião da Vida Humana","description":"Acumule 2000 XP em eventos de Medicina","icon":"🩺","category":"medicina","xp_reward":200,"criteria":{"type": "xp_course", "value": 2000, "course": "medicina"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"med_mente_diagnostica","name":"Mente Diagnóstica","description":"Participe de eventos de Diagnóstico por Imagem","icon":"🔬","category":"medicina","xp_reward":150,"criteria":{"type": "subcategory", "value": "diagnostico-imagem"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"med_precisao_medica","name":"Precisão Médica","description":"Complete 5 eventos de subcategorias técnicas","icon":"🎯","category":"medicina","xp_reward":250,"criteria":{"type": "course_events", "value": 5, "course": "medicina"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"med_risco_controlado","name":"Risco Controlado","description":"Participe de evento de Emergência","icon":"🚑","category":"medicina","xp_reward":150,"criteria":{"type": "subcategory", "value": "emergencia-med"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"med_vigilia_terapeutica","name":"Vigília Terapêutica","description":"7 horas certificadas em Clínica Médica","icon":"💊","category":"medicina","xp_reward":200,"criteria":{"type": "subcategory_hours", "hours": 7, "value": "clinica-medica"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"mente_expansao","name":"Mente em Expansão","description":"Acumule 20 horas certificadas","icon":"🧠","category":"general","xp_reward":150,"criteria":{"type": "certified_hours", "value": 20},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"networking","name":"Networking","description":"Siga 5 grupos de estudo","icon":"🤝","category":"general","xp_reward":100,"criteria":{"type": "groups_followed", "value": 5},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"odo_endodontista","name":"Endodontista","description":"Participe de evento de Endodontia","icon":"🔧","category":"odontologia","xp_reward":200,"criteria":{"type": "subcategory", "value": "endodontia-odo"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"odo_estetica","name":"Mestre da Estética","description":"Participe de evento de Estética Dental","icon":"✨","category":"odontologia","xp_reward":150,"criteria":{"type": "subcategory", "value": "estetica-dental"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"odo_implantologo","name":"Implantologista","description":"Participe de evento de Implantodontia","icon":"⚙️","category":"odontologia","xp_reward":200,"criteria":{"type": "subcategory", "value": "implantodontia"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"odo_ortodontista","name":"Ortodontista","description":"Participe de evento de Ortodontia","icon":"😁","category":"odontologia","xp_reward":200,"criteria":{"type": "subcategory", "value": "ortodontia-odo"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"odo_pediatra","name":"Odontopediatra","description":"Participe de evento de Odontopediatria","icon":"👶","category":"odontologia","xp_reward":150,"criteria":{"type": "subcategory", "value": "odontopediatria"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"odo_sorriso","name":"Profissional do Sorriso","description":"Acumule 2000 XP em Odontologia","icon":"🦷","category":"odontologia","xp_reward":200,"criteria":{"type": "xp_course", "value": 2000, "course": "odontologia"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"odo_supremo","name":"Cirurgião Dental Supremo","description":"Acumule 5000 XP em Odontologia","icon":"🏆","category":"odontologia","xp_reward":500,"criteria":{"type": "xp_course", "value": 5000, "course": "odontologia"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"primeiro_passo","name":"Primeiro Passo","description":"Complete seu primeiro evento","icon":"👣","category":"general","xp_reward":50,"criteria":{"type": "events_completed", "value": 1},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"protagonista_academico","name":"Protagonista Acadêmico","description":"Acumule 5.000 XP","icon":"🏆","category":"general","xp_reward":500,"criteria":{"type": "xp_total", "value": 5000},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"psi_avaliador","name":"Avaliador Profissional","description":"Participe de evento de Avaliação Psicológica","icon":"📊","category":"psicologia","xp_reward":150,"criteria":{"type": "subcategory", "value": "avaliacao-psicologica"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"psi_clinico","name":"Psicólogo Clínico","description":"Participe de evento de Psicologia Clínica","icon":"🛋️","category":"psicologia","xp_reward":150,"criteria":{"type": "subcategory", "value": "clinica-psi"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"psi_etica_profissional","name":"Ética na Prática","description":"Participe de evento sobre Ética Profissional","icon":"⚖️","category":"psicologia","xp_reward":150,"criteria":{"type": "subcategory", "value": "etica-psi"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"psi_mentor","name":"Mentor Mental","description":"Participe de evento sobre Saúde Mental","icon":"💚","category":"psicologia","xp_reward":150,"criteria":{"type": "subcategory", "value": "saude-mental"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"psi_neurocientista","name":"Neurocientista","description":"Participe de evento de Neuropsicologia","icon":"🧬","category":"psicologia","xp_reward":200,"criteria":{"type": "subcategory", "value": "neuropsicologia"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"psi_supremo","name":"Mestre da Psique","description":"Acumule 5000 XP em Psicologia","icon":"🎓","category":"psicologia","xp_reward":500,"criteria":{"type": "xp_course", "value": 5000, "course": "psicologia"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"psi_terapeuta","name":"Terapeuta da Mente","description":"Acumule 2000 XP em Psicologia","icon":"🧠","category":"psicologia","xp_reward":200,"criteria":{"type": "xp_course", "value": 2000, "course": "psicologia"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"vet_bem_estar","name":"Defensor do Bem-Estar","description":"Participe de evento sobre Bem-estar Animal","icon":"💚","category":"veterinaria","xp_reward":150,"criteria":{"type": "subcategory", "value": "bem-estar-animal"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"vet_cirurgiao","name":"Cirurgião Veterinário","description":"Participe de evento de Cirurgia Veterinária","icon":"🔪","category":"veterinaria","xp_reward":200,"criteria":{"type": "subcategory", "value": "cirurgia-vet"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"vet_clinico_pequenos","name":"Clínico de Pequenos","description":"Participe de evento de Clínica de Pequenos Animais","icon":"🐕","category":"veterinaria","xp_reward":150,"criteria":{"type": "subcategory", "value": "clinica-pequenos"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"vet_guardiao_animal","name":"Guardião Animal","description":"Acumule 2000 XP em Veterinária","icon":"🐾","category":"veterinaria","xp_reward":200,"criteria":{"type": "xp_course", "value": 2000, "course": "veterinaria"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"vet_mestre_animal","name":"Mestre Veterinário","description":"Acumule 5000 XP em Veterinária","icon":"🏅","category":"veterinaria","xp_reward":500,"criteria":{"type": "xp_course", "value": 5000, "course": "veterinaria"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"vet_protetor_silvestre","name":"Protetor Silvestre","description":"Participe de evento sobre Animais Silvestres","icon":"🦅","category":"veterinaria","xp_reward":150,"criteria":{"type": "subcategory", "value": "animais-silvestres"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.achievements SELECT * FROM json_populate_record(NULL::public.achievements, '{"id":"vet_zoonose_expert","name":"Expert em Zoonoses","description":"Participe de evento sobre Zoonoses","icon":"🦠","category":"veterinaria","xp_reward":150,"criteria":{"type": "subcategory", "value": "zoonoses"},"created_at":"2026-04-19T01:51:39.224345+00:00"}') ON CONFLICT DO NOTHING;
-- group_achievements
INSERT INTO public.group_achievements SELECT * FROM json_populate_record(NULL::public.group_achievements, '{"id":"fifty_events","name":"Maestro dos Eventos","description":"Realizou 50 eventos concluídos","icon":"🏆","criteria":{"type": "events_completed", "count": 50},"created_at":"2026-05-18T08:05:08.094425+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.group_achievements SELECT * FROM json_populate_record(NULL::public.group_achievements, '{"id":"first_event","name":"Primeiro Evento","description":"Realizou seu primeiro evento concluído","icon":"🎉","criteria":{"type": "events_completed", "count": 1},"created_at":"2026-05-18T08:05:08.094425+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.group_achievements SELECT * FROM json_populate_record(NULL::public.group_achievements, '{"id":"high_rated_event","name":"Excelência Reconhecida","description":"Teve um evento avaliado em média 4.8+ (mín 10 avaliações)","icon":"⭐","criteria":{"type": "high_rated_event", "rating": 4.8, "min_ratings": 10},"created_at":"2026-05-18T08:05:08.094425+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.group_achievements SELECT * FROM json_populate_record(NULL::public.group_achievements, '{"id":"hundred_attendees","name":"Auditório Cheio","description":"Reuniu 100 participantes ao longo da história","icon":"👥","criteria":{"type": "total_attendees", "count": 100},"created_at":"2026-05-18T08:05:08.094425+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.group_achievements SELECT * FROM json_populate_record(NULL::public.group_achievements, '{"id":"hundred_certs","name":"Formador de Talentos","description":"Emitiu 100 certificados","icon":"🎓","criteria":{"type": "certificates_issued", "count": 100},"created_at":"2026-05-18T08:05:08.094425+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.group_achievements SELECT * FROM json_populate_record(NULL::public.group_achievements, '{"id":"hundred_events","name":"Lendário","description":"Realizou 100 eventos concluídos","icon":"👑","criteria":{"type": "events_completed", "count": 100},"created_at":"2026-05-18T08:05:08.094425+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.group_achievements SELECT * FROM json_populate_record(NULL::public.group_achievements, '{"id":"ten_events","name":"Organizador Ativo","description":"Realizou 10 eventos concluídos","icon":"🚀","criteria":{"type": "events_completed", "count": 10},"created_at":"2026-05-18T08:05:08.094425+00:00"}') ON CONFLICT DO NOTHING;
INSERT INTO public.group_achievements SELECT * FROM json_populate_record(NULL::public.group_achievements, '{"id":"thousand_attendees","name":"Multidão Estudantil","description":"Reuniu 1.000 participantes acumulados","icon":"🌟","criteria":{"type": "total_attendees", "count": 1000},"created_at":"2026-05-18T08:05:08.094425+00:00"}') ON CONFLICT DO NOTHING;
-- email_send_state
INSERT INTO public.email_send_state SELECT * FROM json_populate_record(NULL::public.email_send_state, '{"id":1,"retry_after_until":null,"batch_size":10,"send_delay_ms":200,"auth_email_ttl_minutes":15,"transactional_email_ttl_minutes":60,"updated_at":"2026-04-20T12:23:51.739804+00:00"}') ON CONFLICT DO NOTHING;
