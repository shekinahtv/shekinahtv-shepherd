import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface SendRequest {
  messageId: string;
  contacts: Array<{
    id: string;
    phone: string;
  }>;
  content: string;
  type: "text" | "image" | "link";
  mediaUrl?: string;
  retryFailedOnly?: boolean;
}

const META_API_BASE = "https://graph.facebook.com/v19.0";
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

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

    if (response.status === 200) {
      return { success: true, retried: retryCount > 0 };
    }

    const errorData = await response.json().catch(() => ({}));
    // Sanitize error message before storing/returning
    const errorMessage = sanitizeErrorMessage(
      errorData?.error?.message ||
      errorData?.error?.error_user_msg ||
      `HTTP ${response.status}`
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate token exists at startup - never log the token value
    const accessToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
    if (!accessToken) {
      safeLog("error", "WhatsApp access token not configured");
      throw new Error("WhatsApp service configuration error");
    }
    
    // Get Phone Number ID from environment
    const phoneNumberId = Deno.env.get("WHATSAPP_PHONE_NUMBER_ID");
    if (!phoneNumberId) {
      safeLog("error", "WhatsApp Phone Number ID not configured");
      throw new Error("WhatsApp service configuration error");
    }
    
    // Basic token format validation without exposing value
    if (accessToken.length < 50) {
      safeLog("error", "WhatsApp access token appears malformed");
      throw new Error("WhatsApp service configuration error");
    }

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

    const body: SendRequest = await req.json();
    const { messageId, contacts, content, type, mediaUrl, retryFailedOnly } = body;

    if (!messageId || !contacts || !content) {
      throw new Error("Missing required fields");
    }

    // SECURITY: Server-side filter to exclude inactive/stopped contacts
    // This is a safety measure in case frontend sends inactive contacts
    const contactIds = contacts.map(c => c.id);
    const { data: activeContacts, error: contactsError } = await supabase
      .from("contacts")
      .select("id, phone")
      .in("id", contactIds)
      .eq("active", true);

    if (contactsError) {
      safeLog("error", "Failed to verify active contacts", { error: sanitizeErrorMessage(contactsError) });
      throw new Error("Failed to verify contact status");
    }

    // Create a set of active contact IDs for quick lookup
    const activeContactIds = new Set(activeContacts?.map(c => c.id) || []);
    
    // Filter contacts to only include active ones
    const verifiedContacts = contacts.filter(c => activeContactIds.has(c.id));
    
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
      const messageWithUnsubscribe = `${content}\n\nReply STOP to unsubscribe`;
      const cleanedPhone = cleanPhoneNumber(contact.phone);

      safeLog("info", "Sending message to contact");
      const result = await sendWhatsAppMessage(
        cleanedPhone,
        messageWithUnsubscribe,
        accessToken,
        phoneNumberId,
        type || "text",
        mediaUrl
      );

      const status = result.success ? "sent" : "failed";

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
        safeLog("info", `Message sent successfully${result.retried ? " (after retry)" : ""}`);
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
