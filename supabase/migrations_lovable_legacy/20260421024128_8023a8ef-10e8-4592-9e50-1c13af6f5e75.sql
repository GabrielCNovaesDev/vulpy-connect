-- Create group_members table
CREATE TABLE IF NOT EXISTS public.group_members (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id uuid REFERENCES public.study_groups(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('owner', 'admin')),
  invited_by uuid REFERENCES public.profiles(id),
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(group_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user_id ON public.group_members(user_id);

ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

-- Security definer function to check membership without recursion
CREATE OR REPLACE FUNCTION public.is_group_member(_group_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = _group_id AND user_id = _user_id
  );
$$;

-- Security definer function to check if user is owner of a group
CREATE OR REPLACE FUNCTION public.is_group_owner(_group_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.study_groups
    WHERE id = _group_id AND owner_id = _user_id
  );
$$;

-- Policies
CREATE POLICY "Group owners can manage members"
ON public.group_members
FOR ALL
USING (public.is_group_owner(group_id, auth.uid()))
WITH CHECK (public.is_group_owner(group_id, auth.uid()));

CREATE POLICY "Members can view their own membership"
ON public.group_members
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Members can view other members of their groups"
ON public.group_members
FOR SELECT
USING (public.is_group_member(group_id, auth.uid()));

-- Backfill: insert existing group owners as 'owner' members
INSERT INTO public.group_members (group_id, user_id, role)
SELECT id, owner_id, 'owner'
FROM public.study_groups
ON CONFLICT (group_id, user_id) DO NOTHING;

-- Trigger to auto-insert owner when a study_group is created
CREATE OR REPLACE FUNCTION public.add_owner_as_group_member()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (NEW.id, NEW.owner_id, 'owner')
  ON CONFLICT (group_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_add_owner_as_group_member ON public.study_groups;
CREATE TRIGGER trg_add_owner_as_group_member
AFTER INSERT ON public.study_groups
FOR EACH ROW
EXECUTE FUNCTION public.add_owner_as_group_member();

-- Update events RLS so admins (group_members) can also manage events
DROP POLICY IF EXISTS "Group owners can manage events" ON public.events;
CREATE POLICY "Group owners and admins can manage events"
ON public.events
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.study_groups sg
    WHERE sg.id = events.study_group_id AND sg.owner_id = auth.uid()
  )
  OR public.is_group_member(study_group_id, auth.uid())
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.study_groups sg
    WHERE sg.id = events.study_group_id AND sg.owner_id = auth.uid()
  )
  OR public.is_group_member(study_group_id, auth.uid())
);

-- Update certificates INSERT policy so admins can issue certificates too
DROP POLICY IF EXISTS "Group owners can issue certificates" ON public.certificates;
CREATE POLICY "Group owners and admins can issue certificates"
ON public.certificates
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.events e
    WHERE e.id = certificates.event_id
      AND (
        public.is_group_owner(e.study_group_id, auth.uid())
        OR public.is_group_member(e.study_group_id, auth.uid())
      )
  )
);

-- Update event_registrations SELECT policy so admins can also see registrations
DROP POLICY IF EXISTS "Group owners can view event registrations" ON public.event_registrations;
CREATE POLICY "Group owners and admins can view event registrations"
ON public.event_registrations
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.events e
    WHERE e.id = event_registrations.event_id
      AND (
        public.is_group_owner(e.study_group_id, auth.uid())
        OR public.is_group_member(e.study_group_id, auth.uid())
      )
  )
);

-- Update event_waitlist SELECT policy too
DROP POLICY IF EXISTS "Groups can view waitlist for their events" ON public.event_waitlist;
CREATE POLICY "Group owners and admins can view waitlist"
ON public.event_waitlist
FOR SELECT
USING (
  event_id IN (
    SELECT e.id FROM public.events e
    WHERE public.is_group_owner(e.study_group_id, auth.uid())
       OR public.is_group_member(e.study_group_id, auth.uid())
  )
);

-- Update event_templates so admins can manage templates too
DROP POLICY IF EXISTS "Groups can manage their own templates" ON public.event_templates;
CREATE POLICY "Group owners and admins can manage templates"
ON public.event_templates
FOR ALL
USING (
  public.is_group_owner(study_group_id, auth.uid())
  OR public.is_group_member(study_group_id, auth.uid())
)
WITH CHECK (
  public.is_group_owner(study_group_id, auth.uid())
  OR public.is_group_member(study_group_id, auth.uid())
);