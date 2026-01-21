import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Create service role client for token operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Verify auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create a client with the user's token to check admin role
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Verify user has admin privileges
    const { data: isAdmin, error: adminError } = await supabaseUser.rpc('is_admin');
    
    if (adminError || !isAdmin) {
      console.warn("Non-admin user attempted to update WhatsApp token", { userId: user.id });
      return new Response(
        JSON.stringify({ success: false, error: "Admin privileges required" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse request body
    const body = await req.json();
    const { token: newToken } = body;

    if (!newToken || typeof newToken !== "string") {
      return new Response(
        JSON.stringify({ success: false, error: "Token is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate token format (basic validation)
    if (newToken.length < 50) {
      return new Response(
        JSON.stringify({ success: false, error: "Token appears to be invalid (too short)" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Test the token with Meta API before saving
    const testResponse = await fetch(
      "https://graph.facebook.com/v22.0/me?access_token=" + encodeURIComponent(newToken)
    );

    if (!testResponse.ok) {
      const errorData = await testResponse.json().catch(() => ({}));
      console.error("Token validation failed:", errorData?.error?.message || "Unknown error");
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: "Token validation failed. Please check the token and try again." 
        }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Note: In production, this would update the secret in your secrets management system
    // For now, we'll store a reference that the token was updated
    // The actual secret update happens through Lovable Cloud secrets management
    
    console.log("WhatsApp access token update requested by admin:", user.email);
    console.log("Token validated successfully with Meta API");

    // Since we can't directly update Supabase secrets from an edge function,
    // we log the success and inform the admin to use Lovable Cloud secrets management
    // In a production setup, you might use a vault service or external secrets manager

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Token validated successfully. Please update the WHATSAPP_ACCESS_TOKEN secret in Lovable Cloud settings to apply this change permanently.",
        validated: true
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in update-whatsapp-token function:", error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error instanceof Error ? error.message : "Unknown error" 
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
