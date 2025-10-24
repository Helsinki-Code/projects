import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Brain,
  Search,
  PenTool,
  Target,
  CheckCircle,
  Zap,
  Sparkles,
  Bot,
  Network,
  Eye,
  TrendingUp,
  Globe,
  Star,
  Atom,
  CircuitBoard
} from "lucide-react";

interface AIAgent {
  id: string;
  name: string;
  role: string;
  icon: React.ReactNode;
  status: 'idle' | 'working' | 'completed';
  progress: number;
  currentTask: string;
  color: string;
  bgGradient: string;
}

interface ModernGenerationLoaderProps {
  currentKeyword: string;
  currentIndex: number;
  totalCount: number;
  isGenerating: boolean;
  overallProgress: number;
  stage: 'research' | 'writing' | 'optimization' | 'quality' | 'completed';
}

const aiAgents: AIAgent[] = [
  {
    id: 'researcher',
    name: 'Research Agent',
    role: 'Content Research & Analysis',
    icon: <Search className="w-5 h-5" />,
    status: 'idle',
    progress: 0,
    currentTask: 'Analyzing topic depth...',
    color: 'text-blue-400',
    bgGradient: 'from-blue-500/20 to-cyan-500/20'
  },
  {
    id: 'writer',
    name: 'Writer Agent',
    role: 'Content Generation',
    icon: <PenTool className="w-5 h-5" />,
    status: 'idle',
    progress: 0,
    currentTask: 'Crafting engaging content...',
    color: 'text-purple-400',
    bgGradient: 'from-purple-500/20 to-pink-500/20'
  },
  {
    id: 'seo',
    name: 'SEO Agent',
    role: 'Search Optimization',
    icon: <Target className="w-5 h-5" />,
    status: 'idle',
    progress: 0,
    currentTask: 'Optimizing for search engines...',
    color: 'text-green-400',
    bgGradient: 'from-green-500/20 to-emerald-500/20'
  },
  {
    id: 'quality',
    name: 'Quality Agent',
    role: 'Content Refinement',
    icon: <Eye className="w-5 h-5" />,
    status: 'idle',
    progress: 0,
    currentTask: 'Ensuring premium quality...',
    color: 'text-amber-400',
    bgGradient: 'from-amber-500/20 to-orange-500/20'
  }
];

const FloatingParticle = ({ delay = 0 }: { delay?: number }) => (
  <div
    className="absolute w-2 h-2 bg-primary/30 rounded-full animate-pulse"
    style={{
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      animationDelay: `${delay}s`,
      animationDuration: `${2 + Math.random() * 3}s`
    }}
  />
);

const NetworkNode = ({ x, y, active = false }: { x: number; y: number; active?: boolean }) => (
  <div
    className={`absolute w-3 h-3 rounded-full transition-all duration-1000 ${
      active
        ? 'bg-primary shadow-lg shadow-primary/50 scale-125'
        : 'bg-muted-foreground/20'
    }`}
    style={{ top: `${y}%`, left: `${x}%` }}
  />
);

const PulsingOrb = ({ size = "large" }: { size?: "small" | "medium" | "large" }) => {
  const sizeClasses = {
    small: "w-16 h-16",
    medium: "w-24 h-24",
    large: "w-32 h-32"
  };

  return (
    <div className={`${sizeClasses[size]} relative`}>
      <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-accent/30 to-primary/20 rounded-full animate-pulse" />
      <div className="absolute inset-2 bg-gradient-to-r from-primary/30 via-accent/40 to-primary/30 rounded-full animate-ping" />
      <div className="absolute inset-4 bg-gradient-to-r from-primary via-accent to-primary rounded-full opacity-80" />
    </div>
  );
};

