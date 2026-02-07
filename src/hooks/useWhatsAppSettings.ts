import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface WhatsAppSetting {
  id: string;
  setting_key: string;
  setting_value: string;
  created_at: string;
  updated_at: string;
}

export function useWhatsAppSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const settingsQuery = useQuery({
    queryKey: ["whatsapp_settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("whatsapp_settings")
        .select("*");

      if (error) throw error;
      return data as WhatsAppSetting[];
    },
  });

  // Convert array to object for easy access
  const settings = (settingsQuery.data ?? []).reduce(
    (acc, setting) => {
      acc[setting.setting_key] = setting.setting_value;
      return acc;
    },
    {} as Record<string, string>
  );

  const updateSetting = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      // Try to update first, insert if not exists
      const { data: existing } = await supabase
        .from("whatsapp_settings")
        .select("id")
        .eq("setting_key", key)
        .single();

      if (existing) {
        const { error } = await supabase
          .from("whatsapp_settings")
          .update({ setting_value: value })
          .eq("setting_key", key);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("whatsapp_settings")
          .insert({ setting_key: key, setting_value: value });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["whatsapp_settings"] });
      toast({ title: "Setting saved" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to save setting",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMultipleSettings = useMutation({
    mutationFn: async (updates: Array<{ key: string; value: string }>) => {
      for (const { key, value } of updates) {
        const { data: existing } = await supabase
          .from("whatsapp_settings")
          .select("id")
          .eq("setting_key", key)
          .single();

        if (existing) {
          const { error } = await supabase
            .from("whatsapp_settings")
            .update({ setting_value: value })
            .eq("setting_key", key);
          if (error) throw error;
        } else {
          const { error } = await supabase
            .from("whatsapp_settings")
            .insert({ setting_key: key, setting_value: value });
          if (error) throw error;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["whatsapp_settings"] });
      toast({ title: "Settings saved" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to save settings",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    settings,
    isLoading: settingsQuery.isLoading,
    updateSetting,
    updateMultipleSettings,
    defaultTemplateName: settings.default_template_name || "hello_world",
    defaultTemplateLanguage: settings.default_template_language || "en_US",
    // WhatsApp credentials from DB
    whatsappAccessToken: settings.whatsapp_access_token || "",
    whatsappPhoneNumberId: settings.whatsapp_phone_number_id || "",
    whatsappWabaId: settings.whatsapp_waba_id || "",
    // Additional settings
    whatsappApiVersion: settings.whatsapp_api_version || "v19.0",
    webhookVerifyToken: settings.webhook_verify_token || "",
    // Connection status
    connectionStatus: settings.connection_status || "",
    connectionPhone: settings.connection_phone || "",
    connectionLastChecked: settings.connection_last_checked || "",
  };
}
