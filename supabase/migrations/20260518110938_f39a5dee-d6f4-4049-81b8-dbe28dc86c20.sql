
-- Mark auto-enrolled team registrations on PAID events as 'comp' (cortesia), not 'paid'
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
$function$;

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
$function$;

-- Backfill: existing auto_enrolled rows on paid events that were incorrectly stored as 'paid'
UPDATE public.event_registrations er
SET payment_status = 'comp'
FROM public.events e
WHERE er.event_id = e.id
  AND er.auto_enrolled = true
  AND er.payment_status = 'paid'
  AND COALESCE(e.price,0) > 0;
