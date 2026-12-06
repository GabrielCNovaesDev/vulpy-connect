
-- Create event_ratings table
CREATE TABLE public.event_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(event_id, user_id)
);

-- Create group_followers table
CREATE TABLE public.group_followers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.study_groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(group_id, user_id)
);

-- Enable RLS
ALTER TABLE public.event_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_followers ENABLE ROW LEVEL SECURITY;

-- Event ratings policies
CREATE POLICY "Users can view all ratings" ON public.event_ratings
  FOR SELECT USING (true);

CREATE POLICY "Users can rate events they attended" ON public.event_ratings
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND
    EXISTS (
      SELECT 1 FROM public.event_registrations er
      JOIN public.events e ON er.event_id = e.id
      WHERE er.event_id = event_ratings.event_id
      AND er.user_id = auth.uid()
      AND e.status = 'completed'
    )
  );

CREATE POLICY "Users can update own ratings" ON public.event_ratings
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own ratings" ON public.event_ratings
  FOR DELETE USING (auth.uid() = user_id);

-- Group followers policies
CREATE POLICY "Anyone can view followers count" ON public.group_followers
  FOR SELECT USING (true);

CREATE POLICY "Users can follow groups" ON public.group_followers
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unfollow groups" ON public.group_followers
  FOR DELETE USING (auth.uid() = user_id);
