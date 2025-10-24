import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, DollarSign, Sparkles, AlertCircle, BarChart3 } from "lucide-react";
import { toast } from "sonner";

export function RevenueAnalytics() {
  const handleComingSoonClick = () => {
    toast.info('🔥 Firebase Revenue Analytics is coming soon! Focus on AI article generation for now.');
  };

  return (
    <div className="space-y-6">
      {/* Current Stats Cards with Firebase placeholders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">🔥 Firebase Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">£0</div>
            <p className="text-xs text-muted-foreground">Will be populated from Firebase Firestore</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-accent/5 to-accent/10 border-accent/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">🔥 Average Transaction</CardTitle>
            <TrendingUp className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">£0</div>
            <p className="text-xs text-muted-foreground">Real Stripe data via Firebase</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Analytics Card */}
      <Card className="bg-gradient-to-br from-card to-card/80 border-border/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            🔥 Firebase Revenue Analytics
          </CardTitle>
          <CardDescription>Enterprise revenue analytics with Firebase infrastructure</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert className="border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
            <AlertCircle className="h-4 w-4 text-primary" />
            <AlertDescription className="text-sm">
              <div className="space-y-3">
                <p className="font-medium text-primary">
                  🚧 Firebase Revenue Analytics Integration in Progress
                </p>
                <p className="text-muted-foreground">
                  The revenue analytics system is being rebuilt with Firebase to provide:
                </p>
                <ul className="text-sm text-muted-foreground space-y-1 ml-4 list-disc">
                  <li>✅ Real-time Stripe webhook data via Firebase Functions</li>
                  <li>✅ Real-time Firebase Firestore analytics storage</li>
                  <li>✅ Enterprise-grade Firebase infrastructure</li>
                  <li>✅ No simulation code - 100% real revenue tracking</li>
                  <li>✅ Advanced revenue charts and insights</li>
                  <li>✅ Real-time revenue notifications</li>
                  <li>✅ Monthly/yearly revenue breakdowns</li>
                </ul>
                <p className="text-sm font-medium text-primary mt-4">
                  🎯 Focus on AI article generation while we complete the Firebase analytics integration!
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

          {/* Placeholder Chart */}
          <div className="mt-6">
            <h3 className="text-lg font-semibold mb-4">Revenue Trend (Firebase Preview)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={[
                { date: '2024-01-01', revenue: 0 },
                { date: '2024-01-02', revenue: 0 },
                { date: '2024-01-03', revenue: 0 },
                { date: '2024-01-04', revenue: 0 },
                { date: '2024-01-05', revenue: 0 },
              ]}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value: any) => `£${value}`} />
                <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2} strokeDasharray="5 5" />
              </LineChart>
            </ResponsiveContainer>
            <p className="text-sm text-muted-foreground text-center mt-2">
              Chart will show real Stripe revenue data once Firebase integration is complete
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}