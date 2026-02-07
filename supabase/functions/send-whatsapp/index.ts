import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface TemplateComponent {
  type: string;
  parameters?: Array<{
    type: string;
    text?: string;
    currency?: { fallback_value: string };
    date_time?: { fallback_value: string };
    image?: { link: string };
    document?: { link: string };
    video?: { link: string };
  }>;
}

interface SendRequest {
  messageId: string;
  contacts: Array<{
    id: string;
    phone: string;
  }>;
  content: string;
  type: "text" | "image" | "link" | "template";
  mediaUrl?: string;
  templateName?: string;
  templateLanguage?: string;
  templateComponents?: TemplateComponent[];
  retryFailedOnly?: boolean;
}

const META_API_BASE = "https://graph.facebook.com/v19.0";
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;
const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

// WhatsApp credentials structure
interface WhatsAppCredentials {
  accessToken: string;
  phoneNumberId: string;
  wabaId: string;
}

// Strip phone to digits only (no +, no spaces, no dashes)
function cleanPhoneNumber(phone: string): string {
  return phone.replace(/\D/g, "");
}

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Sanitize error messages to prevent token/sensitive data exposure
function sanitizeErrorMessage(error: unknown): string {
  if (!error) return "Unknown error";
  
  const message = error instanceof Error ? error.message : String(error);
  
  // Remove any potential token fragments from error messages
  const sensitivePatterns = [
    /Bearer\s+[A-Za-z0-9\-_\.]+/gi,
    /access_token[=:]\s*[A-Za-z0-9\-_\.]+/gi,
    /token[=:]\s*[A-Za-z0-9\-_\.]+/gi,
    /EAA[A-Za-z0-9]+/gi, // Meta access token pattern
  ];
  
  let sanitized = message;
  for (const pattern of sensitivePatterns) {
    sanitized = sanitized.replace(pattern, "[REDACTED]");
  }
  
  return sanitized;
}

