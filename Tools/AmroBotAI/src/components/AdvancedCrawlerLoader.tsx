import { useEffect, useState } from "react";
import {
  Globe,
  Search,
  Database,
  FileText,
  Link,
  Brain,
  Zap,
  Activity,
  Network,
  Server,
  Bot,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  Code2,
  Shield,
  Clock
} from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

interface CrawlStep {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  status: 'pending' | 'active' | 'completed';
  progress?: number;
}

interface AdvancedCrawlerLoaderProps {
  websiteUrl?: string;
  realTimeData?: {
    pages_crawled?: number;
    total_pages?: number;
    current_page?: string;
    characters_extracted?: number;
    links_found?: number;
    processing_time?: number;
  };
}

export default function AdvancedCrawlerLoader({
  websiteUrl,
  realTimeData
}: AdvancedCrawlerLoaderProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [overallProgress, setOverallProgress] = useState(0);
  const [animationPhase, setAnimationPhase] = useState(0);
  const [dataPoints, setDataPoints] = useState<number[]>([]);

  const steps: CrawlStep[] = [
    {
      id: 'connect',
      title: 'Establishing Connection',
      description: 'Connecting to website servers',
      icon: Network,
      status: 'pending'
    },
    {
      id: 'scan',
      title: 'Scanning Website Structure',
      description: 'Mapping pages and discovering content',
      icon: Search,
      status: 'pending'
    },
    {
      id: 'crawl',
      title: 'AI-Powered Content Extraction',
      description: 'Intelligent content parsing and extraction',
      icon: Bot,
      status: 'pending'
    },
    {
      id: 'process',
      title: 'Content Processing',
      description: 'Cleaning and structuring data',
      icon: Brain,
      status: 'pending'
    },
    {
      id: 'store',
      title: 'Secure Knowledge Storage',
      description: 'Saving to encrypted knowledge base',
      icon: Database,
      status: 'pending'
    }
  ];

  // Update steps based on real-time data
  useEffect(() => {
    if (realTimeData?.pages_crawled && realTimeData?.total_pages) {
      const progress = (realTimeData.pages_crawled / realTimeData.total_pages) * 100;
      setOverallProgress(progress);

      if (progress < 20) setCurrentStep(1);
      else if (progress < 40) setCurrentStep(2);
      else if (progress < 70) setCurrentStep(3);
      else if (progress < 90) setCurrentStep(4);
      else setCurrentStep(5);
    }
  }, [realTimeData]);

  // Animation cycle
  useEffect(() => {
    const interval = setInterval(() => {
      setAnimationPhase(prev => (prev + 1) % 4);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Simulate data flow for visualization
  useEffect(() => {
    const interval = setInterval(() => {
      setDataPoints(prev => {
        const newPoint = Math.random() * 100;
        return [...prev.slice(-9), newPoint];
      });
    }, 300);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full max-w-4xl mx-auto min-h-[500px] bg-gradient-to-br from-background via-background/95 to-primary/5 rounded-2xl overflow-hidden border border-border/50 p-1">
      {/* Animated Background Grid */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="hsl(var(--primary))"
                  strokeWidth="1"
                />
              </pattern>
              <linearGradient id="pulse" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="transparent" />
                <stop offset="50%" stopColor="hsl(var(--primary))" />
                <stop offset="100%" stopColor="transparent" />
              </linearGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        {/* Floating Particles */}
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(12)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 bg-primary/30 rounded-full animate-float"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${i * 0.5}s`,
                animationDuration: `${3 + Math.random() * 2}s`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="relative z-10 p-3 sm:p-4 md:p-6 h-full flex flex-col">
        {/* Header Section */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="relative inline-block mb-4">
            {/* Central Crawler Bot */}
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto">
              {/* Orbital Rings */}
              <div className="absolute inset-0 rounded-full border-2 border-primary/20 animate-ping" />
              <div
                className="absolute inset-1 rounded-full border border-accent/30 animate-ping"
                style={{ animationDelay: '0.5s' }}
              />
              <div
                className="absolute inset-2 rounded-full border border-primary/40 animate-pulse"
                style={{ animationDelay: '1s' }}
              />

              {/* Central Globe */}
              <div className="absolute inset-3 sm:inset-4 rounded-full bg-gradient-to-br from-primary via-accent to-primary shadow-2xl flex items-center justify-center animate-pulse">
                <Globe className="w-6 h-6 sm:w-8 sm:h-8 text-primary-foreground animate-spin" style={{ animationDuration: '3s' }} />

                {/* Scanning Beam */}
                <div className="absolute inset-0 rounded-full overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-white/80 to-transparent animate-scan" />
                </div>
              </div>

              {/* Orbiting Data Nodes */}
              <div className="absolute inset-0 animate-spin" style={{ animationDuration: '4s' }}>
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-primary shadow-lg">
                  <div className="w-full h-full rounded-full bg-primary animate-pulse" />
                </div>
              </div>
              <div className="absolute inset-0 animate-spin" style={{ animationDuration: '3s', animationDirection: 'reverse' }}>
                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-accent shadow-lg">
                  <div className="w-full h-full rounded-full bg-accent animate-pulse" />
                </div>
              </div>
              <div className="absolute inset-0 animate-spin" style={{ animationDuration: '6s' }}>
                <div className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-2 rounded-full bg-green-400 shadow-lg">
                  <div className="w-full h-full rounded-full bg-green-400 animate-pulse" />
                </div>
              </div>
            </div>

            {/* Data Flow Connections */}
            <svg className="absolute inset-0 w-32 h-32 -z-10" xmlns="http://www.w3.org/2000/svg">
              <g opacity="0.6">
                {[...Array(6)].map((_, i) => (
                  <line
                    key={i}
                    x1="50%"
                    y1="50%"
                    x2={50 + 40 * Math.cos(i * Math.PI / 3)}
                    y2={50 + 40 * Math.sin(i * Math.PI / 3)}
                    stroke="hsl(var(--primary))"
                    strokeWidth="2"
                    strokeDasharray="4,4"
                    className="animate-pulse"
                    style={{ animationDelay: `${i * 0.2}s` }}
                  />
                ))}
              </g>
            </svg>
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent mb-2">
            AI Web Crawler Active
          </h2>
          <p className="text-muted-foreground flex flex-col sm:flex-row items-center justify-center gap-2 px-4">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 flex-shrink-0" />
              <span className="text-sm">Processing:</span>
            </div>
            {websiteUrl && (
              <span className="font-mono text-xs sm:text-sm bg-muted px-3 py-1 rounded-full max-w-full sm:max-w-md truncate">
                {websiteUrl}
              </span>
            )}
          </p>
        </div>

        {/* Real-Time Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-3 sm:p-4 text-center">
            <div className="flex items-center justify-center gap-1 sm:gap-2 mb-2">
              <FileText className="w-3 h-3 sm:w-4 sm:h-4 text-primary flex-shrink-0" />
              <span className="text-xs sm:text-sm font-medium">Pages</span>
            </div>
            <div className="text-lg sm:text-2xl font-bold text-primary">
              {realTimeData?.pages_crawled || 0}
              {realTimeData?.total_pages && (
                <span className="text-xs sm:text-sm text-muted-foreground">/{realTimeData.total_pages}</span>
              )}
            </div>
          </div>

          <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-3 sm:p-4 text-center">
            <div className="flex items-center justify-center gap-1 sm:gap-2 mb-2">
              <Code2 className="w-3 h-3 sm:w-4 sm:h-4 text-accent flex-shrink-0" />
              <span className="text-xs sm:text-sm font-medium">Content</span>
            </div>
            <div className="text-lg sm:text-2xl font-bold text-accent">
              {realTimeData?.characters_extracted ? `${(realTimeData.characters_extracted / 1000).toFixed(1)}K` : '0'}
            </div>
          </div>

          <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-3 sm:p-4 text-center">
            <div className="flex items-center justify-center gap-1 sm:gap-2 mb-2">
              <Link className="w-3 h-3 sm:w-4 sm:h-4 text-green-500 flex-shrink-0" />
              <span className="text-xs sm:text-sm font-medium">Links</span>
            </div>
            <div className="text-lg sm:text-2xl font-bold text-green-500">
              {realTimeData?.links_found || 0}
            </div>
          </div>

          <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-xl p-3 sm:p-4 text-center">
            <div className="flex items-center justify-center gap-1 sm:gap-2 mb-2">
              <Clock className="w-3 h-3 sm:w-4 sm:h-4 text-purple-500 flex-shrink-0" />
              <span className="text-xs sm:text-sm font-medium">Time</span>
            </div>
            <div className="text-lg sm:text-2xl font-bold text-purple-500">
              {realTimeData?.processing_time ? `${realTimeData.processing_time}s` : '0s'}
            </div>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="flex-1 space-y-3 sm:space-y-4 mb-4 sm:mb-6">
          {steps.map((step, index) => {
            const isCompleted = index < currentStep;
            const isActive = index === currentStep;
            const isPending = index > currentStep;

            return (
              <div
                key={step.id}
                className={`relative flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl transition-all duration-500 ${
                  isActive
                    ? 'bg-primary/10 border-2 border-primary/30 shadow-lg sm:scale-105'
                    : isCompleted
                    ? 'bg-green-500/10 border border-green-500/30'
                    : 'bg-card/30 border border-border/30'
                }`}
              >
                {/* Step Icon */}
                <div
                  className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-300 flex-shrink-0 ${
                    isCompleted
                      ? 'bg-green-500 text-white'
                      : isActive
                      ? 'bg-primary text-primary-foreground animate-pulse'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6" />
                  ) : (
                    <step.icon className="w-5 h-5 sm:w-6 sm:h-6" />
                  )}
                </div>

                {/* Step Content */}
                <div className="flex-1 min-w-0">
                  <h3 className={`text-sm sm:text-base font-semibold ${isActive ? 'text-primary' : isCompleted ? 'text-green-600' : ''}`}>
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground">{step.description}</p>

                  {/* Active step additional info */}
                  {isActive && realTimeData?.current_page && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                      <Activity className="w-3 h-3 flex-shrink-0" />
                      <span className="font-mono bg-muted/50 px-2 py-1 rounded truncate max-w-[200px] sm:max-w-xs">
                        {realTimeData.current_page}
                      </span>
                    </div>
                  )}
                </div>

                {/* Progress Indicator */}
                {isActive && (
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                      <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    </div>
                  </div>
                )}

                {isCompleted && (
                  <Badge className="bg-green-500/20 text-green-600 border-green-500/30">
                    <CheckCircle2 className="w-3 h-3 mr-1" />
                    Complete
                  </Badge>
                )}

                {/* Connection Line */}
                {index < steps.length - 1 && (
                  <div className="absolute left-6 top-16 w-px h-4 bg-border/50" />
                )}
              </div>
            );
          })}
        </div>

        {/* Overall Progress */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Overall Progress</span>
            <span className="text-sm text-muted-foreground">{Math.round(overallProgress)}%</span>
          </div>
          <div className="relative">
            <Progress value={overallProgress} className="h-3 bg-muted/50" />
            <div className="absolute inset-0 rounded-full overflow-hidden">
              <div className="h-full w-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
            </div>
          </div>

          {/* Status Message */}
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="w-4 h-4 text-primary animate-pulse" />
            <span>AI is intelligently processing and structuring your content</span>
            <TrendingUp className="w-4 h-4 text-accent" />
          </div>
        </div>
      </div>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(180deg); }
        }

        @keyframes scan {
          0% { transform: translateY(0) scaleX(0.8); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateY(100%) scaleX(1.2); opacity: 0; }
        }

        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        .animate-float {
          animation: float 3s ease-in-out infinite;
        }

        .animate-scan {
          animation: scan 2s linear infinite;
        }

        .animate-shimmer {
          animation: shimmer 3s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}