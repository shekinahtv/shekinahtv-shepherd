import { useState } from "react";
import {
  Settings as SettingsIcon,
  Shield,
  Bell,
  Globe,
  MessageSquare,
  Save,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const settingsSections = [
  { id: "general", label: "General", icon: SettingsIcon },
  { id: "whatsapp", label: "WhatsApp", icon: MessageSquare },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "privacy", label: "Privacy & Opt-out", icon: Shield },
  { id: "language", label: "Languages", icon: Globe },
];

export default function Settings() {
  const [activeSection, setActiveSection] = useState("general");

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
                    <option>Africa/Lagos (WAT)</option>
                    <option>Africa/Accra (GMT)</option>
                    <option>Africa/Nairobi (EAT)</option>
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
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                WhatsApp Connection
              </h3>
              <div className="p-4 rounded-lg bg-warning/10 border border-warning/20 mb-4">
                <p className="text-sm text-warning font-medium">
                  ⚠️ WhatsApp Web Connection Required
                </p>
                <p className="text-xs text-warning/80 mt-1">
                  This platform uses WhatsApp Web for messaging. You'll need to scan a QR code
                  to connect your WhatsApp account.
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-32 w-32 rounded-lg border-2 border-dashed border-border flex items-center justify-center bg-muted">
                  <span className="text-xs text-muted-foreground text-center p-2">
                    QR Code<br />Placeholder
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Connection Status
                  </p>
                  <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                    <span className="h-2 w-2 rounded-full bg-destructive" />
                    Disconnected
                  </p>
                  <Button variant="outline" size="sm" className="mt-3">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Generate New QR
                  </Button>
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
                "Yoruba",
                "Igbo",
                "Hausa",
                "Twi",
                "Swahili",
                "French",
                "Portuguese",
                "Arabic",
              ].map((lang) => (
                <div
                  key={lang}
                  className="flex items-center justify-between p-3 rounded-lg border border-border"
                >
                  <span className="text-sm font-medium text-foreground">{lang}</span>
                  <Switch defaultChecked={["English", "Yoruba", "Igbo", "Twi", "Swahili"].includes(lang)} />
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
