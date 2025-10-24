import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  FileText,
  Target,
  CreditCard,
  Sparkles,
  Globe,
  Calendar,
  Clock,
  User,
  Award,
  Activity,
  Zap,
  Eye,
  ChevronRight
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area } from "recharts";
import { firebaseAPIClient } from "@/lib/firebase-client";
import { toast } from "sonner";

interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  credits: number;
  total_credits_purchased: number;
  created_at: string;
  updated_at: string;
}

interface DashboardOverviewProps {
  userId: string;
  profile: Profile | null;
  onTabChange: (tab: string) => void;
}

interface OverviewStats {
  totalArticles: number;
  totalKeywords: number;
  activeRankings: number;
  creditsUsed: number;
  articlesThisMonth: number;
  creditsRemaining: number;
}

interface ActivityData {
  date: string;
  articles: number;
  rankings: number;
}

interface RankingTrend {
  date: string;
  averagePosition: number;
  totalRankings: number;
}

export const DashboardOverview = ({ userId, profile, onTabChange }: DashboardOverviewProps) => {
  const [stats, setStats] = useState<OverviewStats>({
    totalArticles: 0,
    totalKeywords: 0,
    activeRankings: 0,
    creditsUsed: 0,
    articlesThisMonth: 0,
    creditsRemaining: 0
  });

  const [activityData, setActivityData] = useState<ActivityData[]>([]);
  const [rankingTrends, setRankingTrends] = useState<RankingTrend[]>([]);
  const [recentArticles, setRecentArticles] = useState<any[]>([]);
  const [topKeywords, setTopKeywords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) {
      loadOverviewData();
    }
  }, [userId]);

  const loadOverviewData = async () => {
    try {
      setLoading(true);

      // 🚀 AMRO Pilot dashboard with real profile data
      console.log('🚀 Loading dashboard data...');

      // Calculate credits used from profile totals
      const totalCreditsUsed = (profile?.total_credits_purchased || 0) - (profile?.credits || 0);

      // For now, show basic profile-based stats
      // Full analytics will be available when database collections are implemented
      setStats({
        totalArticles: 0, // Will be populated from database collections
        totalKeywords: 0, // Will be populated from keyword tracking
        activeRankings: 0, // Will be populated from ranking system
        creditsUsed: totalCreditsUsed,
        articlesThisMonth: 0, // Will be calculated from article generation logs
        creditsRemaining: profile?.credits || 0
      });

      // Generate placeholder activity data showing system integration is ready
      const last30Days = Array.from({length: 30}, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - i);
        return date.toISOString().split('T')[0];
      }).reverse();

      const activityChartData = last30Days.map(date => {
        return {
          date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          articles: 0, // Real data will populate this
          rankings: 0  // Real ranking data will populate this
        };
      });

      setActivityData(activityChartData);
      setRecentArticles([]); // Will be populated from articles collection

      // Create placeholder ranking trends
      const last14Days = Array.from({length: 14}, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - i);
        return date.toISOString().split('T')[0];
      }).reverse();

      const trendData = last14Days.map(date => {
        return {
          date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          averagePosition: null, // Real ranking data will populate this
          totalRankings: 0 // Real ranking data will populate this
        };
      });

      setRankingTrends(trendData);
      setTopKeywords([]); // Will be populated from keyword collections

      console.log('✅ Dashboard data loaded successfully');

    } catch (error) {
      console.error('❌ Error loading dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const chartColors = {
    primary: "hsl(var(--primary))",
    secondary: "hsl(var(--secondary))",
    accent: "hsl(var(--accent))",
    muted: "hsl(var(--muted-foreground))"
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Welcome back, {profile?.full_name || profile?.email?.split('@')[0] || 'User'}! 👋
          </h1>
          <p className="text-muted-foreground">
            Here's your AMRO Pilot AI content creation summary
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="secondary" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            {profile?.credits || 0} Credits
          </Badge>
          <Button
            onClick={() => onTabChange('credits')}
            variant="outline"
            size="sm"
          >
            <Zap className="h-4 w-4 mr-2" />
            Buy More
          </Button>
        </div>
      </div>

      {/* Key Metrics - REAL DATA ONLY */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-primary font-medium">Total Articles</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  {stats.totalArticles}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  +{stats.articlesThisMonth} this month
                </p>
              </div>
              <FileText className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-accent/5 to-accent/10 border-accent/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-accent font-medium">Keywords Tracked</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">
                  {stats.totalKeywords}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.activeRankings} active rankings
                </p>
              </div>
              <Target className="h-8 w-8 text-accent" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-primary/5 to-accent/5 border-primary/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-primary font-medium">Credits Used</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  {stats.creditsUsed}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Total consumption
                </p>
              </div>
              <BarChart3 className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-accent/5 to-primary/5 border-accent/20">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-accent font-medium">Credits Remaining</p>
                <p className="text-3xl font-bold bg-gradient-to-r from-accent to-primary bg-clip-text text-transparent">
                  {stats.creditsRemaining}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Available balance
                </p>
              </div>
              <CreditCard className="h-8 w-8 text-accent" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Activity Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Activity Overview
            </CardTitle>
            <CardDescription>Your content creation activity over the last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="articles"
                    stackId="1"
                    stroke={chartColors.primary}
                    fill={chartColors.primary}
                    fillOpacity={0.6}
                  />
                  <Area
                    type="monotone"
                    dataKey="rankings"
                    stackId="1"
                    stroke={chartColors.accent}
                    fill={chartColors.accent}
                    fillOpacity={0.6}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Ranking Trends */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Ranking Performance
            </CardTitle>
            <CardDescription>Average keyword positions over the last 14 days</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rankingTrends.filter(d => d.averagePosition !== null)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="date"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={[0, 50]}
                    reversed
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                    formatter={(value: any) => [`#${value}`, 'Average Position']}
                  />
                  <Line
                    type="monotone"
                    dataKey="averagePosition"
                    stroke={chartColors.primary}
                    strokeWidth={3}
                    dot={{ fill: chartColors.primary, strokeWidth: 2, r: 4 }}
                    activeDot={{ r: 6, stroke: chartColors.primary, strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & Recent Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Quick Actions
            </CardTitle>
            <CardDescription>Get started with your next content project</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              onClick={() => onTabChange('generate')}
              className="w-full bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90 justify-start"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Generate New Article
              <ChevronRight className="h-4 w-4 ml-auto" />
            </Button>
            <Button
              onClick={() => onTabChange('rankings')}
              variant="outline"
              className="w-full justify-start"
            >
              <Target className="h-4 w-4 mr-2" />
              Track Rankings
              <ChevronRight className="h-4 w-4 ml-auto" />
            </Button>
            <Button
              onClick={() => onTabChange('articles')}
              variant="outline"
              className="w-full justify-start"
            >
              <FileText className="h-4 w-4 mr-2" />
              View Articles
              <ChevronRight className="h-4 w-4 ml-auto" />
            </Button>
          </CardContent>
        </Card>

        {/* Recent Articles */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Recent Articles
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onTabChange('articles')}
              >
                View All
              </Button>
            </CardTitle>
            <CardDescription>Your latest content creation projects</CardDescription>
          </CardHeader>
          <CardContent>
            {recentArticles.length > 0 ? (
              <div className="space-y-4">
                {recentArticles.map((article) => (
                  <div
                    key={article.id}
                    className="flex items-start justify-between p-4 border border-border/50 rounded-lg hover:bg-gradient-to-r hover:from-primary/5 hover:to-accent/5 transition-all"
                  >
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm mb-1 truncate">
                        {article.title || 'Untitled Article'}
                      </h3>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(article.created_at).toLocaleDateString()}
                        </span>
                        <Badge
                          variant={article.status === 'published' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {article.status || 'draft'}
                        </Badge>
                      </div>
                      {article.keywords && (
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          Keywords: {Array.isArray(article.keywords) ? article.keywords.join(', ') : article.keywords}
                        </p>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">No articles yet</p>
                <Button
                  onClick={() => onTabChange('generate')}
                  className="mt-3"
                  size="sm"
                >
                  Create Your First Article
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* User Profile Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            Account Summary
          </CardTitle>
          <CardDescription>Your AMRO Pilot AI account details and usage</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-3">
              <h3 className="font-semibold text-sm">Profile Information</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Email:</span>
                  <span className="truncate ml-2">{profile?.email}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Name:</span>
                  <span className="truncate ml-2">{profile?.full_name || 'Not set'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Member Since:</span>
                  <span>{profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : 'N/A'}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-sm">Usage Statistics</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Credits Remaining:</span>
                  <Badge variant="secondary">{profile?.credits || 0}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Credits Purchased:</span>
                  <span>{profile?.total_credits_purchased || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Credits Used:</span>
                  <span>{stats.creditsUsed}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="font-semibold text-sm">Activity Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Articles This Month:</span>
                  <Badge variant="secondary">{stats.articlesThisMonth}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Active Keywords:</span>
                  <span>{stats.activeRankings}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Account Status:</span>
                  <Badge variant="outline" className="bg-primary/10 text-primary">Active</Badge>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
