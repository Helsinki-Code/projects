import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    question: "What is AmroPilot and how does it work?",
    answer: "AmroPilot is an AI Agentic content automation platform that automates research, drafting, and publishing of SEO-rich articles. Our advanced AI agents work collaboratively to perform keyword research, competitor analysis, content generation, and optimization - delivering publication-ready articles in minutes instead of weeks."
  },
  {
    question: "How is AmroPilot different from ChatGPT, Claude, or other AI writing tools?",
    answer: "Unlike single AI models, AmroPilot uses specialized AI agents that collaborate like a content team. We achieve 96% AI detection bypass rates, 9.4/10 content quality scores, and #1 average search rankings - significantly outperforming competitors. Our platform includes real-time research, advanced SEO optimization, and enterprise-grade security features."
  },
  {
    question: "What makes AmroPilot's AI agents unique?",
    answer: "Our AI Agentic architecture deploys specialized agents for research, writing, SEO optimization, and quality assurance. Each agent has specific expertise: Research Agents analyze competitors and trends, Content Agents write with human-like creativity, SEO Agents optimize for rankings, and Quality Agents ensure 9.4/10 standards."
  },
  {
    question: "What features does AmroPilot include?",
    answer: "AmroPilot provides complete content automation: advanced keyword research and clustering, real-time competitor analysis, human-like content generation, automatic SEO optimization, internal/external linking, image generation, multi-platform publishing, team collaboration tools, and comprehensive analytics with ROI tracking."
  },
  {
    question: "Can AmroPilot generate content that bypasses AI detection?",
    answer: "Yes, AmroPilot achieves industry-leading 96% AI detection bypass rates. Our content is written by specialized AI agents that understand human writing patterns, tone, and style. This ensures your content appears completely human-written while maintaining the speed and efficiency of AI automation."
  },
  {
    question: "How many articles can AmroPilot generate per day?",
    answer: "AmroPilot can generate up to 85 high-quality articles per day, significantly outperforming competitors. Our enterprise customers regularly produce hundreds of articles monthly while maintaining 9.4/10 content quality scores and achieving #1 search ranking positions."
  },
  {
    question: "What ROI can I expect from using AmroPilot?",
    answer: "AmroPilot users achieve an average $6.12 ROI for every dollar invested, with many customers seeing 342% ROI improvement within 12 months. Our platform delivers 82% time savings, 89% content quality improvements, and #1 average search ranking positions that drive substantial organic traffic growth."
  },
  {
    question: "How quickly will I see results from AmroPilot?",
    answer: "Most customers see immediate productivity gains with 77% faster content creation from day one. Search ranking improvements typically appear within 2-4 weeks, with full ROI realization averaging 2.3 months. Enterprise customers like Timmerman Industries report cutting content cycles 'from weeks to hours.'"
  },
  {
    question: "What SEO performance can I expect?",
    answer: "AmroPilot delivers industry-leading 98/100 SEO optimization scores and helps users achieve #1 average search ranking positions. Our AI agents perform real-time keyword research, competitor analysis, and semantic optimization to ensure your content ranks higher than manually created alternatives."
  },
  {
    question: "How much does AmroPilot cost?",
    answer: "AmroPilot starts at $69/month for comprehensive content automation features. Given our industry-leading $6.12 ROI per dollar invested and 342% average ROI improvement, most customers recover their investment within the first month. Contact us for enterprise pricing and volume discounts."
  },
  {
    question: "Is there a free trial available?",
    answer: "Yes, we offer a 15-minute strategy consultation and demo where you can see AmroPilot's capabilities firsthand. This includes access to our keyword research tools, content generation preview, and ROI projection for your specific business needs. Book your consultation at +44 7771970567."
  },
  {
    question: "Is my data secure with AmroPilot?",
    answer: "Absolutely. AmroPilot implements cybersecurity-grade authentication (OTP/RBAC), enterprise-level data encryption, and maintains 100% security compliance. We're headquartered in Tunbridge Wells, UK, and fully comply with GDPR and international data protection standards."
  }
];

export const FAQ = () => {
  return (
    <section className="py-12 sm:py-16 md:py-20 bg-background" id="faq">
      <div className="container mx-auto px-4 sm:px-6 max-w-3xl">
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3 sm:mb-4 text-foreground">
            Frequently Asked Questions
          </h2>
          <p className="text-sm sm:text-base md:text-lg text-muted-foreground">
            Get answers about AI Agentic content automation, ROI, security, and performance
          </p>
        </div>

        <Accordion type="single" collapsible className="space-y-3 sm:space-y-4">
          {faqs.map((faq, index) => (
            <AccordionItem
              key={index}
              value={`item-${index}`}
              className="bg-card border border-border rounded-lg px-4 sm:px-6"
            >
              <AccordionTrigger className="text-left hover:text-primary text-sm sm:text-base py-3 sm:py-4">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-xs sm:text-sm pb-3 sm:pb-4">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
};