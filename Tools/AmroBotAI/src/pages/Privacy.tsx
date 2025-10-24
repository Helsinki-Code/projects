import { Navigation } from "@/components/Navigation";
import { Card } from "@/components/ui/card";
import logo from "@/assets/amrobot-logo.png";

export default function Privacy() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <Navigation />
      
      <main className="container mx-auto px-4 py-24">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-12 animate-fade-in">
            <h1 className="text-5xl md:text-6xl font-black mb-6">
              Privacy <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Policy</span>
            </h1>
            <p className="text-muted-foreground">Last updated: January 2025</p>
          </div>

          <Card className="p-8 md:p-12 bg-card/50 backdrop-blur-sm border-border/50">
            <div className="prose prose-invert max-w-none space-y-8">
              <section>
                <h2 className="text-2xl font-bold mb-4">1. Introduction</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Agentic AI Ltd ("we," "our," or "us") operates AmroBot and is committed to protecting your privacy. 
                  This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you 
                  use our Service.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">2. Information We Collect</h2>
                <div className="space-y-4 text-muted-foreground">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">2.1 Personal Information</h3>
                    <p className="leading-relaxed">
                      We collect information that you provide directly to us, including:
                    </p>
                    <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                      <li>Name and email address</li>
                      <li>Payment and billing information</li>
                      <li>Account credentials</li>
                      <li>Communications with our support team</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">2.2 Usage Information</h3>
                    <p className="leading-relaxed">
                      We automatically collect certain information about your device and how you interact with our Service:
                    </p>
                    <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                      <li>Device information and browser type</li>
                      <li>IP address and location data</li>
                      <li>Usage patterns and analytics</li>
                      <li>Chatbot performance metrics</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">2.3 Chatbot Content</h3>
                    <p className="leading-relaxed">
                      We store content you provide to train your chatbots, including websites, documents, and 
                      conversation data. This data is necessary to provide the Service.
                    </p>
                  </div>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">3. How We Use Your Information</h2>
                <div className="text-muted-foreground space-y-2">
                  <p className="leading-relaxed">We use the information we collect to:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Provide, maintain, and improve the Service</li>
                    <li>Process your payments and manage subscriptions</li>
                    <li>Send you technical notices and support messages</li>
                    <li>Respond to your comments and questions</li>
                    <li>Analyze usage patterns to improve user experience</li>
                    <li>Detect and prevent fraud or abuse</li>
                    <li>Comply with legal obligations</li>
                  </ul>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">4. Information Sharing and Disclosure</h2>
                <div className="space-y-4 text-muted-foreground">
                  <p className="leading-relaxed">
                    We do not sell your personal information. We may share your information in the following circumstances:
                  </p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li><strong className="text-foreground">Service Providers:</strong> With third-party vendors who 
                    perform services on our behalf (e.g., Stripe for payments)</li>
                    <li><strong className="text-foreground">Legal Requirements:</strong> When required by law or to 
                    protect our rights</li>
                    <li><strong className="text-foreground">Business Transfers:</strong> In connection with a merger, 
                    sale, or acquisition</li>
                    <li><strong className="text-foreground">With Your Consent:</strong> When you explicitly authorize 
                    us to share information</li>
                  </ul>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">5. Data Security</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We implement enterprise-grade security measures to protect your information, including encryption, 
                  secure servers, and regular security audits. However, no method of transmission over the Internet 
                  is 100% secure, and we cannot guarantee absolute security.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">6. Data Retention</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We retain your information for as long as necessary to provide the Service and fulfill the purposes 
                  outlined in this Privacy Policy. You may request deletion of your data at any time by contacting us.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">7. Your Rights</h2>
                <div className="text-muted-foreground space-y-2">
                  <p className="leading-relaxed">Depending on your location, you may have the following rights:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Access your personal information</li>
                    <li>Correct inaccurate information</li>
                    <li>Request deletion of your information</li>
                    <li>Object to processing of your information</li>
                    <li>Data portability</li>
                    <li>Withdraw consent</li>
                  </ul>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">8. Cookies and Tracking</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We use cookies and similar tracking technologies to collect and store information about your 
                  interactions with our Service. You can control cookie preferences through your browser settings.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">9. Third-Party Services</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Our Service may contain links to third-party websites or integrate with third-party services. 
                  We are not responsible for the privacy practices of these third parties.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">10. Children's Privacy</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Our Service is not intended for children under 16 years of age. We do not knowingly collect 
                  personal information from children under 16.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">11. International Data Transfers</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Your information may be transferred to and processed in countries other than your country of 
                  residence. We ensure appropriate safeguards are in place for such transfers.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">12. Changes to This Privacy Policy</h2>
                <p className="text-muted-foreground leading-relaxed">
                  We may update this Privacy Policy from time to time. We will notify you of significant changes 
                  by posting the new Privacy Policy on this page and updating the "Last updated" date.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">13. Contact Us</h2>
                <div className="text-muted-foreground space-y-2">
                  <p>If you have questions about this Privacy Policy, please contact us:</p>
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
