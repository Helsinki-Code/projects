import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { auth, db } from "@/lib/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, updateDoc, increment, addDoc, collection } from "firebase/firestore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  LogOut,
  CreditCard,
  FileText,
  TrendingUp,
  Sparkles,
  User as UserIcon,
  BarChart3,
  CheckCircle2
} from "lucide-react";
import { UrlAnalyzer } from "@/components/dashboard/UrlAnalyzer";
import { KeywordResearchPro } from "@/components/dashboard/KeywordResearchPro";
import { ArticleGeneratorWrapper } from "@/components/dashboard/ArticleGeneratorWrapper";
import { ArticleList } from "@/components/dashboard/ArticleList";
import { CreditPurchase } from "@/components/dashboard/CreditPurchase";
import { StoredKeywords } from "@/components/dashboard/StoredKeywords";
import { RankingTracker } from "@/components/dashboard/RankingTracker";
import { LobeSEO } from "@/components/dashboard/LobeSEO";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { DashboardOverview } from "@/components/dashboard/DashboardOverview";
import { ArticleGeneratorWorkflow } from "@/components/dashboard/ArticleGeneratorWorkflow";

interface FirebaseUser {
  id: string;
  email: string;
  fullName?: string;
}

interface FirebaseProfile {
  id: string;
  email: string;
  fullName: string | null;
  credits: number;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<FirebaseProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [currentCrawlId, setCurrentCrawlId] = useState<string | null>(() => {
    // Persist crawl ID in localStorage
    return localStorage.getItem('currentCrawlId');
  });
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>(() => {
    // Persist selected keywords in localStorage
    const stored = localStorage.getItem('selectedKeywords');
    return stored ? JSON.parse(stored) : [];
  });

