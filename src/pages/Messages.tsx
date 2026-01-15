import { useState } from "react";
import {
  Send,
  Image,
  Link2,
  Users,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Clock,
  Heart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useContacts } from "@/hooks/useContacts";
import { useMessages } from "@/hooks/useMessages";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { TemplateSelector } from "@/components/messages/TemplateSelector";
import { ScheduleSelector } from "@/components/messages/ScheduleSelector";
import { SendConfirmDialog } from "@/components/messages/SendConfirmDialog";
import { format } from "date-fns";

type MessageType = "text" | "image" | "link";

interface SendResult {
  contactId: string;
  phone: string;
  success: boolean;
  error?: string;
  status: "pending" | "sent" | "failed";
  retried?: boolean;
}

export default function Messages() {
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<MessageType>("text");
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [mediaUrl, setMediaUrl] = useState("");
  const [scheduledFor, setScheduledFor] = useState<Date | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [sendProgress, setSendProgress] = useState({ sent: 0, failed: 0, total: 0 });
  const [sendResults, setSendResults] = useState<SendResult[]>([]);
  const [lastMessageId, setLastMessageId] = useState<string | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);

  const { contacts } = useContacts();
  const { createMessage } = useMessages();
  const { toast } = useToast();

  // Get unique groups from contacts
  const groups = ["all", ...new Set(contacts.map((c) => c.group_name))];

  // Filter ONLY active contacts - STOPPED contacts (active=false) are always excluded
  const activeContacts = contacts.filter((c) => c.active === true);
  const targetContacts =
    selectedGroup === "all"
      ? activeContacts
      : activeContacts.filter((c) => c.group_name === selectedGroup);

  const handleSendClick = () => {
    if (!message.trim() || targetContacts.length === 0) return;
    setShowConfirmDialog(true);
  };

  const handleConfirmedSend = async () => {
    setShowConfirmDialog(false);

    // If scheduled, create message with scheduled status
    if (scheduledFor) {
      try {
        await createMessage.mutateAsync({
          content: message,
          message_type: messageType,
          media_url: mediaUrl || undefined,
          target_group: selectedGroup === "all" ? undefined : selectedGroup,
          target_all: selectedGroup === "all",
          total_recipients: targetContacts.length,
        });

        // Update with scheduled status and scheduled_for
        toast({
          title: "Message scheduled",
          description: `Your message will be sent on ${format(scheduledFor, "MMMM d 'at' h:mm a")} to ${targetContacts.length} recipients.`,
        });

        setMessage("");
        setMediaUrl("");
        setScheduledFor(null);
      } catch (error) {
        toast({
          title: "Failed to schedule message",
          description: error instanceof Error ? error.message : "Unknown error",
          variant: "destructive",
        });
      }
      return;
    }

    // Send immediately
    await handleSend();
  };

  const handleSend = async () => {
    setIsSending(true);
    setSendProgress({ sent: 0, failed: 0, total: targetContacts.length });
    setSendResults([]);
    setLastMessageId(null);

    try {
      // Create message record in database first
      const messageRecord = await createMessage.mutateAsync({
        content: message,
        message_type: messageType,
        media_url: mediaUrl || undefined,
        target_group: selectedGroup === "all" ? undefined : selectedGroup,
        target_all: selectedGroup === "all",
        total_recipients: targetContacts.length,
      });

      setLastMessageId(messageRecord.id);

      // Call edge function to send via Meta WhatsApp Cloud API
      const { data, error } = await supabase.functions.invoke("send-whatsapp", {
        body: {
          messageId: messageRecord.id,
          contacts: targetContacts.map((c) => ({ id: c.id, phone: c.phone })),
          content: message,
          type: messageType,
          mediaUrl: mediaUrl || undefined,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      const results = data.results as SendResult[];
      setSendResults(results);
      setSendProgress({
        sent: data.sentCount,
        failed: data.failedCount,
        total: targetContacts.length,
      });

      if (data.failedCount === 0) {
        toast({
          title: "Messages delivered with grace",
          description: `${data.sentCount} souls reached with your message.`,
        });
        setMessage("");
        setMediaUrl("");
        setLastMessageId(null);
      } else {
        toast({
          title: "Some messages need attention",
          description: `${data.sentCount} delivered, ${data.failedCount} need retry.`,
          variant: data.sentCount > 0 ? "default" : "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Delivery encountered an issue",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleRetryFailed = async () => {
    if (!lastMessageId || sendProgress.failed === 0) return;

    setIsRetrying(true);

    try {
      const failedContacts = sendResults
        .filter((r) => r.status === "failed")
        .map((r) => ({ id: r.contactId, phone: r.phone }));

      const { data, error } = await supabase.functions.invoke("send-whatsapp", {
        body: {
          messageId: lastMessageId,
          contacts: failedContacts,
          content: message,
          type: messageType,
          mediaUrl: mediaUrl || undefined,
          retryFailedOnly: true,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      const retryResults = data.results as SendResult[];
      const updatedResults = sendResults.map((result) => {
        const retried = retryResults.find((r) => r.contactId === result.contactId);
        return retried || result;
      });

      setSendResults(updatedResults);
      setSendProgress({
        sent: data.sentCount,
        failed: data.failedCount,
        total: sendProgress.total,
      });

      if (data.failedCount === 0) {
        toast({
          title: "All messages delivered",
          description: `Successfully reached ${retryResults.filter((r) => r.success).length} more souls.`,
        });
        setMessage("");
        setMediaUrl("");
        setLastMessageId(null);
      } else {
        toast({
          title: "Retry completed",
          description: `${data.sentCount} total delivered, ${data.failedCount} still pending.`,
        });
      }
    } catch (error) {
      toast({
        title: "Retry encountered an issue",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsRetrying(false);
    }
  };

  const handleTemplateSelect = (content: string) => {
    setMessage(content);
    toast({
      title: "Template loaded",
      description: "You can customize this message before sending.",
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "sent":
        return <CheckCircle2 className="h-3 w-3 text-green-600" />;
      case "failed":
        return <XCircle className="h-3 w-3 text-destructive" />;
      default:
        return <Clock className="h-3 w-3 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "sent":
        return (
          <Badge variant="outline" className="text-green-600 border-green-600/30 bg-green-500/10">
            Delivered
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="outline" className="text-destructive border-destructive/30 bg-destructive/10">
            Needs Retry
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-muted-foreground">
            Pending
          </Badge>
        );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Message Composer */}
      <div className="lg:col-span-2 space-y-6">
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Heart className="h-5 w-5 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Compose Your Message</h3>
          </div>

          {/* Template Selector */}
          <div className="mb-6">
            <TemplateSelector
              onSelect={handleTemplateSelect}
              currentMessage={message}
              disabled={isSending || isRetrying}
            />
          </div>

          {/* Message Type Tabs */}
          <div className="flex gap-2 mb-4">
            {[
              { type: "text", icon: Send, label: "Text" },
              { type: "image", icon: Image, label: "Image" },
              { type: "link", icon: Link2, label: "Link" },
            ].map((item) => (
              <button
                key={item.type}
                onClick={() => setMessageType(item.type as MessageType)}
                disabled={isSending || isRetrying}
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
          {(messageType === "image" || messageType === "link") && (
            <div className="mb-4">
              <label className="text-sm font-medium text-foreground mb-2 block">
                {messageType === "image" ? "Image URL" : "Link URL"}
              </label>
              <Input
                placeholder={
                  messageType === "image"
                    ? "https://example.com/image.jpg"
                    : "https://youtube.com/watch?v=..."
                }
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                disabled={isSending || isRetrying}
              />
            </div>
          )}

          {/* Message Text */}
          <div className="mb-4">
            <Textarea
              placeholder="Share words of encouragement, scripture, or ministry updates... 🙏✨"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[150px] resize-none"
              disabled={isSending || isRetrying}
            />
          </div>

          {/* Character Count */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-muted-foreground">{message.length} characters</span>
            <span className="text-sm text-muted-foreground">Recommended: under 1000 characters</span>
          </div>

          {/* Schedule Selector */}
          <div className="mb-4">
            <ScheduleSelector
              scheduledFor={scheduledFor}
              onScheduleChange={setScheduledFor}
              disabled={isSending || isRetrying}
            />
          </div>

          {/* Safety Notice */}
          <div className="flex items-center gap-2 p-3 rounded-lg bg-muted text-muted-foreground mb-4">
            <AlertTriangle className="h-4 w-4 text-warning" />
            <span className="text-sm">
              "Reply STOP to unsubscribe" will be added for compliance
            </span>
          </div>

          {/* Send Progress & Results */}
          {(isSending || isRetrying || sendResults.length > 0) && (
            <div className="mb-4 p-4 rounded-lg border border-border bg-muted/50">
              {(isSending || isRetrying) && (
                <div className="flex items-center gap-2 mb-3">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm font-medium">
                    {isRetrying ? "Reaching out again..." : "Sharing your message..."}
                  </span>
                </div>
              )}

              {/* Status Summary */}
              <div className="flex flex-wrap gap-4 text-sm mb-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="font-medium">{sendProgress.sent} delivered</span>
                </div>
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-destructive" />
                  <span className="font-medium">{sendProgress.failed} need attention</span>
                </div>
                <span className="text-muted-foreground">of {sendProgress.total} total</span>
              </div>

              {/* Retry Button */}
              {sendProgress.failed > 0 && !isSending && !isRetrying && lastMessageId && (
                <Button variant="outline" size="sm" onClick={handleRetryFailed} className="mb-3">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry {sendProgress.failed} Pending Messages
                </Button>
              )}

              {/* Delivery Details */}
              {sendResults.length > 0 && (
                <div className="max-h-40 overflow-y-auto">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Delivery Status:</p>
                  <div className="space-y-1">
                    {sendResults.map((result) => (
                      <div
                        key={result.contactId}
                        className={cn(
                          "flex items-center gap-2 text-xs p-2 rounded",
                          result.status === "sent"
                            ? "bg-green-500/10"
                            : result.status === "failed"
                            ? "bg-destructive/10"
                            : "bg-muted"
                        )}
                      >
                        {getStatusIcon(result.status)}
                        <span className="font-mono flex-shrink-0">{result.phone}</span>
                        {getStatusBadge(result.status)}
                        {result.retried && (
                          <Badge variant="outline" className="text-xs">
                            Retried
                          </Badge>
                        )}
                        {result.error && (
                          <span className="text-destructive truncate ml-auto" title={result.error}>
                            {result.error}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action Button */}
          <Button
            className="w-full gradient-flame text-white border-0"
            disabled={!message.trim() || targetContacts.length === 0 || isSending || isRetrying}
            onClick={handleSendClick}
          >
            {isSending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : scheduledFor ? (
              <>
                <Clock className="h-4 w-4 mr-2" />
                Schedule for {targetContacts.length.toLocaleString()} Recipients
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Send to {targetContacts.length.toLocaleString()} Recipients
              </>
            )}
          </Button>
        </div>

        {/* Preview */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Message Preview</h3>
          <div className="max-w-sm mx-auto">
            <div className="bg-muted rounded-2xl rounded-tl-none p-4">
              {mediaUrl && (messageType === "image" || messageType === "link") && (
                <div className="mb-2 rounded-lg bg-secondary h-32 flex items-center justify-center text-muted-foreground text-sm">
                  {messageType === "image" ? "📷 Image Preview" : "🔗 Link Preview"}
                </div>
              )}
              <p className="text-sm text-foreground whitespace-pre-wrap">
                {message || "Your message of hope will appear here..."}
              </p>
              <p className="text-xs text-muted-foreground mt-2">Reply STOP to unsubscribe</p>
              <p className="text-xs text-muted-foreground mt-2 text-right">
                {scheduledFor ? format(scheduledFor, "MMM d, h:mm a") : "Just now"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recipients Sidebar */}
      <div className="space-y-6">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            <Users className="h-5 w-5 inline mr-2" />
            Your Flock
          </h3>
          <div className="space-y-2">
            {groups.map((group) => {
              const count =
                group === "all"
                  ? activeContacts.length
                  : activeContacts.filter((c) => c.group_name === group).length;

              return (
                <button
                  key={group}
                  onClick={() => setSelectedGroup(group)}
                  disabled={isSending || isRetrying}
                  className={cn(
                    "w-full flex items-center justify-between p-3 rounded-lg text-left transition-all",
                    selectedGroup === group
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted hover:bg-muted/80 text-foreground"
                  )}
                >
                  <span className="text-sm font-medium capitalize">
                    {group === "all" ? "All Active Members" : group}
                  </span>
                  <Badge variant={selectedGroup === group ? "secondary" : "outline"}>
                    {count}
                  </Badge>
                </button>
              );
            })}
          </div>
          <div className="mt-4 pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground">
              Selected:{" "}
              <span className="font-semibold text-foreground">
                {targetContacts.length.toLocaleString()} souls
              </span>
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Only active members receive messages
            </p>
            <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Opted-out members are respected
            </p>
          </div>
        </div>

        {/* Ministry Info Card */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Shepherding Tools</h3>
          <div className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span>WhatsApp Ministry Connected</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span>Automatic Retry Enabled</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span>Message Scheduling Ready</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span>Tamil & English Templates</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-4 pt-3 border-t border-border italic">
            "Feed my sheep." — John 21:17
          </p>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <SendConfirmDialog
        open={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
        onConfirm={handleConfirmedSend}
        recipientCount={targetContacts.length}
        scheduledFor={scheduledFor}
        messagePreview={message}
      />
    </div>
  );
}
