import { useEffect, useState } from "react";
import { Globe } from "lucide-react";

export default function CrawlerLoader() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 0;
        return prev + 2;
      });
    }, 100);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative w-full max-w-2xl mx-auto min-h-[300px] flex items-center justify-center bg-background/50 rounded-xl border border-border/50 p-4 my-4">
      {/* Animated background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-accent/5 to-primary/5 animate-pulse"></div>
      
      {/* Network visualization */}
      <svg
        className="absolute inset-0 w-full h-full opacity-20"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Animated connection lines */}
        <line
          x1="10%"
          y1="20%"
          x2="50%"
          y2="50%"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          className="animate-pulse"
          strokeDasharray="5,5"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="0"
            to="10"
            dur="1s"
            repeatCount="indefinite"
          />
        </line>
        <line
          x1="90%"
          y1="20%"
          x2="50%"
          y2="50%"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          className="animate-pulse"
          strokeDasharray="5,5"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="0"
            to="10"
            dur="1.2s"
            repeatCount="indefinite"
          />
        </line>
        <line
          x1="30%"
          y1="80%"
          x2="50%"
          y2="50%"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          className="animate-pulse"
          strokeDasharray="5,5"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="0"
            to="10"
            dur="0.8s"
            repeatCount="indefinite"
          />
        </line>
        <line
          x1="70%"
          y1="80%"
          x2="50%"
          y2="50%"
          stroke="hsl(var(--primary))"
          strokeWidth="2"
          className="animate-pulse"
          strokeDasharray="5,5"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="0"
            to="10"
            dur="1.4s"
            repeatCount="indefinite"
          />
        </line>

        {/* Node circles with pulse animation */}
        <circle cx="10%" cy="20%" r="8" fill="hsl(var(--primary))" className="animate-pulse" />
        <circle cx="90%" cy="20%" r="8" fill="hsl(var(--primary))" className="animate-pulse" style={{ animationDelay: "0.2s" }} />
        <circle cx="30%" cy="80%" r="8" fill="hsl(var(--primary))" className="animate-pulse" style={{ animationDelay: "0.4s" }} />
        <circle cx="70%" cy="80%" r="8" fill="hsl(var(--primary))" className="animate-pulse" style={{ animationDelay: "0.6s" }} />
      </svg>

      {/* Center crawler bot with orbital animation */}
      <div className="relative z-10 flex flex-col items-center gap-4 sm:gap-6 max-w-full">
        {/* Orbital rings */}
        <div className="relative w-24 h-24 sm:w-32 sm:h-32 flex-shrink-0">
          <div className="absolute inset-0 rounded-full border-2 border-primary/30 animate-ping"></div>
          <div className="absolute inset-2 rounded-full border-2 border-accent/30 animate-ping" style={{ animationDelay: "0.3s" }}></div>
          <div className="absolute inset-4 rounded-full border-2 border-primary/30 animate-ping" style={{ animationDelay: "0.6s" }}></div>
          
          {/* Center globe with rotation */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-primary to-accent shadow-2xl flex items-center justify-center animate-pulse">
              <Globe className="w-6 h-6 sm:w-8 sm:h-8 text-primary-foreground animate-spin" style={{ animationDuration: "3s" }} />
              
              {/* Scanning beam effect */}
              <div className="absolute inset-0 rounded-full overflow-hidden">
                <div
                  className="absolute top-0 left-0 w-full h-0.5 sm:h-1 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                  style={{
                    animation: "scan 2s linear infinite",
                  }}
                ></div>
              </div>
            </div>
          </div>

          {/* Orbiting particles */}
          <div className="absolute inset-0 animate-spin" style={{ animationDuration: "4s" }}>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-primary shadow-lg shadow-primary/50"></div>
          </div>
          <div className="absolute inset-0 animate-spin" style={{ animationDuration: "3s", animationDirection: "reverse" }}>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-accent shadow-lg shadow-accent/50"></div>
          </div>
          <div className="absolute inset-0 animate-spin" style={{ animationDuration: "5s" }}>
            <div className="absolute top-1/2 right-0 -translate-y-1/2 w-2 h-2 rounded-full bg-primary/70 shadow-lg shadow-primary/30"></div>
          </div>
        </div>

        {/* Progress text with typing animation */}
        <div className="text-center space-y-2">
          <div className="flex items-center gap-2 justify-center">
            <span className="text-sm font-medium text-foreground">AI-Enhanced Processing</span>
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce"></span>
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0.1s" }}></span>
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: "0.2s" }}></span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full max-w-xs sm:max-w-sm md:max-w-md h-2 bg-muted rounded-full overflow-hidden shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-primary via-accent to-primary rounded-full transition-all duration-300 relative"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-muted-foreground text-center px-4 max-w-md">
            Enhanced multimodal content extraction & semantic analysis
          </p>
        </div>
      </div>

      <style>{`
        @keyframes scan {
          0% {
            transform: translateY(0) scaleX(0.8);
            opacity: 0;
          }
          50% {
            opacity: 1;
          }
          100% {
            transform: translateY(64px) scaleX(1.2);
            opacity: 0;
          }
        }

        @keyframes shimmer {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }

        .animate-shimmer {
          animation: shimmer 2s infinite;
        }
      `}</style>
    </div>
  );
}