  useEffect(() => {
    // Listen for Auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      try {
        if (firebaseUser) {
          // User is signed in
          console.log('🔥 User authenticated:', firebaseUser.email);
          const user: FirebaseUser = {
            id: firebaseUser.uid,
            email: firebaseUser.email || '',
            fullName: firebaseUser.displayName || ''
          };
          setUser(user);

          // Fetch user profile
          try {
            const profile = await firebaseAPIClient.getUserProfile();
            setProfile(profile);
            console.log('✅ Profile loaded:', profile);
          } catch (error) {
            console.error('Failed to fetch profile:', error);
            toast.error('Failed to load user profile');
          }
        } else {
          // User is signed out
          console.log('🚫 No user authenticated');
          setUser(null);
          setProfile(null);
          navigate('/');
        }
      } catch (error) {
        console.error('Auth state change error:', error);
        setUser(null);
        setProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  // Handle payment success from direct Stripe redirects
  useEffect(() => {
    const handlePaymentSuccess = async () => {
      const paymentStatus = searchParams.get("payment");
      const planId = searchParams.get("plan");
      const sessionId = searchParams.get("session_id");

      if (paymentStatus === "success" && planId && sessionId) {
        console.log(`🎉 Payment success detected! Plan: ${planId}, Session: ${sessionId}`);

        try {
          // Get the credit package details
          const packages = await firebaseAPIClient.getCreditPackages();
          const purchasedPackage = packages.find((pkg: any) => pkg.id === planId);

          if (purchasedPackage && user) {
            const totalCredits = purchasedPackage.credits + (purchasedPackage.bonus_credits || 0);

            console.log(`💳 Adding ${totalCredits} credits directly to user ${user.id}`);

            // DIRECT FIRESTORE UPDATE - NO FUNCTIONS!
            const userRef = doc(db, 'users', user.id);

            await updateDoc(userRef, {
              credits: increment(totalCredits),
              total_credits_purchased: increment(totalCredits),
              updated_at: new Date()
            });

            // Add transaction record
            await addDoc(collection(db, 'transactions'), {
              userId: user.id,
              sessionId: sessionId,
              creditsAmount: totalCredits,
              baseCredits: purchasedPackage.credits,
              bonusCredits: purchasedPackage.bonus_credits || 0,
              packageName: purchasedPackage.name,
              status: 'completed',
              createdAt: new Date(),
              updatedAt: new Date()
            });

            toast.success(
              `🎉 Payment Successful! ${totalCredits} credits have been added to your account.`,
              { duration: 5000 }
            );

            // Refresh profile to get updated credit balance
            await fetchProfile();

            // Clean up URL parameters
            setSearchParams({});

            console.log(`✅ Credits added directly to Firestore: ${totalCredits} credits for user ${user.id}`);
          } else {
            console.warn(`⚠️ Package not found for plan: ${planId} or user not available`);
            toast.success("Payment successful! Your credits will be processed shortly.");
          }
        } catch (error) {
          console.error("❌ Error processing payment success:", error);
          toast.error("Payment successful but failed to add credits. Please contact support.");
        }
      }
    };

    if (user && profile) {
      handlePaymentSuccess();
    }
  }, [searchParams, user, profile, setSearchParams]);

  const fetchProfile = async () => {
    try {
      console.log('🔄 Refreshing profile...');
      const profile = await firebaseAPIClient.getUserProfile();
      setProfile(profile);
      console.log('✅ Profile refreshed:', profile);

      // DEBUG: Check if credits field exists and what value it has
      console.log('🔍 Profile credits value:', profile?.credits);
      console.log('🔍 Profile credits type:', typeof profile?.credits);

    } catch (error) {
      console.error("Error fetching profile:", error);
      toast.error("Failed to load profile");
    }
  };

  const handleSignOut = async () => {
    try {
      console.log('🚪 Signing out...');
      await signOut(auth);
      navigate("/");
      toast.success("Signed out successfully");
    } catch (error) {
      console.error("Error signing out:", error);
      toast.error("Failed to sign out");
    }
  };

  const handleCrawlComplete = (crawlId: string) => {
    setCurrentCrawlId(crawlId);
    localStorage.setItem('currentCrawlId', crawlId);
    // Stay in Article Generator tab to show keyword selection
    setActiveTab("generate");
  };

  const handleKeywordsSelected = (keywords: string[]) => {
    setSelectedKeywords(keywords);
    localStorage.setItem('selectedKeywords', JSON.stringify(keywords));
    setActiveTab("generate");
  };

  const handleCreditsUpdated = () => {
    fetchProfile();
  };

  // Clear stored data when generation completes
  const handleGenerationComplete = () => {
    localStorage.removeItem('currentCrawlId');
    localStorage.removeItem('selectedKeywords');
    setCurrentCrawlId(null);
    setSelectedKeywords([]);
    setActiveTab("articles");
  };

  const stats = [
    {
      label: "Available Credits",
      value: profile?.credits || 0,
      icon: CreditCard,
      color: "text-primary",
    },
    {
      label: "Articles Generated",
      value: "0",
      icon: FileText,
      color: "text-accent",
    },
    {
      label: "Keywords Analyzed",
      value: "0",
      icon: TrendingUp,
      color: "text-success",
    },
    {
      label: "Success Rate",
      value: "100%",
      icon: CheckCircle2,
      color: "text-warning",
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <DashboardLayout
      isAdmin={false}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      user={user}
      profile={profile}
      onSignOut={handleSignOut}
    >
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, index) => (
          <Card key={index} className="bg-card/50 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold mt-1">{stat.value}</p>
                </div>
                <stat.icon className={`h-8 w-8 ${stat.color} opacity-80`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content Area - Conditional rendering without wrapper Card for overview */}
      {activeTab === "overview" ? (
        <DashboardOverview
          userId={user?.id || ""}
          profile={profile}
          onTabChange={setActiveTab}
        />
      ) : (
        <Card className="bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>
              {activeTab === "generate" && "Article Generator"}
              {activeTab === "keywords" && "My Keywords"}
              {activeTab === "rankings" && "Ranking Tracker"}
              {activeTab === "articles" && "My Articles"}
              {activeTab === "credits" && "Credit Management"}
            </CardTitle>
            <CardDescription>
              {activeTab === "generate" && "Automated workflow: Analyze URLs → Extract Keywords → Generate Articles"}
              {activeTab === "keywords" && "View and manage your stored keyword library"}
              {activeTab === "rankings" && "Monitor your search engine rankings with real-time data"}
              {activeTab === "articles" && "View and manage your generated content"}
              {activeTab === "credits" && "Purchase and manage your credits"}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            {activeTab === "generate" && (
              <ArticleGeneratorWorkflow
                userId={user?.id || ""}
                userCredits={profile?.credits || 0}
                onCreditsUsed={fetchProfile}
                onGenerationComplete={handleGenerationComplete}
                currentCrawlId={currentCrawlId}
                selectedKeywords={selectedKeywords}
                onCrawlComplete={handleCrawlComplete}
                onKeywordsSelected={handleKeywordsSelected}
              />
            )}

            {activeTab === "keywords" && (
              <StoredKeywords
                userId={user?.id || ""}
                userCredits={profile?.credits || 0}
                onCreditsUsed={fetchProfile}
              />
            )}

            {activeTab === "rankings" && (
              <RankingTracker userId={user?.id || ""} />
            )}

            {activeTab === "articles" && (
              <ArticleList userId={user?.id || ""} />
            )}

            {activeTab === "credits" && (
              <CreditPurchase
                userId={user?.id || ""}
                currentCredits={profile?.credits || 0}
                onCreditsUpdated={handleCreditsUpdated}
              />
            )}
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}
