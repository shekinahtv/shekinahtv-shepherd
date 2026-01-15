import {
  Users,
  MessageSquare,
  UserCheck,
  UserX,
  Clock,
  Send,
  Calendar,
  Heart,
} from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { useDashboardStats } from "@/hooks/useDashboardStats";
import { useMessages } from "@/hooks/useMessages";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDistanceToNow } from "date-fns";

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
    message: `Message ${log.status === "sent" ? "delivered to" : log.status === "failed" ? "pending for" : "queued for"} ${log.phone}`,
    time: new Date(log.sent_at || "").toLocaleTimeString(),
  }));

  const lastActivityText = stats?.lastActivity
    ? formatDistanceToNow(new Date(stats.lastActivity), { addSuffix: true })
    : "No activity yet";

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-xl border border-border bg-gradient-to-r from-primary/10 via-card to-accent/10 p-6">
        <div className="flex items-center gap-3 mb-2">
          <Heart className="h-6 w-6 text-primary" />
          <h2 className="text-xl font-semibold text-foreground">
            Welcome to Your Shepherding Dashboard
          </h2>
        </div>
        <p className="text-muted-foreground">
          Reach your flock with love. Your ministry communication center for SHEKINAHTV.
        </p>
        {stats?.lastActivity && (
          <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Last WhatsApp activity: {lastActivityText}
          </p>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Members"
          value={stats?.activeContacts ?? 0}
          subtitle="Ready to receive"
          icon={UserCheck}
          variant="primary"
        />
        <StatCard
          title="Total Flock"
          value={stats?.totalContacts ?? 0}
          subtitle={`${stats?.stoppedContacts ?? 0} opted out`}
          icon={Users}
        />
        <StatCard
          title="Messages Today"
          value={stats?.deliveryToday?.sent ?? 0}
          subtitle={`${stats?.messagesToday ?? 0} broadcasts`}
          icon={Send}
          variant="accent"
        />
        <StatCard
          title="Scheduled"
          value={stats?.scheduledMessages ?? 0}
          subtitle="Upcoming messages"
          icon={Calendar}
        />
      </div>

      {/* Delivery Stats for Today */}
      {(stats?.deliveryToday?.sent ?? 0) > 0 || (stats?.deliveryToday?.failed ?? 0) > 0 ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Today's Ministry Outreach
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-green-500/10 border border-green-500/20">
              <p className="text-2xl font-bold text-green-600">
                {stats?.deliveryToday?.sent ?? 0}
              </p>
              <p className="text-sm text-muted-foreground">Souls Reached</p>
            </div>
            <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
              <p className="text-2xl font-bold text-destructive">
                {stats?.deliveryToday?.failed ?? 0}
              </p>
              <p className="text-sm text-muted-foreground">Need Attention</p>
            </div>
            <div className="p-4 rounded-lg bg-muted border border-border">
              <p className="text-2xl font-bold text-foreground">
                {stats?.messagesToday ?? 0}
              </p>
              <p className="text-sm text-muted-foreground">Broadcasts Sent</p>
            </div>
            <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
              <p className="text-2xl font-bold text-primary">
                {stats?.scheduledMessages ?? 0}
              </p>
              <p className="text-sm text-muted-foreground">Scheduled</p>
            </div>
          </div>
        </div>
      ) : null}

      {/* Quick Actions + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentActivity />
        </div>
        <QuickActions />
      </div>

      {/* Groups Overview */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h3 className="text-lg font-semibold mb-4">Ministry Groups</h3>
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
            <p className="text-muted-foreground">
              No groups yet. Organize your flock by adding contacts with group names.
            </p>
          )}
        </div>
      </div>

      {/* Scripture Footer */}
      <div className="text-center py-4">
        <p className="text-sm text-muted-foreground italic">
          "The Lord is my shepherd; I shall not want." — Psalm 23:1
        </p>
      </div>
    </div>
  );
}
