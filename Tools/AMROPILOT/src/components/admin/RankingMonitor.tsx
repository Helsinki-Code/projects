import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Target, TrendingUp, BarChart3, Sparkles, AlertCircle, Activity } from 'lucide-react';
import { toast } from 'sonner';

interface RankingMonitorProps {
  adminUserId: string;
}

export function RankingMonitor({ adminUserId }: RankingMonitorProps) {
  const handleComingSoonClick = () => {
    toast.info('🔥 Firebase Ranking Monitor is coming soon! Focus on AI article generation for now.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            🔥 Firebase Ranking Monitor
          </h2>
          <p className="text-muted-foreground">Enterprise ranking tracking with Firebase infrastructure</p>
        </div>
        <Button
          onClick={handleComingSoonClick}
          className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
        >
          <Sparkles className="h-4 w-4 mr-2" />
          Coming Soon
        </Button>
      </div>

      {/* Stats Overview - Firebase placeholders */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Keywords</p>
                <p className="text-2xl font-bold text-primary">0</p>
                <p className="text-xs text-muted-foreground">Via Firebase</p>
              </div>
              <Target className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-accent/5 to-accent/10 border-accent/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Keywords</p>
                <p className="text-2xl font-bold text-accent">0</p>
                <p className="text-xs text-muted-foreground">Real SERP tracking</p>
              </div>
              <Activity className="h-8 w-8 text-accent" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Top 10 Rankings</p>
                <p className="text-2xl font-bold text-primary">0</p>
                <p className="text-xs text-muted-foreground">No simulation</p>
              </div>
              <TrendingUp className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-accent/5 to-primary/5 border-accent/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Improved</p>
                <p className="text-2xl font-bold text-accent">0</p>
                <p className="text-xs text-muted-foreground">Real rankings</p>
              </div>
              <BarChart3 className="h-8 w-8 text-accent" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Status Card */}
      <Card className="bg-gradient-to-br from-card to-card/80 border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Firebase Ranking Monitor
          </CardTitle>
          <CardDescription>Enterprise ranking tracking with Firebase</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert className="border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
            <AlertCircle className="h-4 w-4 text-primary" />
            <AlertDescription className="text-sm">
              <div className="space-y-3">
                <p className="font-medium text-primary">
                  🚧 Firebase Ranking Monitor Integration in Progress
                </p>
                <p className="text-muted-foreground">
                  The ranking monitor is being rebuilt with Firebase Cloud Functions to provide:
                </p>
                <ul className="text-sm text-muted-foreground space-y-1 ml-4 list-disc">
                  <li>✅ Real SERP API integration for accurate ranking data</li>
                  <li>✅ Real-time Firebase Firestore storage</li>
                  <li>✅ Enterprise-grade Firebase infrastructure</li>
                  <li>✅ No simulation code - 100% real ranking monitoring</li>
                  <li>✅ Multi-device and multi-country tracking</li>
                  <li>✅ Advanced ranking analytics with charts</li>
                  <li>✅ User filtering and search capabilities</li>
                </ul>
                <p className="text-sm font-medium text-primary mt-4">
                  🎯 Focus on AI article generation while we complete the Firebase ranking integration!
                </p>
              </div>
            </AlertDescription>
          </Alert>

          <div className="mt-6 text-center">
            <Button
              onClick={handleComingSoonClick}
              className="bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 transition-all duration-200"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              🔥 Coming Soon with Firebase
            </Button>
          </div>

          {/* Current Features Available */}
          <div className="mt-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              ✅ Currently Available Features
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg">
                <h4 className="font-semibold text-primary mb-2">🔥 AI Article Generation</h4>
                <p className="text-sm text-muted-foreground">Real Google AI (Gemini) powered content creation via Firebase</p>
              </div>

              <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg">
                <h4 className="font-semibold text-primary mb-2">🔍 SERP Keyword Research</h4>
                <p className="text-sm text-muted-foreground">Real SERP API integration for keyword research and analysis</p>
              </div>

              <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg">
                <h4 className="font-semibold text-primary mb-2">💳 Real Stripe Payments</h4>
                <p className="text-sm text-muted-foreground">Premium credit packages with real Stripe payment processing</p>
              </div>

              <div className="p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-lg">
                <h4 className="font-semibold text-primary mb-2">🌐 Website Analysis</h4>
                <p className="text-sm text-muted-foreground">Real Firecrawl API for comprehensive website crawling</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}