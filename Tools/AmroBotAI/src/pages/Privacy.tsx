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
                      <li>Name, email address, and contact information</li>
                      <li>Payment and billing information (processed securely through Stripe)</li>
                      <li>Account credentials and authentication data</li>
                      <li>Communications with our support team</li>
                      <li>Company or organization details</li>
                      <li>Profile information and preferences</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">2.2 Usage Information</h3>
                    <p className="leading-relaxed">
                      We automatically collect certain information about your device and how you interact with our Service:
                    </p>
                    <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                      <li>Device information, operating system, and browser type</li>
                      <li>IP address and general geographic location data</li>
                      <li>Usage patterns, analytics, and interaction data</li>
                      <li>Chatbot performance metrics and conversation analytics</li>
                      <li>Pages visited, features used, and time spent on the Service</li>
                      <li>Referral sources and campaign parameters</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">2.3 Chatbot Content and Training Data</h3>
                    <p className="leading-relaxed">
                      We collect and store content you provide to train and operate your chatbots, including:
                    </p>
                    <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                      <li>Website URLs and crawled content for knowledge base creation</li>
                      <li>Uploaded documents, files, and training materials</li>
                      <li>Conversation transcripts between your chatbot and end users</li>
                      <li>Custom responses, prompts, and configuration data</li>
                      <li>Integration data from calendar systems and third-party services</li>
                    </ul>
                    <p className="leading-relaxed mt-2">
                      This data is necessary to provide the Service and is stored securely with encryption at rest and in transit.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">2.4 Third-Party Integrations</h3>
                    <p className="leading-relaxed">
                      When you connect third-party services (such as Google Calendar), we collect:
                    </p>
                    <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                      <li>OAuth tokens and authentication credentials</li>
                      <li>Calendar event data and availability information</li>
                      <li>Integration configuration settings</li>
                    </ul>
                  </div>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">3. How We Use Your Information</h2>
                <div className="text-muted-foreground space-y-2">
                  <p className="leading-relaxed">We use the information we collect for the following purposes:</p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Provide, operate, maintain, and improve the Service and its features</li>
                    <li>Process your payments, manage subscriptions, and send billing notifications</li>
                    <li>Create and train your custom AI chatbots based on your provided knowledge base</li>
                    <li>Enable chatbot conversations and store conversation history for analytics</li>
                    <li>Send you technical notices, security alerts, and support messages</li>
                    <li>Respond to your comments, questions, and customer support requests</li>
                    <li>Analyze usage patterns and metrics to improve user experience and Service performance</li>
                    <li>Monitor and analyze trends, usage, and activities in connection with the Service</li>
                    <li>Detect, investigate, and prevent fraudulent transactions, abuse, and security incidents</li>
                    <li>Facilitate calendar integrations and appointment scheduling when enabled</li>
                    <li>Personalize and improve your experience with the Service</li>
                    <li>Comply with legal obligations and enforce our Terms of Service</li>
                    <li>Send you marketing communications about features, updates, and offers (with your consent)</li>
                  </ul>
                  <p className="leading-relaxed mt-4">
                    <strong className="text-foreground">Legal Basis for Processing (GDPR):</strong> Where applicable under
                    EU/UK data protection laws, we process your personal data based on: (i) your consent, (ii) performance
                    of our contract with you, (iii) compliance with legal obligations, or (iv) our legitimate interests in
                    operating and improving our Service.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">4. Information Sharing and Disclosure</h2>
                <div className="space-y-4 text-muted-foreground">
                  <p className="leading-relaxed">
                    <strong className="text-foreground">We do not sell, rent, or trade your personal information.</strong>
                    We may share your information only in the following limited circumstances:
                  </p>
                  <ul className="list-disc list-inside space-y-2 ml-4">
                    <li><strong className="text-foreground">Service Providers:</strong> We work with trusted third-party
                    service providers who perform services on our behalf, including Stripe (payment processing), Supabase
                    (database and authentication), Google Calendar (appointment integrations), and infrastructure providers.
                    These providers are contractually obligated to protect your data and use it only for the purposes we specify.</li>
                    <li><strong className="text-foreground">AI Service Providers:</strong> We may share chatbot training data
                    and conversation content with AI model providers (such as OpenAI, Anthropic, or similar services) to power
                    your chatbots. These providers process data in accordance with their own privacy policies and data processing
                    agreements.</li>
                    <li><strong className="text-foreground">Legal Requirements:</strong> We may disclose your information if
                    required by law, court order, or governmental regulation, or if we believe disclosure is necessary to:
                    (i) comply with legal obligations, (ii) protect and defend our rights or property, (iii) prevent fraud or
                    abuse, (iv) protect the safety of our users or the public.</li>
                    <li><strong className="text-foreground">Business Transfers:</strong> In connection with any merger, sale
                    of company assets, financing, or acquisition of all or a portion of our business, your information may be
                    transferred to the acquiring entity. You will be notified of any such change via email or prominent notice
                    on the Service.</li>
                    <li><strong className="text-foreground">Aggregated or De-identified Data:</strong> We may share aggregated,
                    anonymized, or de-identified information that cannot reasonably be used to identify you for research,
                    analytics, or marketing purposes.</li>
                    <li><strong className="text-foreground">With Your Consent:</strong> We may share your information with
                    third parties when you explicitly authorize or direct us to do so.</li>
                  </ul>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">5. Data Security</h2>
                <div className="text-muted-foreground space-y-3">
                  <p className="leading-relaxed">
                    We implement industry-standard and enterprise-grade security measures to protect your information from
                    unauthorized access, alteration, disclosure, or destruction. Our security practices include:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Encryption of data in transit using TLS/SSL protocols</li>
                    <li>Encryption of sensitive data at rest in our databases</li>
                    <li>Secure authentication and access controls</li>
                    <li>Regular security assessments and vulnerability testing</li>
                    <li>Secure infrastructure hosted on enterprise cloud platforms</li>
                    <li>Employee access controls and confidentiality obligations</li>
                    <li>Monitoring and logging of system activities</li>
                    <li>Incident response and breach notification procedures</li>
                  </ul>
                  <p className="leading-relaxed mt-3">
                    However, please note that no method of electronic transmission or storage is 100% secure. While we
                    strive to use commercially acceptable means to protect your personal information, we cannot guarantee
                    its absolute security. You are responsible for maintaining the confidentiality of your account credentials
                    and for all activities that occur under your account.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">6. Data Retention</h2>
                <div className="text-muted-foreground space-y-3">
                  <p className="leading-relaxed">
                    We retain your personal information for as long as necessary to provide the Service, fulfill the
                    purposes outlined in this Privacy Policy, and comply with our legal obligations. Specific retention
                    periods include:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li><strong className="text-foreground">Account Information:</strong> Retained for the duration of your
                    active subscription and for a reasonable period after account closure for legal and business purposes</li>
                    <li><strong className="text-foreground">Chatbot Content and Conversations:</strong> Retained while your
                    account is active and may be retained for up to 90 days after account deletion for backup and recovery
                    purposes</li>
                    <li><strong className="text-foreground">Billing and Transaction Records:</strong> Retained for at least
                    7 years to comply with tax and financial regulations</li>
                    <li><strong className="text-foreground">Analytics and Usage Data:</strong> Retained in aggregated or
                    anonymized form indefinitely for business intelligence purposes</li>
                  </ul>
                  <p className="leading-relaxed mt-3">
                    You may request deletion of your data at any time by contacting us at info@agentic-ai.ltd. We will
                    process your request in accordance with applicable data protection laws, subject to our need to retain
                    certain information for legitimate business or legal purposes.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">7. Your Privacy Rights</h2>
                <div className="text-muted-foreground space-y-3">
                  <p className="leading-relaxed">
                    Depending on your location and applicable data protection laws (including GDPR, UK GDPR, and CCPA),
                    you may have the following rights regarding your personal information:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li><strong className="text-foreground">Right of Access:</strong> Request access to your personal information
                    and receive a copy of the data we hold about you</li>
                    <li><strong className="text-foreground">Right to Rectification:</strong> Request correction of inaccurate
                    or incomplete information</li>
                    <li><strong className="text-foreground">Right to Erasure:</strong> Request deletion of your personal
                    information, subject to certain legal exceptions</li>
                    <li><strong className="text-foreground">Right to Restrict Processing:</strong> Request that we limit the
                    processing of your personal information in certain circumstances</li>
                    <li><strong className="text-foreground">Right to Data Portability:</strong> Request a copy of your data
                    in a structured, commonly used, and machine-readable format</li>
                    <li><strong className="text-foreground">Right to Object:</strong> Object to the processing of your personal
                    information based on legitimate interests or for direct marketing purposes</li>
                    <li><strong className="text-foreground">Right to Withdraw Consent:</strong> Where processing is based on
                    consent, you have the right to withdraw consent at any time</li>
                    <li><strong className="text-foreground">Right to Lodge a Complaint:</strong> File a complaint with your
                    local data protection authority if you believe your rights have been violated</li>
                  </ul>
                  <p className="leading-relaxed mt-3">
                    To exercise any of these rights, please contact us at info@agentic-ai.ltd. We will respond to your
                    request within the timeframes required by applicable law (typically 30 days). We may need to verify
                    your identity before processing your request.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">8. Cookies and Tracking Technologies</h2>
                <div className="text-muted-foreground space-y-3">
                  <p className="leading-relaxed">
                    We use cookies and similar tracking technologies to collect and store information about your
                    interactions with our Service. Cookies are small data files stored on your device that help us
                    provide and improve the Service. We use the following types of cookies:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li><strong className="text-foreground">Essential Cookies:</strong> Necessary for the Service to function,
                    including authentication, security, and basic functionality</li>
                    <li><strong className="text-foreground">Analytics Cookies:</strong> Help us understand how users interact
                    with the Service, including page views, session duration, and feature usage</li>
                    <li><strong className="text-foreground">Preference Cookies:</strong> Remember your settings and preferences,
                    such as theme selection and language preferences</li>
                    <li><strong className="text-foreground">Performance Cookies:</strong> Monitor Service performance and
                    identify technical issues</li>
                  </ul>
                  <p className="leading-relaxed mt-3">
                    You can control cookie preferences through your browser settings. Most browsers allow you to refuse
                    cookies or delete existing cookies. However, disabling essential cookies may affect the functionality
                    of the Service. For more information about cookies, visit www.allaboutcookies.org.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">9. Third-Party Services and Links</h2>
                <div className="text-muted-foreground space-y-3">
                  <p className="leading-relaxed">
                    Our Service may contain links to third-party websites, integrate with third-party services, or
                    display content from external sources. These third-party services have their own privacy policies
                    and terms of service. Third-party services we integrate with include:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Stripe (payment processing) - https://stripe.com/privacy</li>
                    <li>Supabase (backend infrastructure) - https://supabase.com/privacy</li>
                    <li>Google Calendar (appointment scheduling) - https://policies.google.com/privacy</li>
                    <li>AI model providers (chatbot functionality)</li>
                  </ul>
                  <p className="leading-relaxed mt-3">
                    We are not responsible for the privacy practices, content, or security of these third-party services.
                    We encourage you to review the privacy policies of any third-party services you access through our
                    Service. When you connect third-party integrations, you grant us permission to access and process
                    information from those services as necessary to provide the Service.
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">10. Children's Privacy</h2>
                <p className="text-muted-foreground leading-relaxed">
                  Our Service is not intended for, and we do not knowingly collect personal information from, children
                  under the age of 16 years. If you are under 16, please do not use the Service or provide any personal
                  information to us. If we learn that we have collected personal information from a child under 16 without
                  verification of parental consent, we will delete that information as quickly as possible. If you believe
                  we might have information from or about a child under 16, please contact us at info@agentic-ai.ltd.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold mb-4">11. International Data Transfers</h2>
                <div className="text-muted-foreground space-y-3">
                  <p className="leading-relaxed">
                    Agentic AI Ltd is based in the United Kingdom. Your information may be transferred to, stored, and
                    processed in countries other than your country of residence, including the United States and European
                    Economic Area, where our service providers and infrastructure are located. These countries may have
                    data protection laws that differ from those in your jurisdiction.
                  </p>
                  <p className="leading-relaxed">
                    When we transfer personal data from the UK or EEA to other countries, we ensure appropriate safeguards
                    are in place to protect your information, including:
                  </p>
                  <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Standard Contractual Clauses approved by the European Commission</li>
                    <li>Data Processing Agreements with service providers</li>
                    <li>Adequacy decisions by regulatory authorities</li>
                    <li>Other legally approved transfer mechanisms</li>
                  </ul>
                  <p className="leading-relaxed mt-3">
                    By using the Service, you consent to the transfer of your information to countries outside your
                    jurisdiction. You can contact us to obtain more information about the safeguards we use for
                    international data transfers.
                  </p>
                </div>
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
