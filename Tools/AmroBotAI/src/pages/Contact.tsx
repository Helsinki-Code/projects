import { Navigation } from "@/components/Navigation";
import { Card } from "@/components/ui/card";
import { Mail, Phone, MapPin, Linkedin, Clock, MessageSquare } from "lucide-react";
import logo from "@/assets/amrobot-logo.png";

export default function Contact() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <Navigation />
      
      <main className="container mx-auto px-4 py-24">
        {/* Header */}
        <div className="text-center mb-16 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-black mb-6">
            Get in <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">Touch</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            We're here to help you transform your customer engagement with AI-powered chatbots
          </p>
        </div>

        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12">
          {/* Contact Information */}
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold mb-6">Contact Information</h2>
              <p className="text-muted-foreground mb-8">
                Have questions? Our team is ready to assist you with any inquiries about AmroBot.
              </p>
            </div>

            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all group">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Mail className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold mb-1">Email</h3>
                  <a 
                    href="mailto:info@agentic-ai.ltd" 
                    className="text-primary hover:text-accent transition-colors"
                  >
                    info@agentic-ai.ltd
                  </a>
                  <p className="text-sm text-muted-foreground mt-1">
                    Get in touch for project inquiries
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all group">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent/20 to-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Phone className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold mb-1">Phone</h3>
                  <a 
                    href="tel:+447771970567" 
                    className="text-primary hover:text-accent transition-colors"
                  >
                    +44 7771 970567
                  </a>
                  <p className="text-sm text-muted-foreground mt-1">
                    Call us for immediate assistance
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50 hover:border-destructive/50 transition-all group">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-destructive/20 to-orange-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <MessageSquare className="w-6 h-6 text-destructive" />
                </div>
                <div>
                  <h3 className="font-bold mb-1">Emergency Contact</h3>
                  <a 
                    href="tel:+4401892529563" 
                    className="text-primary hover:text-accent transition-colors"
                  >
                    +44 (0) 1892 529563
                  </a>
                  <p className="text-sm text-muted-foreground mt-1">
                    24/7 emergency support line
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all group">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500/20 to-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <MapPin className="w-6 h-6 text-green-500" />
                </div>
                <div>
                  <h3 className="font-bold mb-1">Location</h3>
                  <p className="text-foreground">
                    Tunbridge Wells, Kent, UK
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Based in the heart of Kent
                  </p>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-card/50 backdrop-blur-sm border-border/50 hover:border-[#0077B5]/50 transition-all group">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0077B5]/20 to-primary/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Linkedin className="w-6 h-6 text-[#0077B5]" />
                </div>
                <div>
                  <h3 className="font-bold mb-1">LinkedIn</h3>
                  <a 
                    href="https://www.linkedin.com/company/agentic-ai-ltd" 
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:text-accent transition-colors"
                  >
                    Agentic AI Ltd
                  </a>
                  <p className="text-sm text-muted-foreground mt-1">
                    Connect with us professionally
                  </p>
                </div>
              </div>
            </Card>
          </div>

          {/* Business Hours & Additional Info */}
          <div className="space-y-8">
            <Card className="p-8 bg-gradient-to-br from-primary/5 via-card to-accent/5 border-border/50">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                  <Clock className="w-6 h-6 text-primary-foreground" />
                </div>
                <h2 className="text-2xl font-bold">Business Hours</h2>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="font-medium">Monday - Friday</span>
                  <span className="text-muted-foreground">9:00 AM - 6:00 PM</span>
                </div>
                <div className="flex justify-between py-2 border-b border-border/50">
                  <span className="font-medium">Saturday</span>
                  <span className="text-muted-foreground">10:00 AM - 4:00 PM</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="font-medium">Sunday</span>
                  <span className="text-muted-foreground">Closed</span>
                </div>
              </div>

              <div className="mt-6 p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                <p className="text-sm font-semibold text-destructive mb-1">
                  Emergency Support Available 24/7
                </p>
                <p className="text-sm text-muted-foreground">
                  For urgent issues, call our emergency line anytime
                </p>
              </div>
            </Card>

            <Card className="p-8 bg-card/50 backdrop-blur-sm border-border/50">
              <h3 className="text-xl font-bold mb-4">About Agentic AI Ltd</h3>
              <p className="text-muted-foreground mb-4">
                We are a leading AI solutions provider specializing in intelligent automation 
                and customer engagement technologies. AmroBot is our flagship product, designed 
                to help businesses leverage the power of AI-driven conversations.
              </p>
              <p className="text-muted-foreground">
                Our team of experts is dedicated to providing cutting-edge AI solutions that 
                drive real business results. Whether you're a small startup or a large enterprise, 
                we have the tools and expertise to help you succeed.
              </p>
            </Card>

            <Card className="p-8 bg-gradient-to-br from-accent/5 to-card border-border/50">
              <h3 className="text-xl font-bold mb-4">Quick Response Promise</h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-primary rounded-full mt-2" />
                  <div>
                    <p className="font-medium">Email Inquiries</p>
                    <p className="text-sm text-muted-foreground">Response within 24 hours</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-accent rounded-full mt-2" />
                  <div>
                    <p className="font-medium">Phone Support</p>
                    <p className="text-sm text-muted-foreground">Immediate assistance during business hours</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-destructive rounded-full mt-2" />
                  <div>
                    <p className="font-medium">Emergency Support</p>
                    <p className="text-sm text-muted-foreground">Available 24/7 for critical issues</p>
                  </div>
                </li>
              </ul>
            </Card>
          </div>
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
