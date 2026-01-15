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

type MessageType = "text" | "image" | "link";

interface SendResult {
  contactId: string;
  phone: string;
  success: boolean;
  error?: string;
}

export default function Messages() {
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<MessageType>("text");
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [mediaUrl, setMediaUrl] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendProgress, setSendProgress] = useState({ sent: 0, failed: 0, total: 0 });
  const [sendResults, setSendResults] = useState<SendResult[]>([]);

  const { contacts } = useContacts();
  const { createMessage } = useMessages();
  const { toast } = useToast();

  // Get unique groups from contacts
  const groups = ["all", ...new Set(contacts.map((c) => c.group_name))];
  
  // Filter active contacts by selected group
  const activeContacts = contacts.filter((c) => c.active);
  const targetContacts = selectedGroup === "all" 
    ? activeContacts 
    : activeContacts.filter((c) => c.group_name === selectedGroup);

  const handleSend = async () => {
    if (!message.trim() || targetContacts.length === 0) return;

    setIsSending(true);
    setSendProgress({ sent: 0, failed: 0, total: targetContacts.length });
    setSendResults([]);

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
          title: "WhatsApp message sent successfully",
          description: `${data.sentCount} messages delivered`,
        });
        setMessage("");
        setMediaUrl("");
      } else {
        toast({
          title: "Messages sent with some failures",
          description: `${data.sentCount} sent, ${data.failedCount} failed`,
          variant: data.sentCount > 0 ? "default" : "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "WhatsApp delivery failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Message Composer */}
      <div className="lg:col-span-2 space-y-6">
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Compose Message</h3>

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
                disabled={isSending}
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
                disabled={isSending}
              />
            </div>
          )}

          {/* Message Text */}
          <div className="mb-4">
            <Textarea
              placeholder="Type your message here... Use emojis to make it engaging! 🙏✨"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="min-h-[150px] resize-none"
              disabled={isSending}
            />
          </div>

          {/* Character Count */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-muted-foreground">{message.length} characters</span>
            <span className="text-sm text-muted-foreground">Max recommended: 1000 characters</span>
          </div>

          {/* Safety Notice */}
          <div className="flex items-center gap-2 p-3 rounded-lg bg-warning/10 text-warning mb-4">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-sm">"Reply STOP to unsubscribe" will be added automatically</span>
          </div>

          {/* Send Progress & Results */}
          {(isSending || sendResults.length > 0) && (
            <div className="mb-4 p-4 rounded-lg border border-border bg-muted/50 max-h-48 overflow-y-auto">
              {isSending && (
                <div className="flex items-center gap-2 mb-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm font-medium">Sending messages...</span>
                </div>
              )}
              <div className="flex gap-4 text-sm mb-3">
                <span className="text-green-600">✓ {sendProgress.sent} sent</span>
                <span className="text-destructive">✗ {sendProgress.failed} failed</span>
                <span className="text-muted-foreground">of {sendProgress.total} total</span>
              </div>
              {sendResults.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Delivery Status:</p>
                  {sendResults.map((result) => (
                    <div
                      key={result.contactId}
                      className={cn(
                        "flex items-center gap-2 text-xs p-1.5 rounded",
                        result.success ? "bg-green-500/10" : "bg-destructive/10"
                      )}
                    >
                      {result.success ? (
                        <CheckCircle2 className="h-3 w-3 text-green-600" />
                      ) : (
                        <XCircle className="h-3 w-3 text-destructive" />
                      )}
                      <span className="font-mono">{result.phone}</span>
                      {result.error && (
                        <span className="text-destructive truncate">- {result.error}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Action Button */}
          <Button
            className="w-full gradient-flame text-white border-0"
            disabled={!message.trim() || targetContacts.length === 0 || isSending}
            onClick={handleSend}
          >
            {isSending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Send to {targetContacts.length.toLocaleString()} recipients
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
                {message || "Your message will appear here..."}
              </p>
              <p className="text-xs text-muted-foreground mt-2">Reply STOP to unsubscribe</p>
              <p className="text-xs text-muted-foreground mt-2 text-right">Just now</p>
            </div>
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
            {groups.map((group) => {
              const count = group === "all" 
                ? activeContacts.length 
                : activeContacts.filter((c) => c.group_name === group).length;
              
              return (
                <button
                  key={group}
                  onClick={() => setSelectedGroup(group)}
                  disabled={isSending}
                  className={cn(
                    "w-full flex items-center justify-between p-3 rounded-lg text-left transition-all",
                    selectedGroup === group
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted hover:bg-muted/80 text-foreground"
                  )}
                >
                  <span className="text-sm font-medium capitalize">
                    {group === "all" ? "All Active Contacts" : group}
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
              Total selected:{" "}
              <span className="font-semibold text-foreground">
                {targetContacts.length.toLocaleString()}
              </span>
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Only active contacts will receive messages
            </p>
          </div>
        </div>

        {/* Info Card */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Integration Status</h3>
          <div className="space-y-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500" />
              <span>Meta WhatsApp Cloud API connected</span>
            </div>
            <p className="text-xs">
              Messages are sent via Meta's official WhatsApp Business API.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
