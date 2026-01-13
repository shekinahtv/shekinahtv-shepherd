import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

export interface Message {
  id: string;
  content: string;
  message_type: string;
  media_url: string | null;
  target_group: string | null;
  target_all: boolean | null;
  status: string;
  total_recipients: number | null;
  sent_count: number | null;
  failed_count: number | null;
  created_by: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface MessageLog {
  id: string;
  message_id: string | null;
  contact_id: string | null;
  phone: string;
  status: string;
  error: string | null;
  sent_at: string | null;
}

export function useMessages() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const messagesQuery = useQuery({
    queryKey: ["messages"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as Message[];
    },
  });

  const messageLogsQuery = useQuery({
    queryKey: ["message_logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("message_logs")
        .select("*")
        .order("sent_at", { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data as MessageLog[];
    },
  });

  const createMessage = useMutation({
    mutationFn: async (message: {
      content: string;
      message_type: string;
      media_url?: string;
      target_group?: string;
      target_all?: boolean;
      total_recipients?: number;
    }) => {
      const { data, error } = await supabase
        .from("messages")
        .insert([{
          ...message,
          status: "pending",
          created_by: user?.id,
        }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["messages"] });
      toast({ title: "Message created successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMessageStatus = useMutation({
    mutationFn: async ({ id, status, sent_count, failed_count }: {
      id: string;
      status: string;
      sent_count?: number;
      failed_count?: number;
    }) => {
      const updates: Record<string, unknown> = { status };
      if (sent_count !== undefined) updates.sent_count = sent_count;
      if (failed_count !== undefined) updates.failed_count = failed_count;
      if (status === "completed") updates.completed_at = new Date().toISOString();

      const { data, error } = await supabase
        .from("messages")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["messages"] });
    },
  });

  const addMessageLog = useMutation({
    mutationFn: async (log: {
      message_id: string;
      contact_id?: string;
      phone: string;
      status: string;
      error?: string;
    }) => {
      const { data, error } = await supabase
        .from("message_logs")
        .insert([log])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["message_logs"] });
    },
  });

  return {
    messages: messagesQuery.data ?? [],
    messageLogs: messageLogsQuery.data ?? [],
    isLoading: messagesQuery.isLoading,
    createMessage,
    updateMessageStatus,
    addMessageLog,
  };
}
