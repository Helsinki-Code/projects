import { Button } from "@/components/ui/button";
import { Sparkles, Zap, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import logo from "@/assets/amrobot-logo.png";

export const Hero = () => {
  const navigate = useNavigate();

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
      {/* Animated Background */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[var(--gradient-hero)]" />
        <div className="absolute inset-0 opacity-30">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-primary rounded-full animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 3}s`,
              }}
            />
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 py-32 text-center">
        <div className="inline-flex items-center gap-2 bg-secondary/50 backdrop-blur-sm px-6 py-3 rounded-full mb-8 border border-primary/20 shadow-[var(--shadow-card)]">
          <Sparkles className="w-5 h-5 text-primary animate-pulse" />
          <span className="text-sm font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            AMROBOT AI
          </span>
        </div>
        
        <h1 className="text-6xl md:text-8xl font-black mb-8 leading-tight">
          <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent animate-shimmer bg-[length:200%_100%]">
            Build Intelligent
          </span>
          <br />
          <span className="text-foreground">AI Chatbots for Your Business</span>
        </h1>
        
        <p className="text-xl md:text-2xl text-muted-foreground mb-8 max-w-4xl mx-auto leading-relaxed">
          Deploy up to 5 advanced AI-powered chatbots with custom knowledge bases, real-time analytics, and professional customization.
        </p>

        {/* Features highlight */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12 text-lg">
          <div className="flex items-center gap-2 px-6 py-3 rounded-xl bg-card/50 backdrop-blur-sm border border-border/50">
            <img src={logo} alt="AmroBOT AI" className="w-5 h-5" />
            <span className="font-semibold">Deploy Professional Chatbots AI Driven</span>
          </div>
          <div className="flex items-center gap-2 px-6 py-3 rounded-xl bg-card/50 backdrop-blur-sm border border-border/50">
            <TrendingUp className="w-5 h-5 text-green-500" />
            <span className="font-semibold">Seamless Conversation</span>
          </div>
          <div className="flex items-center gap-2 px-6 py-3 rounded-xl bg-card/50 backdrop-blur-sm border border-border/50">
            <Zap className="w-5 h-5 text-primary" />
            <span className="font-semibold">Update Regularly</span>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
          <Button variant="hero" size="lg" className="group text-lg px-8 py-6 h-auto" onClick={() => navigate('/auth')}>
            <img src={logo} alt="AmroBOT AI" className="w-6 h-6 group-hover:rotate-12 transition-transform" />
            Start Building Now
          </Button>
          <Button variant="outline" size="lg" className="text-lg px-8 py-6 h-auto" onClick={() => navigate('/pricing')}>
            <Zap className="w-5 h-5" />
            View Pricing
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-8 max-w-3xl mx-auto">
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all" />
            <div className="relative bg-card/50 backdrop-blur-sm border border-border/50 rounded-2xl p-6">
              <div className="text-4xl md:text-5xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
                99.9%
              </div>
              <div className="text-sm text-muted-foreground font-medium">Uptime</div>
            </div>
          </div>
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all" />
            <div className="relative bg-card/50 backdrop-blur-sm border border-border/50 rounded-2xl p-6">
              <div className="text-4xl md:text-5xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
                24/7
              </div>
              <div className="text-sm text-muted-foreground font-medium">Support</div>
            </div>
          </div>
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all" />
            <div className="relative bg-card/50 backdrop-blur-sm border border-border/50 rounded-2xl p-6">
              <div className="text-4xl md:text-5xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
                &lt;100ms
              </div>
              <div className="text-sm text-muted-foreground font-medium">Response</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
