-- Fix 1: Add CHECK constraints for events table input validation
ALTER TABLE public.events 
  ADD CONSTRAINT check_workload_hours CHECK (workload_hours > 0 AND workload_hours <= 1000),
  ADD CONSTRAINT check_price CHECK (price >= 0),
  ADD CONSTRAINT check_max_participants CHECK (max_participants IS NULL OR max_participants > 0);

-- Fix 2: Update handle_new_user to also create study_group atomically
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

-- Fix 3: Add unique constraint to prevent duplicate registrations
ALTER TABLE public.event_registrations 
  ADD CONSTRAINT unique_event_user_registration UNIQUE (event_id, user_id);

-- Fix 3: Create atomic registration function with participant limit check
CREATE OR REPLACE FUNCTION public.register_for_event(
  p_event_id UUID,
  p_user_id UUID,
  p_payment_status TEXT DEFAULT 'pending'
) RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;