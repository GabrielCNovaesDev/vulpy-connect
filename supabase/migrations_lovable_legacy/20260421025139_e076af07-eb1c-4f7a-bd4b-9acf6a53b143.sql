-- Create event_chat table
CREATE TABLE IF NOT EXISTS public.event_chat (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  message text NOT NULL CHECK (char_length(message) <= 1000 AND char_length(message) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_chat_event_id_created_at ON public.event_chat(event_id, created_at);

ALTER TABLE public.event_chat ENABLE ROW LEVEL SECURITY;

-- Read: registered users + group owners/admins
CREATE POLICY "Registered users and group team can read chat"
ON public.event_chat
FOR SELECT
USING (
  event_id IN (
    SELECT er.event_id FROM public.event_registrations er
    WHERE er.user_id = auth.uid()
  )
  OR event_id IN (
    SELECT e.id FROM public.events e
    WHERE public.is_group_owner(e.study_group_id, auth.uid())
       OR public.is_group_member(e.study_group_id, auth.uid())
  )
);

-- Insert: only registered users sending as themselves (or group team)
CREATE POLICY "Registered users and group team can send messages"
ON public.event_chat
FOR INSERT
WITH CHECK (
  auth.uid() = user_id
  AND (
    event_id IN (
      SELECT er.event_id FROM public.event_registrations er
      WHERE er.user_id = auth.uid()
    )
    OR event_id IN (
      SELECT e.id FROM public.events e
      WHERE public.is_group_owner(e.study_group_id, auth.uid())
         OR public.is_group_member(e.study_group_id, auth.uid())
    )
  )
);

-- Delete: authors can delete their own messages
CREATE POLICY "Users can delete own chat messages"
ON public.event_chat
FOR DELETE
USING (auth.uid() = user_id);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_chat;