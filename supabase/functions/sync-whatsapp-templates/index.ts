import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface MetaTemplate {
  name: string;
  language: string;
  category: string;
  status: string;
  components?: Array<{
    type: string;
    text?: string;
  }>;
}

interface MetaTemplatesResponse {
  data: MetaTemplate[];
  paging?: {
    cursors: {
      before: string;
      after: string;
    };
    next?: string;
  };
}

// Safe logging utility
function safeLog(level: "info" | "warn" | "error", message: string, context?: Record<string, unknown>) {
  const safeContext = context ? { ...context } : {};
  const sensitiveKeys = ["token", "accessToken", "authorization", "bearer", "secret", "password", "key"];
  for (const key of Object.keys(safeContext)) {
    if (sensitiveKeys.some(sk => key.toLowerCase().includes(sk))) {
      safeContext[key] = "[REDACTED]";
    }
  }
  const logMessage = context 
    ? `${message} ${JSON.stringify(safeContext)}`
    : message;
  console[level](logMessage);
}

// WhatsApp credentials structure
interface WhatsAppCredentials {
  accessToken: string;
  phoneNumberId: string;
  wabaId: string;
}

// Get WhatsApp credentials from database with fallback to environment variables
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getWhatsAppCredentials(supabase: any): Promise<WhatsAppCredentials> {
  const { data } = await supabase
    .from("whatsapp_settings")
    .select("setting_key, setting_value");

  const settings: Record<string, string> = {};
  if (data && Array.isArray(data)) {
    for (const row of data) {
      const r = row as { setting_key: string; setting_value: string };
      settings[r.setting_key] = r.setting_value;
    }
  }

  // Get from DB or fallback to environment variables
  const accessToken = settings.whatsapp_access_token || Deno.env.get("WHATSAPP_ACCESS_TOKEN") || "";
  const phoneNumberId = settings.whatsapp_phone_number_id || Deno.env.get("WHATSAPP_PHONE_NUMBER_ID") || "";
  const wabaId = settings.whatsapp_waba_id || Deno.env.get("WHATSAPP_BUSINESS_ACCOUNT_ID") || "";

  return { accessToken, phoneNumberId, wabaId };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Verify auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      throw new Error("Unauthorized");
    }

    // Verify admin role
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: isAdmin, error: adminError } = await supabaseUser.rpc('is_admin');
    
    if (adminError || !isAdmin) {
      safeLog("warn", "Non-admin user attempted to sync templates", { userId: user.id });
      throw new Error("Admin privileges required");
    }

    // Get WhatsApp credentials from DB with fallback to env
    const credentials = await getWhatsAppCredentials(supabaseAdmin);
    
    if (!credentials.accessToken) {
      throw new Error("WhatsApp access token not configured. Please set it in Settings → WhatsApp API.");
    }

    if (!credentials.wabaId) {
      throw new Error("WhatsApp Business Account ID not configured. Please set it in Settings → WhatsApp API.");
    }

    safeLog("info", "Starting template sync from Meta API");

    // Fetch templates from Meta API
    const metaUrl = `https://graph.facebook.com/v19.0/${credentials.wabaId}/message_templates`;
    
    const response = await fetch(metaUrl, {
      headers: {
        Authorization: `Bearer ${credentials.accessToken}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      safeLog("error", "Meta API error", { 
        status: response.status, 
        error: errorData?.error?.message || "Unknown error" 
      });
      throw new Error(errorData?.error?.message || `Meta API returned ${response.status}`);
    }

    const data: MetaTemplatesResponse = await response.json();
    
    if (!data.data || !Array.isArray(data.data)) {
      throw new Error("Invalid response format from Meta API");
    }

    safeLog("info", `Received ${data.data.length} templates from Meta`);

    // Filter to only APPROVED templates
    const approvedTemplates = data.data.filter(t => t.status === "APPROVED");
    safeLog("info", `${approvedTemplates.length} approved templates to sync`);

    // Process each template
    let synced = 0;
    let errors = 0;

    for (const template of approvedTemplates) {
      try {
        // Extract body text from BODY component
        let bodyText = "";
        if (template.components) {
          const bodyComponent = template.components.find(c => c.type === "BODY");
          if (bodyComponent && bodyComponent.text) {
            bodyText = bodyComponent.text;
          }
        }

        // Store exact language code from Meta (e.g., en_US, ta_IN) without modification
        const exactLanguageCode = template.language;
        safeLog("info", `Syncing template: ${template.name}, language: ${exactLanguageCode}, category: ${template.category}`);

        // Upsert into database
        const { error: upsertError } = await supabaseAdmin
          .from("whatsapp_templates")
          .upsert({
            name: template.name,
            language: exactLanguageCode,
            category: template.category.toLowerCase(),
            body_text: bodyText,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: "name,language",
          });

        if (upsertError) {
          safeLog("error", `Failed to upsert template ${template.name}`, { error: upsertError.message });
          errors++;
        } else {
          synced++;
        }
      } catch (templateError) {
        safeLog("error", `Error processing template ${template.name}`, { 
          error: templateError instanceof Error ? templateError.message : "Unknown" 
        });
        errors++;
      }
    }

    safeLog("info", `Sync complete: ${synced} synced, ${errors} errors`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `Synced ${synced} templates from Meta`,
        synced,
        errors,
        total: approvedTemplates.length,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    safeLog("error", "Sync failed", { error: error instanceof Error ? error.message : "Unknown" });
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
