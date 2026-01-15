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

      // Get today's date range
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Get messages sent today (completed messages)
      const { count: messagesToday, error: todayError } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .gte("created_at", today.toISOString())
        .lt("created_at", tomorrow.toISOString())
        .eq("status", "completed");

      if (todayError) throw todayError;

      // Get total messages
      const { count: totalMessages, error: totalMsgError } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true });

      if (totalMsgError) throw totalMsgError;

      // Get scheduled messages count
      const { count: scheduledMessages, error: scheduledError } = await supabase
        .from("messages")
        .select("*", { count: "exact", head: true })
        .eq("status", "scheduled");

      if (scheduledError) throw scheduledError;

      // Get last WhatsApp activity (most recent completed message or message log)
      const { data: lastMessage, error: lastMsgError } = await supabase
        .from("messages")
        .select("completed_at")
        .eq("status", "completed")
        .order("completed_at", { ascending: false })
        .limit(1)
        .single();

      // Get last message log
      const { data: lastLog, error: lastLogError } = await supabase
        .from("message_logs")
        .select("sent_at")
        .eq("status", "sent")
        .order("sent_at", { ascending: false })
        .limit(1)
        .single();

      // Determine last activity time
      let lastActivity: string | null = null;
      if (lastMessage?.completed_at && lastLog?.sent_at) {
        lastActivity =
          new Date(lastMessage.completed_at) > new Date(lastLog.sent_at)
            ? lastMessage.completed_at
            : lastLog.sent_at;
      } else {
        lastActivity = lastMessage?.completed_at || lastLog?.sent_at || null;
      }

      // Get groups
      const { data: groups, error: groupsError } = await supabase
        .from("contacts")
        .select("group_name")
        .order("group_name");

      if (groupsError) throw groupsError;

      const uniqueGroups = [...new Set(groups?.map((g) => g.group_name) ?? [])];

      // Get delivery stats for today
      const { count: sentToday } = await supabase
        .from("message_logs")
        .select("*", { count: "exact", head: true })
        .gte("sent_at", today.toISOString())
        .lt("sent_at", tomorrow.toISOString())
        .eq("status", "sent");

      const { count: failedToday } = await supabase
        .from("message_logs")
        .select("*", { count: "exact", head: true })
        .gte("sent_at", today.toISOString())
        .lt("sent_at", tomorrow.toISOString())
        .eq("status", "failed");

      return {
        totalContacts: totalContacts ?? 0,
        activeContacts: activeContacts ?? 0,
        stoppedContacts: (totalContacts ?? 0) - (activeContacts ?? 0),
        messagesToday: messagesToday ?? 0,
        totalMessages: totalMessages ?? 0,
        scheduledMessages: scheduledMessages ?? 0,
        lastActivity,
        groups: uniqueGroups,
        deliveryToday: {
          sent: sentToday ?? 0,
          failed: failedToday ?? 0,
        },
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
