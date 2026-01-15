import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Users, Clock, Send } from "lucide-react";
import { format } from "date-fns";

interface SendConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  recipientCount: number;
  scheduledFor: Date | null;
  messagePreview: string;
}

export function SendConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  recipientCount,
  scheduledFor,
  messagePreview,
}: SendConfirmDialogProps) {
  const isScheduled = scheduledFor !== null;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            {isScheduled ? (
              <>
                <Clock className="h-5 w-5 text-primary" />
                Schedule Message
              </>
            ) : (
              <>
                <Send className="h-5 w-5 text-primary" />
                Send Message Now
              </>
            )}
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4">
              <p>
                {isScheduled
                  ? "You are about to schedule a message for your ministry contacts."
                  : "You are about to send a message to your ministry contacts."}
              </p>

              {/* Recipients Info */}
              <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium text-foreground">
                    {recipientCount.toLocaleString()} recipients
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Only active contacts will receive this message
                  </p>
                </div>
              </div>

              {/* Schedule Info */}
              {isScheduled && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-foreground">
                      {format(scheduledFor, "EEEE, MMMM d, yyyy")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      at {format(scheduledFor, "h:mm a")}
                    </p>
                  </div>
                </div>
              )}

              {/* Message Preview */}
              <div className="p-3 rounded-lg bg-muted border border-border">
                <p className="text-xs font-medium text-muted-foreground mb-1">
                  Message Preview:
                </p>
                <p className="text-sm line-clamp-3">{messagePreview}</p>
              </div>

              <p className="text-xs text-muted-foreground italic">
                "Go therefore and make disciples of all nations..." — Matthew 28:19
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="gradient-flame text-white border-0"
          >
            {isScheduled ? "Schedule Message" : "Send Now"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
