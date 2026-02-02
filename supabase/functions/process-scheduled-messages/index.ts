import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const META_API_BASE = "https://graph.facebook.com/v22.0";
const PHONE_NUMBER_ID = "999253879931638";
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

// Strip phone to digits only
function cleanPhoneNumber(phone: string): string {
  return phone.replace(/\D/g, "");
}

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Sanitize error messages to prevent token exposure
function sanitizeErrorMessage(error: unknown): string {
  if (!error) return "Unknown error";
  const message = error instanceof Error ? error.message : String(error);
  const sensitivePatterns = [
    /Bearer\s+[A-Za-z0-9\-_\.]+/gi,
    /access_token[=:]\s*[A-Za-z0-9\-_\.]+/gi,
    /EAA[A-Za-z0-9]+/gi,
  ];
  let sanitized = message;
  for (const pattern of sensitivePatterns) {
    sanitized = sanitized.replace(pattern, "[REDACTED]");
  }
  return sanitized;
}

function safeLog(level: "info" | "warn" | "error", message: string) {
  console[level](message);
}

async function sendWhatsAppMessage(
  phone: string,
  message: string,
  accessToken: string,
  retryCount = 0
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch(
      `${META_API_BASE}/${PHONE_NUMBER_ID}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: phone,
          type: "text",
          text: { body: message },
        }),
      }
    );

    if (response.status === 200) {
      return { success: true };
    }

    const errorData = await response.json().catch(() => ({}));
    const errorMessage = sanitizeErrorMessage(
      errorData?.error?.message || `HTTP ${response.status}`
    );

    const isRetryable = response.status === 429 || response.status >= 500;
    if (isRetryable && retryCount < MAX_RETRIES) {
      await delay(RETRY_DELAY_MS * (retryCount + 1));
      return sendWhatsAppMessage(phone, message, accessToken, retryCount + 1);
    }

    return { success: false, error: errorMessage };
  } catch (error) {
    if (retryCount < MAX_RETRIES) {
      await delay(RETRY_DELAY_MS * (retryCount + 1));
      return sendWhatsAppMessage(phone, message, accessToken, retryCount + 1);
    }
    return { success: false, error: sanitizeErrorMessage(error) };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const accessToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
    if (!accessToken || accessToken.length < 50) {
      safeLog("error", "WhatsApp access token not configured or malformed");
      throw new Error("WhatsApp service configuration error");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find scheduled messages that are due
    const now = new Date().toISOString();
    const { data: scheduledMessages, error: fetchError } = await supabase
      .from("messages")
      .select("*")
      .eq("status", "scheduled")
      .lte("scheduled_for", now)
      .order("scheduled_for", { ascending: true })
      .limit(5); // Process max 5 at a time to avoid timeout

    if (fetchError) {
      throw new Error(`Failed to fetch scheduled messages: ${fetchError.message}`);
    }

    if (!scheduledMessages || scheduledMessages.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: "No scheduled messages to process", processed: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    safeLog("info", `Processing ${scheduledMessages.length} scheduled message(s)`);

    const results: Array<{ messageId: string; sentCount: number; failedCount: number }> = [];

    for (const message of scheduledMessages) {
      // Update status to sending
      await supabase
        .from("messages")
        .update({ status: "sending" })
        .eq("id", message.id);

      // Get target contacts - ONLY active contacts (respects STOP status)
      let contactsQuery = supabase
        .from("contacts")
        .select("id, phone")
        .eq("active", true);

      if (message.target_group && !message.target_all) {
        contactsQuery = contactsQuery.eq("group_name", message.target_group);
      }

      const { data: contacts, error: contactsError } = await contactsQuery;

      if (contactsError || !contacts) {
        safeLog("error", `Failed to get contacts for message ${message.id}`);
        await supabase
          .from("messages")
          .update({ status: "failed", completed_at: new Date().toISOString() })
          .eq("id", message.id);
        continue;
      }

      let sentCount = 0;
      let failedCount = 0;

      // Process each contact
      for (const contact of contacts) {
        const messageWithUnsubscribe = `${message.content}\n\nReply STOP to unsubscribe`;
        const cleanedPhone = cleanPhoneNumber(contact.phone);

        const result = await sendWhatsAppMessage(
          cleanedPhone,
          messageWithUnsubscribe,
          accessToken
        );

        const status = result.success ? "sent" : "failed";

        // Log the delivery
        await supabase.from("message_logs").insert({
          message_id: message.id,
          contact_id: contact.id,
          phone: contact.phone,
          status,
          error: result.error || null,
          sent_at: result.success ? new Date().toISOString() : null,
        });

        if (result.success) {
          sentCount++;
        } else {
          failedCount++;
        }
      }

      // Update message with final status
      const finalStatus = failedCount === 0 ? "completed" : sentCount === 0 ? "failed" : "completed";

      await supabase
        .from("messages")
        .update({
          status: finalStatus,
          sent_count: sentCount,
          failed_count: failedCount,
          total_recipients: contacts.length,
          completed_at: new Date().toISOString(),
        })
        .eq("id", message.id);

      results.push({ messageId: message.id, sentCount, failedCount });
      safeLog("info", `Message ${message.id}: ${sentCount} sent, ${failedCount} failed`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        processed: results.length,
        results,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    safeLog("error", `Error processing scheduled messages: ${sanitizeErrorMessage(error)}`);
    return new Response(
      JSON.stringify({ success: false, error: sanitizeErrorMessage(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
