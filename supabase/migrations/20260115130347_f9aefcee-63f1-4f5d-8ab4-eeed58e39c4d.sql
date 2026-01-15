-- Create message_templates table for reusable ministry messages
CREATE TABLE public.message_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'both' CHECK (language IN ('en', 'ta', 'both')),
  category TEXT NOT NULL DEFAULT 'general',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.message_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies for message_templates
CREATE POLICY "Admins can view templates" 
ON public.message_templates 
FOR SELECT 
USING (is_admin());

CREATE POLICY "Admins can insert templates" 
ON public.message_templates 
FOR INSERT 
WITH CHECK (is_admin());

CREATE POLICY "Admins can update templates" 
ON public.message_templates 
FOR UPDATE 
USING (is_admin());

CREATE POLICY "Admins can delete templates" 
ON public.message_templates 
FOR DELETE 
USING (is_admin());

-- Add scheduled_for column to messages table for scheduling
ALTER TABLE public.messages 
ADD COLUMN scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Add index for scheduled messages lookup
CREATE INDEX idx_messages_scheduled ON public.messages (scheduled_for) 
WHERE scheduled_for IS NOT NULL AND status = 'scheduled';

-- Trigger for updating updated_at on templates
CREATE TRIGGER update_message_templates_updated_at
BEFORE UPDATE ON public.message_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();