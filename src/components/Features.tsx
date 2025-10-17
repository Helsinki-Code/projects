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
    <section className="py-24 px-4">
      <div className="container mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Everything You Need to Deploy AI
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Built for businesses that demand excellence in customer experience
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div 
              key={index}
              className="group p-8 rounded-2xl bg-card border border-border hover:border-primary/50 transition-all duration-300 hover:shadow-[var(--shadow-card)]"
            >
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
                <feature.icon className="w-7 h-7 text-primary-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
              <p className="text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
