import { useState } from "react";
import {
  Settings as SettingsIcon,
  Shield,
  Bell,
  Globe,
  Key,
  Save,
  ExternalLink,
  AlertTriangle,
  Eye,
  EyeOff,
  CheckCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const settingsSections = [
  { id: "general", label: "General", icon: SettingsIcon },
  { id: "whatsapp", label: "WhatsApp API", icon: Key },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "privacy", label: "Privacy & Opt-out", icon: Shield },
  { id: "language", label: "Languages", icon: Globe },
];

export default function Settings() {
  const [activeSection, setActiveSection] = useState("general");
  const [accessToken, setAccessToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [isSavingToken, setIsSavingToken] = useState(false);
  const [tokenSaved, setTokenSaved] = useState(false);
  const { toast } = useToast();

  const handleSaveToken = async () => {
    if (!accessToken.trim()) {
      toast({
        title: "Token Required",
        description: "Please enter a valid WhatsApp access token.",
        variant: "destructive",
      });
      return;
    }

    // Basic validation - Meta tokens usually start with EAA and are quite long
    if (accessToken.length < 50) {
      toast({
        title: "Invalid Token Format",
        description: "The token appears to be too short. Please check and try again.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingToken(true);
    try {
      // Call edge function to update the token
      const { data, error } = await supabase.functions.invoke('update-whatsapp-token', {
        body: { token: accessToken }
      });

      if (error) throw error;

      setTokenSaved(true);
      setAccessToken("");
      toast({
        title: "Token Updated Successfully",
        description: "Your WhatsApp API access token has been securely updated.",
      });

      // Reset the saved indicator after 3 seconds
      setTimeout(() => setTokenSaved(false), 3000);
    } catch (error) {
      console.error("Error saving token:", error);
      toast({
        title: "Failed to Update Token",
        description: "There was an error updating the token. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSavingToken(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Sidebar */}
      <div className="lg:col-span-1">
        <div className="rounded-xl border border-border bg-card p-4">
          <nav className="space-y-1">
            {settingsSections.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveSection(section.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all",
                  activeSection === section.id
                    ? "gradient-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <section.icon className="h-4 w-4" />
                {section.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="lg:col-span-3 space-y-6">
        {activeSection === "general" && (
          <div className="rounded-xl border border-border bg-card p-6 space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-4">
                General Settings
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Organization Name
                  </label>
                  <Input defaultValue="SHEKINAH TV" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Tagline
                  </label>
                  <Input defaultValue="Feel the Presence of God" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Admin Email
                  </label>
                  <Input type="email" defaultValue="admin@shekinahtv.com" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Timezone
                  </label>
                  <select className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground text-sm">
                    <option>Asia/Kolkata (IST GMT+5:30)</option>
                    <option>Asia/Colombo (IST GMT+5:30)</option>
                    <option>Asia/Dubai (GST GMT+4)</option>
                    <option>Asia/Singapore (SGT GMT+8)</option>
                    <option>Europe/London (GMT/BST)</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <Button className="gradient-flame text-white border-0">
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          </div>
        )}

        {activeSection === "whatsapp" && (
          <div className="space-y-6">
            {/* Token Update Section */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Update WhatsApp Access Token
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Enter a new Meta WhatsApp Cloud API access token to replace the current one.
                Tokens can be generated from the Meta Business Suite.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    New Access Token
                  </label>
                  <div className="relative">
                    <Input
                      type={showToken ? "text" : "password"}
                      value={accessToken}
                      onChange={(e) => setAccessToken(e.target.value)}
                      placeholder="EAAxxxxxxxxxxxxxxxxxxxxxxxx..."
                      className="pr-10 font-mono text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken(!showToken)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showToken ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Your token will be encrypted and stored securely in the backend.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Button 
                    onClick={handleSaveToken}
                    disabled={isSavingToken || !accessToken.trim()}
                    className="gradient-flame text-white border-0"
                  >
                    {isSavingToken ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : tokenSaved ? (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Token Saved
                      </>
                    ) : (
                      <>
                        <Key className="h-4 w-4 mr-2" />
                        Update Token
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => window.open('https://business.facebook.com/latest/whatsapp_manager/', '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Get Token from Meta
                  </Button>
                </div>
              </div>
            </div>

            {/* API Info Section */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                WhatsApp Business API Configuration
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                This platform connects to the Meta WhatsApp Cloud API to send messages. 
                Access tokens are securely stored and managed through the backend.
              </p>
              
              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20 mb-6">
                <div className="flex items-start gap-3">
                  <Key className="h-5 w-5 text-primary mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Access Token Management
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Your WhatsApp API access token is stored securely in the backend. 
                      Use the form above to update or rotate your token when needed.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Token Rotation Reminder
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Meta access tokens may expire. If messages stop sending, 
                      the token may need to be refreshed. Generate a new token from 
                      the Meta Business Suite and update it using the form above.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Message Settings
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Default Message Delay (seconds)
                  </label>
                  <Input type="number" defaultValue="2" min="0" max="30" />
                  <p className="text-xs text-muted-foreground mt-1">
                    Delay between sending each message to prevent rate limiting
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Maximum Messages Per Hour
                  </label>
                  <Input type="number" defaultValue="500" min="1" max="1000" />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === "privacy" && (
          <div className="rounded-xl border border-border bg-card p-6 space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Privacy & Opt-out Settings
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Enable STOP to Unsubscribe
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Automatically process "STOP" messages to opt-out contacts
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Include Unsubscribe Footer
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Add "Reply STOP to unsubscribe" to all messages
                    </p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Double Opt-in
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Require confirmation before adding new contacts
                    </p>
                  </div>
                  <Switch />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Opt-out Confirmation Message
                  </label>
                  <Textarea
                    defaultValue="You have been unsubscribed from SHEKINAH TV messages. May God bless you! Reply JOIN to resubscribe."
                    className="min-h-[80px]"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Opt-out Keywords (comma separated)
                  </label>
                  <Input defaultValue="STOP, UNSUBSCRIBE, CANCEL, END, QUIT" />
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <Button className="gradient-flame text-white border-0">
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          </div>
        )}

        {activeSection === "notifications" && (
          <div className="rounded-xl border border-border bg-card p-6 space-y-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Notification Preferences
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Message Delivery Reports
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Get notified when bulk messages complete
                  </p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    New Opt-out Alerts
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Get notified when contacts unsubscribe
                  </p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Connection Status Alerts
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Get notified if WhatsApp disconnects
                  </p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between p-4 rounded-lg border border-border">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Daily Summary Email
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Receive a daily report of messaging activity
                  </p>
                </div>
                <Switch />
              </div>
            </div>
          </div>
        )}

        {activeSection === "language" && (
          <div className="rounded-xl border border-border bg-card p-6 space-y-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">
              Supported Languages
            </h3>
            <p className="text-sm text-muted-foreground">
              Configure languages for contact segmentation and message templates.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                "English",
                "Tamil",
                "Hindi",
                "Kannada",
                "Malayalam",
                "Telugu",
                "Urdu",
                "Odia",
                "Bengali",
                "Marathi",
                "Gujarati",
                "Punjabi",
              ].map((lang) => (
                <div
                  key={lang}
                  className="flex items-center justify-between p-3 rounded-lg border border-border"
                >
                  <span className="text-sm font-medium text-foreground">{lang}</span>
                  <Switch defaultChecked={["English", "Tamil", "Hindi"].includes(lang)} />
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button className="gradient-flame text-white border-0">
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
