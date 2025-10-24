import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const Hero = () => {
  const navigate = useNavigate();
  
  return (
    <section className="relative min-h-[90vh] sm:min-h-screen flex items-center justify-center pt-14 sm:pt-16 bg-gradient-dark overflow-hidden">
      {/* Background decorations */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-30" />
      <div className="absolute top-1/4 right-0 sm:right-1/4 w-48 sm:w-72 lg:w-96 h-48 sm:h-72 lg:h-96 bg-primary/20 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 left-0 sm:left-1/4 w-48 sm:w-72 lg:w-96 h-48 sm:h-72 lg:h-96 bg-accent/20 rounded-full blur-3xl" />
      
      <div className="container mx-auto px-4 sm:px-6 relative z-10">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-3xl xs:text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold mb-4 sm:mb-6 animate-fade-in">
            <span className="bg-gradient-hero bg-clip-text text-transparent">
              AI THAT WRITES LIKE
            </span>
            <br />
            <span className="bg-gradient-hero bg-clip-text text-transparent">
              HUMANS THINK
            </span>
          </h1>
          
          <p className="text-base sm:text-lg md:text-xl text-muted-foreground mb-6 sm:mb-8 animate-fade-in px-4" style={{ animationDelay: '0.2s' }}>
            Where AI Meets Content Creation in real time
          </p>
          
          <div className="space-y-4 sm:space-y-6 animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <h2 className="text-xl xs:text-2xl sm:text-3xl md:text-4xl font-semibold text-foreground px-4">
              Generate Content That Ranks,<br className="sm:hidden" />
              <span className="hidden sm:inline"> </span>Converts, and Dominates
            </h2>
            
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-3xl mx-auto px-4">
              Transform your content strategy with AI that understands search intent, creates
              engaging articles, and optimizes for maximum visibility. No more guessing
              games—just intelligent content that works.
            </p>
            
            <Button 
              variant="cta" 
              size="lg" 
              className="mt-6 sm:mt-8 text-sm sm:text-base px-6 sm:px-8"
              onClick={() => navigate('/auth')}
            >
              Start Creating Today
              <ArrowRight className="ml-2" size={18} />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};