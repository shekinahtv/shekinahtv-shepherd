import {
  BarChart3,
  TrendingUp,
  Users,
  MessageSquare,
  CheckCircle,
  XCircle,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StatItem {
  label: string;
  value: string;
  change: number;
  changeLabel: string;
}

const stats: StatItem[] = [
  { label: "Total Messages Sent", value: "12,459", change: 12, changeLabel: "vs last month" },
  { label: "Delivery Rate", value: "98.5%", change: 2.1, changeLabel: "vs last month" },
  { label: "Read Rate", value: "87.3%", change: -1.5, changeLabel: "vs last month" },
  { label: "Opt-out Rate", value: "0.8%", change: -0.2, changeLabel: "vs last month" },
];

interface LogEntry {
  id: string;
  type: "sent" | "delivered" | "read" | "failed" | "optout";
  message: string;
  recipient: string;
  timestamp: string;
}

const recentLogs: LogEntry[] = [
  {
    id: "1",
    type: "delivered",
    message: "Sunday Service Reminder",
    recipient: "+234 801 *** 5678",
    timestamp: "2 min ago",
  },
  {
    id: "2",
    type: "read",
    message: "Sunday Service Reminder",
    recipient: "+234 802 *** 6789",
    timestamp: "3 min ago",
  },
  {
    id: "3",
    type: "delivered",
    message: "Sunday Service Reminder",
    recipient: "+234 803 *** 7890",
    timestamp: "3 min ago",
  },
  {
    id: "4",
    type: "failed",
    message: "Prayer Meeting Invite",
    recipient: "+233 24 *** 8901",
    timestamp: "5 min ago",
  },
  {
    id: "5",
    type: "optout",
    message: "Weekly Devotion",
    recipient: "+254 712 *** 678",
    timestamp: "10 min ago",
  },
  {
    id: "6",
    type: "delivered",
    message: "Sunday Service Reminder",
    recipient: "+234 805 *** 2345",
    timestamp: "12 min ago",
  },
  {
    id: "7",
    type: "read",
    message: "Prayer Meeting Invite",
    recipient: "+234 806 *** 3456",
    timestamp: "15 min ago",
  },
  {
    id: "8",
    type: "delivered",
    message: "Sunday Service Reminder",
    recipient: "+234 807 *** 4567",
    timestamp: "18 min ago",
  },
];

const logTypeConfig = {
  sent: { icon: MessageSquare, label: "Sent", className: "text-primary bg-primary/10" },
  delivered: { icon: CheckCircle, label: "Delivered", className: "text-success bg-success/10" },
  read: { icon: CheckCircle, label: "Read", className: "text-accent bg-accent/10" },
  failed: { icon: XCircle, label: "Failed", className: "text-destructive bg-destructive/10" },
  optout: { icon: XCircle, label: "Opted Out", className: "text-warning bg-warning/10" },
};

// Simple bar chart data
const weeklyData = [
  { day: "Mon", sent: 1245, delivered: 1220 },
  { day: "Tue", sent: 892, delivered: 875 },
  { day: "Wed", sent: 1456, delivered: 1430 },
  { day: "Thu", sent: 1123, delivered: 1098 },
  { day: "Fri", sent: 2341, delivered: 2290 },
  { day: "Sat", sent: 1876, delivered: 1850 },
  { day: "Sun", sent: 3526, delivered: 3480 },
];

const maxValue = Math.max(...weeklyData.map((d) => d.sent));

export default function Analytics() {
  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border bg-card p-6"
          >
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
            <div className="flex items-center gap-1 mt-2">
              {stat.change >= 0 ? (
                <ArrowUpRight className="h-4 w-4 text-success" />
              ) : (
                <ArrowDownRight className="h-4 w-4 text-destructive" />
              )}
              <span
                className={cn(
                  "text-sm font-medium",
                  stat.change >= 0 ? "text-success" : "text-destructive"
                )}
              >
                {stat.change >= 0 ? "+" : ""}{stat.change}%
              </span>
              <span className="text-xs text-muted-foreground">{stat.changeLabel}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Chart */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-accent" />
              Weekly Message Activity
            </h3>
            <div className="flex items-center gap-4 text-sm">
              <span className="flex items-center gap-2">
                <div className="h-3 w-3 rounded gradient-flame" />
                Sent
              </span>
              <span className="flex items-center gap-2">
                <div className="h-3 w-3 rounded bg-success" />
                Delivered
              </span>
            </div>
          </div>
          <div className="flex items-end gap-4 h-64">
            {weeklyData.map((data) => (
              <div key={data.day} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full flex gap-1 items-end h-48">
                  <div
                    className="flex-1 gradient-flame rounded-t"
                    style={{ height: `${(data.sent / maxValue) * 100}%` }}
                  />
                  <div
                    className="flex-1 bg-success rounded-t"
                    style={{ height: `${(data.delivered / maxValue) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">{data.day}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Top Performing */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2 mb-4">
            <TrendingUp className="h-5 w-5 text-accent" />
            Top Performing Messages
          </h3>
          <div className="space-y-4">
            {[
              { title: "Sunday Service Reminder", rate: 99.2 },
              { title: "Prayer Meeting Invite", rate: 98.8 },
              { title: "Youth Conference", rate: 97.5 },
              { title: "Monthly Devotion", rate: 96.3 },
              { title: "Special Event", rate: 95.1 },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-sm font-bold text-accent w-6">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {item.title}
                  </p>
                  <div className="mt-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full gradient-flame rounded-full"
                      style={{ width: `${item.rate}%` }}
                    />
                  </div>
                </div>
                <span className="text-sm font-medium text-foreground">
                  {item.rate}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Message Logs */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Clock className="h-5 w-5 text-accent" />
            Real-time Message Logs
          </h3>
          <span className="text-xs text-muted-foreground">Auto-refreshing</span>
        </div>
        <div className="divide-y divide-border max-h-96 overflow-y-auto">
          {recentLogs.map((log) => {
            const config = logTypeConfig[log.type];
            const Icon = config.icon;

            return (
              <div
                key={log.id}
                className="p-4 flex items-center gap-4 hover:bg-muted/30 transition-colors"
              >
                <div className={cn("p-2 rounded-lg shrink-0", config.className)}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {log.message}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {log.recipient} • {config.label}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {log.timestamp}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
