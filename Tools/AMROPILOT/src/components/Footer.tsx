import { Mail, Phone, Linkedin } from "lucide-react";
import { Link } from "react-router-dom";
import amroPilotLogo from "@/assets/amro-pilot-logo.png";

export const Footer = () => {
  return (
    <footer className="bg-card border-t border-border">
      <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 sm:gap-6">
          <div className="flex items-center space-x-2 sm:space-x-3">
            <img
              src={amroPilotLogo}
              alt="AMRO Pilot"
              className="h-8 sm:h-10 w-auto"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 md:gap-6 text-xs sm:text-sm text-muted-foreground">
            <a href="tel:+447771970567" className="flex items-center gap-1.5 sm:gap-2 hover:text-primary transition-colors">
              <Phone size={14} className="sm:w-4 sm:h-4" />
              <span className="truncate">+44 7771970567</span>
            </a>
            <a href="mailto:info@agentic-ai.ltd" className="flex items-center gap-1.5 sm:gap-2 hover:text-primary transition-colors">
              <Mail size={14} className="sm:w-4 sm:h-4" />
              <span className="truncate">info@agentic-ai.ltd</span>
            </a>
            <a href="https://www.linkedin.com/company/agentic-ai-ltd" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 sm:gap-2 hover:text-primary transition-colors">
              <Linkedin size={14} className="sm:w-4 sm:h-4" />
              LinkedIn
            </a>
          </div>
        </div>

        <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-border">
          <div className="flex flex-col sm:flex-row justify-center items-center gap-3 sm:gap-4 mb-3">
            <Link to="/privacy-policy" className="text-xs sm:text-sm text-muted-foreground hover:text-primary transition-colors">
              Privacy Policy
            </Link>
            <span className="hidden sm:inline text-muted-foreground">•</span>
            <Link to="/terms-and-conditions" className="text-xs sm:text-sm text-muted-foreground hover:text-primary transition-colors">
              Terms and Conditions
            </Link>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground text-center">
            © 2025 AMRO Pilot. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};