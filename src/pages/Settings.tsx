import { useState, useEffect } from "react";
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
  FileText,
  RefreshCw,
  Database,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useWhatsAppSettings } from "@/hooks/useWhatsAppSettings";
import { useWhatsAppTemplates } from "@/hooks/useWhatsAppTemplates";
import { ConnectionStatus } from "@/components/settings/ConnectionStatus";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const settingsSections = [
  { id: "general", label: "General", icon: SettingsIcon },
  { id: "whatsapp", label: "WhatsApp API", icon: Key },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "privacy", label: "Privacy & Opt-out", icon: Shield },
  { id: "language", label: "Languages", icon: Globe },
];

const LANGUAGE_CODES = [
  { code: "en_US", label: "English (US)" },
  { code: "en_GB", label: "English (UK)" },
  { code: "ta", label: "Tamil" },
  { code: "hi", label: "Hindi" },
  { code: "es", label: "Spanish" },
  { code: "pt_BR", label: "Portuguese (Brazil)" },
  { code: "ar", label: "Arabic" },
  { code: "fr", label: "French" },
];

export default function Settings() {
  const [activeSection, setActiveSection] = useState("general");
  const [accessToken, setAccessToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [isSavingToken, setIsSavingToken] = useState(false);
  const [tokenSaved, setTokenSaved] = useState(false);
  const { toast } = useToast();

  const { 
    settings, 
    isLoading: settingsLoading, 
    updateMultipleSettings,
    defaultTemplateName,
    defaultTemplateLanguage,
    whatsappAccessToken,
    whatsappPhoneNumberId,
    whatsappWabaId,
    whatsappApiVersion,
    webhookVerifyToken,
  } = useWhatsAppSettings();

  const { templates, syncTemplates, isSyncing } = useWhatsAppTemplates();

  // Local state for template settings
  const [localTemplateName, setLocalTemplateName] = useState(defaultTemplateName);
  const [localTemplateLanguage, setLocalTemplateLanguage] = useState(defaultTemplateLanguage);
  const [isSavingTemplateSettings, setIsSavingTemplateSettings] = useState(false);

  // Local state for WhatsApp credentials
  const [localAccessToken, setLocalAccessToken] = useState("");
  const [localPhoneNumberId, setLocalPhoneNumberId] = useState("");
  const [localWabaId, setLocalWabaId] = useState("");
  const [localApiVersion, setLocalApiVersion] = useState("v19.0");
  const [localWebhookToken, setLocalWebhookToken] = useState("");
  const [showCredentials, setShowCredentials] = useState(false);
  const [isSavingCredentials, setIsSavingCredentials] = useState(false);

  // Update local state when settings load
  useEffect(() => {
    setLocalTemplateName(defaultTemplateName);
    setLocalTemplateLanguage(defaultTemplateLanguage);
  }, [defaultTemplateName, defaultTemplateLanguage]);

  // Update credential state when settings load
  useEffect(() => {
    setLocalAccessToken(whatsappAccessToken);
    setLocalPhoneNumberId(whatsappPhoneNumberId);
    setLocalWabaId(whatsappWabaId);
    setLocalApiVersion(whatsappApiVersion);
    setLocalWebhookToken(webhookVerifyToken);
  }, [whatsappAccessToken, whatsappPhoneNumberId, whatsappWabaId, whatsappApiVersion, webhookVerifyToken]);

  const handleSaveCredentials = async () => {
    if (!localAccessToken.trim()) {
      toast({
        title: "Access Token Required",
        description: "Please enter a valid WhatsApp access token.",
        variant: "destructive",
      });
      return;
    }

    if (!localPhoneNumberId.trim()) {
      toast({
        title: "Phone Number ID Required",
        description: "Please enter your WhatsApp Phone Number ID.",
        variant: "destructive",
      });
      return;
    }

    if (!localWabaId.trim()) {
      toast({
        title: "WABA ID Required",
        description: "Please enter your WhatsApp Business Account ID.",
        variant: "destructive",
      });
      return;
    }

    setIsSavingCredentials(true);
    try {
      await updateMultipleSettings.mutateAsync([
        { key: "whatsapp_access_token", value: localAccessToken },
        { key: "whatsapp_phone_number_id", value: localPhoneNumberId },
        { key: "whatsapp_waba_id", value: localWabaId },
        { key: "whatsapp_api_version", value: localApiVersion },
        { key: "webhook_verify_token", value: localWebhookToken },
      ]);
      toast({
        title: "Credentials Saved",
        description: "WhatsApp API credentials have been updated successfully.",
      });
    } catch (error) {
      console.error("Error saving credentials:", error);
      toast({
        title: "Failed to Save Credentials",
        description: "There was an error saving the credentials. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSavingCredentials(false);
    }
  };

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
            {/* WhatsApp Credentials Configuration */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-2 mb-4">
                <Database className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold text-foreground">
                  WhatsApp API Credentials
                </h3>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Configure your WhatsApp Cloud API credentials. These values are stored in the database 
                and can be updated anytime without needing to restart the service.
              </p>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Access Token
                  </label>
                  <div className="relative">
                    <Input
                      type={showCredentials ? "text" : "password"}
                      value={localAccessToken}
                      onChange={(e) => setLocalAccessToken(e.target.value)}
                      placeholder="EAAxxxxxxxxxxxxxxxxxxxxxxxx..."
                      className="pr-10 font-mono text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCredentials(!showCredentials)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showCredentials ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Your Meta WhatsApp Cloud API access token
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Phone Number ID
                  </label>
                  <Input
                    type={showCredentials ? "text" : "password"}
                    value={localPhoneNumberId}
                    onChange={(e) => setLocalPhoneNumberId(e.target.value)}
                    placeholder="1234567890123456"
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    The Phone Number ID from your WhatsApp Business API setup
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    WhatsApp Business Account ID (WABA ID)
                  </label>
                  <Input
                    type={showCredentials ? "text" : "password"}
                    value={localWabaId}
                    onChange={(e) => setLocalWabaId(e.target.value)}
                    placeholder="9876543210987654"
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Your WhatsApp Business Account ID (used for template sync)
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    API Version
                  </label>
                  <Select
                    value={localApiVersion}
                    onValueChange={setLocalApiVersion}
                  >
                    <SelectTrigger className="font-mono text-sm">
                      <SelectValue placeholder="Select version" />
                    </SelectTrigger>
                    <SelectContent>
                      {["v22.0", "v21.0", "v20.0", "v19.0", "v18.0"].map((v) => (
                        <SelectItem key={v} value={v}>{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    Meta Graph API version to use
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Webhook Verify Token
                  </label>
                  <Input
                    type={showCredentials ? "text" : "password"}
                    value={localWebhookToken}
                    onChange={(e) => setLocalWebhookToken(e.target.value)}
                    placeholder="your_custom_verify_token"
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Token used to verify webhook callbacks from Meta
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <Button 
                    onClick={handleSaveCredentials}
                    disabled={isSavingCredentials || settingsLoading}
                    className="gradient-flame text-white border-0"
                  >
                    {isSavingCredentials ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Save Credentials
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => window.open('https://business.facebook.com/latest/whatsapp_manager/', '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Open Meta Business Suite
                  </Button>
                </div>
              </div>

              <div className="mt-6 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Where to find these values:</strong> Go to 
                  Meta Business Suite → WhatsApp Manager → API Setup. The Phone Number ID and 
                  Access Token are shown there. The WABA ID can be found in your business settings.
                </p>
              </div>

              {(whatsappAccessToken || whatsappPhoneNumberId || whatsappWabaId) && (
                <div className="mt-4 p-4 rounded-lg bg-primary/10 border border-primary/20">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium text-foreground">Credentials Configured</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    WhatsApp API credentials are stored in the database and active.
                  </p>
                </div>
              )}
            </div>

            {/* Connection Status */}
            <ConnectionStatus
              accessToken={localAccessToken}
              phoneNumberId={localPhoneNumberId}
              wabaId={localWabaId}
            />

            {/* Token Update Section */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Quick Token Update (Legacy)
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                This is a legacy method that updates the token in secrets. 
                For easier management, use the credentials section above instead.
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

              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-destructive mt-0.5" />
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

            {/* Sync Templates from Meta */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-2 mb-4">
                <RefreshCw className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold text-foreground">
                  Sync Templates from Meta
                </h3>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Fetch your approved WhatsApp templates from Meta Business Suite. 
                This will update the template list available when sending messages.
              </p>
              
              <div className="flex items-center gap-4">
                <Button 
                  onClick={() => syncTemplates.mutate()}
                  disabled={isSyncing}
                  className="gradient-flame text-white border-0"
                >
                  {isSyncing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Syncing...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Sync Templates from Meta
                    </>
                  )}
                </Button>
                <span className="text-sm text-muted-foreground">
                  {templates.length} templates synced
                </span>
              </div>

              <div className="mt-4 p-4 rounded-lg bg-muted/50 border border-border">
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Note:</strong> Only APPROVED templates 
                  from your Meta WhatsApp Business Account will be synced. Make sure you have 
                  configured the WHATSAPP_BUSINESS_ACCOUNT_ID secret.
                </p>
              </div>
            </div>

            {/* Default Template Settings */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-semibold text-foreground">
                  Default Template Settings
                </h3>
              </div>
              <p className="text-sm text-muted-foreground mb-6">
                Configure the default WhatsApp template used when initiating conversations 
                outside the 24-hour messaging window.
              </p>
              
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Default Template Name
                  </label>
                  <Input 
                    value={localTemplateName}
                    onChange={(e) => setLocalTemplateName(e.target.value)}
                    placeholder="hello_world"
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    The template name as registered in Meta Business Suite
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Default Template Language
                  </label>
                  <Select
                    value={localTemplateLanguage}
                    onValueChange={setLocalTemplateLanguage}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                    <SelectContent>
                      {LANGUAGE_CODES.map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>
                          {lang.label} ({lang.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button 
                  onClick={async () => {
                    setIsSavingTemplateSettings(true);
                    try {
                      await updateMultipleSettings.mutateAsync([
                        { key: "default_template_name", value: localTemplateName },
                        { key: "default_template_language", value: localTemplateLanguage },
                      ]);
                    } finally {
                      setIsSavingTemplateSettings(false);
                    }
                  }}
                  disabled={isSavingTemplateSettings || settingsLoading}
                  className="gradient-flame text-white border-0"
                >
                  {isSavingTemplateSettings ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Template Settings
                    </>
                  )}
                </Button>
              </div>

              <div className="mt-6 p-4 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">24-Hour Window:</strong> WhatsApp requires 
                  template messages to initiate conversations. When sending to a contact outside 
                  the 24-hour messaging window, the default template is sent first, followed by 
                  your actual message.
                </p>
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
