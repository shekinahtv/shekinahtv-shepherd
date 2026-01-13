import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useDashboardStats() {
  const statsQuery = useQuery({
    queryKey: ["dashboard_stats"],
    queryFn: async () => {
      // Get total contacts
      const { count: totalContacts, error: contactsError } = await supabase
        .from("contacts")
        .select("*", { count: "exact", head: true });
      
      if (contactsError) throw contactsError;

      // Get active contacts
      const { count: activeContacts, error: activeError } = await supabase
        .from("contacts")
        .select("*", { count: "exact", head: true })
        .eq("active", true);
      
      if (activeError) throw activeError;

      // Get today's messages
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const { count: messagesToday, error: todayError } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .gte("created_at", today.toISOString());
      
      if (todayError) throw todayError;

      // Get total messages
      const { count: totalMessages, error: totalMsgError } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true });
      
      if (totalMsgError) throw totalMsgError;

      // Get groups
      const { data: groups, error: groupsError } = await supabase
        .from("contacts")
        .select("group_name")
        .order("group_name");
      
      if (groupsError) throw groupsError;

      const uniqueGroups = [...new Set(groups?.map(g => g.group_name) ?? [])];

      return {
        totalContacts: totalContacts ?? 0,
        activeContacts: activeContacts ?? 0,
        stoppedContacts: (totalContacts ?? 0) - (activeContacts ?? 0),
        messagesToday: messagesToday ?? 0,
        totalMessages: totalMessages ?? 0,
        groups: uniqueGroups,
      };
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  return {
    stats: statsQuery.data,
    isLoading: statsQuery.isLoading,
    error: statsQuery.error,
  };
}
