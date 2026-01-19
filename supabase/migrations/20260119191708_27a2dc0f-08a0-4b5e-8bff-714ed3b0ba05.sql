-- =============================================
-- FEATURE 1: Notifications System
-- =============================================

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL, -- 'event_reminder', 'certificate_ready', 'new_follower', 'registration_confirmed'
  related_id UUID, -- ID do evento, certificado, etc
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Users can view their own notifications
CREATE POLICY "Users can view own notifications" 
ON public.notifications 
FOR SELECT 
USING (auth.uid() = user_id);

-- Users can update their own notifications (mark as read)
CREATE POLICY "Users can update own notifications" 
ON public.notifications 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Users can delete their own notifications
CREATE POLICY "Users can delete own notifications" 
ON public.notifications 
FOR DELETE 
USING (auth.uid() = user_id);

-- System can insert notifications (for triggers)
CREATE POLICY "System can insert notifications" 
ON public.notifications 
FOR INSERT 
WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_read ON public.notifications(user_id, read);

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- =============================================
-- FEATURE 2: Avatar Storage
-- =============================================

-- Create avatars bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('avatars', 'avatars', true);

-- Policy: Users can upload their own avatar
CREATE POLICY "Users can upload own avatar" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Policy: Users can update their own avatar
CREATE POLICY "Users can update own avatar" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Policy: Users can delete their own avatar
CREATE POLICY "Users can delete own avatar" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Policy: Anyone can view avatars (public bucket)
CREATE POLICY "Anyone can view avatars" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'avatars');

-- =============================================
-- FEATURE 4: QR Code Check-in
-- =============================================

-- Add check-in columns to event_registrations
ALTER TABLE public.event_registrations 
ADD COLUMN checked_in BOOLEAN DEFAULT false,
ADD COLUMN checked_in_at TIMESTAMPTZ;

-- Create index for check-in queries
CREATE INDEX idx_event_registrations_checked_in ON public.event_registrations(event_id, checked_in);

-- Function to perform check-in
CREATE OR REPLACE FUNCTION public.perform_checkin(p_event_id UUID, p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_registration_exists BOOLEAN;
BEGIN
  -- Check if registration exists
  SELECT EXISTS(
    SELECT 1 FROM event_registrations 
    WHERE event_id = p_event_id AND user_id = p_user_id
  ) INTO v_registration_exists;
  
  IF NOT v_registration_exists THEN
    RETURN FALSE;
  END IF;
  
  -- Update check-in status
  UPDATE event_registrations 
  SET checked_in = TRUE, checked_in_at = now()
  WHERE event_id = p_event_id AND user_id = p_user_id;
  
  RETURN TRUE;
END;
$$;

-- =============================================
-- NOTIFICATION TRIGGERS
-- =============================================

-- Function to create notification on event registration
CREATE OR REPLACE FUNCTION public.notify_on_registration()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event_title TEXT;
BEGIN
  -- Get event title
  SELECT title INTO v_event_title FROM events WHERE id = NEW.event_id;
  
  -- Create notification for the user
  INSERT INTO notifications (user_id, title, message, type, related_id)
  VALUES (
    NEW.user_id,
    'Inscrição confirmada!',
    'Sua inscrição no evento "' || v_event_title || '" foi confirmada.',
    'registration_confirmed',
    NEW.event_id
  );
  
  RETURN NEW;
END;
$$;

-- Trigger for registration notification
CREATE TRIGGER on_event_registration
AFTER INSERT ON public.event_registrations
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_registration();

-- Function to create notification when certificate is issued
CREATE OR REPLACE FUNCTION public.notify_on_certificate()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event_title TEXT;
BEGIN
  -- Get event title
  SELECT title INTO v_event_title FROM events WHERE id = NEW.event_id;
  
  -- Create notification for the user
  INSERT INTO notifications (user_id, title, message, type, related_id)
  VALUES (
    NEW.user_id,
    'Certificado disponível!',
    'Seu certificado do evento "' || v_event_title || '" está pronto.',
    'certificate_ready',
    NEW.id
  );
  
  RETURN NEW;
END;
$$;

-- Trigger for certificate notification
CREATE TRIGGER on_certificate_issued
AFTER INSERT ON public.certificates
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_certificate();