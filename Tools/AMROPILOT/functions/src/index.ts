import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { onRequest, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onCall } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';

// Initialize Firebase Admin
initializeApp({
  storageBucket: 'amropilot-ai.firebasestorage.app',
});
const db = getFirestore();
const storage = getStorage();

// Set global options
setGlobalOptions({
  region: 'us-central1',
  maxInstances: 10,
});

// ============================================================================
// CREDIT PACKAGES - Static data endpoint
// ============================================================================

const CREDIT_PACKAGES = [
  {
    id: 'plan_1',
    name: 'Plan 1',
    credits: 10,
    bonus_credits: 0,
    price: 500.00,
    stripe_price_id: 'price_1SKFIWG8EcNVoEpv5hCyzaRR',
    description: 'Perfect for small projects',
    features: ['10 Credits', 'Basic Support'],
    is_popular: false
  },
  {
    id: 'plan_2',
    name: 'Plan 2',
    credits: 20,
    bonus_credits: 2,
    price: 1000.00,
    stripe_price_id: 'price_1SKFK0G8EcNVoEpvVaWhtbRT',
    description: 'Great for growing businesses',
    features: ['20 Credits', '2 Bonus Credits', 'Priority Support'],
    is_popular: false
  },
  {
    id: 'plan_3',
    name: 'Plan 3',
    credits: 50,
    bonus_credits: 8,
    price: 2500.00,
    stripe_price_id: 'price_1SKFKgG8EcNVoEpvcQP6MS05',
    description: 'Most popular choice',
    features: ['50 Credits', '8 Bonus Credits', 'Premium Support', 'Advanced Features'],
    is_popular: true
  },
  {
    id: 'plan_4',
    name: 'Plan 4',
    credits: 100,
    bonus_credits: 20,
    price: 5000.00,
    stripe_price_id: 'price_1SKFLGG8EcNVoEpvSoGH6SPP',
    description: 'Enterprise solution',
    features: ['100 Credits', '20 Bonus Credits', 'Dedicated Support', 'All Features', 'API Access'],
    is_popular: false
  }
];

// Get credit packages endpoint
export const getCreditPackages = onRequest({
  invoker: 'public'
}, async (req, res) => {
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
  };

  Object.entries(corsHeaders).forEach(([key, value]) => {
    res.set(key, value);
  });

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    res.status(200).json({ packages: CREDIT_PACKAGES });
  } catch (error: any) {
    res.status(500).json({ error: `Failed to fetch credit packages: ${error.message}` });
  }
});

// ============================================================================
// STRIPE PAYMENT PROCESSING - MUST be server-side
// ============================================================================

export const createStripeCheckout = onCall(
  {
    secrets: ['STRIPE_SECRET_KEY'],
    maxInstances: 10
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Must be authenticated');
    }

    const { priceId } = request.data;
    const userId = request.auth.uid;

    const selectedPackage = CREDIT_PACKAGES.find(pkg => pkg.stripe_price_id === priceId);
    if (!selectedPackage) {
      throw new HttpsError('invalid-argument', 'Invalid price ID');
    }

    try {
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

      const originHeader = (request.rawRequest?.headers?.origin as string) || '';
      const allowedOrigins = new Set([
        'https://amropilot.com',
        'https://test.amropilot.com',
        'https://amropilot-ai.web.app',
        'https://amropilot-ai.firebaseapp.com',
        'http://localhost:5173',
        'http://localhost:3000'
      ]);
      const baseUrl = allowedOrigins.has(originHeader) ? originHeader : 'https://amropilot.com';

      const session = await stripe.checkout.sessions.create({
        customer_email: request.auth.token.email,
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'gbp',
              product_data: {
                name: selectedPackage.name,
                description: `${selectedPackage.credits}${selectedPackage.bonus_credits ? ` + ${selectedPackage.bonus_credits} bonus` : ''} credits for AMRO Pilot AI`
              },
              unit_amount: Math.round(selectedPackage.price * 100)
            },
            quantity: 1
          }
        ],
        mode: 'payment',
        success_url: `${baseUrl}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${baseUrl}/dashboard`,
        metadata: {
          userId,
          credits: (selectedPackage.credits + (selectedPackage.bonus_credits || 0)).toString(),
          baseCredits: selectedPackage.credits.toString(),
          bonusCredits: (selectedPackage.bonus_credits || 0).toString(),
          packageId: selectedPackage.id
        }
      });

      return {
        success: true,
        sessionId: session.id,
        url: session.url
      };

    } catch (error: any) {
      throw new HttpsError('internal', `Failed to create checkout session: ${error.message}`);
    }
  }
);

