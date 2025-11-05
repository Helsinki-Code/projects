/**
 * Multi-Platform Embed Code Generator
 * Generates installation code for 7 different integration methods
 */

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Copy,
  Check,
  Code,
  Globe,
  Package,
  Sparkles,
  Download,
  ExternalLink,
  Loader2
} from "lucide-react";
import { getWidgetScriptUrl, API_URLS } from "@/config/environment";
import { supabase } from "@/integrations/supabase/client";

interface EmbedCodeGeneratorProps {
  botId: string;
  botName: string;
  settings?: {
    theme_color?: string;
    position?: string;
    show_branding?: boolean;
  };
}

export function EmbedCodeGenerator({ botId, botName, settings }: EmbedCodeGeneratorProps) {
  const { toast } = useToast();
  const [copiedTab, setCopiedTab] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [position, setPosition] = useState(settings?.position || 'bottom-right');
  const [autoOpen, setAutoOpen] = useState(false);
  const [delay, setDelay] = useState('0');
  const [theme, setTheme] = useState('light');

  const widgetUrl = API_URLS.widget(botId);
  const scriptUrl = getWidgetScriptUrl();
  const primaryColor = settings?.theme_color || '#3b82f6';

  const copyToClipboard = async (code: string, tabName: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedTab(tabName);
      toast({
        title: "Copied!",
        description: "Code copied to clipboard",
      });
      setTimeout(() => setCopiedTab(null), 2000);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to copy",
        description: "Please copy manually",
      });
    }
  };

  const downloadWordPressPlugin = async () => {
    setIsDownloading(true);

    try {
      console.log('🔄 Generating WordPress plugin...');

      // Get Supabase session
      const { data: { session } } = await supabase.auth.getSession();
      
      // Get Supabase URL and key from environment
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

      if (!supabaseUrl || !supabaseKey) {
        throw new Error('Supabase configuration missing');
      }

      // Fetch bot settings if needed
      const botPrimaryColor = primaryColor;
      const botPosition = position;

      // Call the plugin generator function using fetch for proper binary handling
      const response = await fetch(
        `${supabaseUrl}/functions/v1/generate-wordpress-plugin`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token || supabaseKey}`,
            'apikey': supabaseKey,
          },
          body: JSON.stringify({
            botId: botId,
            botName: botName,
            themeColor: botPrimaryColor,
            position: botPosition
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Plugin generation error:', errorText);
        throw new Error(`Failed to generate plugin: ${response.statusText}`);
      }

      console.log('✅ Plugin generated successfully');

      // Get the ZIP file as a blob
      const blob = await response.blob();

      if (blob.size === 0) {
        throw new Error('Empty plugin file received');
      }

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `amrobot-ai-${botName.toLowerCase().replace(/[^a-z0-9]/g, '-')}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: "Plugin Downloaded!",
        description: "WordPress plugin is ready to install on your site.",
      });

    } catch (error: any) {
      console.error('❌ Download error:', error);
      toast({
        title: "Download Failed",
        description: error.message || "Failed to download WordPress plugin. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  // 1. WEB COMPONENT CODE
  const webComponentCode = `<!-- AmroBOT AI - Web Component Integration -->
<script src="${scriptUrl}" defer></script>
<amrobot-chat
  bot-id="${botId}"
  theme="${theme}"
  position="${position}"
  primary-color="${primaryColor}"${autoOpen ? `\n  auto-open="true"` : ''}${delay !== '0' ? `\n  delay="${delay}"` : ''}
></amrobot-chat>`;

  // 2. VANILLA JAVASCRIPT CODE
  const vanillaJsCode = `<!-- AmroBOT AI - JavaScript Integration -->
<script src="${scriptUrl}" defer></script>
<script>
  window.addEventListener('DOMContentLoaded', function() {
    window.AmroBotWidget.init({
      botId: '${botId}',
      theme: '${theme}',
      position: '${position}',
      primaryColor: '${primaryColor}',${autoOpen ? `\n      autoOpen: true,` : ''}${delay !== '0' ? `\n      delay: ${delay},` : ''}
    });
  });
</script>`;

  // 3. REACT/NEXT.JS CODE
  const reactCode = `// Install the package
npm install @amrobotai/react-widget

// Or with yarn
yarn add @amrobotai/react-widget

// Then in your React component
import { AmroBotWidget } from '@amrobotai/react-widget';

function App() {
  return (
    <>
      {/* Your app content */}
      <AmroBotWidget
        botId="${botId}"
        theme="${theme}"
        position="${position}"
        primaryColor="${primaryColor}"${autoOpen ? `\n        autoOpen={true}` : ''}${delay !== '0' ? `\n        delay={${delay}}` : ''}
      />
    </>
  );
}`;

  // 4. NEXT.JS APP ROUTER CODE
  const nextJsCode = `// app/layout.tsx
import { AmroBotWidget } from '@amrobotai/react-widget';

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <AmroBotWidget
          botId="${botId}"
          position="${position}"
        />
      </body>
    </html>
  );
}`;

  // 5. WORDPRESS CODE
  const wordpressCode = `<!-- Method 1: Using WordPress Plugin (Recommended) -->
1. Download the AmroBOT WordPress plugin
2. Go to WordPress Admin → Plugins → Add New → Upload Plugin
3. Upload and activate the plugin
4. Go to Settings → AmroBOT AI
5. Enter your Bot ID: ${botId}
6. Save settings

<!-- Method 2: Manual Code Injection -->
1. Go to Appearance → Theme Editor
2. Open footer.php (or use Code Snippets plugin)
3. Add this code before </body>:

<?php
// AmroBOT AI Chatbot
?>
<script src="${scriptUrl}" defer></script>
<amrobot-chat bot-id="${botId}" position="${position}"></amrobot-chat>

<!-- Method 3: Using Shortcode (if plugin installed) -->
[amrobot id="${botId}"]`;

  // 6. SHOPIFY CODE
  const shopifyCode = `<!-- Shopify Integration -->

<!-- Method 1: Theme Liquid (Recommended) -->
1. Go to Online Store → Themes → Actions → Edit Code
2. Open theme.liquid file
3. Add before </body>:

<script src="${scriptUrl}" defer></script>
<amrobot-chat
  bot-id="${botId}"
  position="${position}"
></amrobot-chat>

<!-- Method 2: Using Shopify App (Coming Soon) -->
Install the AmroBOT AI app from Shopify App Store
for seamless integration with your store.`;

  // 7. WIX VELO CODE
  const wixCode = `<!-- Wix Velo Integration -->

<!-- Method 1: Custom Element -->
1. Enable Velo: Settings → Velo Dev Mode → Turn On
2. Add Custom Element to page
3. Set element ID: amrobotWidget
4. Add to Page Code:

$w.onReady(function () {
  const script = document.createElement('script');
  script.src = '${scriptUrl}';
  script.defer = true;
  document.head.appendChild(script);

  const widget = document.createElement('amrobot-chat');
  widget.setAttribute('bot-id', '${botId}');
  widget.setAttribute('position', '${position}');
  document.body.appendChild(widget);
});

<!-- Method 2: Embed Code (Simpler) -->
1. Add an HTML iframe element
2. Set the src to: ${widgetUrl}
3. Style as needed`;

  // 8. SQUARESPACE CODE
  const squarespaceCode = `<!-- Squarespace Integration -->

1. Go to Settings → Advanced → Code Injection
2. Add to FOOTER:

<script src="${scriptUrl}" defer></script>
<amrobot-chat
  bot-id="${botId}"
  position="${position}"
  primary-color="${primaryColor}"
></amrobot-chat>

<!-- For specific pages only: -->
1. Open page editor
2. Add a Code Block
3. Paste the code above
4. Save and publish`;

  // 9. IFRAME FALLBACK CODE
  const iframeCode = `<!-- iFrame Embed (Universal Fallback) -->
<iframe
  src="${widgetUrl}"
  style="position: fixed; ${position.includes('right') ? 'right' : 'left'}: 20px; ${position.includes('bottom') ? 'bottom' : 'top'}: 20px; border: none; z-index: 9999; border-radius: 16px; box-shadow: 0 10px 40px rgba(0,0,0,0.2);"
  width="380"
  height="600"
  allow="microphone; camera"
  title="${botName} Chat"
></iframe>`;

  const platforms = [
    { id: 'webcomponent', name: 'Web Component', icon: Globe, badge: 'Recommended', badgeColor: 'default' },
    { id: 'javascript', name: 'JavaScript', icon: Code, badge: 'Universal', badgeColor: 'secondary' },
    { id: 'react', name: 'React', icon: Package, badge: 'NPM', badgeColor: 'default' },
    { id: 'nextjs', name: 'Next.js', icon: Sparkles, badge: 'Modern', badgeColor: 'default' },
    { id: 'wordpress', name: 'WordPress', icon: Globe, badge: 'Plugin', badgeColor: 'secondary' },
    { id: 'shopify', name: 'Shopify', icon: Package, badge: 'E-commerce', badgeColor: 'default' },
    { id: 'wix', name: 'Wix', icon: Code, badge: 'Velo', badgeColor: 'secondary' },
    { id: 'squarespace', name: 'Squarespace', icon: Globe, badge: 'Simple', badgeColor: 'secondary' },
    { id: 'iframe', name: 'iFrame', icon: Code, badge: 'Fallback', badgeColor: 'outline' },
  ];

  const codes = {
    webcomponent: webComponentCode,
    javascript: vanillaJsCode,
    react: reactCode,
    nextjs: nextJsCode,
    wordpress: wordpressCode,
    shopify: shopifyCode,
    wix: wixCode,
    squarespace: squarespaceCode,
    iframe: iframeCode,
  };

  return (
    <Card className="p-6">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h3 className="text-2xl font-bold mb-2">Embed Your Chatbot</h3>
          <p className="text-muted-foreground">
            Choose your platform and copy the integration code
          </p>
        </div>

        {/* Configuration Options */}
        <Card className="p-4 bg-muted/50">
          <h4 className="font-semibold mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4" />
            Configuration
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <Label>Position</Label>
              <Select value={position} onValueChange={setPosition}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bottom-right">Bottom Right</SelectItem>
                  <SelectItem value="bottom-left">Bottom Left</SelectItem>
                  <SelectItem value="top-right">Top Right</SelectItem>
                  <SelectItem value="top-left">Top Left</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Theme</Label>
              <Select value={theme} onValueChange={setTheme}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="light">Light</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="auto">Auto (System)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Auto Open Delay (seconds)</Label>
              <Input
                type="number"
                value={delay}
                onChange={(e) => setDelay(e.target.value)}
                min="0"
                max="60"
              />
            </div>

            <div className="flex items-end">
              <div className="flex items-center space-x-2">
                <Switch
                  checked={autoOpen}
                  onCheckedChange={setAutoOpen}
                  id="auto-open"
                />
                <Label htmlFor="auto-open" className="cursor-pointer">
                  Auto Open
                </Label>
              </div>
            </div>
          </div>
        </Card>

        {/* Platform Tabs */}
        <Tabs defaultValue="webcomponent" className="w-full">
          <TabsList className="grid grid-cols-3 lg:grid-cols-9 h-auto gap-2 bg-transparent">
            {platforms.map((platform) => (
              <TabsTrigger
                key={platform.id}
                value={platform.id}
                className="flex flex-col items-center gap-1 py-3 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
              >
                <platform.icon className="w-4 h-4" />
                <span className="text-xs font-medium">{platform.name}</span>
                <Badge
                  variant={platform.badgeColor as any}
                  className="text-[10px] px-1 py-0"
                >
                  {platform.badge}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>

          {Object.entries(codes).map(([key, code]) => (
            <TabsContent key={key} value={key} className="mt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-lg">
                      {platforms.find(p => p.id === key)?.name} Integration
                    </h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      {key === 'webcomponent' && 'Universal web component that works everywhere'}
                      {key === 'javascript' && 'Pure JavaScript - no dependencies required'}
                      {key === 'react' && 'React component with TypeScript support'}
                      {key === 'nextjs' && 'Optimized for Next.js 13+ App Router'}
                      {key === 'wordpress' && 'WordPress plugin or manual integration'}
                      {key === 'shopify' && 'Liquid theme integration for Shopify stores'}
                      {key === 'wix' && 'Wix Velo custom element integration'}
                      {key === 'squarespace' && 'Code injection for Squarespace sites'}
                      {key === 'iframe' && 'Simple iframe embed for any platform'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {key === 'react' && (
                      <Button variant="outline" size="sm" asChild>
                        <a href="https://www.npmjs.com/package/@amrobotai/react-widget" target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-4 h-4 mr-2" />
                          NPM
                        </a>
                      </Button>
                    )}
                    {key === 'wordpress' && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={downloadWordPressPlugin}
                        disabled={isDownloading}
                      >
                        {isDownloading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4 mr-2" />
                            Download Plugin
                          </>
                        )}
                      </Button>
                    )}
                    <Button
                      onClick={() => copyToClipboard(code, key)}
                      size="sm"
                    >
                      {copiedTab === key ? (
                        <>
                          <Check className="w-4 h-4 mr-2" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-2" />
                          Copy Code
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <div className="relative">
                  <pre className="bg-slate-950 text-slate-50 p-6 rounded-lg overflow-x-auto text-sm">
                    <code>{code}</code>
                  </pre>
                </div>

                {/* Additional instructions */}
                {key === 'react' && (
                  <Card className="p-4 bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-900">
                    <p className="text-sm text-blue-900 dark:text-blue-100">
                      <strong>📦 Installation:</strong> Run the npm install command first, then import and use the component in your React app.
                    </p>
                  </Card>
                )}

                {key === 'wordpress' && (
                  <Card className="p-4 bg-purple-50 dark:bg-purple-950 border-purple-200 dark:border-purple-900">
                    <p className="text-sm text-purple-900 dark:text-purple-100">
                      <strong>🔌 Plugin:</strong> Download our WordPress plugin for the easiest integration with WooCommerce support!
                    </p>
                  </Card>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>

        {/* Quick Links */}
        <Card className="p-4 bg-gradient-to-r from-primary/10 to-accent/10 border-primary/20">
          <div className="flex items-start gap-4">
            <div className="flex-1">
              <h4 className="font-semibold mb-2">Need Help?</h4>
              <p className="text-sm text-muted-foreground">
                Check our comprehensive documentation for detailed integration guides, troubleshooting, and best practices.
              </p>
            </div>
            <Button variant="outline" asChild>
              <a href="https://docs.amrobotai.com" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4 mr-2" />
                View Docs
              </a>
            </Button>
          </div>
        </Card>
      </div>
    </Card>
  );
}
