/**
 * AmroBOT AI - Universal Widget Loader
 * Web Component-based chatbot widget that works on ANY platform
 * Version: 1.0.0
 */

(function() {
  'use strict';

  // Prevent multiple initializations
  if (window.AmroBotWidget) return;

  // Environment detection
  function getApiUrl() {
    const hostname = window.location.hostname;

    // Localhost / development
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'http://localhost:8080';
    }

    // Test environment
    if (hostname.includes('test.amrobotai.com')) {
      return 'https://test.amrobotai.com';
    }

    // Production environment
    return 'https://amrobotai.com';
  }

  const WIDGET_API_URL = getApiUrl();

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
        const response = await fetch(`${WIDGET_API_URL}/api/chatbot-settings/${this.botId}`);
        if (response.ok) {
          this.settings = await response.json();
          this.primaryColor = this.settings.theme_color || this.primaryColor;
          this.position = this.settings.position || this.position;
        }
      } catch (error) {
        console.warn('AmroBOT: Could not load settings, using defaults', error);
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

          .chat-header {
            background: linear-gradient(135deg, var(--primary-color) 0%, #6366f1 100%);
            color: white;
            padding: 16px 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-radius: 16px 16px 0 0;
          }

          .chat-header-info {
            display: flex;
            align-items: center;
            gap: 12px;
          }

          .chat-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.2);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
          }

          .chat-header-text h3 {
            font-size: 16px;
            font-weight: 600;
            margin-bottom: 2px;
          }

          .chat-header-text p {
            font-size: 12px;
            opacity: 0.9;
          }

          .chat-header-actions {
            display: flex;
            gap: 8px;
          }

          .header-btn {
            background: rgba(255, 255, 255, 0.2);
            border: none;
            color: white;
            width: 32px;
            height: 32px;
            border-radius: 8px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: background 0.2s;
          }

          .header-btn:hover {
            background: rgba(255, 255, 255, 0.3);
          }

          .chat-iframe {
            flex: 1;
            border: none;
            width: 100%;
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

          @media (max-width: 480px) {
            .chat-window {
              width: 100vw;
              height: 100vh;
              max-height: 100vh;
              border-radius: 0;
              bottom: 0;
              top: 0;
              right: 0;
              left: 0;
            }

            .chat-header {
              border-radius: 0;
            }

            .chat-button {
              width: 56px;
              height: 56px;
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
            <div class="chat-header">
              <div class="chat-header-info">
                <div class="chat-avatar">🤖</div>
                <div class="chat-header-text">
                  <h3>${this.settings?.bot_name_display || 'AmroBOT AI'}</h3>
                  <p>Online • Ready to help</p>
                </div>
              </div>
              <div class="chat-header-actions">
                <button class="header-btn" id="minimize-btn" aria-label="Minimize">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="white">
                    <path d="M2 8h12"/>
                  </svg>
                </button>
                <button class="header-btn" id="close-btn" aria-label="Close">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="white">
                    <path d="M12 4L4 12M4 4l8 8"/>
                  </svg>
                </button>
              </div>
            </div>
            <iframe
              class="chat-iframe"
              src="${WIDGET_API_URL}/widget/${this.botId}"
              allow="microphone; camera"
              title="Chat Widget"
            ></iframe>
            ${this.settings?.show_branding !== false ? `
              <div class="powered-by">
                Powered by <a href="https://amrobotai.com" target="_blank">AmroBOT AI</a>
              </div>
            ` : ''}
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
      const closeBtn = this.shadowRoot.getElementById('close-btn');
      const minimizeBtn = this.shadowRoot.getElementById('minimize-btn');

      toggleBtn?.addEventListener('click', () => this.toggleWidget());
      closeBtn?.addEventListener('click', () => this.closeWidget());
      minimizeBtn?.addEventListener('click', () => this.minimizeWidget());

      // Listen for messages from iframe
      window.addEventListener('message', (event) => {
        if (event.data.type === 'amrobot-notification') {
          this.showNotification();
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
    version: '1.0.0',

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