// Stripe webhook - MUST be server-side for security
export const stripeWebhook = onRequest(
  {
    secrets: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET']
  },
  async (req, res) => {
    const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
    const sig = req.headers['stripe-signature'] as string;

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message);
      res.status(400).send(`Webhook Error: ${err.message}`);
      return;
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const { userId, credits, packageId } = session.metadata;

      if (userId && credits) {
        try {
          await db.runTransaction(async (transaction) => {
            const userRef = db.collection('users').doc(userId);
            const userDoc = await transaction.get(userRef);

            if (userDoc.exists) {
              const userData = userDoc.data();
              const currentCredits = userData?.credits || 0;
              const totalPurchased = userData?.total_credits_purchased || 0;

              transaction.update(userRef, {
                credits: currentCredits + parseInt(credits),
                total_credits_purchased: totalPurchased + parseInt(credits),
                updated_at: new Date()
              });

              transaction.create(db.collection('transactions').doc(), {
                userId,
                sessionId: session.id,
                creditsAmount: parseInt(credits),
                baseCredits: parseInt(session.metadata.baseCredits || credits),
                bonusCredits: parseInt(session.metadata.bonusCredits || '0'),
                packageName: packageId,
                status: 'completed',
                createdAt: new Date(),
                updatedAt: new Date()
              });
            }
          });

          console.log(`✅ Credits added: ${credits} for user ${userId}`);
        } catch (error) {
          console.error('Error processing payment:', error);
        }
      }
    }

    res.json({ received: true });
  }
);

// ============================================================================
// GET USER ARTICLES - Fetch user's articles with pagination
// ============================================================================

export const getUserArticles = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be authenticated');
  }

  const userId = request.auth.uid;
  const { limit = 50, offset = 0 } = request.data;

  try {
    let query = db.collection('articles')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(limit);

    if (offset > 0) {
      const offsetSnapshot = await db.collection('articles')
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .limit(offset)
        .get();

      if (!offsetSnapshot.empty) {
        const lastDoc = offsetSnapshot.docs[offsetSnapshot.docs.length - 1];
        query = query.startAfter(lastDoc);
      }
    }

    const articlesSnapshot = await query.get();

    const articles = articlesSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.() || new Date(data.createdAt || 0),
        updatedAt: data.updatedAt?.toDate?.() || new Date(data.updatedAt || 0)
      };
    });

    return { articles };
  } catch (error: any) {
    throw new HttpsError('internal', `Failed to fetch articles: ${error.message}`);
  }
});

// ============================================================================
// AUTO-DELETE EXPIRED ARTICLES - Scheduled cleanup job
// ============================================================================

export const cleanupExpiredArticles = onSchedule(
  {
    schedule: 'every 1 hours',
    timeZone: 'UTC',
  },
  async (event) => {
    console.log('🗑️ Starting cleanup of expired articles...');

    try {
      const now = new Date();

      const expiredArticlesQuery = await db.collection('articles')
        .where('expiresAt', '<=', now)
        .where('autoDeleteScheduled', '==', true)
        .limit(100)
        .get();

      if (expiredArticlesQuery.empty) {
        console.log('✅ No expired articles to delete');
        return;
      }

      console.log(`🗑️ Found ${expiredArticlesQuery.docs.length} expired articles`);

      const batch = db.batch();
      const storageDeletePromises = [];

      for (const doc of expiredArticlesQuery.docs) {
        const articleData = doc.data();

        // Delete from Firestore
        batch.delete(doc.ref);

        // Delete PDF from Storage
        if (articleData.pdfPath) {
          try {
            const bucket = storage.bucket('amropilot-ai.firebasestorage.app');
            const file = bucket.file(articleData.pdfPath);
            storageDeletePromises.push(
              file.delete().catch((err: any) => {
                console.warn(`⚠️ Could not delete PDF ${articleData.pdfPath}:`, err.message);
              })
            );
          } catch (error) {
            console.warn(`⚠️ Error deleting PDF for article ${doc.id}:`, error);
          }
        }

        console.log(`🗑️ Scheduled deletion: ${articleData.title} (ID: ${doc.id})`);
      }

      await batch.commit();
      await Promise.all(storageDeletePromises);

      console.log(`✅ Successfully deleted ${expiredArticlesQuery.docs.length} expired articles and PDFs`);
    } catch (error: any) {
      console.error('❌ Error during cleanup:', error);
      throw error;
    }
  }
);
