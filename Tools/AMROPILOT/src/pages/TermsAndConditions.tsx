import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { FileText, Scale, CreditCard, AlertCircle, Ban, CheckCircle } from "lucide-react";

const TermsAndConditions = () => {
  const sections = [
    {
      icon: CheckCircle,
      title: "1. Acceptance of Terms",
      content: (
        <>
          <p className="text-muted-foreground mb-4">
            By accessing or using AMRO Pilot's platform and services ("Services"), you agree to be bound by these Terms and Conditions ("Terms"). If you do not agree to these Terms, you may not access or use our Services.
          </p>
          <p className="text-muted-foreground mb-4">
            These Terms constitute a legally binding agreement between you ("User," "you," or "your") and Agentic AI Ltd ("AMRO Pilot," "we," "us," or "our").
          </p>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>You must be at least 18 years old to use our Services</li>
            <li>You must provide accurate and complete registration information</li>
            <li>You are responsible for maintaining the confidentiality of your account credentials</li>
            <li>You must comply with all applicable laws and regulations</li>
          </ul>
        </>
      )
    },
    {
      icon: FileText,
      title: "2. Description of Services",
      content: (
        <>
          <p className="text-muted-foreground mb-4">
            AMRO Pilot provides an AI-powered content generation platform that enables users to:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li><strong>Website Analysis:</strong> Submit website URLs for automated crawling and keyword extraction</li>
            <li><strong>Keyword Selection:</strong> Choose from extracted keywords for content targeting</li>
            <li><strong>Article Generation:</strong> Generate SEO-optimized articles using artificial intelligence</li>
            <li><strong>Content Management:</strong> Access, download, and manage generated articles</li>
            <li><strong>Credit System:</strong> Purchase and use credits to generate content</li>
          </ul>
          <p className="text-muted-foreground mb-4">
            <strong>Service Availability:</strong> We strive to maintain 99.9% uptime but do not guarantee uninterrupted access. We may temporarily suspend Services for maintenance, updates, or technical issues. Scheduled maintenance will be communicated in advance when possible.
          </p>
          <p className="text-muted-foreground">
            <strong>Service Modifications:</strong> We reserve the right to modify, suspend, or discontinue any aspect of the Services at any time with reasonable notice to users.
          </p>
        </>
      )
    },
    {
      icon: CreditCard,
      title: "3. Credit System and Pricing",
      content: (
        <>
          <h3 className="font-semibold text-lg mb-3">3.1 Credit-Based Model</h3>
          <p className="text-muted-foreground mb-4">
            AMRO Pilot operates on a credit-based system where:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Each article generation consumes a specified number of credits</li>
            <li>Credits are purchased through our secure payment system powered by Stripe</li>
            <li>Credits are non-refundable once purchased (except as required by law)</li>
            <li>Credits do not expire while your account remains active</li>
            <li>Unused credits may be forfeited if your account is terminated for Terms violations</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">3.2 Pricing and Payments</h3>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>All prices are displayed in the currency specified at checkout (typically USD or GBP)</li>
            <li>Prices are subject to change with 30 days notice to existing users</li>
            <li>Payment processing is handled securely by Stripe; we do not store full credit card details</li>
            <li>You authorize us to charge your payment method for all purchases</li>
            <li>Failed payments may result in suspension of Services until payment is resolved</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">3.3 Refund Policy</h3>
          <p className="text-muted-foreground mb-4">
            Credits are generally non-refundable. However, we may provide refunds at our discretion in the following circumstances:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Technical errors that prevented credit usage</li>
            <li>Duplicate charges due to system errors</li>
            <li>Service failures that prevented article generation</li>
            <li>Requests made within 14 days of purchase for unused credits (subject to evaluation)</li>
          </ul>
          <p className="text-muted-foreground">
            To request a refund, contact info@agentic-ai.ltd with your transaction details. Refunds are processed within 10-14 business days.
          </p>

          <h3 className="font-semibold text-lg mb-3">3.4 Promotional Credits</h3>
          <p className="text-muted-foreground">
            Promotional credits or free trials may be offered at our discretion. These credits may have expiration dates and additional restrictions. Promotional credits cannot be combined with refund requests.
          </p>
        </>
      )
    },
    {
      icon: Scale,
      title: "4. User Responsibilities and Acceptable Use",
      content: (
        <>
          <h3 className="font-semibold text-lg mb-3">4.1 Account Security</h3>
          <p className="text-muted-foreground mb-4">You are responsible for:</p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Maintaining the confidentiality of your password and account credentials</li>
            <li>All activities that occur under your account</li>
            <li>Notifying us immediately of any unauthorized access or security breach</li>
            <li>Not sharing your account with others or allowing multiple users to access a single account</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">4.2 Prohibited Uses</h3>
          <p className="text-muted-foreground mb-4">You agree NOT to use our Services to:</p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Generate content that is illegal, harmful, threatening, abusive, harassing, defamatory, or obscene</li>
            <li>Create content that infringes intellectual property rights of others</li>
            <li>Produce spam, misinformation, or deceptive content</li>
            <li>Generate content promoting violence, discrimination, or hate speech</li>
            <li>Create content for fraudulent, malicious, or harmful purposes</li>
            <li>Attempt to reverse engineer, decompile, or extract our AI models or algorithms</li>
            <li>Use automated systems to access Services beyond normal usage (rate limiting applies)</li>
            <li>Resell or redistribute Services without express written permission</li>
            <li>Impersonate any person or entity or misrepresent affiliation</li>
            <li>Interfere with or disrupt our Services or servers</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">4.3 Content Standards</h3>
          <p className="text-muted-foreground mb-4">
            When using our Services, you must:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Ensure you have permission to crawl and analyze websites you submit</li>
            <li>Respect robots.txt files and website terms of service</li>
            <li>Not use our Services to scrape or harvest data from websites without authorization</li>
            <li>Verify that generated content does not violate any laws or third-party rights before publication</li>
            <li>Take responsibility for reviewing and editing AI-generated content for accuracy and appropriateness</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">4.4 API and Technical Usage</h3>
          <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
            <li>Rate limits apply to prevent abuse; excessive requests may be throttled or blocked</li>
            <li>You may not attempt to circumvent security measures or access restrictions</li>
            <li>Automated access requires prior written approval</li>
            <li>You must not interfere with other users' access to Services</li>
          </ul>
        </>
      )
    },
    {
      icon: FileText,
      title: "5. Intellectual Property Rights",
      content: (
        <>
          <h3 className="font-semibold text-lg mb-3">5.1 Our Intellectual Property</h3>
          <p className="text-muted-foreground mb-4">
            AMRO Pilot and all associated intellectual property, including but not limited to:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Software, code, algorithms, and AI models</li>
            <li>Trademarks, logos, and brand elements</li>
            <li>Website design, interface, and user experience</li>
            <li>Documentation, tutorials, and support materials</li>
          </ul>
          <p className="text-muted-foreground mb-4">
            These remain the exclusive property of Agentic AI Ltd. You are granted a limited, non-exclusive, non-transferable license to use our Services for their intended purpose. This license does not convey any ownership rights.
          </p>

          <h3 className="font-semibold text-lg mb-3">5.2 Generated Content Ownership</h3>
          <p className="text-muted-foreground mb-4">
            Content generated using our AI platform:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li><strong>User Rights:</strong> You own the generated articles and may use them for any lawful purpose</li>
            <li><strong>No Exclusivity:</strong> Similar content may be generated for other users; we do not guarantee uniqueness</li>
            <li><strong>Our License:</strong> You grant us a limited license to use your generated content for service improvement, quality assurance, and AI model training</li>
            <li><strong>Responsibility:</strong> You are solely responsible for ensuring generated content does not infringe third-party rights</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">5.3 User-Provided Content</h3>
          <p className="text-muted-foreground mb-4">
            By submitting URLs, keywords, or other data to our Services, you represent that:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>You have the right to submit such content</li>
            <li>Submission does not violate any third-party rights</li>
            <li>You grant us a license to process, analyze, and use this data to provide Services</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">5.4 DMCA and Copyright Complaints</h3>
          <p className="text-muted-foreground">
            If you believe content generated through our platform infringes your copyright, please contact us at info@agentic-ai.ltd with detailed information about the alleged infringement. We will investigate and take appropriate action in accordance with applicable law.
          </p>
        </>
      )
    },
    {
      icon: AlertCircle,
      title: "6. Disclaimers and Limitations of Liability",
      content: (
        <>
          <h3 className="font-semibold text-lg mb-3">6.1 Service Disclaimers</h3>
          <p className="text-muted-foreground mb-4">
            AMRO Pilot Services are provided "AS IS" and "AS AVAILABLE" without warranties of any kind, either express or implied, including but not limited to:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li><strong>Accuracy:</strong> We do not guarantee the accuracy, completeness, or reliability of AI-generated content</li>
            <li><strong>Quality:</strong> Content quality may vary; human review and editing are recommended</li>
            <li><strong>SEO Results:</strong> We do not guarantee specific search engine rankings or traffic increases</li>
            <li><strong>Availability:</strong> Services may be interrupted due to maintenance, technical issues, or factors beyond our control</li>
            <li><strong>Third-Party Sites:</strong> We are not responsible for websites you submit for analysis or their terms of service</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">6.2 Content Disclaimer</h3>
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 mb-4">
            <p className="text-foreground font-semibold mb-2">IMPORTANT NOTICE:</p>
            <p className="text-muted-foreground">
              AI-generated content may contain errors, inaccuracies, or biases. You are solely responsible for:
            </p>
            <ul className="list-disc pl-6 mt-2 space-y-1 text-muted-foreground">
              <li>Reviewing all generated content before publication</li>
              <li>Verifying factual accuracy and appropriateness</li>
              <li>Ensuring compliance with laws and industry standards</li>
              <li>Any consequences of publishing generated content</li>
            </ul>
          </div>

          <h3 className="font-semibold text-lg mb-3">6.3 Limitation of Liability</h3>
          <p className="text-muted-foreground mb-4">
            To the maximum extent permitted by law, Agentic AI Ltd and its officers, directors, employees, and affiliates shall not be liable for:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Indirect, incidental, special, consequential, or punitive damages</li>
            <li>Loss of profits, revenue, data, or business opportunities</li>
            <li>Damages resulting from use or inability to use Services</li>
            <li>Damages caused by errors, omissions, or inaccuracies in generated content</li>
            <li>Damages from unauthorized access to your account or data</li>
          </ul>
          <p className="text-muted-foreground mb-4">
            Our total liability for all claims arising from your use of Services shall not exceed the amount you paid us in the 12 months preceding the claim, or £100 (whichever is greater).
          </p>

          <h3 className="font-semibold text-lg mb-3">6.4 Indemnification</h3>
          <p className="text-muted-foreground">
            You agree to indemnify, defend, and hold harmless Agentic AI Ltd from any claims, damages, losses, liabilities, and expenses (including legal fees) arising from:
          </p>
          <ul className="list-disc pl-6 mt-3 space-y-2 text-muted-foreground">
            <li>Your use of Services or violation of these Terms</li>
            <li>Content you generate or publish using our platform</li>
            <li>Infringement of third-party rights</li>
            <li>Your breach of any laws or regulations</li>
          </ul>
        </>
      )
    },
    {
      icon: Ban,
      title: "7. Termination and Suspension",
      content: (
        <>
          <h3 className="font-semibold text-lg mb-3">7.1 Termination by You</h3>
          <p className="text-muted-foreground mb-4">
            You may terminate your account at any time by:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Contacting us at info@agentic-ai.ltd with a termination request</li>
            <li>Following the account deletion process in your account settings (if available)</li>
          </ul>
          <p className="text-muted-foreground mb-4">
            Upon termination, you will lose access to all Services and generated content. Unused credits are non-refundable unless required by law.
          </p>

          <h3 className="font-semibold text-lg mb-3">7.2 Termination by Us</h3>
          <p className="text-muted-foreground mb-4">
            We reserve the right to suspend or terminate your account immediately, without notice, if:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>You violate these Terms or our Acceptable Use Policy</li>
            <li>Your account is used for fraudulent, illegal, or harmful activities</li>
            <li>Payment obligations are not met</li>
            <li>We are required to do so by law or legal authority</li>
            <li>Continued provision of Services poses security or legal risks</li>
          </ul>
          <p className="text-muted-foreground mb-4">
            We will make reasonable efforts to notify you before termination unless immediate action is required for legal or security reasons.
          </p>

          <h3 className="font-semibold text-lg mb-3">7.3 Effects of Termination</h3>
          <p className="text-muted-foreground mb-4">
            Upon termination of your account:
          </p>
          <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
            <li>Your access to Services will be immediately revoked</li>
            <li>All generated content may be deleted after 90 days</li>
            <li>Unused credits will be forfeited (no refunds unless legally required)</li>
            <li>Sections of these Terms that by their nature should survive (e.g., liability limitations, indemnification) will continue to apply</li>
          </ul>

          <h3 className="font-semibold text-lg mb-3">7.4 Data Retrieval</h3>
          <p className="text-muted-foreground">
            You may request a copy of your generated content within 30 days of termination by contacting info@agentic-ai.ltd. After this period, we cannot guarantee data availability.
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
                <Scale className="w-8 h-8 text-primary" />
              </div>
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold mb-4 text-foreground">
              Terms and Conditions
            </h1>
            <p className="text-lg text-muted-foreground mb-4">
              Last Updated: January 27, 2025
            </p>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              These Terms and Conditions govern your use of AMRO Pilot's AI-powered content generation platform. Please read them carefully before using our services.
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
              <h2 className="text-2xl font-bold mb-4 text-foreground">Agreement Overview</h2>
              <p className="text-muted-foreground mb-4">
                Welcome to AMRO Pilot! These Terms and Conditions ("Terms") create a legally binding agreement between you and Agentic AI Ltd regarding your use of our AI content generation platform.
              </p>
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-foreground font-semibold mb-2">Key Points:</p>
                <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                  <li>You must be 18+ to use our Services</li>
                  <li>Credits are non-refundable (with limited exceptions)</li>
                  <li>You are responsible for reviewing AI-generated content</li>
                  <li>Prohibited uses may result in account termination</li>
                  <li>We limit liability as permitted by law</li>
                </ul>
              </div>
            </div>

            {/* Terms Sections */}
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
                <h2 className="text-2xl font-bold mb-4 text-foreground">8. Data Protection and Privacy</h2>
                <p className="text-muted-foreground mb-4">
                  Your privacy is important to us. Our collection, use, and protection of your personal data is governed by our Privacy Policy, which is incorporated into these Terms by reference.
                </p>
                <p className="text-muted-foreground mb-4">
                  By using our Services, you consent to:
                </p>
                <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                  <li>Collection and processing of your data as described in the Privacy Policy</li>
                  <li>Use of cookies and tracking technologies for service functionality</li>
                  <li>Storage and processing of data on servers located globally</li>
                  <li>Use of your content data to improve our AI models and Services</li>
                </ul>
                <p className="text-muted-foreground">
                  For detailed information, please review our <a href="/privacy-policy" className="text-primary hover:underline">Privacy Policy</a>.
                </p>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-4 text-foreground">9. Modifications to Terms</h2>
                <p className="text-muted-foreground mb-4">
                  We reserve the right to modify these Terms at any time. When we make material changes:
                </p>
                <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                  <li>We will update the "Last Updated" date at the top of this page</li>
                  <li>We will notify you via email or prominent platform notice at least 30 days before changes take effect</li>
                  <li>Your continued use after the effective date constitutes acceptance of the new Terms</li>
                  <li>If you disagree with changes, you must stop using Services and may request account termination</li>
                </ul>
                <p className="text-muted-foreground">
                  It is your responsibility to review these Terms periodically. We recommend checking for updates when you log in.
                </p>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-4 text-foreground">10. Dispute Resolution and Governing Law</h2>

                <h3 className="font-semibold text-lg mb-3">10.1 Governing Law</h3>
                <p className="text-muted-foreground mb-4">
                  These Terms are governed by the laws of England and Wales, without regard to conflict of law principles. The United Nations Convention on Contracts for the International Sale of Goods does not apply.
                </p>

                <h3 className="font-semibold text-lg mb-3">10.2 Dispute Resolution</h3>
                <p className="text-muted-foreground mb-4">
                  In the event of any dispute, controversy, or claim arising from these Terms or use of Services:
                </p>
                <ul className="list-disc pl-6 mb-4 space-y-2 text-muted-foreground">
                  <li><strong>Informal Resolution:</strong> First, contact us at info@agentic-ai.ltd to attempt informal resolution</li>
                  <li><strong>Negotiation Period:</strong> Both parties agree to negotiate in good faith for 30 days</li>
                  <li><strong>Arbitration:</strong> If informal resolution fails, disputes may be submitted to binding arbitration in London, England</li>
                  <li><strong>Court Jurisdiction:</strong> If arbitration is not pursued, disputes shall be resolved exclusively in the courts of England and Wales</li>
                </ul>

                <h3 className="font-semibold text-lg mb-3">10.3 Class Action Waiver</h3>
                <p className="text-muted-foreground">
                  To the extent permitted by law, you agree that disputes will be resolved on an individual basis and waive any right to participate in class actions or class-wide arbitration.
                </p>
              </div>

              <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-4 text-foreground">11. General Provisions</h2>

                <h3 className="font-semibold text-lg mb-3">11.1 Entire Agreement</h3>
                <p className="text-muted-foreground mb-4">
                  These Terms, together with our Privacy Policy, constitute the entire agreement between you and Agentic AI Ltd regarding use of our Services, superseding any prior agreements.
                </p>

                <h3 className="font-semibold text-lg mb-3">11.2 Severability</h3>
                <p className="text-muted-foreground mb-4">
                  If any provision of these Terms is found to be invalid or unenforceable, the remaining provisions will remain in full force and effect.
                </p>

                <h3 className="font-semibold text-lg mb-3">11.3 Waiver</h3>
                <p className="text-muted-foreground mb-4">
                  Our failure to enforce any right or provision of these Terms does not constitute a waiver of that right or provision.
                </p>

                <h3 className="font-semibold text-lg mb-3">11.4 Assignment</h3>
                <p className="text-muted-foreground mb-4">
                  You may not assign or transfer these Terms or your account without our written consent. We may assign these Terms to any affiliate or in connection with a merger, acquisition, or sale of assets.
                </p>

                <h3 className="font-semibold text-lg mb-3">11.5 Force Majeure</h3>
                <p className="text-muted-foreground mb-4">
                  We shall not be liable for any failure or delay in performance due to circumstances beyond our reasonable control, including natural disasters, war, terrorism, riots, embargoes, acts of civil or military authorities, fire, floods, accidents, pandemics, strikes, or shortages of transportation, facilities, fuel, energy, labor, or materials.
                </p>

                <h3 className="font-semibold text-lg mb-3">11.6 Third-Party Services</h3>
                <p className="text-muted-foreground">
                  Our Services may integrate with or link to third-party services (e.g., Stripe for payments). We are not responsible for third-party services, their terms, or their practices. Your use of third-party services is subject to their respective terms and policies.
                </p>
              </div>

              <div className="bg-gradient-to-br from-primary/5 to-accent/5 rounded-2xl p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-4 text-foreground">12. Contact Information</h2>
                <p className="text-muted-foreground mb-6">
                  If you have questions about these Terms or need to contact us for any reason related to our Services:
                </p>
                <div className="space-y-3 mb-6">
                  <div className="flex items-start gap-3">
                    <FileText className="w-5 h-5 text-primary mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-foreground font-semibold">Legal Entity:</p>
                      <p className="text-muted-foreground">Agentic AI Ltd</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Scale className="w-5 h-5 text-primary mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-foreground font-semibold">Email:</p>
                      <p className="text-muted-foreground">info@agentic-ai.ltd</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-primary mt-1 flex-shrink-0" />
                    <div>
                      <p className="text-foreground font-semibold">Support:</p>
                      <p className="text-muted-foreground">For technical support, use the contact form at /contact</p>
                    </div>
                  </div>
                </div>
                <div className="bg-white/50 dark:bg-black/20 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground">
                    <strong>Response Time:</strong> We aim to respond to all inquiries within 2-3 business days. For urgent matters, please indicate "Urgent" in your subject line.
                  </p>
                </div>
              </div>

              <div className="bg-card border-2 border-primary/20 rounded-2xl p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-4 text-foreground">Acknowledgment</h2>
                <p className="text-muted-foreground mb-4">
                  By clicking "I Accept" during registration or by using our Services, you acknowledge that:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
                  <li>You have read and understood these Terms and Conditions</li>
                  <li>You agree to be bound by these Terms</li>
                  <li>You are at least 18 years of age</li>
                  <li>You have the authority to enter into this agreement</li>
                  <li>You consent to electronic communications from us</li>
                </ul>
                <p className="text-muted-foreground mt-4 font-semibold">
                  If you do not agree to these Terms, you must not access or use AMRO Pilot Services.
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

export default TermsAndConditions;
