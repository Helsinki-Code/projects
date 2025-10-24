import { FileText, Search, Link, RefreshCw } from "lucide-react";

const capabilities = [
  {
    icon: FileText,
    title: "AI Article Generation",
    description: "Long-form drafts aligned to search intent with clean structure and snippet-ready headings.",
    features: [
      "Topic outlines, FAQs, summaries",
      "Tone and terminology controls",
      "Originality prompts and references"
    ]
  },
  {
    icon: Search,
    title: "Keyword & Topic Research",
    description: "Primary and supporting entities to match expert coverage and intent.",
    features: [
      "Difficulty, volume, and gaps",
      "Competitor coverage analysis"
    ]
  },
  {
    icon: Link,
    title: "On-Page Optimization",
    description: "Metadata, headings, and schema suggestions for clarity and CTR.",
    features: [
      "Title, meta, alt text",
      "Article, FAQ, breadcrumb schema"
    ]
  },
  {
    icon: RefreshCw,
    title: "Internal Linking & Iteration",
    description: "Link suggestions and refresh prompts based on performance signals.",
    features: [
      "Contextual anchors that reinforce topical map",
      "Decline detection for content updates"
    ]
  }
];

export const Capabilities = () => {
  return (
    <section className="py-12 sm:py-16 md:py-20 bg-background">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4 text-foreground">
            Capabilities that drive organic growth
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-3xl mx-auto px-4">
            Purpose-built workflows to research, generate, optimize, and maintain high-performing content.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
          {capabilities.map((capability, index) => (
            <div
              key={index}
              className="p-4 sm:p-6 md:p-8 rounded-lg bg-card border border-border hover:border-primary/50 transition-all duration-300 hover:shadow-card group"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:space-x-4">
                <div className="p-2 sm:p-3 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors w-fit mb-3 sm:mb-0">
                  <capability.icon className="w-5 sm:w-6 h-5 sm:h-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg sm:text-xl font-semibold mb-2 text-foreground">{capability.title}</h3>
                  <p className="text-sm sm:text-base text-muted-foreground mb-3 sm:mb-4">{capability.description}</p>
                  <ul className="space-y-1 sm:space-y-2">
                    {capability.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start">
                        <span className="text-primary mr-2 flex-shrink-0">•</span>
                        <span className="text-xs sm:text-sm text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};