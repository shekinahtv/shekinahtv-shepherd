-- Add last_whatsapp_interaction_at column to contacts for 24h window tracking
ALTER TABLE public.contacts
ADD COLUMN IF NOT EXISTS last_whatsapp_interaction_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Add index for efficient querying
CREATE INDEX IF NOT EXISTS idx_contacts_last_interaction ON public.contacts(last_whatsapp_interaction_at);

-- Create whatsapp_settings table for template configuration
CREATE TABLE IF NOT EXISTS public.whatsapp_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.whatsapp_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for whatsapp_settings (admin only)
CREATE POLICY "Admins can view whatsapp_settings"
ON public.whatsapp_settings
FOR SELECT
USING (is_admin());

CREATE POLICY "Admins can insert whatsapp_settings"
ON public.whatsapp_settings
FOR INSERT
WITH CHECK (is_admin());

CREATE POLICY "Admins can update whatsapp_settings"
ON public.whatsapp_settings
FOR UPDATE
USING (is_admin());

CREATE POLICY "Admins can delete whatsapp_settings"
ON public.whatsapp_settings
FOR DELETE
USING (is_admin());

-- Insert default template settings
INSERT INTO public.whatsapp_settings (setting_key, setting_value)
VALUES 
  ('default_template_name', 'hello_world'),
  ('default_template_language', 'en_US')
ON CONFLICT (setting_key) DO NOTHING;

-- Create trigger for updated_at
CREATE TRIGGER update_whatsapp_settings_updated_at
BEFORE UPDATE ON public.whatsapp_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();