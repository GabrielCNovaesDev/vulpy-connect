-- Add newsletter preferences to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS newsletter_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS newsletter_areas text[] NOT NULL DEFAULT '{}';

-- Newsletter send log
CREATE TABLE IF NOT EXISTS public.newsletter_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sent_week text NOT NULL,
  events_count integer NOT NULL DEFAULT 0,
  sent_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, sent_week)
);

ALTER TABLE public.newsletter_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own newsletter logs"
  ON public.newsletter_logs
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Service role manages newsletter logs"
  ON public.newsletter_logs
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE INDEX IF NOT EXISTS idx_newsletter_logs_user_week
  ON public.newsletter_logs(user_id, sent_week);