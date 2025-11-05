import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Shield, Lock, Eye, Database, UserCheck, Clock, Mail } from "lucide-react";

const PrivacyPolicy = () => {
  const sections = [
    {
      icon: Database,
      title: "1. Information We Collect",
      content: (
        <>
          <h3 className="font-semibold text-lg mb-3">1.1 Information You Provide</h3>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li><strong>Account Information:</strong> Email address, name, and password when you register</li>
            <li><strong>Payment Information:</strong> Billing details processed securely through Stripe (we do not store full credit card numbers)</li>
            <li><strong>Content Data:</strong> URLs you submit for analysis, keywords you select, and generated articles</li>
            <li><strong>Profile Information:</strong> Credit balance, usage history, and account preferences</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">1.2 Automatically Collected Information</h3>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li><strong>Usage Data:</strong> Pages visited, features used, time spent on platform, and interaction patterns</li>
            <li><strong>Device Information:</strong> Browser type, operating system, IP address, and device identifiers</li>
            <li><strong>Cookies and Tracking:</strong> Session cookies, authentication tokens, and local storage data for functionality</li>
            <li><strong>Performance Data:</strong> Error logs, system diagnostics, and application performance metrics</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">1.3 Third-Party Data</h3>
          <p className="text-muted-foreground mb-4">
            When you provide URLs for website analysis, we collect publicly available content from those websites to extract keywords and generate SEO-optimized articles.
          </p>
        </>
      )
    },
    {
      icon: Eye,
      title: "2. How We Use Your Information",
      content: (
        <>
          <h3 className="font-semibold text-lg mb-3">2.1 Service Delivery</h3>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Process your article generation requests using AI technology</li>
            <li>Crawl and analyze websites you submit for keyword extraction</li>
            <li>Manage your credit balance and track usage</li>
            <li>Provide access to your generated content and history</li>
            <li>Enable real-time progress tracking for article generation jobs</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">2.2 Platform Improvement</h3>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Analyze usage patterns to enhance user experience and features</li>
            <li>Train and improve our AI models for better content quality</li>
            <li>Conduct research and development on content generation algorithms</li>
            <li>Monitor system performance and identify technical issues</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">2.3 Communication</h3>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Send transactional emails (account verification, password resets, payment confirmations)</li>
            <li>Provide customer support and respond to inquiries</li>
            <li>Send service updates, security alerts, and important notifications</li>
            <li>Share optional marketing communications (with your consent)</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">2.4 Legal Compliance</h3>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Comply with applicable laws, regulations, and legal processes</li>
            <li>Enforce our Terms and Conditions and protect our legal rights</li>
            <li>Prevent fraud, abuse, and security threats</li>
            <li>Respond to law enforcement requests and court orders</li>
          </ul>
        </>
      )
    },
    {
      icon: Lock,
      title: "3. How We Protect Your Information",
      content: (
        <>
          <h3 className="font-semibold text-lg mb-3">3.1 Security Measures</h3>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li><strong>Encryption:</strong> All data transmitted between your browser and our servers is encrypted using TLS/SSL</li>
            <li><strong>Authentication:</strong> Secure password hashing and email-based authentication via Supabase Auth</li>
            <li><strong>Database Security:</strong> Enterprise-grade PostgreSQL database with row-level security policies</li>
            <li><strong>Payment Security:</strong> PCI-DSS compliant payment processing through Stripe</li>
            <li><strong>Access Controls:</strong> Role-based access with separate admin and user permissions</li>
            <li><strong>Infrastructure:</strong> Hosted on secure cloud infrastructure with regular security audits</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">3.2 Data Backup and Recovery</h3>
          <p className="text-muted-foreground mb-4">
            We maintain regular automated backups of your data to prevent loss due to technical failures. Backups are encrypted and stored securely in geographically distributed locations.
          </p>

          <h3 className="font-semibold text-lg mb-3">3.3 Internal Policies</h3>
          <p className="text-muted-foreground mb-4">
            Access to user data is restricted to authorized personnel who require it for operational purposes. All employees and contractors are bound by confidentiality agreements and trained on data protection practices.
          </p>
        </>
      )
    },
    {
      icon: UserCheck,
      title: "4. Information Sharing and Disclosure",
      content: (
        <>
          <h3 className="font-semibold text-lg mb-3">4.1 Third-Party Service Providers</h3>
          <p className="text-muted-foreground mb-3">We share information with trusted service providers who assist in operating our platform:</p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li><strong>Supabase:</strong> Database hosting, authentication, and real-time infrastructure</li>
            <li><strong>Stripe:</strong> Payment processing and subscription management</li>
            <li><strong>AI Providers:</strong> Third-party AI models for content generation (OpenAI, Anthropic, or similar)</li>
            <li><strong>Cloud Infrastructure:</strong> Hosting and content delivery network services</li>
            <li><strong>Analytics Services:</strong> Usage analytics and performance monitoring tools</li>
          </ul>
          <p className="text-muted-foreground mb-4">
            These providers are contractually obligated to use your data only for specified purposes and maintain appropriate security measures.
          </p>

          <h3 className="font-semibold text-lg mb-3">4.2 Business Transfers</h3>
          <p className="text-muted-foreground mb-4">
            In the event of a merger, acquisition, or sale of assets, your information may be transferred to the acquiring entity. We will notify you via email and/or prominent notice on our platform before your data is transferred.
          </p>

          <h3 className="font-semibold text-lg mb-3">4.3 Legal Requirements</h3>
          <p className="text-muted-foreground mb-4">
            We may disclose your information when required by law, court order, or government request, or to protect the rights, property, or safety of AMRO Pilot, our users, or others.
          </p>

          <h3 className="font-semibold text-lg mb-3">4.4 No Sale of Personal Data</h3>
          <p className="text-muted-foreground mb-4">
            We do not sell, rent, or trade your personal information to third parties for their marketing purposes.
          </p>
        </>
      )
    },
    {
      icon: Clock,
      title: "5. Data Retention",
      content: (
        <>
          <p className="text-muted-foreground mb-4">
            We retain your information for as long as necessary to provide our services and fulfill the purposes outlined in this policy:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li><strong>Account Data:</strong> Retained while your account is active and for up to 90 days after deletion</li>
            <li><strong>Generated Content:</strong> Stored indefinitely unless you delete it or close your account</li>
            <li><strong>Transaction Records:</strong> Retained for 7 years for tax and accounting purposes</li>
            <li><strong>Usage Logs:</strong> Retained for up to 12 months for security and analytics</li>
            <li><strong>Backup Data:</strong> Retained for up to 30 days in automated backup systems</li>
          </ul>
          <p className="text-muted-foreground mb-4">
            You can request deletion of your account and associated data at any time by contacting us at info@agentic-ai.ltd.
          </p>
        </>
      )
    },
    {
      icon: Shield,
      title: "6. Your Privacy Rights",
      content: (
        <>
          <p className="text-muted-foreground mb-4">Depending on your location, you may have the following rights:</p>

          <h3 className="font-semibold text-lg mb-3">6.1 General Rights</h3>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li><strong>Access:</strong> Request a copy of the personal data we hold about you</li>
            <li><strong>Correction:</strong> Request correction of inaccurate or incomplete information</li>
            <li><strong>Deletion:</strong> Request deletion of your personal data (subject to legal obligations)</li>
            <li><strong>Portability:</strong> Receive your data in a structured, machine-readable format</li>
            <li><strong>Objection:</strong> Object to processing of your data for certain purposes</li>
            <li><strong>Restriction:</strong> Request limitation on how we use your data</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">6.2 GDPR Rights (EU/UK Users)</h3>
          <p className="text-muted-foreground mb-4">
            If you are located in the European Union or United Kingdom, you have additional rights under the General Data Protection Regulation (GDPR), including the right to lodge a complaint with your local supervisory authority.
          </p>

          <h3 className="font-semibold text-lg mb-3">6.3 CCPA Rights (California Users)</h3>
          <p className="text-muted-foreground mb-4">
            California residents have rights under the California Consumer Privacy Act (CCPA), including the right to opt-out of data sales (note: we do not sell personal information) and non-discrimination for exercising privacy rights.
          </p>

          <h3 className="font-semibold text-lg mb-3">6.4 Exercising Your Rights</h3>
          <p className="text-muted-foreground mb-4">
            To exercise any of these rights, please contact us at info@agentic-ai.ltd. We will respond to your request within 30 days.
          </p>
        </>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      {/* Hero Section */}
      <section className="relative pt-20 pb-12 bg-gradient-to-br from-primary/5 via-transparent to-accent/5">
        <div className="absolute inset-0 bg-grid-pattern opacity-5" />
        <div className="container mx-auto px-4 sm:px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center">
                <Shield className="w-8 h-8 text-primary" />
              </div>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold mb-4 text-foreground">
              Privacy Policy
            </h1>
            <p className="text-lg text-muted-foreground mb-4">
              Last Updated: January 27, 2025
            </p>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              At AMRO Pilot, we take your privacy seriously. This Privacy Policy explains how we collect, use, protect, and share your personal information when you use our AI-powered content generation platform.
            </p>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-12">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="max-w-4xl mx-auto">

            {/* Introduction */}
            <div className="bg-card border border-border rounded-2xl p-6 md:p-8 mb-8">
              <h2 className="text-2xl font-bold mb-4 text-foreground">Introduction</h2>
              <p className="text-muted-foreground mb-4">
                AMRO Pilot, operated by Agentic AI Ltd ("we," "us," or "our"), is committed to protecting the privacy and security of your personal information. This Privacy Policy applies to all users of our platform located at amropilot.com and describes:
              </p>
              <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                <li>What information we collect and why</li>
                <li>How we use and protect your information</li>
                <li>When we share information with third parties</li>
                <li>Your rights and choices regarding your data</li>
                <li>How to contact us with privacy questions</li>
              </ul>
              <p className="text-muted-foreground mt-4">
                By using AMRO Pilot, you consent to the practices described in this Privacy Policy. If you do not agree with this policy, please do not use our services.
              </p>
            </div>

            {/* Policy Sections */}
            <div className="space-y-8">
              {sections.map((section, index) => (
                <div key={index} className="bg-card border border-border rounded-2xl p-6 md:p-8">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center flex-shrink-0">
                      <section.icon className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <h2 className="text-2xl font-bold text-foreground">{section.title}</h2>
                    </div>
                  </div>
                  <div className="text-foreground">
                    {section.content}
                  </div>
                </div>
              ))}
            </div>

            {/* Additional Sections */}
            <div className="space-y-8 mt-8">
              <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-4 text-foreground">7. Cookies and Tracking Technologies</h2>
                <p className="text-muted-foreground mb-4">
                  We use cookies and similar technologies to enhance your experience and collect usage data:
                </p>
                <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                  <li><strong>Essential Cookies:</strong> Required for authentication, security, and basic functionality</li>
                  <li><strong>Functional Cookies:</strong> Remember your preferences and settings</li>
                  <li><strong>Analytics Cookies:</strong> Help us understand how you use our platform</li>
                  <li><strong>Local Storage:</strong> Stores generation state, selected keywords, and session data</li>
                </ul>
                <p className="text-muted-foreground">
                  You can control cookies through your browser settings, but disabling essential cookies may affect platform functionality.
                </p>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-4 text-foreground">8. Children's Privacy</h2>
                <p className="text-muted-foreground mb-4">
                  AMRO Pilot is not intended for users under the age of 18. We do not knowingly collect personal information from children. If we become aware that we have collected data from a child under 18, we will take steps to delete that information promptly.
                </p>
                <p className="text-muted-foreground">
                  If you believe we have collected information from a child, please contact us immediately at info@agentic-ai.ltd.
                </p>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-4 text-foreground">9. International Data Transfers</h2>
                <p className="text-muted-foreground mb-4">
                  Your information may be transferred to and processed in countries other than your country of residence. These countries may have different data protection laws than your jurisdiction.
                </p>
                <p className="text-muted-foreground mb-4">
                  When we transfer data internationally, we implement appropriate safeguards such as:
                </p>
                <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                  <li>Standard Contractual Clauses approved by relevant authorities</li>
                  <li>Ensuring service providers are certified under recognized frameworks</li>
                  <li>Implementing technical and organizational security measures</li>
                </ul>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-4 text-foreground">10. Changes to This Privacy Policy</h2>
                <p className="text-muted-foreground mb-4">
                  We may update this Privacy Policy periodically to reflect changes in our practices, technology, legal requirements, or other factors. When we make material changes, we will:
                </p>
                <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                  <li>Update the "Last Updated" date at the top of this policy</li>
                  <li>Notify you via email or prominent notice on our platform</li>
                  <li>Provide you with an opportunity to review the changes before they take effect</li>
                </ul>
                <p className="text-muted-foreground">
                  Your continued use of AMRO Pilot after changes are posted constitutes acceptance of the updated Privacy Policy.
                </p>
              </div>

              <div className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-2xl p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-4 text-foreground">11. Contact Us</h2>
                <p className="text-muted-foreground mb-6">
                  If you have questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact us:
                </p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-primary" />
                    <span className="text-foreground">Email: info@agentic-ai.ltd</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-primary" />
                    <span className="text-foreground">Company: Agentic AI Ltd</span>
                  </div>
                </div>
                <p className="text-muted-foreground mt-6">
                  We aim to respond to all inquiries within 30 days. For urgent privacy concerns, please indicate "Urgent Privacy Matter" in your subject line.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default PrivacyPolicy;
