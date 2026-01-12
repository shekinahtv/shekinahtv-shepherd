import { useState } from "react";
import {
  Send,
  Image,
  Mic,
  Link2,
  Users,
  Clock,
  Smile,
  Paperclip,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type MessageType = "text" | "image" | "voice" | "link";

const recipientGroups = [
  { id: "all", name: "All Contacts", count: 3847 },
  { id: "sunday", name: "Sunday Service", count: 1247 },
  { id: "prayer", name: "Prayer Group", count: 456 },
  { id: "youth", name: "Youth Ministry", count: 892 },
  { id: "women", name: "Women's Fellowship", count: 312 },
];

const messageTemplates = [
  {
    id: "1",
    name: "Sunday Reminder",
    content:
      "🙏 Dear beloved, join us this Sunday for worship service at 9 AM. Feel the presence of God with SHEKINAH TV!",
  },
  {
    id: "2",
    name: "Prayer Meeting",
    content:
      "📖 Weekly Bible study and prayer meeting tomorrow at 6 PM. Don't miss this time of fellowship!",
  },
  {
    id: "3",
    name: "Special Event",
    content:
      "✨ You're invited to our special program! Details: [EVENT_NAME] on [DATE] at [TIME]. Be blessed!",
  },
];

export default function Messages() {
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<MessageType>("text");
  const [selectedGroups, setSelectedGroups] = useState<string[]>(["all"]);
  const [mediaUrl, setMediaUrl] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);

  const toggleGroup = (id: string) => {
    if (id === "all") {
      setSelectedGroups(["all"]);
    } else {
      setSelectedGroups((prev) => {
        const filtered = prev.filter((g) => g !== "all");
        if (filtered.includes(id)) {
          return filtered.filter((g) => g !== id);
        }
        return [...filtered, id];
      });
    }
  };

  const selectTemplate = (content: string) => {
    setMessage(content);
    setShowTemplates(false);
  };

  const totalRecipients = selectedGroups.includes("all")
    ? recipientGroups[0].count
    : recipientGroups
        .filter((g) => selectedGroups.includes(g.id))
        .reduce((sum, g) => sum + g.count, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Message Composer */}
      <div className="lg:col-span-2 space-y-6">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Compose Message
          </h3>

          {/* Message Type Tabs */}
          <div className="flex gap-2 mb-4">
            {[
              { type: "text", icon: Send, label: "Text" },
              { type: "image", icon: Image, label: "Image" },
              { type: "voice", icon: Mic, label: "Voice" },
              { type: "link", icon: Link2, label: "Link" },
            ].map((item) => (
              <button
                key={item.type}
                onClick={() => setMessageType(item.type as MessageType)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                  messageType === item.type
                    ? "gradient-flame text-white shadow-glow"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
          </div>

          {/* Media Input */}
          {(messageType === "image" || messageType === "voice" || messageType === "link") && (
            <div className="mb-4">
              <label className="text-sm font-medium text-foreground mb-2 block">
                {messageType === "image" && "Image URL or Upload"}
                {messageType === "voice" && "Voice Note URL or Record"}
                {messageType === "link" && "Link URL"}
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder={
                    messageType === "image"
                      ? "https://example.com/image.jpg"
                      : messageType === "voice"
                      ? "Upload voice note..."
                      : "https://youtube.com/watch?v=..."
                  }
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                />
                {messageType !== "link" && (
                  <Button variant="outline" size="icon">
                    <Paperclip className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Message Text */}
          <div className="relative mb-4">
            <Textarea
              placeholder="Type your message here... Use emojis to make it engaging! 🙏✨"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[150px] resize-none pr-12"
            />
            <div className="absolute bottom-3 right-3 flex gap-1">
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                title="Templates"
              >
                <Paperclip className="h-4 w-4" />
              </button>
              <button
                className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                title="Add emoji"
              >
                <Smile className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Templates Dropdown */}
          {showTemplates && (
            <div className="mb-4 p-4 rounded-lg border border-border bg-muted/50">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-medium text-foreground">
                  Message Templates
                </h4>
                <button
                  onClick={() => setShowTemplates(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2">
                {messageTemplates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => selectTemplate(template.content)}
                    className="w-full text-left p-3 rounded-lg border border-border bg-card hover:border-primary/50 transition-colors"
                  >
                    <p className="text-sm font-medium text-foreground">
                      {template.name}
                    </p>
                    <p className="text-xs text-muted-foreground truncate mt-1">
                      {template.content}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Character Count */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-muted-foreground">
              {message.length} characters
            </span>
            <span className="text-sm text-muted-foreground">
              Max recommended: 1000 characters
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              disabled={!message.trim()}
            >
              <Clock className="h-4 w-4 mr-2" />
              Schedule
            </Button>
            <Button
              className="flex-1 gradient-flame text-white border-0"
              disabled={!message.trim() || selectedGroups.length === 0}
            >
              <Send className="h-4 w-4 mr-2" />
              Send to {totalRecipients.toLocaleString()} recipients
            </Button>
          </div>
        </div>

        {/* Preview */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Message Preview
          </h3>
          <div className="max-w-sm mx-auto">
            <div className="bg-muted rounded-2xl rounded-tl-none p-4">
              {mediaUrl && (messageType === "image" || messageType === "link") && (
                <div className="mb-2 rounded-lg bg-secondary h-32 flex items-center justify-center text-muted-foreground text-sm">
                  {messageType === "image" ? "📷 Image Preview" : "🔗 Link Preview"}
                </div>
              )}
              {messageType === "voice" && mediaUrl && (
                <div className="mb-2 p-3 rounded-lg bg-secondary flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full gradient-flame flex items-center justify-center">
                    <Mic className="h-4 w-4 text-white" />
                  </div>
                  <div className="flex-1 h-1 bg-border rounded-full overflow-hidden">
                    <div className="h-full w-1/3 gradient-flame rounded-full" />
                  </div>
                  <span className="text-xs text-muted-foreground">0:32</span>
                </div>
              )}
              <p className="text-sm text-foreground whitespace-pre-wrap">
                {message || "Your message will appear here..."}
              </p>
              <p className="text-xs text-muted-foreground mt-2 text-right">
                Just now
              </p>
            </div>
            <p className="text-xs text-center text-muted-foreground mt-3">
              Reply STOP to unsubscribe
            </p>
          </div>
        </div>
      </div>

      {/* Recipients Sidebar */}
      <div className="space-y-6">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            <Users className="h-5 w-5 inline mr-2" />
            Recipients
          </h3>
          <div className="space-y-2">
            {recipientGroups.map((group) => (
              <button
                key={group.id}
                onClick={() => toggleGroup(group.id)}
                className={cn(
                  "w-full flex items-center justify-between p-3 rounded-lg text-left transition-all",
                  selectedGroups.includes(group.id)
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted hover:bg-muted/80 text-foreground"
                )}
              >
                <span className="text-sm font-medium">{group.name}</span>
                <Badge
                  variant={selectedGroups.includes(group.id) ? "secondary" : "outline"}
                >
                  {group.count.toLocaleString()}
                </Badge>
              </button>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Total selected:{" "}
              <span className="font-semibold text-foreground">
                {totalRecipients.toLocaleString()}
              </span>
            </p>
          </div>
        </div>

        {/* Sending Options */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Sending Options
          </h3>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Delay between messages
              </label>
              <select className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm">
                <option>No delay</option>
                <option>1 second</option>
                <option>2 seconds</option>
                <option>5 seconds</option>
                <option>10 seconds</option>
              </select>
              <p className="text-xs text-muted-foreground mt-1">
                Helps prevent rate limiting
              </p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="include-unsubscribe"
                defaultChecked
                className="rounded border-border"
              />
              <label
                htmlFor="include-unsubscribe"
                className="text-sm text-foreground"
              >
                Include unsubscribe instruction
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
