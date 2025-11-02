import { Navigation } from "@/components/Navigation";
import { Card } from "@/components/ui/card";
import logo from "@/assets/amrobot-logo.png";

export default function Terms() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <Navigation />
      
      <main className="container mx-auto px-4 py-24">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12 animate-fade-in">
            <h1 className="text-5xl md:text-6xl font-black mb-6">
              Terms of <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Service</span>
            </h1>
            <p className="text-muted-foreground">Last updated: January 2025</p>
          </div>

          <Card className="p-8 md:p-12 bg-card/50 backdrop-blur-sm border-border/50">
            <div className="prose prose-invert max-w-none space-y-8">
              <section>
                <h2 className="text-2xl font-bold mb-4">1. Agreement to Terms</h2>
                <p className="text-muted-foreground leading-relaxed">
                  By accessing and using AmroBot (the "Service"), you agree to be bound by these Terms of Service. 
                  The Service is operated by Agentic AI Ltd, a company registered in England and Wales.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">2. Description of Service</h2>
                <p className="text-muted-foreground leading-relaxed">
                  AmroBot provides AI-powered chatbot creation and management tools. Our subscription service allows 
                  you to create up to 5 chatbots with unlimited conversations, custom knowledge bases, and advanced 
                  analytics capabilities.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">3. Subscription and Payment</h2>
                <div className="space-y-4 text-muted-foreground">
                  <p className="leading-relaxed">
                    <strong className="text-foreground">3.1 Subscription Fee:</strong> The Service is provided on a
                    subscription basis with different plan tiers: Small Business (£100 setup + £99/month) and Professional (£200 setup + £299/month). Enterprise plans have custom pricing.
                  </p>
                  <p className="leading-relaxed">
                    <strong className="text-foreground">3.2 Payment:</strong> Payments are processed through Stripe. 
                    You agree to provide accurate payment information and authorize us to charge your payment method.
                  </p>
                  <p className="leading-relaxed">
                    <strong className="text-foreground">3.3 Automatic Renewal:</strong> Your subscription will 
                    automatically renew each month unless cancelled before the renewal date.
                  </p>
                  <p className="leading-relaxed">
                    <strong className="text-foreground">3.4 Refunds:</strong> We offer a 14-day money-back guarantee 
                    for first-time subscribers. No refunds will be provided after this period.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">4. User Obligations</h2>
                <div className="space-y-4 text-muted-foreground">
                  <p className="leading-relaxed">You agree to:</p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li>Provide accurate and complete registration information</li>
                    <li>Maintain the security of your account credentials</li>
                    <li>Use the Service in compliance with all applicable laws and regulations</li>
                    <li>Not use the Service for any unlawful or prohibited purposes</li>
                    <li>Not attempt to interfere with or disrupt the Service</li>
                    <li>Not share your account access with unauthorized users</li>
                  </ul>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">5. Intellectual Property</h2>
                <p className="text-muted-foreground leading-relaxed">
                  The Service and all content, features, and functionality are owned by Agentic AI Ltd and are 
                  protected by international copyright, trademark, and other intellectual property laws. You retain 
                  ownership of your chatbot content and data.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">6. Data and Privacy</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Your use of the Service is also governed by our Privacy Policy. We collect and process data 
                  necessary to provide the Service and maintain enterprise-grade security standards.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">7. Service Availability</h2>
                <p className="text-muted-foreground leading-relaxed">
                  While we strive to maintain 99.9% uptime, we do not guarantee uninterrupted access to the Service. 
                  We reserve the right to modify, suspend, or discontinue any part of the Service with reasonable notice.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">8. Limitation of Liability</h2>
                <p className="text-muted-foreground leading-relaxed">
                  To the maximum extent permitted by law, Agentic AI Ltd shall not be liable for any indirect, 
                  incidental, special, consequential, or punitive damages resulting from your use of the Service.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">9. Termination</h2>
                <p className="text-muted-foreground leading-relaxed">
                  You may cancel your subscription at any time through your account settings. We reserve the right 
                  to terminate or suspend your account for violations of these Terms.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">10. Changes to Terms</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We reserve the right to modify these Terms at any time. We will notify you of significant changes 
                  via email. Continued use of the Service after changes constitutes acceptance of the updated Terms.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">11. Governing Law</h2>
                <p className="text-muted-foreground leading-relaxed">
                  These Terms shall be governed by and construed in accordance with the laws of England and Wales, 
                  without regard to its conflict of law provisions.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">12. Contact Information</h2>
                <div className="text-muted-foreground space-y-2">
                  <p>For questions about these Terms, please contact us:</p>
                  <p><strong className="text-foreground">Email:</strong> info@agentic-ai.ltd</p>
                  <p><strong className="text-foreground">Phone:</strong> +44 7771 970567</p>
                  <p><strong className="text-foreground">Address:</strong> Tunbridge Wells, Kent, UK</p>
                </div>
              </section>
            </div>
          </Card>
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
                <a href="/privacy-policy" className="block text-sm text-muted-foreground hover:text-primary">Privacy</a>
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
