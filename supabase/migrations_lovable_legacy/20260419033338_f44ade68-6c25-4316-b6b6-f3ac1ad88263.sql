CREATE TABLE IF NOT EXISTS public.event_templates (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  study_group_id uuid REFERENCES public.study_groups(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  title text,
  description text,
  area text,
  tags text[],
  modality text,
  workload_hours numeric,
  price numeric DEFAULT 0,
  max_participants integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Groups can manage their own templates"
ON public.event_templates
FOR ALL
USING (
  study_group_id IN (
    SELECT sg.id FROM public.study_groups sg WHERE sg.owner_id = auth.uid()
  )
)
WITH CHECK (
  study_group_id IN (
    SELECT sg.id FROM public.study_groups sg WHERE sg.owner_id = auth.uid()
  )
);

CREATE INDEX IF NOT EXISTS idx_event_templates_group ON public.event_templates(study_group_id);