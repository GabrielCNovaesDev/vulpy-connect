-- Add streak columns to user_xp
ALTER TABLE user_xp 
  ADD COLUMN IF NOT EXISTS current_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_activity_week text;

-- Function to update streak
CREATE OR REPLACE FUNCTION public.update_user_streak(p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  current_week text := to_char(now(), 'IYYY-IW');
  last_week text;
  expected_last_week text;
BEGIN
  -- Ensure user_xp row exists
  INSERT INTO user_xp (user_id, total_xp, level)
  VALUES (p_user_id, 0, 1)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT last_activity_week INTO last_week
  FROM user_xp WHERE user_id = p_user_id;

  expected_last_week := to_char(now() - interval '7 days', 'IYYY-IW');

  IF last_week = current_week THEN
    RETURN;
  ELSIF last_week = expected_last_week THEN
    UPDATE user_xp
    SET current_streak = current_streak + 1,
        longest_streak = GREATEST(longest_streak, current_streak + 1),
        last_activity_week = current_week
    WHERE user_id = p_user_id;
  ELSE
    UPDATE user_xp
    SET current_streak = 1,
        longest_streak = GREATEST(longest_streak, 1),
        last_activity_week = current_week
    WHERE user_id = p_user_id;
  END IF;
END;
$$;

-- Update perform_checkin to also update streak
CREATE OR REPLACE FUNCTION public.perform_checkin(p_event_id uuid, p_user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_registration_exists BOOLEAN;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM event_registrations 
    WHERE event_id = p_event_id AND user_id = p_user_id
  ) INTO v_registration_exists;
  
  IF NOT v_registration_exists THEN
    RETURN FALSE;
  END IF;
  
  UPDATE event_registrations 
  SET checked_in = TRUE, checked_in_at = now()
  WHERE event_id = p_event_id AND user_id = p_user_id;
  
  PERFORM public.update_user_streak(p_user_id);
  
  RETURN TRUE;
END;
$$;