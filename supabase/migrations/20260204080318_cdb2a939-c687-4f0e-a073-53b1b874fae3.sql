-- Create whatsapp_templates table to store synced templates from Meta
CREATE TABLE public.whatsapp_templates (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  language text NOT NULL,
  category text NOT NULL DEFAULT 'utility',
  body_text text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(name, language)
);

-- Enable RLS
ALTER TABLE public.whatsapp_templates ENABLE ROW LEVEL SECURITY;

-- Policies for admin access
CREATE POLICY "Admins can view templates" 
ON public.whatsapp_templates 
FOR SELECT 
USING (is_admin());

CREATE POLICY "Admins can insert templates" 
ON public.whatsapp_templates 
FOR INSERT 
WITH CHECK (is_admin());

CREATE POLICY "Admins can update templates" 
ON public.whatsapp_templates 
FOR UPDATE 
USING (is_admin());

CREATE POLICY "Admins can delete templates" 
ON public.whatsapp_templates 
FOR DELETE 
USING (is_admin());

-- Add trigger for updated_at
CREATE TRIGGER update_whatsapp_templates_updated_at
BEFORE UPDATE ON public.whatsapp_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();