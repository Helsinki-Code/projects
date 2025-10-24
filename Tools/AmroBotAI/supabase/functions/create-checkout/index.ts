import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Pricing configuration for AmroBOT AI
const PRICING_PLANS = {
  'small-business': {
    name: 'Small Business',
    setupFee: 10000, // £100.00 in pence
    recurringPrice: 9900, // £99.00 in pence
    currency: 'gbp',
    maxBots: 3,
    features: [
      'Up to 3 AI chatbots',
      'Basic customization',
      'Email support',
      'Standard analytics'
    ]
  },
  'professional': {
    name: 'Professional',
    setupFee: 20000, // £200.00 in pence
    recurringPrice: 29900, // £299.00 in pence
    currency: 'gbp',
    maxBots: 10,
    features: [
      'Up to 10 AI chatbots',
      'Advanced customization',
      'Priority support',
      'Advanced analytics',
      'API access'
    ]
  }
  // Enterprise is handled separately with contact form
};

const logStep = (step: string, details?: any) => {
  const timestamp = new Date().toISOString();
  const detailsStr = details ? ` - ${JSON.stringify(details, null, 2)}` : '';
  console.log(`[CREATE-CHECKOUT] ${timestamp} ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("🚀 Creating checkout session");

    // Parse request body
    const { plan } = await req.json();
    logStep("📋 Request parsed", { plan });

    // Validate plan
    if (!plan || !PRICING_PLANS[plan as keyof typeof PRICING_PLANS]) {
      logStep("❌ Invalid plan provided", { providedPlan: plan, availablePlans: Object.keys(PRICING_PLANS) });
      return new Response(JSON.stringify({
        error: "Invalid plan selected",
        availablePlans: Object.keys(PRICING_PLANS),
        providedPlan: plan
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      });
    }

    const planConfig = PRICING_PLANS[plan as keyof typeof PRICING_PLANS];
    logStep("✅ Plan validated", planConfig);

    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Authenticate user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      logStep("❌ No authorization header");
      return new Response(JSON.stringify({ error: "Authentication required" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: authError } = await supabaseClient.auth.getUser(token);

    if (authError || !userData.user) {
      logStep("❌ Authentication failed", { error: authError?.message });
      return new Response(JSON.stringify({ error: "Authentication failed" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 401,
      });
    }

    const user = userData.user;
    logStep("👤 User authenticated", { userId: user.id, email: user.email });

    // Initialize Stripe
    const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY") || "", {
      apiVersion: "2025-08-27.basil"
    });

    // Create or retrieve Stripe customer
    let customer: Stripe.Customer;
    const existingCustomers = await stripe.customers.list({
      email: user.email!,
      limit: 1
    });

    if (existingCustomers.data.length > 0) {
      customer = existingCustomers.data[0];
      logStep("🔍 Existing customer found", { customerId: customer.id });
    } else {
      customer = await stripe.customers.create({
        email: user.email!,
        metadata: {
          supabase_user_id: user.id,
          plan: plan,
          created_via: 'amrobotai_signup'
        }
      });
      logStep("✨ New customer created", { customerId: customer.id });
    }

    // Check for existing active subscriptions
    const existingSubscriptions = await stripe.subscriptions.list({
      customer: customer.id,
      status: 'active',
      limit: 10
    });

    if (existingSubscriptions.data.length > 0) {
      logStep("⚠️ Found existing subscriptions - checking if they should be cancelled", {
        subscriptionCount: existingSubscriptions.data.length,
        subscriptionIds: existingSubscriptions.data.map(s => s.id),
        priceIds: existingSubscriptions.data.flatMap(s => s.items.data.map(item => item.price.id))
      });

      // Cancel old/legacy subscriptions that don't match our current pricing
      const validPriceIds = ['price_1SK972G8EcNVoEpvAuOycGqj', 'price_1SK9TBG8EcNVoEpv4Ki7ykcE']; // Our current monthly price IDs
      let hasValidSubscription = false;

      for (const subscription of existingSubscriptions.data) {
        const subscriptionPriceIds = subscription.items.data.map(item => item.price.id);
        const isValidSubscription = subscriptionPriceIds.some(priceId => validPriceIds.includes(priceId));

        if (isValidSubscription) {
          hasValidSubscription = true;
          logStep("✅ Found valid current subscription", { subscriptionId: subscription.id });
        } else {
          // Cancel old/legacy subscription
          try {
            await stripe.subscriptions.cancel(subscription.id);
            logStep("🗑️ Cancelled old subscription", {
              subscriptionId: subscription.id,
              priceIds: subscriptionPriceIds
            });
          } catch (cancelError: any) {
            logStep("❌ Failed to cancel old subscription", {
              subscriptionId: subscription.id,
              error: cancelError.message
            });
          }
        }
      }

      if (hasValidSubscription) {
        logStep("⚠️ Customer already has valid active subscription");
        return new Response(JSON.stringify({
          error: "You already have an active subscription for this pricing plan",
          redirectTo: "/dashboard"
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 400,
        });
      }

      logStep("✅ Old subscriptions cancelled, proceeding with new checkout");
    }

    // Get origin for success/cancel URLs
    const origin = req.headers.get("origin") || "https://amrobotai.com";
    const successUrl = `${origin}/dashboard?payment=success&plan=${plan}`;
    const cancelUrl = `${origin}/pricing?payment=cancelled`;

    logStep("🔗 URLs configured", { origin, successUrl, cancelUrl });

    // Create line items for setup fee + subscription
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];

    // Add setup fee as one-time payment
    lineItems.push({
      price_data: {
        currency: planConfig.currency,
        product_data: {
          name: `${planConfig.name} - Setup Fee`,
          description: `One-time setup fee for ${planConfig.name} plan`,
          metadata: {
            type: 'setup_fee',
            plan: plan
          }
        },
        unit_amount: planConfig.setupFee,
      },
      quantity: 1,
    });

    // Add subscription as recurring payment
    lineItems.push({
      price_data: {
        currency: planConfig.currency,
        product_data: {
          name: `${planConfig.name} Subscription`,
          description: `Monthly subscription for ${planConfig.name} plan - Up to ${planConfig.maxBots} chatbots`,
          metadata: {
            type: 'subscription',
            plan: plan,
            max_bots: planConfig.maxBots.toString()
          }
        },
        unit_amount: planConfig.recurringPrice,
        recurring: {
          interval: 'month',
          interval_count: 1
        },
      },
      quantity: 1,
    });

    logStep("💰 Line items created", {
      setupFee: `£${(planConfig.setupFee / 100).toFixed(2)}`,
      monthly: `£${(planConfig.recurringPrice / 100).toFixed(2)}`,
      itemCount: lineItems.length
    });

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      customer: customer.id,
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'subscription', // This handles both one-time and recurring items
      success_url: successUrl,
      cancel_url: cancelUrl,
      allow_promotion_codes: true,
      billing_address_collection: 'auto',
      customer_update: {
        address: 'auto',
        name: 'auto'
      },
      metadata: {
        user_id: user.id,
        user_email: user.email!,
        plan: plan,
        setup_fee: planConfig.setupFee.toString(),
        monthly_price: planConfig.recurringPrice.toString(),
        max_bots: planConfig.maxBots.toString(),
        created_via: 'amrobotai_checkout'
      },
      subscription_data: {
        metadata: {
          user_id: user.id,
          plan: plan,
          max_bots: planConfig.maxBots.toString(),
          created_via: 'amrobotai'
        }
      }
    });

    logStep("🎯 Checkout session created", {
      sessionId: session.id,
      sessionUrl: session.url?.substring(0, 50) + "...",
      customerId: customer.id,
      mode: session.mode
    });

    return new Response(JSON.stringify({
      sessionId: session.id,
      url: session.url,
      plan: planConfig.name,
      setupFee: `£${(planConfig.setupFee / 100).toFixed(2)}`,
      monthlyFee: `£${(planConfig.recurringPrice / 100).toFixed(2)}`,
      maxBots: planConfig.maxBots,
      customerId: customer.id
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error: any) {
    logStep("💥 ERROR occurred", {
      message: error?.message || String(error),
      type: error?.type || 'unknown',
      stack: error?.stack?.split('\n').slice(0, 3) // First 3 lines of stack
    });

    // Handle specific Stripe errors
    if (error?.type?.startsWith('Stripe')) {
      return new Response(JSON.stringify({
        error: "Payment processing error",
        details: error.message,
        type: error.type
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      });
    }

    return new Response(JSON.stringify({
      error: "Internal server error",
      message: error?.message || String(error),
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});