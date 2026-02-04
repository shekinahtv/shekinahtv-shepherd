import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface WhatsAppTemplate {
  id: string;
  name: string;
  language: string;
  category: string;
  body_text: string | null;
  created_at: string;
  updated_at: string;
}

export function useWhatsAppTemplates() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const templatesQuery = useQuery({
    queryKey: ["whatsapp_templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("whatsapp_templates")
        .select("*")
        .order("name", { ascending: true });

      if (error) throw error;
      return data as WhatsAppTemplate[];
    },
  });

  const syncTemplates = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("sync-whatsapp-templates");

      if (error) throw error;
      if (!data.success) throw new Error(data.error || "Sync failed");
      
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["whatsapp_templates"] });
      toast({
        title: "Templates Synced",
        description: `Successfully synced ${data.synced} templates from Meta.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Sync Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Group templates by name (different languages for same template)
  const templatesByName = (templatesQuery.data ?? []).reduce(
    (acc, template) => {
      if (!acc[template.name]) {
        acc[template.name] = [];
      }
      acc[template.name].push(template);
      return acc;
    },
    {} as Record<string, WhatsAppTemplate[]>
  );

  // Get unique template names
  const uniqueTemplateNames = Object.keys(templatesByName);

  return {
    templates: templatesQuery.data ?? [],
    templatesByName,
    uniqueTemplateNames,
    isLoading: templatesQuery.isLoading,
    syncTemplates,
    isSyncing: syncTemplates.isPending,
  };
}
