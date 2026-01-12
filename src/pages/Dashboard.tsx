import { Users, MessageSquare, CheckCircle, Clock } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { QuickActions } from "@/components/dashboard/QuickActions";

export default function Dashboard() {
  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Contacts"
          value="3,847"
          subtitle="Active subscribers"
          icon={Users}
          trend={{ value: 12, isPositive: true }}
        />
        <StatCard
          title="Messages Sent"
          value="12,459"
          subtitle="This month"
          icon={MessageSquare}
          trend={{ value: 8, isPositive: true }}
          variant="primary"
        />
        <StatCard
          title="Delivery Rate"
          value="98.5%"
          subtitle="Last 7 days"
          icon={CheckCircle}
          trend={{ value: 2, isPositive: true }}
        />
        <StatCard
          title="Scheduled"
          value="24"
          subtitle="Pending messages"
          icon={Clock}
          variant="accent"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity - Takes 2 columns */}
        <div className="lg:col-span-2">
          <RecentActivity />
        </div>

        {/* Quick Actions */}
        <div>
          <QuickActions />
        </div>
      </div>

      {/* Message Queue Preview */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground">Upcoming Scheduled Messages</h3>
          <a href="/schedule" className="text-sm text-accent hover:underline">
            View all
          </a>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Message
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Recipients
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Scheduled
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border/50">
                <td className="py-3 px-4">
                  <p className="text-sm font-medium text-foreground">Sunday Service Reminder</p>
                  <p className="text-xs text-muted-foreground">🙏 Join us for worship...</p>
                </td>
                <td className="py-3 px-4 text-sm text-foreground">1,247</td>
                <td className="py-3 px-4 text-sm text-muted-foreground">Tomorrow, 6:00 AM</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-warning/10 text-warning">
                    Scheduled
                  </span>
                </td>
              </tr>
              <tr className="border-b border-border/50">
                <td className="py-3 px-4">
                  <p className="text-sm font-medium text-foreground">Prayer Meeting Invite</p>
                  <p className="text-xs text-muted-foreground">📖 Weekly Bible study...</p>
                </td>
                <td className="py-3 px-4 text-sm text-foreground">892</td>
                <td className="py-3 px-4 text-sm text-muted-foreground">Jan 15, 5:00 PM</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-success/10 text-success">
                    Ready
                  </span>
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4">
                  <p className="text-sm font-medium text-foreground">Monthly Devotion</p>
                  <p className="text-xs text-muted-foreground">✨ This month's theme...</p>
                </td>
                <td className="py-3 px-4 text-sm text-foreground">3,124</td>
                <td className="py-3 px-4 text-sm text-muted-foreground">Jan 20, 8:00 AM</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                    Draft
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
