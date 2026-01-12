import { useState } from "react";
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Edit2,
  Trash2,
  Play,
  Pause,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ScheduledMessage {
  id: string;
  title: string;
  message: string;
  recipients: number;
  scheduledFor: string;
  status: "pending" | "paused" | "sent" | "failed";
  type: "text" | "image" | "voice" | "link";
}

const scheduledMessages: ScheduledMessage[] = [
  {
    id: "1",
    title: "Sunday Service Reminder",
    message: "🙏 Join us for worship this Sunday at 9 AM. Feel the presence of God!",
    recipients: 1247,
    scheduledFor: "2026-01-13T06:00:00",
    status: "pending",
    type: "text",
  },
  {
    id: "2",
    title: "Prayer Meeting Invite",
    message: "📖 Weekly Bible study tomorrow at 6 PM. Don't miss this blessing!",
    recipients: 892,
    scheduledFor: "2026-01-15T17:00:00",
    status: "pending",
    type: "text",
  },
  {
    id: "3",
    title: "Monthly Devotion",
    message: "✨ This month's devotional theme: Walking in Faith. Read more...",
    recipients: 3124,
    scheduledFor: "2026-01-20T08:00:00",
    status: "paused",
    type: "link",
  },
  {
    id: "4",
    title: "Youth Conference Announcement",
    message: "🎉 Youth conference 2026 registration now open! Early bird discount...",
    recipients: 456,
    scheduledFor: "2026-01-10T10:00:00",
    status: "sent",
    type: "image",
  },
  {
    id: "5",
    title: "New Year Message",
    message: "Happy New Year! May 2026 bring you abundant blessings...",
    recipients: 3847,
    scheduledFor: "2026-01-01T00:00:00",
    status: "sent",
    type: "voice",
  },
];

const statusConfig = {
  pending: { label: "Scheduled", className: "bg-warning/10 text-warning" },
  paused: { label: "Paused", className: "bg-muted text-muted-foreground" },
  sent: { label: "Sent", className: "bg-success/10 text-success" },
  failed: { label: "Failed", className: "bg-destructive/10 text-destructive" },
};

const typeIcons = {
  text: "📝",
  image: "📷",
  voice: "🎙️",
  link: "🔗",
};

export default function Schedule() {
  const [filter, setFilter] = useState<"all" | "pending" | "paused" | "sent">("all");

  const filteredMessages =
    filter === "all"
      ? scheduledMessages
      : scheduledMessages.filter((m) => m.status === filter);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return {
      date: date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      }),
      time: date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex gap-2">
          {["all", "pending", "paused", "sent"].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status as typeof filter)}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                filter === status
                  ? "gradient-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              )}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
              <span className="ml-2 opacity-70">
                ({status === "all"
                  ? scheduledMessages.length
                  : scheduledMessages.filter((m) => m.status === status).length})
              </span>
            </button>
          ))}
        </div>
        <Button className="gradient-flame text-white border-0">
          <Plus className="h-4 w-4 mr-2" />
          Schedule New
        </Button>
      </div>

      {/* Calendar Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
        {Array.from({ length: 7 }).map((_, i) => {
          const date = new Date();
          date.setDate(date.getDate() + i);
          const dayMessages = scheduledMessages.filter((m) => {
            const msgDate = new Date(m.scheduledFor);
            return msgDate.toDateString() === date.toDateString();
          });

          return (
            <div
              key={i}
              className={cn(
                "p-4 rounded-xl border transition-all",
                i === 0
                  ? "border-accent bg-accent/5"
                  : "border-border bg-card hover:border-primary/30"
              )}
            >
              <p className="text-xs text-muted-foreground">
                {date.toLocaleDateString("en-US", { weekday: "short" })}
              </p>
              <p className="text-2xl font-bold text-foreground">
                {date.getDate()}
              </p>
              {dayMessages.length > 0 ? (
                <div className="mt-2 space-y-1">
                  {dayMessages.slice(0, 2).map((m) => (
                    <div
                      key={m.id}
                      className="text-xs px-2 py-1 rounded gradient-flame text-white truncate"
                    >
                      {m.title}
                    </div>
                  ))}
                  {dayMessages.length > 2 && (
                    <p className="text-xs text-muted-foreground">
                      +{dayMessages.length - 2} more
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground mt-2">No messages</p>
              )}
            </div>
          );
        })}
      </div>

      {/* Scheduled Messages List */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="p-4 border-b border-border">
          <h3 className="text-lg font-semibold text-foreground">
            Scheduled Messages
          </h3>
        </div>
        <div className="divide-y divide-border">
          {filteredMessages.map((message) => {
            const { date, time } = formatDate(message.scheduledFor);
            const status = statusConfig[message.status];

            return (
              <div
                key={message.id}
                className="p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center hover:bg-muted/30 transition-colors"
              >
                {/* Date/Time */}
                <div className="flex items-center gap-3 sm:w-40 shrink-0">
                  <div className="h-12 w-12 rounded-lg gradient-primary flex flex-col items-center justify-center text-primary-foreground">
                    <CalendarIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{date}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {time}
                    </p>
                  </div>
                </div>

                {/* Message Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span>{typeIcons[message.type]}</span>
                    <p className="font-medium text-foreground">{message.title}</p>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {message.message}
                  </p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {message.recipients.toLocaleString()} recipients
                    </span>
                    <Badge className={status.className}>{status.label}</Badge>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  {message.status === "pending" && (
                    <Button variant="ghost" size="icon" title="Pause">
                      <Pause className="h-4 w-4" />
                    </Button>
                  )}
                  {message.status === "paused" && (
                    <Button variant="ghost" size="icon" title="Resume">
                      <Play className="h-4 w-4" />
                    </Button>
                  )}
                  {(message.status === "pending" || message.status === "paused") && (
                    <>
                      <Button variant="ghost" size="icon" title="Edit">
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filteredMessages.length === 0 && (
          <div className="p-12 text-center">
            <CalendarIcon className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No scheduled messages found</p>
          </div>
        )}
      </div>
    </div>
  );
}
