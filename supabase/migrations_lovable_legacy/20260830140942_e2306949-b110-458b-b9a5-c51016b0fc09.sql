ALTER TABLE public.events ADD COLUMN IF NOT EXISTS faq jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Anyone can see which groups a user belongs to (public profile display)
DROP POLICY IF EXISTS "Anyone can view group memberships" ON public.group_members;
CREATE POLICY "Anyone can view group memberships"
ON public.group_members
FOR SELECT
USING (true);

-- Notify a user when they are added to a study group
CREATE OR REPLACE FUNCTION public.notify_group_member_added()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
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
$$;

DROP TRIGGER IF EXISTS trg_notify_group_member_added ON public.group_members;
CREATE TRIGGER trg_notify_group_member_added
AFTER INSERT ON public.group_members
FOR EACH ROW EXECUTE FUNCTION public.notify_group_member_added();

-- Notify group members (always) and followers (public events) when an event is published
CREATE OR REPLACE FUNCTION public.handle_event_published()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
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
$$;