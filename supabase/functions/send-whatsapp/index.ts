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

const META_API_BASE = "https://graph.facebook.com/v22.0";
const PHONE_NUMBER_ID = "999253879931638";

// Strip phone to digits only (no +, no spaces, no dashes)
function cleanPhoneNumber(phone: string): string {
  return phone.replace(/\D/g, "");
}

async function sendWhatsAppMessage(
  phone: string,
  message: string,
  accessToken: string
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
          text: {
            body: message,
          },
        }),
      }
    );

    if (response.status === 200) {
      return { success: true };
    }

    const errorData = await response.json().catch(() => ({}));
    const errorMessage =
      errorData?.error?.message ||
      errorData?.error?.error_user_msg ||
      `HTTP ${response.status}`;

    return { success: false, error: errorMessage };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Network error",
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
    const { messageId, contacts, content } = body;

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
    }> = [];

    let sentCount = 0;
    let failedCount = 0;

    // Process each contact
    for (const contact of contacts) {
      const messageWithUnsubscribe = `${content}\n\nReply STOP to unsubscribe`;
      const cleanedPhone = cleanPhoneNumber(contact.phone);

      console.log(`Sending to ${cleanedPhone}...`);
      const result = await sendWhatsAppMessage(
        cleanedPhone,
        messageWithUnsubscribe,
        accessToken
      );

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
