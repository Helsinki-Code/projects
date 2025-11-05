/**
 * Calendar Integration Component
 * For BotCreate page - CALENDLY ONLY
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Calendar, Check, X, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface CalendarIntegrationProps {
  chatbotId?: string;
  calendarConfig?: any;
  onUpdate?: (config: any) => void;
}

export function CalendarIntegration({
  chatbotId,
  calendarConfig,
  onUpdate,
}: CalendarIntegrationProps) {
  const { toast } = useToast();
  const [calendlyUrl, setCalendlyUrl] = useState(calendarConfig?.calendly_url || '');
  const [isConnected, setIsConnected] = useState(!!calendarConfig?.calendly_url);

  const handleSaveCalendly = () => {
    if (!calendlyUrl) {
      toast({
        variant: "destructive",
        title: "Missing Calendly URL",
        description: "Please enter your Calendly scheduling link",
      });
      return;
    }

    // Validate Calendly URL format
    if (!calendlyUrl.includes('calendly.com/')) {
      toast({
        variant: "destructive",
        title: "Invalid URL",
        description: "Please enter a valid Calendly URL (e.g., https://calendly.com/yourusername)",
      });
      return;
    }

    const config = {
      ...calendarConfig,
      provider: 'calendly',
      calendly_url: calendlyUrl,
    };

    onUpdate?.(config);
    setIsConnected(true);

    toast({
      title: "Calendly Connected",
      description: "Your scheduling link has been saved successfully",
    });
  };

  const handleDisconnect = () => {
    setCalendlyUrl('');
    setIsConnected(false);

    onUpdate?.({
      ...calendarConfig,
      provider: null,
      calendly_url: null,
    });

    toast({
      title: "Calendar disconnected",
      description: "Calendly has been disconnected from this bot",
    });
  };

  return (
    <Card className="p-6 bg-white dark:bg-gray-800">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
            <Calendar className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Calendly Integration</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {isConnected ? "Connected to Calendly" : "Enable appointment booking with Calendly"}
            </p>
          </div>
        </div>

        {isConnected && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <Check className="w-4 h-4" />
              <span className="text-sm font-medium">Connected</span>
            </div>
            <Button variant="outline" size="sm" onClick={handleDisconnect} className="text-gray-900 dark:text-white">
              <X className="w-4 h-4 mr-2" />
              Disconnect
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {/* Instructions */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <h4 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">How to get your Calendly URL:</h4>
          <ol className="text-sm text-blue-800 dark:text-blue-300 space-y-1 list-decimal list-inside">
            <li>Go to <a href="https://calendly.com" target="_blank" rel="noopener noreferrer" className="underline hover:text-blue-600">calendly.com</a></li>
            <li>Create or log in to your account</li>
            <li>Copy your scheduling link (e.g., https://calendly.com/yourusername)</li>
            <li>Paste it below</li>
          </ol>
        </div>

        {/* Calendly URL Input */}
        <div>
          <Label htmlFor="calendly-url" className="text-gray-900 dark:text-white font-semibold">
            Calendly Scheduling Link
          </Label>
          <div className="flex gap-2 mt-2">
            <Input
              id="calendly-url"
              type="url"
              value={calendlyUrl}
              onChange={(e) => setCalendlyUrl(e.target.value)}
              placeholder="https://calendly.com/yourusername"
              className="flex-1 bg-white dark:bg-gray-900 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
              disabled={isConnected}
            />
            {calendlyUrl && !isConnected && (
              <Button onClick={handleSaveCalendly} className="bg-blue-600 hover:bg-blue-700 text-white">
                <Check className="w-4 h-4 mr-2" />
                Connect
              </Button>
            )}
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
            Your chatbot will provide this link when customers want to book an appointment
          </p>
        </div>

        {/* Preview */}
        {isConnected && calendlyUrl && (
          <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4 bg-gray-50 dark:bg-gray-900">
            <Label className="text-gray-900 dark:text-white font-semibold mb-2 block">
              Preview Link:
            </Label>
            <a
              href={calendlyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-2"
            >
              {calendlyUrl}
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        )}
      </div>
    </Card>
  );
}
