# @amrobotai/react-widget

Official React component for [AmroBOT AI](https://amrobotai.com) chatbot widget.

Add intelligent AI-powered chatbot to your React or Next.js application with one simple component.

## Features

- 🤖 **AI-Powered Conversations** - Natural language understanding with RAG support
- 📅 **Appointment Booking** - Integrated Google Calendar scheduling
- 🎫 **Support Tickets** - Seamless live chat handoff
- 🎨 **Fully Customizable** - Match your brand with custom colors and themes
- 📱 **Mobile Responsive** - Optimized for all screen sizes
- ⚡ **Lightweight** - Minimal bundle impact with lazy loading
- 🔒 **Secure** - Enterprise-grade security and privacy
- 🌍 **Multi-Language** - Supports conversations in multiple languages

## Installation

```bash
npm install @amrobotai/react-widget
# or
yarn add @amrobotai/react-widget
# or
pnpm add @amrobotai/react-widget
```

## Quick Start

### React

```tsx
import { AmroBotWidget } from '@amrobotai/react-widget';

function App() {
  return (
    <div>
      <h1>My Application</h1>

      {/* Chatbot widget appears in bottom-right */}
      <AmroBotWidget botId="your-bot-id-here" />
    </div>
  );
}

export default App;
```

### Next.js App Router

```tsx
// app/layout.tsx
import { AmroBotWidget } from '@amrobotai/react-widget';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <AmroBotWidget botId="your-bot-id-here" />
      </body>
    </html>
  );
}
```

### Next.js Pages Router

```tsx
// pages/_app.tsx
import { AmroBotWidget } from '@amrobotai/react-widget';
import type { AppProps } from 'next/app';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Component {...pageProps} />
      <AmroBotWidget botId="your-bot-id-here" />
    </>
  );
}
```

## Configuration

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `botId` | `string` | **Required** | Your bot ID from [AmroBOT Dashboard](https://amrobotai.com/dashboard) |
| `position` | `'bottom-right'` \| `'bottom-left'` \| `'top-right'` \| `'top-left'` | `'bottom-right'` | Widget position on screen |
| `theme` | `'light'` \| `'dark'` \| `'auto'` | `'light'` | Color theme |
| `primaryColor` | `string` | `'#3b82f6'` | Primary brand color (hex) |
| `autoOpen` | `boolean` | `false` | Auto-open widget on page load |
| `delay` | `number` | `0` | Delay before auto-open (milliseconds) |
| `className` | `string` | `undefined` | Custom CSS class name |

### Examples

#### Custom Position and Theme

```tsx
<AmroBotWidget
  botId="your-bot-id"
  position="bottom-left"
  theme="dark"
/>
```

#### Custom Brand Color

```tsx
<AmroBotWidget
  botId="your-bot-id"
  primaryColor="#ff6b6b"
/>
```

#### Auto-Open After 5 Seconds

```tsx
<AmroBotWidget
  botId="your-bot-id"
  autoOpen={true}
  delay={5000}
/>
```

#### Full Customization

```tsx
<AmroBotWidget
  botId="your-bot-id"
  position="bottom-right"
  theme="auto"
  primaryColor="#10b981"
  autoOpen={false}
  className="my-custom-widget"
/>
```

## Programmatic Control

You can control the widget programmatically using the `AmroBotAPI`:

```tsx
import { AmroBotAPI } from '@amrobotai/react-widget';

// Open the widget
AmroBotAPI.open();

// Close the widget
AmroBotAPI.close();

// Toggle the widget
AmroBotAPI.toggle();
```

### Example: Custom Trigger Button

```tsx
import { AmroBotWidget, AmroBotAPI } from '@amrobotai/react-widget';

function App() {
  return (
    <div>
      <button onClick={() => AmroBotAPI.open()}>
        💬 Chat with us
      </button>

      <AmroBotWidget botId="your-bot-id" />
    </div>
  );
}
```

## Environment Detection

The widget automatically detects your environment and uses the appropriate API:

- **Localhost** (`localhost`, `127.0.0.1`): Uses `http://localhost:8080`
- **Test** (`test.amrobotai.com`): Uses `https://test.amrobotai.com`
- **Production**: Uses `https://cdn.amrobotai.com`

No configuration needed - it just works! ✨

## TypeScript Support

This package includes full TypeScript definitions out of the box.

```tsx
import { AmroBotWidget, AmroBotWidgetProps, AmroBotAPI } from '@amrobotai/react-widget';

const config: AmroBotWidgetProps = {
  botId: 'your-bot-id',
  position: 'bottom-right',
  theme: 'light',
  primaryColor: '#3b82f6',
};

function App() {
  return <AmroBotWidget {...config} />;
}
```

## Styling

The widget uses Shadow DOM for style isolation, so your site's CSS won't affect it. However, you can customize colors and theme via props.

### Custom CSS Class

```tsx
<AmroBotWidget
  botId="your-bot-id"
  className="custom-widget"
/>
```

```css
/* Your CSS */
.custom-widget {
  z-index: 9999;
}
```

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Getting Your Bot ID

1. Sign up at [amrobotai.com](https://amrobotai.com)
2. Create a new chatbot
3. Train it with your content
4. Copy your Bot ID from the dashboard
5. Use it in the `botId` prop

## Advanced Features

### Appointment Booking

Connect your Google Calendar in the AmroBOT dashboard to enable appointment booking:

```tsx
<AmroBotWidget botId="your-bot-id" />
```

Your chatbot will automatically handle:
- Availability checking
- Appointment booking
- Email confirmations
- Google Meet links

### Support Tickets

When users request human assistance, the chatbot creates support tickets and initiates live chat:

```tsx
<AmroBotWidget botId="your-bot-id" />
```

Features:
- Automatic ticket creation
- Live chat handoff
- Email notifications
- Priority routing

### RAG (Retrieval-Augmented Generation)

Train your chatbot on:
- Website content
- PDF documents
- Knowledge base articles
- Product catalogs

The chatbot uses RAG to provide accurate, context-aware responses based on your content.

## Examples

### E-commerce Store

```tsx
<AmroBotWidget
  botId="your-bot-id"
  primaryColor="#f59e0b"
  position="bottom-right"
  autoOpen={true}
  delay={3000}
/>
```

### SaaS Application

```tsx
<AmroBotWidget
  botId="your-bot-id"
  theme="auto"
  position="bottom-right"
/>
```

### Service Business

```tsx
<AmroBotWidget
  botId="your-bot-id"
  primaryColor="#10b981"
  autoOpen={false}
/>
```

## Troubleshooting

### Widget Not Appearing

1. Verify your Bot ID is correct
2. Check browser console for errors
3. Ensure you have an active AmroBOT account

### Script Loading Issues

The widget loads asynchronously. Make sure you're not blocking third-party scripts.

### TypeScript Errors

Ensure you have `@types/react` and `@types/react-dom` installed:

```bash
npm install --save-dev @types/react @types/react-dom
```

## Support

- **Documentation**: [docs.amrobotai.com](https://docs.amrobotai.com)
- **Dashboard**: [amrobotai.com/dashboard](https://amrobotai.com/dashboard)
- **Email**: info@agentic-ai.ltd
- **GitHub**: [github.com/amrobotai/react-widget](https://github.com/amrobotai/react-widget)

## License

MIT © [Agentic AI Ltd](https://agentic-ai.ltd)

## Contributing

We welcome contributions! Please see our contributing guidelines for details.

## Changelog

### 1.0.0 (2025-10-27)

- Initial release
- React component with full TypeScript support
- Environment auto-detection
- Programmatic API
- Support for React 16.8+, 17, and 18
- Next.js App Router and Pages Router support

---

**Built with ❤️ by [Agentic AI Ltd](https://agentic-ai.ltd)**
