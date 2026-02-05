-- Create groups table for contact categorization
CREATE TABLE public.groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  group_name TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#3b82f6',
  description TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create bridge table for many-to-many relationship
CREATE TABLE public.contact_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  contact_id UUID NOT NULL REFERENCES public.contacts(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(contact_id, group_id)
);

-- Enable RLS on groups
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;

-- RLS policies for groups
CREATE POLICY "Admins can view groups" ON public.groups FOR SELECT USING (is_admin());
CREATE POLICY "Admins can insert groups" ON public.groups FOR INSERT WITH CHECK (is_admin());
CREATE POLICY "Admins can update groups" ON public.groups FOR UPDATE USING (is_admin());
CREATE POLICY "Admins can delete groups" ON public.groups FOR DELETE USING (is_admin());

-- Enable RLS on contact_groups
ALTER TABLE public.contact_groups ENABLE ROW LEVEL SECURITY;

-- RLS policies for contact_groups
CREATE POLICY "Admins can view contact_groups" ON public.contact_groups FOR SELECT USING (is_admin());
CREATE POLICY "Admins can insert contact_groups" ON public.contact_groups FOR INSERT WITH CHECK (is_admin());
CREATE POLICY "Admins can update contact_groups" ON public.contact_groups FOR UPDATE USING (is_admin());
CREATE POLICY "Admins can delete contact_groups" ON public.contact_groups FOR DELETE USING (is_admin());

-- Add indexes for performance
CREATE INDEX idx_contact_groups_contact ON public.contact_groups(contact_id);
CREATE INDEX idx_contact_groups_group ON public.contact_groups(group_id);

-- Trigger for updated_at on groups
CREATE TRIGGER update_groups_updated_at
BEFORE UPDATE ON public.groups
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default groups based on existing data
INSERT INTO public.groups (group_name, color) VALUES
  ('General', '#6b7280'),
  ('Youth', '#f59e0b'),
  ('Prayer', '#8b5cf6'),
  ('Sunday', '#3b82f6'),
  ('Women', '#ec4899'),
  ('Men', '#10b981'),
  ('Choir', '#f97316'),
  ('Elders', '#14b8a6')
ON CONFLICT (group_name) DO NOTHING;

-- Migrate existing contacts to the new system
INSERT INTO public.contact_groups (contact_id, group_id)
SELECT c.id, g.id
FROM public.contacts c
JOIN public.groups g ON c.group_name = g.group_name
ON CONFLICT (contact_id, group_id) DO NOTHING;