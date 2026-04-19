CREATE TABLE IF NOT EXISTS public.event_waitlist (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  position integer NOT NULL,
  notified boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, event_id)
);

ALTER TABLE public.event_waitlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own waitlist entries"
ON public.event_waitlist
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Groups can view waitlist for their events"
ON public.event_waitlist
FOR SELECT
USING (
  event_id IN (
    SELECT e.id FROM public.events e
    JOIN public.study_groups sg ON sg.id = e.study_group_id
    WHERE sg.owner_id = auth.uid()
  )
);

CREATE INDEX IF NOT EXISTS idx_event_waitlist_event_position
  ON public.event_waitlist(event_id, position);