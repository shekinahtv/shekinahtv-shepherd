import { useState } from "react";
import { Send, Loader2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Contact } from "@/hooks/useContacts";
import { useQueryClient } from "@tanstack/react-query";

interface QuickChatDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact: Contact | null;
}

export function QuickChatDialog({ open, onOpenChange, contact }: QuickChatDialogProps) {
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const handleSend = async () => {
    if (!contact || !message.trim()) return;

    setIsSending(true);
    try {
      // Create message record
      const { data: messageRecord, error: msgError } = await supabase
        .from("messages")
        .insert([{
          content: message,
          message_type: "text",
          status: "pending",
          target_all: false,
          total_recipients: 1,
          created_by: user?.id,
        }])
        .select()
        .single();

      if (msgError) throw msgError;

      // Send via edge function
      const { data, error } = await supabase.functions.invoke("send-whatsapp", {
        body: {
          messageId: messageRecord.id,
          contacts: [{ id: contact.id, phone: contact.phone }],
          content: message,
          type: "text",
        },
      });

      if (error) {
        let realError = error.message || "Unknown error";
        try {
          const ctx = typeof error.context === 'object' && error.context !== null
            ? (error.context instanceof Response ? await error.context.json() : error.context)
            : null;
          if (ctx?.error) realError = ctx.error;
        } catch { /* use fallback */ }
        throw new Error(realError);
      }

      queryClient.invalidateQueries({ queryKey: ["messages"] });

      if (data.failedCount === 0) {
        toast({
          title: "Message sent",
          description: `Message delivered to ${contact.name}`,
        });
        setMessage("");
        onOpenChange(false);
      } else {
        toast({
          title: "Message failed",
          description: data.results?.[0]?.error || "Unknown error",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Failed to send message",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            Quick Chat
          </DialogTitle>
          <DialogDescription>
            Send a message to {contact?.name || "contact"} ({contact?.phone})
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
            <div className="h-10 w-10 rounded-full gradient-primary flex items-center justify-center text-primary-foreground font-semibold">
              {contact?.name?.charAt(0) || "?"}
            </div>
            <div>
              <p className="font-medium text-foreground">{contact?.name}</p>
              <p className="text-sm text-muted-foreground">{contact?.phone}</p>
            </div>
          </div>

          <Textarea
            placeholder="Type your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="min-h-[120px] resize-none"
            disabled={isSending}
          />
          <p className="text-xs text-muted-foreground">
            {message.length} characters
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSending}>
            Cancel
          </Button>
          <Button
            onClick={handleSend}
            disabled={!message.trim() || isSending}
            className="gradient-flame text-white border-0"
          >
            {isSending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Send
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
