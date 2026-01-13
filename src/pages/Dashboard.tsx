import { Users, MessageSquare, UserCheck, UserX } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { useDashboardStats } from "@/hooks/useDashboardStats";
import { useMessages } from "@/hooks/useMessages";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { stats, isLoading } = useDashboardStats();
  const { messageLogs } = useMessages();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  // Transform message logs to activity items
  const recentActivity = messageLogs.slice(0, 5).map((log) => ({
    id: log.id,
    type: log.status === "sent" ? "success" : log.status === "failed" ? "error" : "info",
    message: `Message ${log.status} to ${log.phone}`,
    time: new Date(log.sent_at || "").toLocaleTimeString(),
  }));

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Contacts"
          value={stats?.totalContacts ?? 0}
          subtitle={`${stats?.activeContacts ?? 0} active`}
          icon={Users}
          trend={{ value: stats?.activeContacts ?? 0, isPositive: true }}
        />
        <StatCard
          title="Active Contacts"
          value={stats?.activeContacts ?? 0}
          subtitle="Ready to receive"
          icon={UserCheck}
          variant="primary"
        />
        <StatCard
          title="Stopped Contacts"
          value={stats?.stoppedContacts ?? 0}
          subtitle="Opted out"
          icon={UserX}
        />
        <StatCard
          title="Messages Today"
          value={stats?.messagesToday ?? 0}
          subtitle={`${stats?.totalMessages ?? 0} total sent`}
          icon={MessageSquare}
          variant="accent"
        />
      </div>

      {/* Quick Actions + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentActivity />
        </div>
        <QuickActions />
      </div>

      {/* Groups Overview */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-lg font-semibold mb-4">Contact Groups</h3>
        <div className="flex flex-wrap gap-2">
          {(stats?.groups ?? []).length > 0 ? (
            stats?.groups.map((group) => (
              <span
                key={group}
                className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium"
              >
                {group}
              </span>
            ))
          ) : (
            <p className="text-muted-foreground">No groups yet. Add contacts to create groups.</p>
          )}
        </div>
      </div>
    </div>
  );
}