// Safe logging that never includes sensitive data
function safeLog(level: "info" | "warn" | "error", message: string, context?: Record<string, unknown>) {
  const safeContext = context ? { ...context } : {};
  
  // Remove any sensitive fields from context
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

// Send a template message
async function sendTemplateMessage(
  phone: string,
  templateName: string,
  languageCode: string,
  accessToken: string,
  phoneNumberId: string,
  components?: TemplateComponent[],
  retryCount = 0
): Promise<{ success: boolean; error?: string; retried?: boolean }> {
  try {
    // Build template object - only include components if variables are present
    const templateObj: Record<string, unknown> = {
      name: templateName,
      language: { code: languageCode },
    };

    // Only add components when there are actual parameters to send
    if (components && components.length > 0) {
      templateObj.components = components;
    }

    const body: Record<string, unknown> = {
      messaging_product: "whatsapp",
      to: phone,
      type: "template",
      recipient_type: "individual",
      template: templateObj,
    };

    const response = await fetch(
      `${META_API_BASE}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      }
    );

    if (response.ok) {
      return { success: true, retried: retryCount > 0 };
    }

    const errorData = await response.json().catch(() => ({}));
    const metaError = errorData?.error || {};
    
    // Log full Meta error response for debugging
    safeLog("error", "Meta API template error response", {
      status: response.status,
      errorCode: metaError.code,
      errorType: metaError.type,
      errorMessage: metaError.message,
      errorUserMsg: metaError.error_user_msg,
      errorSubcode: metaError.error_subcode,
      fbTraceId: metaError.fbtrace_id,
      errorData: metaError.error_data ? JSON.stringify(metaError.error_data) : undefined,
    });

    // Build a detailed error message with Meta error code and details
    const parts: string[] = [];
    if (metaError.message) parts.push(metaError.message);
    if (metaError.error_user_msg && metaError.error_user_msg !== metaError.message) {
      parts.push(metaError.error_user_msg);
    }
    if (metaError.code) parts.push(`(Code: ${metaError.code})`);
    if (metaError.error_subcode) parts.push(`(Subcode: ${metaError.error_subcode})`);
    if (metaError.error_data?.details) parts.push(`Details: ${metaError.error_data.details}`);
    
    const errorMessage = sanitizeErrorMessage(
      parts.length > 0 ? parts.join(" — ") : `HTTP ${response.status}`
    );

    const isRetryable =
      response.status === 429 ||
      response.status >= 500 ||
      errorMessage.includes("temporarily");

    if (isRetryable && retryCount < MAX_RETRIES) {
      safeLog("info", `Retrying template for phone (attempt ${retryCount + 1}/${MAX_RETRIES})`);
      await delay(RETRY_DELAY_MS * (retryCount + 1));
      return sendTemplateMessage(phone, templateName, languageCode, accessToken, phoneNumberId, components, retryCount + 1);
    }

    return { success: false, error: errorMessage, retried: retryCount > 0 };
  } catch (error) {
    if (retryCount < MAX_RETRIES) {
      safeLog("info", `Network retry for template (attempt ${retryCount + 1}/${MAX_RETRIES})`);
      await delay(RETRY_DELAY_MS * (retryCount + 1));
      return sendTemplateMessage(phone, templateName, languageCode, accessToken, phoneNumberId, components, retryCount + 1);
    }

    return {
      success: false,
      error: sanitizeErrorMessage(error),
      retried: retryCount > 0,
    };
  }
}

// Send a regular message (text/image)
async function sendWhatsAppMessage(
  phone: string,
  message: string,
  accessToken: string,
  phoneNumberId: string,
  type: "text" | "image" | "link" = "text",
  mediaUrl?: string,
  retryCount = 0
): Promise<{ success: boolean; error?: string; retried?: boolean }> {
  try {
    let body: Record<string, unknown>;

    if (type === "image" && mediaUrl) {
      // Image message format per WhatsApp Cloud API spec
      body = {
        messaging_product: "whatsapp",
        to: phone,
        type: "image",
        image: {
          link: mediaUrl,
          caption: message,
        },
      };
    } else {
      // Text message format (default)
      body = {
        messaging_product: "whatsapp",
        to: phone,
        type: "text",
        text: {
          body: message,
        },
      };
    }

    const response = await fetch(
      `${META_API_BASE}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      }
    );

    if (response.ok) {
      return { success: true, retried: retryCount > 0 };
    }

    const errorData = await response.json().catch(() => ({}));
    const metaError = errorData?.error || {};
    
    // Log full Meta error response for debugging
    safeLog("error", "Meta API message error response", {
      status: response.status,
      errorCode: metaError.code,
      errorType: metaError.type,
      errorMessage: metaError.message,
      errorUserMsg: metaError.error_user_msg,
      errorSubcode: metaError.error_subcode,
      fbTraceId: metaError.fbtrace_id,
      errorData: metaError.error_data ? JSON.stringify(metaError.error_data) : undefined,
    });

    // Build a detailed error message with Meta error code and details
    const parts: string[] = [];
    if (metaError.message) parts.push(metaError.message);
    if (metaError.error_user_msg && metaError.error_user_msg !== metaError.message) {
      parts.push(metaError.error_user_msg);
    }
    if (metaError.code) parts.push(`(Code: ${metaError.code})`);
    if (metaError.error_subcode) parts.push(`(Subcode: ${metaError.error_subcode})`);
    if (metaError.error_data?.details) parts.push(`Details: ${metaError.error_data.details}`);
    
    const errorMessage = sanitizeErrorMessage(
      parts.length > 0 ? parts.join(" — ") : `HTTP ${response.status}`
    );

    // Retry on transient errors (rate limits, server errors)
    const isRetryable =
      response.status === 429 ||
      response.status >= 500 ||
      errorMessage.includes("temporarily");

    if (isRetryable && retryCount < MAX_RETRIES) {
      safeLog("info", `Retrying for phone (attempt ${retryCount + 1}/${MAX_RETRIES})`);
      await delay(RETRY_DELAY_MS * (retryCount + 1));
      return sendWhatsAppMessage(phone, message, accessToken, phoneNumberId, type, mediaUrl, retryCount + 1);
    }

    return { success: false, error: errorMessage, retried: retryCount > 0 };
  } catch (error) {
    // Retry on network errors
    if (retryCount < MAX_RETRIES) {
      safeLog("info", `Network retry (attempt ${retryCount + 1}/${MAX_RETRIES})`);
      await delay(RETRY_DELAY_MS * (retryCount + 1));
      return sendWhatsAppMessage(phone, message, accessToken, phoneNumberId, type, mediaUrl, retryCount + 1);
    }

    return {
      success: false,
      error: sanitizeErrorMessage(error),
      retried: retryCount > 0,
    };
  }
}

// Check if contact is outside 24-hour window
function isOutside24HourWindow(lastInteractionAt: string | null): boolean {
  if (!lastInteractionAt) return true;
  
  const lastInteraction = new Date(lastInteractionAt).getTime();
  const now = Date.now();
  
  return (now - lastInteraction) > TWENTY_FOUR_HOURS_MS;
}

