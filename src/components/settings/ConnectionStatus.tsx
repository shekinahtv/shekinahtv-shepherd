import { useState } from "react";
import {
  Wifi,
  WifiOff,
  Loader2,
  Phone,
  Clock,
  ExternalLink,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

interface ConnectionStatusProps {
  accessToken: string;
  phoneNumberId: string;
  wabaId: string;
}

type ConnectionState = "connected" | "disconnected" | "not_configured";

export function ConnectionStatus({
  accessToken,
  phoneNumberId,
  wabaId,
}: ConnectionStatusProps) {
  const [status, setStatus] = useState<ConnectionState>(
    accessToken && phoneNumberId ? "not_configured" : "not_configured"
  );
  const [isTesting, setIsTesting] = useState(false);
  const [connectedPhone, setConnectedPhone] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const { toast } = useToast();

  const handleTestConnection = async () => {
    if (!accessToken || !phoneNumberId) {
      setStatus("not_configured");
      toast({
        title: "Not Configured",
        description: "Please enter your WhatsApp credentials first.",
        variant: "destructive",
      });
      return;
    }

    setIsTesting(true);
    try {
      // Test by calling the Meta Graph API to check the phone number
      const response = await fetch(
        `https://graph.facebook.com/v19.0/${phoneNumberId}?fields=display_phone_number,verified_name,quality_rating`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        setStatus("connected");
        setConnectedPhone(data.display_phone_number || phoneNumberId);
        setLastChecked(new Date());
        toast({
          title: "Connected",
          description: `WhatsApp API is connected. Phone: ${data.display_phone_number || "Active"}`,
        });
      } else {
        const errorData = await response.json().catch(() => ({}));
        setStatus("disconnected");
        setLastChecked(new Date());
        toast({
          title: "Connection Failed",
          description: errorData?.error?.message || `HTTP ${response.status}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      setStatus("disconnected");
      setLastChecked(new Date());
      toast({
        title: "Connection Error",
        description: "Could not reach WhatsApp API. Check your network.",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleConnectWhatsApp = () => {
    window.open(
      "https://business.facebook.com/latest/whatsapp_manager/getting-started",
      "_blank"
    );
  };

  const getStatusBadge = () => {
    switch (status) {
      case "connected":
        return (
          <Badge className="bg-green-500/10 text-green-600 border-green-500/30 hover:bg-green-500/20">
            <CheckCircle className="h-3 w-3 mr-1" />
            Connected
          </Badge>
        );
      case "disconnected":
        return (
          <Badge variant="destructive" className="bg-destructive/10 text-destructive border-destructive/30">
            <XCircle className="h-3 w-3 mr-1" />
            Disconnected
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="bg-muted text-muted-foreground">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Not Configured
          </Badge>
        );
    }
  };

  const getStatusDot = () => {
    switch (status) {
      case "connected":
        return "bg-green-500";
      case "disconnected":
        return "bg-destructive";
      default:
        return "bg-muted-foreground";
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {status === "connected" ? (
            <Wifi className="h-5 w-5 text-green-600" />
          ) : (
            <WifiOff className="h-5 w-5 text-muted-foreground" />
          )}
          <h3 className="text-lg font-semibold text-foreground">
            Connection Status
          </h3>
        </div>
        {getStatusBadge()}
      </div>

      <div className="space-y-3">
        {/* Status Indicator */}
        <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
          <div className={`h-3 w-3 rounded-full ${getStatusDot()} ${status === "connected" ? "animate-pulse" : ""}`} />
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground">
              {status === "connected"
                ? "WhatsApp API is active"
                : status === "disconnected"
                ? "Unable to reach WhatsApp API"
                : "Credentials not yet verified"}
            </p>
          </div>
        </div>

        {/* Connected Phone */}
        {connectedPhone && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
            <Phone className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Connected Phone Number</p>
              <p className="text-sm font-medium text-foreground">{connectedPhone}</p>
            </div>
          </div>
        )}

        {/* Last Checked */}
        {lastChecked && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Last API Check</p>
              <p className="text-sm font-medium text-foreground">
                {lastChecked.toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2 pt-2">
          <Button
            onClick={handleTestConnection}
            disabled={isTesting}
            variant="outline"
            size="sm"
          >
            {isTesting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <Wifi className="h-4 w-4 mr-2" />
                Test Connection
              </>
            )}
          </Button>
          <Button
            onClick={handleConnectWhatsApp}
            variant="outline"
            size="sm"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Connect to WhatsApp
          </Button>
        </div>

        <p className="text-xs text-muted-foreground pt-2">
          Click "Connect to WhatsApp" to open Meta Business Suite where you can authorize your WhatsApp Business account and obtain your API credentials.
        </p>
      </div>
    </div>
  );
}
