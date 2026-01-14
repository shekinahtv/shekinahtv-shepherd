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
}

// WhatsApp API payload format for https://wa-api.shekinahtv.live
interface WhatsAppPayload {
  number: string;
  message: string;
}

const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;
const WHATSAPP_API_URL = "https://wa-api.shekinahtv.live";

// Strip phone to numbers only (no +, no spaces, no dashes)
function cleanPhoneNumber(phone: string): string {
  return phone.replace(/\D/g, "");
}

async function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendWithRetry(
  payload: WhatsAppPayload
): Promise<{ success: boolean; error?: string }> {
  let lastError = "";

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(`${WHATSAPP_API_URL}/send-text`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const responseData = await response.json().catch(() => ({}));

      if (response.ok && responseData.success === true) {
        return { success: true };
      }

      lastError = responseData.message || responseData.error || `HTTP ${response.status}`;

      // Don't retry on 4xx errors (client errors)
      if (response.status >= 400 && response.status < 500) {
        break;
      }
    } catch (error) {
      lastError = error instanceof Error ? error.message : "Network error";
    }

    if (attempt < MAX_RETRIES) {
      await delay(RETRY_DELAY_MS * (attempt + 1));
    }
  }

  return { success: false, error: `WhatsApp delivery failed: ${lastError}` };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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
    const { messageId, contacts, content, type, mediaUrl } = body;

    if (!messageId || !contacts || !content || !type) {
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
    }> = [];

    let sentCount = 0;
    let failedCount = 0;

    // Process each contact
    for (const contact of contacts) {
      const messageWithUnsubscribe = `${content}\n\nReply STOP to unsubscribe`;

      // Clean phone number to numbers only
      const cleanedPhone = cleanPhoneNumber(contact.phone);

      const payload: WhatsAppPayload = {
        number: cleanedPhone,
        message: messageWithUnsubscribe,
      };

      console.log(`Sending to ${cleanedPhone}...`);
      const result = await sendWithRetry(payload);

      // Log the result
      await supabase.from("message_logs").insert({
        message_id: messageId,
        contact_id: contact.id,
        phone: contact.phone,
        status: result.success ? "sent" : "failed",
        error: result.error || null,
        sent_at: new Date().toISOString(),
      });

      if (result.success) {
        sentCount++;
        console.log(`✓ WhatsApp message sent to ${cleanedPhone}`);
      } else {
        failedCount++;
        console.log(`✗ Failed: ${result.error}`);
      }

      results.push({
        contactId: contact.id,
        phone: contact.phone,
        success: result.success,
        error: result.error,
      });
    }

    // Update final message status
    await supabase
      .from("messages")
      .update({
        status: "completed",
        sent_count: sentCount,
        failed_count: failedCount,
        completed_at: new Date().toISOString(),
      })
      .eq("id", messageId);

    return new Response(
      JSON.stringify({
        success: true,
        messageId,
        sentCount,
        failedCount,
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