// Get default template settings from database
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getDefaultTemplateSettings(
  supabase: any
): Promise<{ templateName: string; templateLanguage: string }> {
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

  return {
    templateName: settings.default_template_name || "hello_world",
    templateLanguage: settings.default_template_language || "en_US",
  };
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
    
    // Create service role client for database operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Verify auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      throw new Error("Unauthorized");
    }

    // Create a client with the user's token to check admin role via RLS
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Verify user has admin privileges
    const { data: isAdmin, error: adminError } = await supabaseUser.rpc('is_admin');
    
    if (adminError || !isAdmin) {
      safeLog("warn", "Non-admin user attempted to send WhatsApp messages", { userId: user.id });
      throw new Error("Admin privileges required");
    }
    
    // Use service role client for subsequent operations
    const supabase = supabaseAdmin;

    // Get WhatsApp credentials from DB with fallback to env
    const credentials = await getWhatsAppCredentials(supabase);
    
    if (!credentials.accessToken) {
      safeLog("error", "WhatsApp access token not configured");
      throw new Error("WhatsApp service configuration error - no access token");
    }
    
    if (!credentials.phoneNumberId) {
      safeLog("error", "WhatsApp Phone Number ID not configured");
      throw new Error("WhatsApp service configuration error - no phone number ID");
    }
    
    if (credentials.accessToken.length < 50) {
      safeLog("error", "WhatsApp access token appears malformed");
      throw new Error("WhatsApp service configuration error - invalid token format");
    }

    const body: SendRequest = await req.json();
    const { 
      messageId, 
      contacts, 
      content, 
      type, 
      mediaUrl, 
      templateName, 
      templateLanguage, 
      templateComponents,
      retryFailedOnly 
    } = body;

    if (!messageId || !contacts) {
      throw new Error("Missing required fields");
    }

    // For template type, validate template name exists
    if (type === "template" && !templateName) {
      throw new Error("Template name is required for template messages");
    }

    // For non-template types, validate content
    if (type !== "template" && !content) {
      throw new Error("Content is required for non-template messages");
    }

    // Get default template settings for auto-template logic
    const defaultTemplate = await getDefaultTemplateSettings(supabase);

    // SECURITY: Server-side filter to exclude inactive/stopped contacts
    // This is a safety measure in case frontend sends inactive contacts
    const contactIds = contacts.map(c => c.id);
    const { data: activeContacts, error: contactsError } = await supabase
      .from("contacts")
      .select("id, phone, last_whatsapp_interaction_at")
      .in("id", contactIds)
      .eq("active", true);

    if (contactsError) {
      safeLog("error", "Failed to verify active contacts", { error: sanitizeErrorMessage(contactsError) });
      throw new Error("Failed to verify contact status");
    }

    // Create a map of contact data for quick lookup
    const contactDataMap = new Map(
      (activeContacts || []).map(c => [c.id, c])
    );
    
    // Filter contacts to only include active ones
    const verifiedContacts = contacts.filter(c => contactDataMap.has(c.id));
    
    const skippedCount = contacts.length - verifiedContacts.length;
    if (skippedCount > 0) {
      safeLog("info", `Excluded ${skippedCount} inactive/stopped contacts from delivery`);
    }

    // Update message status to sending
    await supabase
      .from("messages")
      .update({ status: "sending", total_recipients: verifiedContacts.length })
      .eq("id", messageId);

    const results: Array<{
      contactId: string;
      phone: string;
      success: boolean;
      error?: string;
      status: "pending" | "sent" | "failed";
      retried?: boolean;
      templateSent?: boolean;
    }> = [];

    let sentCount = 0;
    let failedCount = 0;

    // If retrying, get previously failed logs
    let contactsToProcess = contacts;
    if (retryFailedOnly) {
      const { data: failedLogs } = await supabase
        .from("message_logs")
        .select("contact_id, phone")
        .eq("message_id", messageId)
        .eq("status", "failed");

      if (failedLogs && failedLogs.length > 0) {
        const failedContactIds = new Set(failedLogs.map((l) => l.contact_id));
        contactsToProcess = contacts.filter((c) => failedContactIds.has(c.id));
      } else {
        contactsToProcess = [];
      }
    }

    // Use verified contacts instead of raw input
    if (!retryFailedOnly) {
      contactsToProcess = verifiedContacts;
    }

    // Process each contact
    for (const contact of contactsToProcess) {
      const cleanedPhone = cleanPhoneNumber(contact.phone);
      const contactData = contactDataMap.get(contact.id);
      let templateSentFirst = false;

      // Check if we need to send auto-template first (for non-template messages)
      if (type !== "template") {
        const needsAutoTemplate = isOutside24HourWindow(contactData?.last_whatsapp_interaction_at);
        
        if (needsAutoTemplate) {
          safeLog("info", "Contact outside 24h window, sending template first");
          
          const templateResult = await sendTemplateMessage(
            cleanedPhone,
            defaultTemplate.templateName,
            defaultTemplate.templateLanguage,
          credentials.accessToken,
          credentials.phoneNumberId
          );

          if (templateResult.success) {
            templateSentFirst = true;
            safeLog("info", "Auto-template sent successfully");
            
            // Update last interaction timestamp
            await supabase
              .from("contacts")
              .update({ last_whatsapp_interaction_at: new Date().toISOString() })
              .eq("id", contact.id);
            
            // Small delay before sending actual message
            await delay(500);
          } else {
            safeLog("warn", "Auto-template failed, attempting to send message anyway", { error: templateResult.error });
          }
        }
      }

      let result: { success: boolean; error?: string; retried?: boolean };

      if (type === "template") {
        // Direct template message
        result = await sendTemplateMessage(
          cleanedPhone,
          templateName!,
          templateLanguage || "en_US",
        credentials.accessToken,
        credentials.phoneNumberId,
          templateComponents
        );
      } else {
        // Regular message (text/image/link)
        const messageWithUnsubscribe = `${content}\n\nReply STOP to unsubscribe`;
        
        safeLog("info", "Sending message to contact");
        result = await sendWhatsAppMessage(
          cleanedPhone,
          messageWithUnsubscribe,
        credentials.accessToken,
        credentials.phoneNumberId,
          type || "text",
          mediaUrl
        );
      }

      const status = result.success ? "sent" : "failed";

      // Update last interaction timestamp on success
      if (result.success) {
        await supabase
          .from("contacts")
          .update({ last_whatsapp_interaction_at: new Date().toISOString() })
          .eq("id", contact.id);
      }

      // Update or insert log entry
      if (retryFailedOnly) {
        // Update existing log
        await supabase
          .from("message_logs")
          .update({
            status,
            error: result.error || null,
            sent_at: result.success ? new Date().toISOString() : null,
          })
          .eq("message_id", messageId)
          .eq("contact_id", contact.id);
      } else {
        // Insert new log
        await supabase.from("message_logs").insert({
          message_id: messageId,
          contact_id: contact.id,
          phone: contact.phone,
          status,
          error: result.error || null,
          sent_at: result.success ? new Date().toISOString() : null,
        });
      }

      if (result.success) {
        sentCount++;
        safeLog("info", `Message sent successfully${result.retried ? " (after retry)" : ""}${templateSentFirst ? " (template sent first)" : ""}`);
      } else {
        failedCount++;
        safeLog("warn", "Message failed", { error: result.error });
      }

      results.push({
        contactId: contact.id,
        phone: contact.phone,
        success: result.success,
        error: result.error,
        status,
        retried: result.retried,
        templateSent: templateSentFirst,
      });
    }

    // Get total counts from logs for this message
    const { data: allLogs } = await supabase
      .from("message_logs")
      .select("status")
      .eq("message_id", messageId);

    const totalSent = allLogs?.filter((l) => l.status === "sent").length || 0;
    const totalFailed = allLogs?.filter((l) => l.status === "failed").length || 0;

    // Update final message status
    const finalStatus = totalFailed === 0 ? "completed" : (totalSent === 0 ? "failed" : "completed");
    
    await supabase
      .from("messages")
      .update({
        status: finalStatus,
        sent_count: totalSent,
        failed_count: totalFailed,
        completed_at: new Date().toISOString(),
      })
      .eq("id", messageId);

    return new Response(
      JSON.stringify({
        success: true,
        messageId,
        sentCount: totalSent,
        failedCount: totalFailed,
        processedInThisRun: results.length,
        skippedInactive: skippedCount,
        results,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    // Use safe logging and sanitized error messages
    safeLog("error", "Error in send-whatsapp function", { 
      error: sanitizeErrorMessage(error) 
    });
    
    return new Response(
      JSON.stringify({
        success: false,
        // Return sanitized error to client
        error: sanitizeErrorMessage(error),
      }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
