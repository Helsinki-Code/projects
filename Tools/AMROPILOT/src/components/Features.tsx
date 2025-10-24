import { Zap, Search, BarChart3, Target, Globe, Sparkles, Shield, TrendingUp } from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Lightning-Fast AI Generation",
    description: "Generate high-quality articles in seconds with AMRO Pilot's advanced AI engine."
  },
  {
    icon: Search,
    title: "SEO-First Approach",
    description: "Every article is optimized for search engines with keyword analysis and SERP insights."
  },
  {
    icon: Target,
    title: "Real-Time Ranking Tracker",
    description: "Monitor your content performance and track keyword rankings across search engines."
  },
  {
    icon: BarChart3,
    title: "Advanced Analytics Dashboard",
    description: "Comprehensive metrics and insights to optimize your content strategy."
  },
  {
    icon: Globe,
    title: "Multi-Language Content",
    description: "Create content in multiple languages for global reach and audience expansion."
  },
  {
    icon: Sparkles,
    title: "AI-Powered Keyword Research",
    description: "Discover high-converting keywords with our intelligent keyword research tools."
  },
  {
    icon: Shield,
    title: "Enterprise-Grade Security",
    description: "Your content and data are protected with military-grade encryption and security."
  },
  {
    icon: TrendingUp,
    title: "Performance Optimization",
    description: "Continuous improvements to ensure maximum content visibility and engagement."
  }
];

export const Features = () => {
  return (
    <section className="py-12 sm:py-16 md:py-20 bg-gradient-to-br from-card to-card/80">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="text-center mb-8 sm:mb-12">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="p-2 rounded-lg bg-gradient-to-br from-primary/20 to-accent/20">
              <Sparkles className="h-6 w-6 text-primary" />
            </div>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4">
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Why Choose AMRO Pilot AI?
            </span>
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-3xl mx-auto px-4">
            Experience the future of content creation with our enterprise-grade AI platform.
            Built for professionals who demand results, speed, and exceptional quality.
          </p>
        </div>

        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="p-4 sm:p-6 rounded-lg bg-gradient-to-br from-background to-background/80 border border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-primary/10 group relative overflow-hidden"
            >
              {/* Gradient overlay on hover */}
              <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg" />

              <div className="relative z-10">
                <div className="p-2 rounded-md bg-gradient-to-br from-primary/10 to-accent/10 w-fit mb-4 group-hover:from-primary/20 group-hover:to-accent/20 transition-all duration-300">
                  <feature.icon className="w-6 sm:w-7 h-6 sm:h-7 text-primary group-hover:scale-110 transition-transform duration-300" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold mb-2 text-foreground group-hover:text-primary transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Call-to-action section */}
        <div className="text-center mt-12 sm:mt-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 mb-4">
            <Target className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-primary">Ready to Transform Your Content Strategy?</span>
          </div>
          <p className="text-muted-foreground text-sm max-w-2xl mx-auto">
            Join thousands of content creators and businesses who trust AMRO Pilot AI to deliver exceptional results.
          </p>
        </div>
      </div>
    </section>
  );
};