export function ModernGenerationLoader({
  currentKeyword,
  currentIndex,
  totalCount,
  isGenerating,
  overallProgress,
  stage
}: ModernGenerationLoaderProps) {
  const [agents, setAgents] = useState<AIAgent[]>(aiAgents);
  const [animationFrame, setAnimationFrame] = useState(0);
  const [activeNodes, setActiveNodes] = useState<Set<number>>(new Set());

  // Simulate AI agents working based on current stage
  useEffect(() => {
    if (!isGenerating) return;

    const updateAgents = () => {
      setAgents(prev => prev.map(agent => {
        let newStatus: AIAgent['status'] = 'idle';
        let newProgress = 0;
        let newTask = agent.currentTask;

        switch (stage) {
          case 'research':
            if (agent.id === 'researcher') {
              newStatus = 'working';
              newProgress = Math.min(90, overallProgress * 4);
              newTask = `Analyzing "${currentKeyword}" topic depth...`;
            }
            break;
          case 'writing':
            if (agent.id === 'researcher') {
              newStatus = 'completed';
              newProgress = 100;
              newTask = 'Research completed';
            }
            if (agent.id === 'writer') {
              newStatus = 'working';
              newProgress = Math.min(90, (overallProgress - 25) * 4);
              newTask = `Writing content for "${currentKeyword}"...`;
            }
            break;
          case 'optimization':
            if (agent.id === 'researcher' || agent.id === 'writer') {
              newStatus = 'completed';
              newProgress = 100;
            }
            if (agent.id === 'seo') {
              newStatus = 'working';
              newProgress = Math.min(90, (overallProgress - 50) * 4);
              newTask = `SEO optimizing for "${currentKeyword}"...`;
            }
            break;
          case 'quality':
            if (agent.id === 'researcher' || agent.id === 'writer' || agent.id === 'seo') {
              newStatus = 'completed';
              newProgress = 100;
            }
            if (agent.id === 'quality') {
              newStatus = 'working';
              newProgress = Math.min(90, (overallProgress - 75) * 4);
              newTask = 'Final quality assurance...';
            }
            break;
          case 'completed':
            newStatus = 'completed';
            newProgress = 100;
            newTask = 'Completed successfully';
            break;
        }

        return {
          ...agent,
          status: newStatus,
          progress: newProgress,
          currentTask: newTask
        };
      }));
    };

    updateAgents();
    const interval = setInterval(updateAgents, 500);
    return () => clearInterval(interval);
  }, [stage, overallProgress, currentKeyword, isGenerating]);

  // Animate network nodes
  useEffect(() => {
    if (!isGenerating) return;

    const interval = setInterval(() => {
      setAnimationFrame(prev => prev + 1);
      setActiveNodes(prev => {
        const newSet = new Set<number>();
        for (let i = 0; i < 3; i++) {
          newSet.add(Math.floor(Math.random() * 12));
        }
        return newSet;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [isGenerating]);

  if (!isGenerating) return null;

  const stageLabels = {
    research: 'Deep Research & Analysis',
    writing: 'Intelligent Content Creation',
    optimization: 'Advanced SEO Optimization',
    quality: 'Premium Quality Assurance',
    completed: 'Generation Complete'
  };

  const workingAgents = agents.filter(agent => agent.status === 'working').length;
  const completedAgents = agents.filter(agent => agent.status === 'completed').length;

  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl mx-auto">
        {/* Main Generation Card */}
        <Card className="relative overflow-hidden border-primary/20 bg-gradient-to-br from-card/90 via-card to-card/90 backdrop-blur-sm">
          {/* Background Effects */}
          <div className="absolute inset-0 overflow-hidden">
            {/* Floating Particles */}
            {[...Array(12)].map((_, i) => (
              <FloatingParticle key={i} delay={i * 0.5} />
            ))}

            {/* Neural Network Visualization */}
            <div className="absolute inset-0 opacity-10">
              {[...Array(12)].map((_, i) => (
                <NetworkNode
                  key={i}
                  x={20 + (i % 4) * 20}
                  y={20 + Math.floor(i / 4) * 30}
                  active={activeNodes.has(i)}
                />
              ))}

              {/* Connection Lines */}
              <svg className="absolute inset-0 w-full h-full">
                {[...Array(6)].map((_, i) => (
                  <line
                    key={i}
                    x1={`${20 + (i % 3) * 30}%`}
                    y1={`${30 + (i % 2) * 40}%`}
                    x2={`${40 + (i % 3) * 25}%`}
                    y2={`${50 + (i % 2) * 30}%`}
                    stroke="currentColor"
                    strokeWidth="1"
                    className={`transition-opacity duration-1000 ${
                      activeNodes.has(i) ? 'opacity-30' : 'opacity-10'
                    }`}
                  />
                ))}
              </svg>
            </div>
          </div>

          <div className="relative z-10 p-8">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="flex justify-center mb-4">
                <PulsingOrb size="large" />
              </div>

              <h2 className="text-3xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent mb-2">
                AI Article Generation in Progress
              </h2>

              <p className="text-lg text-muted-foreground mb-4">
                Advanced AI agents working on: <span className="font-semibold text-foreground">{currentKeyword}</span>
              </p>

              <div className="flex items-center justify-center gap-4 mb-4">
                <Badge variant="outline" className="bg-gradient-to-r from-primary/10 to-accent/10 border-primary/30">
                  <CircuitBoard className="w-4 h-4 mr-2" />
                  {stageLabels[stage]}
                </Badge>
                <Badge variant="outline" className="bg-gradient-to-r from-accent/10 to-primary/10 border-accent/30">
                  Article {currentIndex + 1} of {totalCount}
                </Badge>
              </div>

              {/* Overall Progress */}
              <div className="space-y-2 mb-8">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">Generation Progress</span>
                  <span className="font-semibold">{Math.round(overallProgress)}%</span>
                </div>
                <Progress
                  value={overallProgress}
                  className="h-3 bg-muted/50"
                />
              </div>
            </div>

            {/* AI Agents Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {agents.map((agent, index) => (
                <div
                  key={agent.id}
                  className={`relative p-4 rounded-xl border transition-all duration-500 ${
                    agent.status === 'working'
                      ? `border-primary/50 bg-gradient-to-r ${agent.bgGradient} shadow-lg shadow-primary/20`
                      : agent.status === 'completed'
                      ? 'border-green-500/50 bg-gradient-to-r from-green-500/10 to-emerald-500/10'
                      : 'border-muted-foreground/20 bg-muted/20'
                  }`}
                  style={{
                    animationDelay: `${index * 0.1}s`
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${
                      agent.status === 'working'
                        ? 'bg-primary/20 animate-pulse'
                        : agent.status === 'completed'
                        ? 'bg-green-500/20'
                        : 'bg-muted-foreground/20'
                    }`}>
                      <div className={agent.color}>
                        {agent.status === 'completed' ? <CheckCircle className="w-5 h-5" /> : agent.icon}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-sm">{agent.name}</h4>
                        {agent.status === 'working' && (
                          <div className="flex gap-1">
                            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">{agent.role}</p>
                      <p className="text-xs font-medium mb-2">{agent.currentTask}</p>

                      {agent.status !== 'idle' && (
                        <div className="space-y-1">
                          <Progress value={agent.progress} className="h-1" />
                          <p className="text-xs text-muted-foreground">{agent.progress}% complete</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Working Animation Overlay */}
                  {agent.status === 'working' && (
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary/5 via-accent/10 to-primary/5 animate-pulse" />
                  )}
                </div>
              ))}
            </div>

            {/* Status Summary */}
            <div className="text-center space-y-2">
              <div className="flex items-center justify-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" />
                  <span>{workingAgents} agents working</span>
                </div>
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-green-500" />
                  <span>{completedAgents} completed</span>
                </div>
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-accent" />
                  <span>Premium AI Quality</span>
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Using state-of-the-art AI models for exceptional content generation
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}