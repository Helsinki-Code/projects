import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Navigation } from "@/components/Navigation";
import { Check, Zap, Bot, TrendingUp, Shield, Clock, Phone, Mail, Star } from "lucide-react";
import logo from "@/assets/amrobot-logo.png";

export default function Pricing() {
  const navigate = useNavigate();

  const handlePlanSelect = (planType: 'small-business' | 'professional' | 'enterprise') => {
    if (planType === 'enterprise') {
      // For enterprise, scroll to contact section or show contact modal
      const contactSection = document.getElementById('enterprise-contact');
      contactSection?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    // Navigate to auth with plan selection
    navigate(`/auth?plan=${planType}`);
  };

  const pricingPlans = [
    {
      id: 'small-business',
      name: 'Small Business',
      subtitle: 'Perfect for growing businesses',
      setupFee: '£199',
      monthlyFee: '£99',
      setupPriceId: 'price_1SK96fG8EcNVoEpv8v3bX2Ir',
      monthlyPriceId: 'price_1SK972G8EcNVoEpvAuOycGqj',
      popular: false,
      features: [
        "1 AI Chatbot",
        "Unlimited Conversations",
        "Basic Knowledge Base",
        "Website Integration",
        "Email Support",
        "Analytics Dashboard",
        "Basic Customization",
        "99% Uptime SLA"
      ],
      stats: { bots: '1', messages: '∞', support: 'Email' }
    },
    {
      id: 'professional',
      name: 'Professional',
      subtitle: 'Most popular choice',
      setupFee: '£499',
      monthlyFee: '£299',
      setupPriceId: 'price_1SK98bG8EcNVoEpvvdBXM611',
      monthlyPriceId: 'price_1SK9TBG8EcNVoEpv4Ki7ykcE',
      popular: true,
      features: [
        "1 AI Chatbot",
        "Unlimited Conversations",
        "Advanced Knowledge Base",
        "Website Crawling & Auto-Updates",
        "Real-Time Analytics Dashboard",
        "Full Customization Options",
        "Priority Support",
        "99.9% Uptime SLA",
        "Enterprise-Grade Security",
        "API Access"
      ],
      stats: { bots: '1', messages: '∞', support: '24/7' }
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      subtitle: 'For large organizations',
      setupFee: 'Custom',
      monthlyFee: 'Contact us',
      setupPriceId: '',
      monthlyPriceId: '',
      popular: false,
      features: [
        "Unlimited AI Chatbots",
        "Unlimited Conversations",
        "Custom Knowledge Base",
        "Advanced Website Integration",
        "Custom Analytics & Reporting",
        "White-label Solutions",
        "Dedicated Account Manager",
        "99.99% Uptime SLA",
        "Custom Security Controls",
        "Full API Access",
        "Custom Integrations",
        "Training & Onboarding"
      ],
      stats: { bots: '∞', messages: '∞', support: 'Dedicated' }
    }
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

        {/* Pricing Cards */}
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-8 md:gap-12 lg:gap-8">
            {pricingPlans.map((plan, index) => (
              <Card
                key={plan.id}
                className={`relative overflow-hidden p-8 bg-gradient-to-br from-card via-card to-primary/5 border-2 shadow-lg hover:shadow-xl transition-all duration-300 ${
                  plan.popular
                    ? 'border-primary/40 scale-105 lg:scale-110'
                    : 'border-primary/20 hover:border-primary/30'
                }`}
              >
                {/* Popular Badge */}
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <div className="inline-flex items-center gap-1 px-4 py-2 bg-primary text-primary-foreground rounded-full text-sm font-semibold shadow-lg">
                      <Star className="w-4 h-4" />
                      Most Popular
                    </div>
                  </div>
                )}

                <div className="relative">
                  {/* Plan Header */}
                  <div className="text-center mb-8">
                    <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
                    <p className="text-muted-foreground text-sm mb-6">{plan.subtitle}</p>

                    {/* Pricing */}
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground">Setup Fee</div>
                      <div className="text-3xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                        {plan.setupFee}
                      </div>

                      <div className="text-sm text-muted-foreground mt-4">Then</div>
                      <div className="flex items-baseline justify-center gap-1">
                        <span className="text-4xl font-black bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                          {plan.monthlyFee}
                        </span>
                        {plan.id !== 'enterprise' && (
                          <span className="text-lg text-muted-foreground">/month</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* CTA Button */}
                  <Button
                    size="lg"
                    variant={plan.popular ? "hero" : "outline"}
                    onClick={() => handlePlanSelect(plan.id as 'small-business' | 'professional' | 'enterprise')}
                    className={`w-full text-lg py-6 mb-8 shadow-lg hover:shadow-xl transition-all ${
                      plan.popular ? '' : 'hover:bg-primary hover:text-primary-foreground'
                    }`}
                  >
                    {plan.id === 'enterprise' ? 'Contact Sales' : 'Get Started'}
                  </Button>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-4 mb-8 p-4 bg-background/50 rounded-lg">
                    <div className="text-center">
                      <TrendingUp className="w-5 h-5 text-accent mx-auto mb-1" />
                      <div className="font-bold">{plan.stats.messages}</div>
                      <div className="text-xs text-muted-foreground">Messages</div>
                    </div>
                    <div className="text-center">
                      <Clock className="w-5 h-5 text-green-500 mx-auto mb-1" />
                      <div className="font-bold text-xs">{plan.stats.support}</div>
                      <div className="text-xs text-muted-foreground">Support</div>
                    </div>
                  </div>

                  {/* Features */}
                  <div className="space-y-3">
                    {plan.features.map((feature, featureIndex) => (
                      <div
                        key={featureIndex}
                        className="flex items-start gap-3 group"
                      >
                        <div className="w-4 h-4 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1 group-hover:bg-primary/20 transition-colors">
                          <Check className="w-2.5 h-2.5 text-primary" />
                        </div>
                        <span className="text-sm leading-relaxed">{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Enterprise Contact Section */}
        <div id="enterprise-contact" className="max-w-4xl mx-auto mt-16">
          <Card className="p-8 bg-gradient-to-br from-card via-card to-primary/5 border-2 border-primary/20">
            <div className="text-center mb-8">
              <h3 className="text-2xl font-bold mb-4">Need Enterprise Solutions?</h3>
              <p className="text-muted-foreground">
                Get in touch with our team to discuss custom pricing, features, and integrations for your organization.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <Card className="p-6 bg-background/50 hover:bg-background/80 transition-colors">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Mail className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold">Email Us</h4>
                    <p className="text-sm text-muted-foreground">Get a detailed quote</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => window.open('mailto:info@agentic-ai.ltd?subject=Enterprise Plan Inquiry&body=Hello, I would like to learn more about the Enterprise plan for AmroBot AI.', '_blank')}
                >
                  info@agentic-ai.ltd
                </Button>
              </Card>

              <Card className="p-6 bg-background/50 hover:bg-background/80 transition-colors">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <Phone className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold">Call Us</h4>
                    <p className="text-sm text-muted-foreground">Speak with an advisor</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => window.open('tel:+447771970567', '_blank')}
                >
                  +44 7771 970 567
                </Button>
              </Card>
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
          </div>
        </div>

        {/* CTA */}
        <div className="text-center mt-20">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Customer Support?</h2>
          <p className="text-muted-foreground mb-8">
            Join businesses worldwide using AmroBot AI for intelligent AI-powered engagement
          </p>

          {/* CTA Buttons - 3 buttons stacked on all devices */}
          <div className="flex flex-col gap-4 max-w-sm mx-auto">
            <Button
              size="lg"
              variant="outline"
              onClick={() => handlePlanSelect('small-business')}
              className="text-lg px-8 py-4 hover:bg-primary hover:text-primary-foreground"
            >
              TRY SMALL BUSINESS
            </Button>
            <Button
              size="lg"
              variant="hero"
              onClick={() => handlePlanSelect('professional')}
              className="text-lg px-8 py-4"
            >
              TRY PROFESSIONAL
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => handlePlanSelect('enterprise')}
              className="text-lg px-8 py-4 hover:bg-primary hover:text-primary-foreground"
            >
              TRY ENTERPRISE
            </Button>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-12 px-4 mt-20">
        <div className="container mx-auto">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <img src={logo} alt="AmroBot AI Logo" className="w-10 h-10" />
                <h3 className="font-bold text-xl">AmroBot AI</h3>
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
