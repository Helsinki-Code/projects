import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Loader2, ArrowRight, Sparkles, Clock } from "lucide-react";
import { toast } from "sonner";

export default function PaymentSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [transaction, setTransaction] = useState<any>(null);
  const [creditPackages, setCreditPackages] = useState<any[]>([]);
  const [retryCount, setRetryCount] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const sessionId = searchParams.get("session_id");

  useEffect(() => {
    const initPaymentVerification = async () => {
      // Load credit packages for proper fallback display
      try {
        const packages = await firebaseAPIClient.getCreditPackages();
        setCreditPackages(packages || []);
      } catch (error) {
        console.error('Failed to load credit packages:', error);
      }

      if (sessionId) {
        checkPaymentStatus();
      } else {
        setLoading(false);
      }
    };

    initPaymentVerification();
  }, [sessionId]);

  // Retry logic for transaction lookup
  useEffect(() => {
    if (isProcessing && retryCount < 5) {
      const retryTimeout = setTimeout(() => {
        console.log(`🔄 Retrying transaction lookup (attempt ${retryCount + 1}/5)...`);
        checkPaymentStatus(true);
      }, 3000); // Wait 3 seconds between retries

      return () => clearTimeout(retryTimeout);
    }
  }, [isProcessing, retryCount]);

  const checkPaymentStatus = async (isRetry: boolean = false) => {
    try {
      if (!isRetry) {
        console.log('💳 Verifying Stripe payment session:', sessionId);
      }

      // Verify payment with Stripe
      const data = await firebaseAPIClient.verifyStripePayment(sessionId!);

      if (data.success && data.transaction) {
        // Check if we have complete transaction data
        if (data.transaction.packageName && data.transaction.totalCredits) {
          console.log('✅ Payment verification successful with complete data:', data);
          setTransaction(data.transaction);
          setIsProcessing(false);
          if (!isRetry) {
            toast.success("🎉 Payment successful! Credits have been added to your account!");
          }
        } else if (data.transaction.status === 'processing') {
          console.log('⚠️ Transaction still processing, will retry...', data);
          setIsProcessing(true);
          setRetryCount(prev => prev + 1);

          if (!isRetry) {
            toast.info("💳 Payment completed! Processing your credits...");
          }
        } else {
          // We have some transaction data but it's incomplete
          console.log('✅ Payment successful with minimal data:', data);
          setTransaction(data.transaction);
          setIsProcessing(false);
          if (!isRetry) {
            toast.success("🎉 Payment successful! Credits have been added to your account!");
          }
        }
      } else {
        console.error('❌ Payment verification failed:', data);
        setIsProcessing(false);
        if (!isRetry) {
          toast.error("Payment verification failed. Please contact support.");
        }
      }
    } catch (error: any) {
      console.error("❌ Payment verification error:", error);
      setIsProcessing(false);
      if (!isRetry) {
        toast.error("Unable to verify payment. Please contact support if your payment was processed.");
      }
    } finally {
      if (!isRetry) {
        setLoading(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-accent/5">
        <div className="text-center">
          <div className="p-4 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 w-fit mx-auto mb-4">
            <Sparkles className="h-8 w-8 text-primary animate-pulse" />
          </div>
          <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
          <p className="text-lg font-medium bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            💳 Verifying payment...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-radial px-4 py-12">
      <Card className="max-w-lg w-full bg-card/95 backdrop-blur-sm border-primary/20">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-primary/20 to-accent/20 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            🎉 Payment Successful!
          </CardTitle>
          <CardDescription>
            Your premium AI credits have been added to your AMRO Pilot account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Processing State */}
          {isProcessing && (
            <div className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg p-4 space-y-3 border border-primary/20">
              <div className="flex items-center justify-center py-4">
                <div className="text-center">
                  <Clock className="h-12 w-12 text-primary mx-auto mb-3 animate-pulse" />
                  <h3 className="text-lg font-semibold text-primary mb-2">Processing Your Credits</h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    Your payment was successful! We're adding your credits to your account.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    This usually takes a few seconds... (Attempt {retryCount}/5)
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Complete Transaction Display */}
          {transaction && !isProcessing && transaction.packageName && transaction.totalCredits && (
            <div className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg p-4 space-y-3 border border-primary/20">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Package</span>
                <span className="font-medium capitalize flex items-center gap-2">
                  {transaction.packageName}
                  <Sparkles className="h-4 w-4 text-primary" />
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Credits Purchased</span>
                <span className="font-medium text-primary">{transaction.creditsPurchased || transaction.credits_purchased}</span>
              </div>
              {(transaction.bonusCredits || transaction.bonus_credits || 0) > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Bonus Credits</span>
                  <span className="font-medium text-accent">+{transaction.bonusCredits || transaction.bonus_credits}</span>
                </div>
              )}
              <div className="pt-3 border-t border-primary/20">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Total Credits Added</span>
                  <span className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                    {transaction.totalCredits || transaction.total_credits} Credits
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Minimal Transaction Display (for incomplete data) */}
          {transaction && !isProcessing && (!transaction.packageName || !transaction.totalCredits) && (
            <div className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg p-4 space-y-3 border border-primary/20">
              <div className="text-center py-4">
                <CheckCircle className="h-12 w-12 text-primary mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-primary mb-2">Payment Completed Successfully!</h3>
                <p className="text-sm text-muted-foreground mb-2">
                  Your credits are being processed and will appear in your dashboard shortly.
                </p>
                <p className="text-xs text-muted-foreground">
                  Session ID: {sessionId}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col gap-3">
            <Button
              onClick={() => navigate("/dashboard")}
              className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
              size="lg"
            >
              <Sparkles className="mr-2 h-4 w-4" />
              Go to Dashboard
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate("/dashboard?tab=generate")}
              className="w-full border-primary/20 hover:bg-primary/5"
            >
              🚀 Start AI Article Generation
            </Button>
          </div>

          <div className="text-center space-y-2">
            <div className="p-3 bg-gradient-to-r from-primary/5 to-accent/5 rounded-lg">
              <p className="text-xs text-muted-foreground">
                ✅ Enterprise cloud infrastructure • ✅ Real Google AI integration • ✅ Secure Stripe payments
              </p>
            </div>

            <div className="text-sm text-muted-foreground">
              <p>🎉 Thank you for choosing AMRO Pilot AI!</p>
              <p className="mt-1">
                Need help? Contact support at{" "}
                <a href="mailto:support@amropilot.ai" className="text-primary hover:underline">
                  support@amropilot.ai
                </a>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}