import { useState, useEffect } from "react";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CreditCard, Check, Loader2 } from "lucide-react";

interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  price: number;
  stripe_price_id: string;
  bonus_credits?: number;
  is_popular?: boolean;
  features?: string[];
  description?: string;
}

interface CreditPurchaseProps {
  userId: string;
  currentCredits: number;
  onCreditsUpdated: () => void;
}

export function CreditPurchase({ userId, currentCredits, onCreditsUpdated }: CreditPurchaseProps) {
  const [selectedPackage, setSelectedPackage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      console.log('🔥 Fetching REAL credit packages');
      const packages = await firebaseAPIClient.getCreditPackages();
      console.log('🔍 Loaded packages:', packages);
      console.log('🔍 First package stripe_price_id:', packages[0]?.stripe_price_id);
      setPackages(packages);
    } catch (error) {
      console.error('Error fetching packages:', error);
      toast.error('Failed to load credit packages');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePurchase = async (pkg: CreditPackage) => {
    setIsProcessing(true);
    setSelectedPackage(pkg.id);

    try {
      console.log(`🔥 Processing DIRECT Stripe purchase for: ${pkg.name} (${pkg.stripe_price_id})`);

      // Direct Stripe payment links mapping
      const paymentLinks = {
        'price_1SKFIWG8EcNVoEpv5hCyzaRR': 'https://buy.stripe.com/test_28E3cvdo2cvOdAh9D08k80o', // Plan 1
        'price_1SKFK0G8EcNVoEpvVaWhtbRT': 'https://buy.stripe.com/test_9B69AT4RwcvOcwd16u8k80p', // Plan 2
        'price_1SKFKgG8EcNVoEpvcQP6MS05': 'https://buy.stripe.com/test_00w7sLabQ53m9k1aH48k80q', // Plan 3
        'price_1SKFLGG8EcNVoEpvSoGH6SPP': 'https://buy.stripe.com/test_9B6fZhabQ7bu8fX6qO8k80r'  // Plan 4
      };

      const checkoutUrl = paymentLinks[pkg.stripe_price_id as keyof typeof paymentLinks];

      if (!checkoutUrl) {
        throw new Error(`Payment link not found for price ID: ${pkg.stripe_price_id}`);
      }

      console.log(`✅ Redirecting to Stripe checkout: ${checkoutUrl}`);
      toast.success("Redirecting to Stripe checkout...", { duration: 2000 });

      // Redirect to Stripe payment page
      window.location.href = checkoutUrl;

    } catch (error) {
      console.error("Purchase error:", error);
      toast.error("Failed to process payment. Please try again.");
      setIsProcessing(false);
      setSelectedPackage(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-2xl font-bold mb-2 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          🔥 Premium AI-Powered Credits
        </h3>
        <p className="text-muted-foreground">
          Premium enterprise-grade AI content generation • Real Google AI • SERP API • No subscriptions
        </p>
        <div className="mt-4 space-y-1 text-sm text-muted-foreground">
          <p>✅ Advanced AI article generation with latest models</p>
          <p>✅ SERP API keyword research with real search volume data</p>
          <p>✅ Premium website analysis and crawling</p>
          <p>✅ Enterprise-grade cloud infrastructure</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {packages.map((pkg) => {
          const totalCredits = pkg.credits + (pkg.bonus_credits || 0);
          const pricePerCredit = pkg.price / totalCredits;
          const features = Array.isArray(pkg.features) ? pkg.features : [];
          
          return (
            <Card
              key={pkg.id}
              className={`relative ${pkg.is_popular ? "ring-2 ring-primary bg-gradient-to-br from-primary/5 to-accent/5" : "border-primary/20"}`}
            >
              {pkg.is_popular && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-primary to-accent">
                  🔥 Most Popular
                </Badge>
              )}
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {pkg.name}
                  <Badge variant="secondary" className="text-xs">Premium</Badge>
                </CardTitle>
                <div className="space-y-1">
                  <p className="text-3xl font-bold text-primary">£{pkg.price.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Premium AI Credits</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="font-semibold">
                    {totalCredits} Credits Total
                  </div>
                  {pkg.bonus_credits > 0 && (
                    <div className="text-muted-foreground">
                      {pkg.credits} base + {pkg.bonus_credits} bonus
                    </div>
                  )}
                  <div className="text-muted-foreground">
                    £{pricePerCredit.toFixed(2)} per credit
                  </div>
                </div>

                {features.length > 0 && (
                  <ul className="space-y-2">
                    {features.map((feature: any, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <Button
                  className={`w-full ${pkg.is_popular ? "bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90" : ""}`}
                  onClick={() => handlePurchase(pkg)}
                  disabled={isProcessing}
                  variant={pkg.is_popular ? "default" : "outline"}
                >
                  {isProcessing && selectedPackage === pkg.id ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing with Stripe...
                    </>
                  ) : (
                    <>
                      🔥 Buy {totalCredits} Premium AI Credits
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            Your Premium AI Credits
            <Badge className="bg-gradient-to-r from-primary to-accent text-white">Live Balance</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold text-primary">{currentCredits} Credits Available</p>
          <p className="text-sm text-muted-foreground mt-2">
            ✅ Enterprise cloud infrastructure • ✅ Advanced AI processing • ✅ SERP API access
          </p>
        </CardContent>
      </Card>
    </div>
  );
}