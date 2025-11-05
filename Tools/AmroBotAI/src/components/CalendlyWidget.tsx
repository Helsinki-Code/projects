import { useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from './ui/button';

interface CalendlyWidgetProps {
  schedulingUrl: string;
  prefillName?: string;
  prefillEmail?: string;
  onClose: () => void;
}

export default function CalendlyWidget({
  schedulingUrl,
  prefillName,
  prefillEmail,
  onClose
}: CalendlyWidgetProps) {

  useEffect(() => {
    // Load Calendly widget script
    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  useEffect(() => {
    // Initialize Calendly inline widget
    const initCalendly = () => {
      if (window.Calendly) {
        const prefillData: any = {};

        if (prefillName) {
          prefillData.name = prefillName;
        }
        if (prefillEmail) {
          prefillData.email = prefillEmail;
        }

        window.Calendly.initInlineWidget({
          url: schedulingUrl,
          parentElement: document.getElementById('calendly-embed'),
          prefill: prefillData,
          utm: {}
        });
      } else {
        // Retry after script loads
        setTimeout(initCalendly, 100);
      }
    };

    initCalendly();
  }, [schedulingUrl, prefillName, prefillEmail]);

  return (
    <div className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-background rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col overflow-hidden border border-border animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-4 flex items-center justify-between text-white">
          <div>
            <h2 className="text-xl font-bold">📅 Book Your Appointment</h2>
            <p className="text-sm text-white/90">Choose a time that works best for you</p>
          </div>
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/20 rounded-full"
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Calendly Embed Container */}
        <div
          id="calendly-embed"
          className="flex-1 overflow-auto bg-white"
          style={{ minHeight: '600px' }}
        />

        {/* Footer */}
        <div className="bg-card border-t border-border p-3 text-center">
          <p className="text-xs text-muted-foreground">
            Powered by Calendly • Your information is secure
          </p>
        </div>
      </div>
    </div>
  );
}

// Extend Window interface for Calendly
declare global {
  interface Window {
    Calendly?: {
      initInlineWidget: (options: {
        url: string;
        parentElement: HTMLElement | null;
        prefill?: {
          name?: string;
          email?: string;
          customAnswers?: Record<string, string>;
        };
        utm?: Record<string, string>;
      }) => void;
    };
  }
}
