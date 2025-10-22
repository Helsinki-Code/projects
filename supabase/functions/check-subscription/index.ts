import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", { 
      apiVersion: "2025-08-27.basil" 
    });
    
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    logStep("Customer search result", {
      email: user.email,
      customersFound: customers.data.length,
      customerIds: customers.data.map((c: any) => c.id),
      customerDetails: customers.data.map((c: any) => ({
        id: c.id,
        email: c.email,
        created: c.created ? new Date(c.created * 1000).toISOString() : null,
        metadata: c.metadata
      }))
    });

    if (customers.data.length === 0) {
      logStep("No customer found - returning not subscribed");
      return new Response(JSON.stringify({
        subscribed: false,
        maxBots: 0,
        plan: null,
        planName: null
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerId = customers.data[0].id;
    logStep("Found Stripe customer", { customerId });

    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "active",
      limit: 1,
    });

    logStep("Subscription search result", {
      customerId,
      activeSubscriptions: subscriptions.data.length,
      subscriptionIds: subscriptions.data.map((s: any) => s.id),
      subscriptionStatuses: subscriptions.data.map((s: any) => s.status),
      priceIds: subscriptions.data.flatMap((s: any) => s.items.data.map((item: any) => item.price.id)),
      subscriptionDetails: subscriptions.data.map((s: any) => ({
        id: s.id,
        status: s.status,
        created: s.created ? new Date(s.created * 1000).toISOString() : null,
        current_period_start: s.current_period_start ? new Date(s.current_period_start * 1000).toISOString() : null,
        current_period_end: s.current_period_end ? new Date(s.current_period_end * 1000).toISOString() : null,
        metadata: s.metadata,
        items: s.items.data.map((item: any) => ({
          price_id: item.price.id,
          product_name: item.price.nickname || 'unnamed'
        }))
      }))
    });

    const hasActiveSub = subscriptions.data.length > 0;
    let subscriptionEnd = null;
    let maxBots = 0;
    let planName = null;
    let planType = null;

    if (hasActiveSub) {
      const subscription = subscriptions.data[0];
      if (subscription.current_period_end && subscription.current_period_end > 0) {
        subscriptionEnd = new Date(subscription.current_period_end * 1000).toISOString();
      }

      // Get plan information from subscription metadata
      const metadata = subscription.metadata || {};
      planType = metadata.plan || 'unknown';
      planName = metadata.planName || 'Unknown Plan';

      // Set maxBots based on plan type
      switch (planType) {
        case 'small-business':
          maxBots = 3;
          break;
        case 'professional':
          maxBots = 10;
          break;
        default:
          // Fallback for legacy subscriptions - check price IDs from subscription items
          const priceIds = subscription.items.data.map((item: any) => item.price.id);
          if (priceIds.includes('price_1SK972G8EcNVoEpvAuOycGqj')) {
            // Small business recurring price
            maxBots = 3;
            planType = 'small-business';
            planName = 'Small Business';
          } else if (priceIds.includes('price_1SK9TBG8EcNVoEpv4Ki7ykcE')) {
            // Professional recurring price
            maxBots = 10;
            planType = 'professional';
            planName = 'Professional';
          } else {
            // OLD SUBSCRIPTION - BLOCK IT COMPLETELY
            logStep("🚫 OLD SUBSCRIPTION BLOCKED", {
              priceIds: priceIds,
              subscriptionId: subscription.id,
              customerEmail: user.email
            });

            return new Response(JSON.stringify({
              subscribed: false,
              maxBots: 0,
              plan: null,
              planName: null
            }), {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
              status: 200,
            });
          }
      }

      logStep("Active subscription found", {
        subscriptionId: subscription.id,
        endDate: subscriptionEnd,
        maxBots,
        planType,
        planName,
        status: subscription.status,
        metadata
      });
    } else {
      logStep("No active subscription found");
    }

    return new Response(JSON.stringify({
      subscribed: hasActiveSub,
      subscription_end: subscriptionEnd,
      maxBots: maxBots,
      plan: planType,
      planName: planName
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
