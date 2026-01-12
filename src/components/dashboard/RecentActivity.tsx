import { MessageSquare, UserPlus, Clock, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Activity {
  id: string;
  type: "message" | "contact" | "schedule" | "delivered";
  title: string;
  description: string;
  time: string;
}

const activities: Activity[] = [
  {
    id: "1",
    type: "message",
    title: "Bulk message sent",
    description: "Sunday Service reminder sent to 1,247 contacts",
    time: "2 min ago",
  },
  {
    id: "2",
    type: "contact",
    title: "New contacts imported",
    description: "56 new contacts added via CSV upload",
    time: "15 min ago",
  },
  {
    id: "3",
    type: "delivered",
    title: "Messages delivered",
    description: "98.5% delivery rate for morning devotion",
    time: "1 hour ago",
  },
  {
    id: "4",
    type: "schedule",
    title: "Message scheduled",
    description: "Prayer meeting reminder set for tomorrow 6 AM",
    time: "2 hours ago",
  },
  {
    id: "5",
    type: "contact",
    title: "Contact opted out",
    description: "John Doe unsubscribed from messages",
    time: "3 hours ago",
  },
];

const iconMap = {
  message: MessageSquare,
  contact: UserPlus,
  schedule: Clock,
  delivered: CheckCircle,
};

const colorMap = {
  message: "bg-primary/10 text-primary",
  contact: "bg-accent/10 text-accent",
  schedule: "bg-warning/10 text-warning",
  delivered: "bg-success/10 text-success",
};

export function RecentActivity() {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">Recent Activity</h3>
      <div className="space-y-4">
        {activities.map((activity) => {
          const Icon = iconMap[activity.type];
          return (
            <div key={activity.id} className="flex items-start gap-4">
              <div
                className={cn(
                  "rounded-lg p-2 shrink-0",
                  colorMap[activity.type]
                )}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{activity.title}</p>
                <p className="text-sm text-muted-foreground truncate">
                  {activity.description}
                </p>
              </div>
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {activity.time}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
