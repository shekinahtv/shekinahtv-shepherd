import { useState, useEffect } from "react";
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
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { useWhatsAppSettings } from "@/hooks/useWhatsAppSettings";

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
  const [status, setStatus] = useState<ConnectionState>("not_configured");
  const [isTesting, setIsTesting] = useState(false);
  const [connectedPhone, setConnectedPhone] = useState<string | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const [hasAutoChecked, setHasAutoChecked] = useState(false);
  const { toast } = useToast();
  const { settings, updateMultipleSettings } = useWhatsAppSettings();

  // Load persistent status from DB on mount
  useEffect(() => {
    const savedStatus = settings.connection_status as ConnectionState | undefined;
    const savedPhone = settings.connection_phone || null;
    const savedLastChecked = settings.connection_last_checked || null;

    if (savedStatus) {
      setStatus(savedStatus);
    }
    if (savedPhone) {
      setConnectedPhone(savedPhone);
    }
    if (savedLastChecked) {
      setLastChecked(new Date(savedLastChecked));
    }
  }, [settings.connection_status, settings.connection_phone, settings.connection_last_checked]);

  // Auto-check on load if credentials exist and haven't auto-checked yet
  useEffect(() => {
    if (!hasAutoChecked && accessToken && phoneNumberId) {
      setHasAutoChecked(true);
      runConnectionTest(true);
    }
  }, [accessToken, phoneNumberId, hasAutoChecked]);

  const persistStatus = async (
    newStatus: ConnectionState,
    phone: string | null,
    checkedAt: Date
  ) => {
    try {
      const updates = [
        { key: "connection_status", value: newStatus },
        { key: "connection_last_checked", value: checkedAt.toISOString() },
      ];
      if (phone) {
        updates.push({ key: "connection_phone", value: phone });
      }
      await updateMultipleSettings.mutateAsync(updates);
    } catch {
      // Silently fail - status is still shown in UI
    }
  };

  const runConnectionTest = async (silent = false) => {
    if (!accessToken || !phoneNumberId) {
      setStatus("not_configured");
      if (!silent) {
        toast({
          title: "Not Configured",
          description: "Please enter your WhatsApp credentials first.",
          variant: "destructive",
        });
      }
      return;
    }

    setIsTesting(true);
    try {
      const response = await fetch(
        `https://graph.facebook.com/v19.0/${phoneNumberId}?fields=display_phone_number,verified_name,quality_rating`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      const now = new Date();

      if (response.ok) {
        const data = await response.json();
        const phone = data.display_phone_number || phoneNumberId;
        setStatus("connected");
        setConnectedPhone(phone);
        setLastChecked(now);
        await persistStatus("connected", phone, now);
        if (!silent) {
          toast({
            title: "Connected",
            description: `WhatsApp API is connected. Phone: ${phone}`,
          });
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        setStatus("disconnected");
        setLastChecked(now);
        await persistStatus("disconnected", null, now);
        if (!silent) {
          toast({
            title: "Connection Failed",
            description: errorData?.error?.message || `HTTP ${response.status}`,
            variant: "destructive",
          });
        }
      }
    } catch {
      const now = new Date();
      setStatus("disconnected");
      setLastChecked(now);
      await persistStatus("disconnected", null, now);
      if (!silent) {
        toast({
          title: "Connection Error",
          description: "Could not reach WhatsApp API. Check your network.",
          variant: "destructive",
        });
      }
    } finally {
      setIsTesting(false);
    }
  };

  const handleTestConnection = () => runConnectionTest(false);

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
