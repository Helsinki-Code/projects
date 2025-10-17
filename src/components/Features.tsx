import { Brain, FileText, RefreshCw, Shield, Zap, Globe } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "Smart Knowledge Base",
    description: "Automatically ingests and understands your entire website, documents, and content. No manual training required."
  },
  {
    icon: RefreshCw,
    title: "Auto-Updating",
    description: "Continuously monitors your content for changes and updates the bot's knowledge in real-time."
  },
  {
    icon: FileText,
    title: "Multi-Format Support",
    description: "Process PDFs, TXT, DOCX, and more. Your bot learns from all your documentation seamlessly."
  },
  {
    icon: Zap,
    title: "Lightning Fast",
    description: "Sub-100ms response times ensure your users get instant, accurate answers every time."
  },
  {
    icon: Shield,
    title: "Enterprise Security",
    description: "Bank-level encryption and compliance with SOC 2, GDPR, and HIPAA standards."
  },
  {
    icon: Globe,
    title: "Multi-Channel Deploy",
    description: "Deploy your bot on websites, apps, Slack, Teams, and more with one-click integration."
  }
];

export const Features = () => {
  return (
    <section className="py-32 px-4 relative overflow-hidden">
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-card/30 to-background" />
      
      <div className="container mx-auto relative z-10">
        <div className="text-center mb-20">
          <div className="inline-flex items-center gap-2 bg-secondary/50 backdrop-blur-sm px-4 py-2 rounded-full mb-6 border border-primary/20">
            <Zap className="w-4 h-4 text-primary" />
            <span className="text-sm font-semibold text-primary">Powerful Features</span>
          </div>
          <h2 className="text-5xl md:text-6xl font-black mb-6">
            Everything You Need to<br />
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Deploy AI</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Built for businesses that demand excellence in customer experience
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <div 
              key={index}
              className="group relative"
            >
              {/* Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10 rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-all duration-500" />
              
              {/* Card */}
              <div className="relative p-8 rounded-3xl bg-card/50 backdrop-blur-sm border border-border/50 hover:border-primary/50 transition-all duration-300 hover:shadow-[var(--shadow-card)] h-full">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-[var(--shadow-glow)]">
                  <feature.icon className="w-8 h-8 text-primary-foreground" />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-foreground group-hover:text-primary transition-colors">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
