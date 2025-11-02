/**
 * @amrobotai/react-widget
 * Official React component for AmroBOT AI chatbot
 */

import React, { useEffect, useRef } from 'react';

export interface AmroBotWidgetProps {
  /** Your bot ID from AmroBOT dashboard */
  botId: string;

  /** Widget position on the page */
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

  /** Color theme */
  theme?: 'light' | 'dark' | 'auto';

  /** Primary brand color (hex) */
  primaryColor?: string;

  /** Auto-open the widget on page load */
  autoOpen?: boolean;

  /** Delay before auto-opening (in milliseconds) */
  delay?: number;

  /** Custom class name */
  className?: string;
}

/**
 * AmroBOT AI React Widget Component
 *
 * @example
 * ```tsx
 * import { AmroBotWidget } from '@amrobotai/react-widget';
 *
 * function App() {
 *   return (
 *     <AmroBotWidget
 *       botId="your-bot-id"
 *       position="bottom-right"
 *       theme="light"
 *     />
 *   );
 * }
 * ```
 */
export const AmroBotWidget: React.FC<AmroBotWidgetProps> = ({
  botId,
  position = 'bottom-right',
  theme = 'light',
  primaryColor,
  autoOpen = false,
  delay = 0,
  className,
}) => {
  const widgetRef = useRef<HTMLDivElement>(null);
  const scriptLoaded = useRef(false);

  useEffect(() => {
    // Determine environment
    const getScriptUrl = () => {
      const hostname = window.location.hostname;

      if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'http://localhost:8080/widget-loader.js';
      }

      if (hostname.includes('test.amrobotai.com')) {
        return 'https://test.amrobotai.com/widget-loader.js';
      }

      return 'https://cdn.amrobotai.com/widget-loader.js';
    };

    // Load the widget script
    if (!scriptLoaded.current) {
      const script = document.createElement('script');
      script.src = getScriptUrl();
      script.async = true;
      script.defer = true;

      script.onload = () => {
        scriptLoaded.current = true;

        // Create the web component
        if (widgetRef.current && window.customElements && window.customElements.get('amrobot-chat')) {
          const widget = document.createElement('amrobot-chat');
          widget.setAttribute('bot-id', botId);
          widget.setAttribute('position', position);
          widget.setAttribute('theme', theme);

          if (primaryColor) {
            widget.setAttribute('primary-color', primaryColor);
          }

          if (autoOpen) {
            widget.setAttribute('auto-open', 'true');
          }

          if (delay > 0) {
            widget.setAttribute('delay', delay.toString());
          }

          if (className) {
            widget.className = className;
          }

          widgetRef.current.appendChild(widget);
        }
      };

      document.head.appendChild(script);

      return () => {
        // Cleanup
        if (widgetRef.current) {
          widgetRef.current.innerHTML = '';
        }
      };
    }
  }, [botId, position, theme, primaryColor, autoOpen, delay, className]);

  return <div ref={widgetRef} data-amrobot-widget-container />;
};

/**
 * AmroBOT Widget API for programmatic control
 */
export const AmroBotAPI = {
  /**
   * Open the chat widget
   */
  open: () => {
    const widget = document.querySelector('amrobot-chat') as any;
    if (widget && typeof widget.openWidget === 'function') {
      widget.openWidget();
    }
  },

  /**
   * Close the chat widget
   */
  close: () => {
    const widget = document.querySelector('amrobot-chat') as any;
    if (widget && typeof widget.closeWidget === 'function') {
      widget.closeWidget();
    }
  },

  /**
   * Toggle the chat widget
   */
  toggle: () => {
    const widget = document.querySelector('amrobot-chat') as any;
    if (widget && typeof widget.toggleWidget === 'function') {
      widget.toggleWidget();
    }
  },
};

export default AmroBotWidget;
