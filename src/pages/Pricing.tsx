import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Navigation } from "@/components/Navigation";
import { Check, Zap, Bot, TrendingUp, Shield, Clock } from "lucide-react";
import logo from "@/assets/amrobot-logo.png";

export default function Pricing() {
  const navigate = useNavigate();

  const features = [
    "Up to 5 AI Chatbots",
    "Unlimited Conversations",
    "Advanced Knowledge Base",
    "Website Crawling & Auto-Updates",
    "Real-Time Analytics Dashboard",
    "Full Customization Options",
    "Priority Support",
    "99.9% Uptime SLA",
    "Enterprise-Grade Security",
    "Easy Website Integration"
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <Navigation />
      
      <main className="container mx-auto px-4 py-24">
        {/* Header */}
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-black mb-6">
            Simple, <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Transparent</span> Pricing
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Professional AI chatbot platform with everything you need to transform your customer engagement
          </p>
        </div>

        {/* Pricing Card */}
        <div className="max-w-4xl mx-auto">
          <Card className="relative overflow-hidden p-8 md:p-12 bg-gradient-to-br from-card via-card to-primary/5 border-2 border-primary/20 shadow-2xl">
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-primary/20 to-transparent rounded-full blur-3xl" />
            
            <div className="relative grid md:grid-cols-2 gap-12">
              {/* Left: Plan Details */}
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
                  <Zap className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold">Professional Plan</span>
                </div>

                <div>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-6xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                      £99
                    </span>
                    <span className="text-2xl text-muted-foreground">/month</span>
                  </div>
                  <p className="text-muted-foreground">
                    Billed monthly • Cancel anytime
                  </p>
                </div>

                <Button
                  size="lg"
                  variant="hero"
                  onClick={() => navigate("/auth")}
                  className="w-full text-lg py-6 shadow-lg hover:shadow-xl transition-all"
                >
                  Start Building Now
                </Button>

                {/* Quick Stats */}
                <div className="grid grid-cols-3 gap-4 pt-6 border-t border-border/50">
                  <div className="text-center">
                    <Bot className="w-6 h-6 text-primary mx-auto mb-1" />
                    <div className="text-2xl font-bold">5</div>
                    <div className="text-xs text-muted-foreground">Chatbots</div>
                  </div>
                  <div className="text-center">
                    <TrendingUp className="w-6 h-6 text-accent mx-auto mb-1" />
                    <div className="text-2xl font-bold">∞</div>
                    <div className="text-xs text-muted-foreground">Messages</div>
                  </div>
                  <div className="text-center">
                    <Clock className="w-6 h-6 text-green-500 mx-auto mb-1" />
                    <div className="text-2xl font-bold">24/7</div>
                    <div className="text-xs text-muted-foreground">Support</div>
                  </div>
                </div>
              </div>

              {/* Right: Features List */}
              <div className="space-y-4">
                <h3 className="text-xl font-bold mb-6">Everything Included:</h3>
                <div className="space-y-3">
                  {features.map((feature, index) => (
                    <div 
                      key={index} 
                      className="flex items-start gap-3 group"
                      style={{ animationDelay: `${index * 50}ms` }}
                    >
                      <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5 group-hover:bg-primary/20 transition-colors">
                        <Check className="w-3 h-3 text-primary" />
                      </div>
                      <span className="text-sm leading-relaxed">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Trust Badges */}
        <div className="max-w-4xl mx-auto mt-16">
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="p-6 text-center bg-card/50 backdrop-blur-sm border-border/50">
              <Shield className="w-10 h-10 text-primary mx-auto mb-3" />
              <h4 className="font-bold mb-2">Enterprise Security</h4>
              <p className="text-sm text-muted-foreground">
                Bank-grade encryption & data protection
              </p>
            </Card>
            <Card className="p-6 text-center bg-card/50 backdrop-blur-sm border-border/50">
              <Clock className="w-10 h-10 text-accent mx-auto mb-3" />
              <h4 className="font-bold mb-2">99.9% Uptime</h4>
              <p className="text-sm text-muted-foreground">
                Reliable service you can count on
              </p>
            </Card>
            <Card className="p-6 text-center bg-card/50 backdrop-blur-sm border-border/50">
              <Zap className="w-10 h-10 text-green-500 mx-auto mb-3" />
              <h4 className="font-bold mb-2">5-Minute Setup</h4>
              <p className="text-sm text-muted-foreground">
                Launch your first bot in minutes
              </p>
            </Card>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="max-w-3xl mx-auto mt-20 text-center">
          <h2 className="text-3xl font-bold mb-8">Frequently Asked Questions</h2>
          <div className="space-y-6 text-left">
            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50">
              <h4 className="font-bold mb-2">Can I cancel anytime?</h4>
              <p className="text-sm text-muted-foreground">
                Yes! You can cancel your subscription at any time with no penalties or fees.
              </p>
            </Card>
            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50">
              <h4 className="font-bold mb-2">What happens to my chatbots if I cancel?</h4>
              <p className="text-sm text-muted-foreground">
                Your chatbots will remain active until the end of your billing period. You can export your data before canceling.
              </p>
            </Card>
            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50">
              <h4 className="font-bold mb-2">Do you offer refunds?</h4>
              <p className="text-sm text-muted-foreground">
                We offer a 14-day money-back guarantee. If you're not satisfied, contact us for a full refund.
              </p>
            </Card>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center mt-20">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Customer Support?</h2>
          <p className="text-muted-foreground mb-8">
            Join businesses worldwide using AmroBot for intelligent AI-powered engagement
          </p>
          <Button
            size="lg"
            variant="hero"
            onClick={() => navigate("/auth")}
            className="text-lg px-8 py-6"
          >
            Subscribe Now - £99/month
          </Button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-4 mt-20">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <img src={logo} alt="AmroBot Logo" className="w-10 h-10" />
                <h3 className="font-bold text-xl">AmroBot</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                By Agentic AI Ltd<br />
                Tunbridge Wells, Kent, UK
              </p>
            </div>
            <div>
              <h3 className="font-bold mb-4">Product</h3>
              <div className="space-y-2">
                <a href="/pricing" className="block text-sm text-muted-foreground hover:text-primary">Pricing</a>
                <a href="/about" className="block text-sm text-muted-foreground hover:text-primary">About</a>
              </div>
            </div>
            <div>
              <h3 className="font-bold mb-4">Legal</h3>
              <div className="space-y-2">
                <a href="/terms" className="block text-sm text-muted-foreground hover:text-primary">Terms</a>
                <a href="/privacy" className="block text-sm text-muted-foreground hover:text-primary">Privacy</a>
              </div>
            </div>
            <div>
              <h3 className="font-bold mb-4">Contact</h3>
              <div className="space-y-2 text-sm text-muted-foreground">
                <a href="/contact" className="block hover:text-primary">Get in Touch</a>
                <a href="mailto:info@agentic-ai.ltd" className="block hover:text-primary">info@agentic-ai.ltd</a>
              </div>
            </div>
          </div>
          <div className="text-center text-sm text-muted-foreground border-t border-border pt-8">
            <p>© 2025 AmroBot by Agentic AI Ltd. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
