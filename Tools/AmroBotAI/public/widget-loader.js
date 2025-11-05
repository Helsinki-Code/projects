/**
 * AmroBOT AI - Universal Widget Loader
 * Web Component-based chatbot widget that works on ANY platform
 * Version: 1.0.8
 * Updated: Fixed mobile portrait positioning + Agent button live chat + All buttons visible
 * Cache-Bust: 20251104-v8-complete-mobile-fix
 */

(function() {
  'use strict';

  // Prevent multiple initializations
  if (window.AmroBotWidget) return;

  // Production URLs - FIXED
  const SUPABASE_URL = 'https://rtwbvyjnyosxerrcrlkh.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ0d2J2eWpueW9zeGVycmNybGtoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA5MDA3NTAsImV4cCI6MjA3NjQ3Njc1MH0.GLtDnjljMxnifg7Zh1llLadmzTV2bz706N3ZCr3-iJs';
  const WIDGET_APP_URL = 'https://test.amrobotai.com';

  if (typeof console !== 'undefined' && console.log) {
    console.log('[AmroBOT Widget v1.0.8] Supabase URL:', SUPABASE_URL);
    console.log('[AmroBOT Widget v1.0.8] Widget App URL:', WIDGET_APP_URL);
    console.log('[AmroBOT Widget v1.0.8] Using Supabase Edge Function for settings (NOT amrobotai.com/api)');
  }

  // Define the Web Component
  class AmroBotChatWidget extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this.isOpen = false;
      this.isMinimized = true;
    }

    static get observedAttributes() {
      return ['bot-id', 'theme', 'position', 'primary-color', 'auto-open', 'delay'];
    }

    connectedCallback() {
      this.botId = this.getAttribute('bot-id') || this.getAttribute('data-bot-id');

      if (!this.botId) {
        console.error('AmroBOT: bot-id attribute is required');
        return;
      }

      this.theme = this.getAttribute('theme') || 'light';
      this.position = this.getAttribute('position') || 'bottom-right';
      this.primaryColor = this.getAttribute('primary-color') || '#3b82f6';
      this.autoOpen = this.getAttribute('auto-open') === 'true';
      this.delay = parseInt(this.getAttribute('delay') || '0');

      // Load settings and render
      this.loadSettings().then(() => {
        this.render();
        this.attachEventListeners();

        // Auto-open with delay
        if (this.autoOpen) {
          setTimeout(() => this.openWidget(), this.delay);
        }
      });
    }

    async loadSettings() {
      try {
        // Call Supabase Edge Function (correct path!)
        const settingsUrl = `${SUPABASE_URL}/functions/v1/chatbot-settings/${this.botId}`;

        if (typeof console !== 'undefined' && console.log) {
          console.log('[AmroBOT Widget] Fetching settings from:', settingsUrl);
        }

        const response = await fetch(settingsUrl, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'apikey': SUPABASE_ANON_KEY,
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          },
          mode: 'cors',
          credentials: 'omit',
        });

        if (response.ok) {
          this.settings = await response.json();
          this.primaryColor = this.settings.theme_color || this.primaryColor;
          this.position = this.settings.position || this.position;

          if (typeof console !== 'undefined' && console.log) {
            console.log('[AmroBOT Widget] Settings loaded successfully:', this.settings);
          }
        } else {
          console.warn('[AmroBOT Widget] Settings API returned:', response.status, response.statusText);
          // Use defaults
          this.settings = {
            theme_color: this.primaryColor,
            position: this.position,
            bot_name_display: 'AmroBOT AI',
            show_branding: true
          };
        }
      } catch (error) {
        console.error('[AmroBOT Widget] Could not load settings, using defaults', error);
        // Use defaults
        this.settings = {
          theme_color: this.primaryColor,
          position: this.position,
          bot_name_display: 'AmroBOT AI',
          show_branding: true
        };
      }
    }

    render() {
      const positionStyles = this.getPositionStyles();

      this.shadowRoot.innerHTML = `
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }

          :host {
            --primary-color: ${this.primaryColor};
            --text-color: #1f2937;
            --bg-color: #ffffff;
            --border-color: #e5e7eb;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          }

          .widget-container {
            position: fixed;
            ${positionStyles}
            z-index: 999999;
            font-size: 14px;
          }

          .chat-button {
            width: 60px;
            height: 60px;
            border-radius: 50%;
            background: linear-gradient(135deg, var(--primary-color) 0%, #6366f1 100%);
            border: none;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
          }

          .chat-button:hover {
            transform: scale(1.1);
            box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
          }

          .chat-button svg {
            width: 28px;
            height: 28px;
            fill: white;
            transition: transform 0.3s;
          }

          .chat-button.open svg {
            transform: rotate(90deg);
          }

          .notification-badge {
            position: absolute;
            top: -4px;
            right: -4px;
            background: #ef4444;
            color: white;
            border-radius: 50%;
            width: 20px;
            height: 20px;
            font-size: 11px;
            font-weight: bold;
            display: flex;
            align-items: center;
            justify-content: center;
            animation: pulse 2s infinite;
          }

          @keyframes pulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.1); }
          }

          .chat-window {
            position: absolute;
            ${this.position.includes('right') ? 'right: 0;' : 'left: 0;'}
            ${this.position.includes('bottom') ? 'bottom: 75px;' : 'top: 75px;'}
            width: 380px;
            height: 600px;
            max-height: calc(100vh - 100px);
            background: var(--bg-color);
            border-radius: 16px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
            display: flex;
            flex-direction: column;
            opacity: 0;
            transform: scale(0.8) translateY(20px);
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            pointer-events: none;
            overflow: hidden;
          }

          .chat-window.open {
            opacity: 1;
            transform: scale(1) translateY(0);
            pointer-events: all;
          }


          .chat-iframe {
            border: none;
            width: 100%;
            height: 100%;
            display: block;
          }

          .powered-by {
            padding: 8px;
            text-align: center;
            font-size: 11px;
            color: #9ca3af;
            border-top: 1px solid var(--border-color);
            background: #f9fafb;
          }

          .powered-by a {
            color: var(--primary-color);
            text-decoration: none;
            font-weight: 600;
          }

          @media (max-width: 768px) {
            .widget-container {
              position: fixed !important;
            }

            .chat-window {
              position: fixed !important;
              width: 100vw !important;
              height: 100vh !important;
              max-height: 100vh !important;
              border-radius: 0 !important;
              inset: 0 !important;
              margin: 0 !important;
              z-index: 999999;
            }

            .chat-window:not(.open) {
              transform: translateY(100%) !important;
              visibility: hidden;
            }

            .chat-window.open {
              transform: translateY(0) !important;
              opacity: 1 !important;
              visibility: visible !important;
            }

            .chat-button {
              width: 56px;
              height: 56px;
            }
          }

          @media (max-width: 768px) and (orientation: portrait) {
            .chat-window {
              position: fixed !important;
              inset: 0 !important;
              width: 100vw !important;
              height: 100vh !important;
              max-height: 100vh !important;
              top: 0 !important;
              left: 0 !important;
              right: 0 !important;
              bottom: 0 !important;
            }
          }
        </style>

        <div class="widget-container">
          <button class="chat-button" id="chat-toggle" aria-label="Open chat">
            <svg viewBox="0 0 24 24">
              <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/>
            </svg>
            <span class="notification-badge" style="display: none;">1</span>
          </button>

          <div class="chat-window" id="chat-window">
            <iframe
              class="chat-iframe"
              src="${WIDGET_APP_URL}/widget/${this.botId}"
              allow="microphone; camera"
              title="Chat Widget"
              sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
            ></iframe>
          </div>
        </div>
      `;
    }

    getPositionStyles() {
      const positions = {
        'bottom-right': 'bottom: 20px; right: 20px;',
        'bottom-left': 'bottom: 20px; left: 20px;',
        'top-right': 'top: 20px; right: 20px;',
        'top-left': 'top: 20px; left: 20px;',
      };
      return positions[this.position] || positions['bottom-right'];
    }

    attachEventListeners() {
      const toggleBtn = this.shadowRoot.getElementById('chat-toggle');

      toggleBtn?.addEventListener('click', () => this.toggleWidget());

      // Listen for messages from iframe
      window.addEventListener('message', (event) => {
        if (event.data.type === 'amrobot-notification') {
          this.showNotification();
        } else if (event.data.type === 'amrobot-close') {
          console.log('[AmroBOT Widget] Received close request from iframe');
          this.close();
        }
      });
    }

    toggleWidget() {
      this.isOpen ? this.closeWidget() : this.openWidget();
    }

    openWidget() {
      this.isOpen = true;
      const window = this.shadowRoot.getElementById('chat-window');
      const button = this.shadowRoot.getElementById('chat-toggle');
      window?.classList.add('open');
      button?.classList.add('open');
      this.hideNotification();
    }

    closeWidget() {
      this.isOpen = false;
      const window = this.shadowRoot.getElementById('chat-window');
      const button = this.shadowRoot.getElementById('chat-toggle');
      window?.classList.remove('open');
      button?.classList.remove('open');
    }

    minimizeWidget() {
      this.closeWidget();
    }

    showNotification() {
      if (!this.isOpen) {
        const badge = this.shadowRoot.querySelector('.notification-badge');
        if (badge) badge.style.display = 'flex';
      }
    }

    hideNotification() {
      const badge = this.shadowRoot.querySelector('.notification-badge');
      if (badge) badge.style.display = 'none';
    }
  }

  // Register the custom element
  if (!customElements.get('amrobot-chat')) {
    customElements.define('amrobot-chat', AmroBotChatWidget);
  }

  // Global API for programmatic control
  window.AmroBotWidget = {
    version: '1.0.8',

    init: function(config) {
      const widget = document.createElement('amrobot-chat');
      widget.setAttribute('bot-id', config.botId);
      if (config.theme) widget.setAttribute('theme', config.theme);
      if (config.position) widget.setAttribute('position', config.position);
      if (config.primaryColor) widget.setAttribute('primary-color', config.primaryColor);
      if (config.autoOpen) widget.setAttribute('auto-open', 'true');
      if (config.delay) widget.setAttribute('delay', config.delay.toString());
      document.body.appendChild(widget);
      return widget;
    },

    open: function() {
      const widget = document.querySelector('amrobot-chat');
      if (widget) widget.openWidget();
    },

    close: function() {
      const widget = document.querySelector('amrobot-chat');
      if (widget) widget.closeWidget();
    }
  };

  // Auto-init from script tag data attributes
  const currentScript = document.currentScript;
  if (currentScript) {
    const botId = currentScript.getAttribute('data-bot-id');
    if (botId) {
      window.addEventListener('DOMContentLoaded', () => {
        window.AmroBotWidget.init({
          botId: botId,
          theme: currentScript.getAttribute('data-theme'),
          position: currentScript.getAttribute('data-position'),
          primaryColor: currentScript.getAttribute('data-primary-color'),
          autoOpen: currentScript.getAttribute('data-auto-open') === 'true',
          delay: parseInt(currentScript.getAttribute('data-delay') || '0')
        });
      });
    }
  }

})();
