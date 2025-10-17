import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";

export const CTA = () => {
  return (
    <section className="py-32 px-4">
      <div className="container mx-auto">
        <div className="relative rounded-3xl overflow-hidden">
          {/* Animated Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-accent to-primary animate-shimmer bg-[length:200%_200%]" />
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary-foreground/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/20 rounded-full blur-3xl" />
          
          <div className="relative z-10 text-center px-8 py-20 md:p-24">
            <div className="inline-flex items-center gap-2 bg-primary-foreground/20 backdrop-blur-sm px-4 py-2 rounded-full mb-8 border border-primary-foreground/30">
              <Sparkles className="w-4 h-4 text-primary-foreground animate-pulse" />
              <span className="text-sm font-semibold text-primary-foreground">Limited Time Offer</span>
            </div>
            
            <h2 className="text-5xl md:text-6xl font-black mb-6 text-primary-foreground">
              Ready to Transform Your<br />
              Customer Experience?
            </h2>
            <p className="text-xl md:text-2xl mb-12 max-w-3xl mx-auto text-primary-foreground/90">
              Join thousands of businesses using Amro Bot to provide instant, accurate support 24/7
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-8">
              <Button 
                variant="outline" 
                size="lg" 
                className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 border-0 group text-lg px-8 py-6 h-auto shadow-xl"
                onClick={() => window.location.href = '/auth'}
              >
                Start Free Trial
                <ArrowRight className="group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                variant="ghost" 
                size="lg"
                className="text-primary-foreground hover:bg-primary-foreground/10 border border-primary-foreground/30 text-lg px-8 py-6 h-auto"
                onClick={() => window.location.href = '/auth'}
              >
                Schedule Demo
              </Button>
            </div>

            <div className="flex flex-wrap justify-center gap-6 text-sm text-primary-foreground/75">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-primary-foreground/20 flex items-center justify-center">✓</div>
                No credit card required
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-primary-foreground/20 flex items-center justify-center">✓</div>
                14-day free trial
              </div>
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-primary-foreground/20 flex items-center justify-center">✓</div>
                Cancel anytime
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
