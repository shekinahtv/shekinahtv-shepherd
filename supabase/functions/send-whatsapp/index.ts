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

const META_API_BASE = "https://graph.facebook.com/v22.0";
const PHONE_NUMBER_ID = "999253879931638";
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

// Strip phone to digits only (no +, no spaces, no dashes)
function cleanPhoneNumber(phone: string): string {
  return phone.replace(/\D/g, "");
}

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendWhatsAppMessage(
  phone: string,
  message: string,
  accessToken: string,
  retryCount = 0
): Promise<{ success: boolean; error?: string; retried?: boolean }> {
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
          text: {
            body: message,
          },
        }),
      }
    );

    if (response.status === 200) {
      return { success: true, retried: retryCount > 0 };
    }

    const errorData = await response.json().catch(() => ({}));
    const errorMessage =
      errorData?.error?.message ||
      errorData?.error?.error_user_msg ||
      `HTTP ${response.status}`;

    // Retry on transient errors (rate limits, server errors)
    const isRetryable =
      response.status === 429 ||
      response.status >= 500 ||
      errorMessage.includes("temporarily");

    if (isRetryable && retryCount < MAX_RETRIES) {
      console.log(`Retrying (${retryCount + 1}/${MAX_RETRIES}) for ${phone}...`);
      await delay(RETRY_DELAY_MS * (retryCount + 1));
      return sendWhatsAppMessage(phone, message, accessToken, retryCount + 1);
    }

    return { success: false, error: errorMessage, retried: retryCount > 0 };
  } catch (error) {
    // Retry on network errors
    if (retryCount < MAX_RETRIES) {
      console.log(`Network retry (${retryCount + 1}/${MAX_RETRIES}) for ${phone}...`);
      await delay(RETRY_DELAY_MS * (retryCount + 1));
      return sendWhatsAppMessage(phone, message, accessToken, retryCount + 1);
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : "Network error",
      retried: retryCount > 0,
    };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const accessToken = Deno.env.get("WHATSAPP_ACCESS_TOKEN");
    if (!accessToken) {
      throw new Error("WhatsApp access token not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error("Unauthorized");
    }

    const body: SendRequest = await req.json();
    const { messageId, contacts, content, retryFailedOnly } = body;

    if (!messageId || !contacts || !content) {
      throw new Error("Missing required fields");
    }

    // Update message status to sending
    await supabase
      .from("messages")
      .update({ status: "sending" })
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

    // Process each contact
    for (const contact of contactsToProcess) {
      const messageWithUnsubscribe = `${content}\n\nReply STOP to unsubscribe`;
      const cleanedPhone = cleanPhoneNumber(contact.phone);

      console.log(`Sending to ${cleanedPhone}...`);
      const result = await sendWhatsAppMessage(
        cleanedPhone,
        messageWithUnsubscribe,
        accessToken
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
        console.log(`✓ WhatsApp message sent to ${cleanedPhone}${result.retried ? " (after retry)" : ""}`);
      } else {
        failedCount++;
        console.log(`✗ Failed: ${result.error}`);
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
        results,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in send-whatsapp function:", error);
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
