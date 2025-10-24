import { Button } from "@/components/ui/button";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import amroPilotLogo from "@/assets/amro-pilot-logo.png";

export const Navigation = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-14 sm:h-16">
          <div className="flex items-center space-x-2 sm:space-x-3">
            <a href="/" className="flex items-center">
              <img 
                src={amroPilotLogo} 
                alt="AMRO Pilot" 
                className="h-8 sm:h-10 w-auto"
              />
            </a>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-6 lg:space-x-8">
            <a href="/about" className="text-sm lg:text-base text-muted-foreground hover:text-primary transition-colors">
              About
            </a>
            <a href="/blog" className="text-sm lg:text-base text-muted-foreground hover:text-primary transition-colors">
              Blog
            </a>
            <a href="/contact" className="text-sm lg:text-base text-muted-foreground hover:text-primary transition-colors">
              Contact
            </a>
          </div>

          <Button 
            className="hidden md:block" 
            variant="default"
            size="sm"
            onClick={() => navigate('/auth')}
          >
            Sign In
          </Button>

          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden p-2 hover:bg-secondary rounded-lg transition-colors"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Toggle menu"
          >
            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-background border-t border-border animate-slide-down">
          <div className="px-4 py-4 space-y-3">
            <a
              href="/about"
              className="block py-2 px-3 text-sm text-muted-foreground hover:text-primary hover:bg-secondary rounded-lg transition-colors"
              onClick={() => setIsMenuOpen(false)}
            >
              About
            </a>
            <a
              href="/blog"
              className="block py-2 px-3 text-sm text-muted-foreground hover:text-primary hover:bg-secondary rounded-lg transition-colors"
              onClick={() => setIsMenuOpen(false)}
            >
              Blog
            </a>
            <a
              href="/contact"
              className="block py-2 px-3 text-sm text-muted-foreground hover:text-primary hover:bg-secondary rounded-lg transition-colors"
              onClick={() => setIsMenuOpen(false)}
            >
              Contact
            </a>
            <Button 
              variant="default" 
              className="w-full mt-2"
              onClick={() => {
                navigate('/auth');
                setIsMenuOpen(false);
              }}
            >
              Sign In
            </Button>
          </div>
        </div>
      )}
    </nav>
  );
};