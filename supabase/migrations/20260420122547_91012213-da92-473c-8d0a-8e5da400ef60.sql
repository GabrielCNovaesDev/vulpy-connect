ALTER TABLE public.event_registrations
ADD COLUMN IF NOT EXISTS reminder_sent_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_event_registrations_reminder_pending
ON public.event_registrations (event_id)
WHERE reminder_sent_at IS NULL;

-- Schedule the reminder dispatcher to run every 15 minutes
-- It looks for events starting in the next ~24h and emails inscribed users
-- who haven't been reminded yet.
DO $$
DECLARE
  v_url text;
  v_anon text;
BEGIN
  -- Read project URL + anon key from vault if available; otherwise fall back to constants
  BEGIN
    SELECT decrypted_secret INTO v_url FROM vault.decrypted_secrets WHERE name = 'project_url';
  EXCEPTION WHEN OTHERS THEN v_url := NULL;
  END;
  BEGIN
    SELECT decrypted_secret INTO v_anon FROM vault.decrypted_secrets WHERE name = 'anon_key';
  EXCEPTION WHEN OTHERS THEN v_anon := NULL;
  END;

  IF v_url IS NULL THEN
    v_url := 'https://xpsihbqkkzfkvqdbaewz.supabase.co';
  END IF;
  IF v_anon IS NULL THEN
    v_anon := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhwc2loYnFra3pma3ZxZGJhZXd6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc2NDE0MjUsImV4cCI6MjA4MzIxNzQyNX0.begr9S6reZNWKtA6kmo44bzt13_l0Dx0p9jbKyFNA7w';
  END IF;

  -- Drop existing job if present
  PERFORM cron.unschedule('send-event-reminders')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'send-event-reminders');

  PERFORM cron.schedule(
    'send-event-reminders',
    '*/15 * * * *',
    format($job$
      SELECT net.http_post(
        url := %L,
        headers := jsonb_build_object('Content-Type','application/json','Authorization', %L),
        body := '{}'::jsonb
      ) AS request_id;
    $job$, v_url || '/functions/v1/send-event-reminders', 'Bearer ' || v_anon)
  );
END $$;