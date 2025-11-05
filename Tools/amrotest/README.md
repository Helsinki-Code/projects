# AmroTest - AI-Powered UX Auditing Service

![AmroTest Banner](https://img.shields.io/badge/AmroTest-v1.0.0-00ffff?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-16.0-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue?style=for-the-badge&logo=typescript)
![Tailwind](https://img.shields.io/badge/Tailwind-4.1-38bdf8?style=for-the-badge&logo=tailwind-css)

An automated service where AI agents act as real users to test and audit the end-to-end user experience of web applications, providing detailed reports with screenshots, recordings, and performance metrics.

## 🚀 Features

### 🤖 AI-Powered Testing
- Leverage advanced AI agents (HyperAgent) to test applications like real users
- Goal-oriented audits that adapt to UI changes automatically
- Identify confusing workflows and broken user journeys

### 📊 Comprehensive Reports
- Detailed execution step tracking
- Performance metrics and insights
- Qualitative UX feedback at automation scale

### 👁️ Live Monitoring
- Watch AI agents interact with your application in real-time
- Live view streaming with iframe integration
- Real-time status updates and progress tracking

### 🎨 Premium UI/UX
- Neon cyan dark theme with professional styling
- Responsive design for all devices
- Smooth animations and transitions with Framer Motion
- Toast notifications for user feedback

### 🔧 Advanced Configuration
- Stealth mode for bot detection evasion
- Automatic CAPTCHA solving
- Proxy support for geo-testing
- Configurable max steps and timeout settings

## 📋 Prerequisites

- Node.js 18+ installed
- Hyperbrowser API key ([Get one here](https://app.hyperbrowser.ai/))

## 🛠️ Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd amrotest
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
# Copy the example environment file
cp .env.example .env.local

# Edit .env.local and add your Hyperbrowser API key
HYPERBROWSER_API_KEY=your_api_key_here
```

4. **Run the development server**
```bash
npm run dev
```

5. **Open your browser**
Navigate to [http://localhost:3000](http://localhost:3000)

## 🎯 Usage

### Creating a New Audit

1. Navigate to "New Audit" from the navigation bar
2. Enter the website URL you want to audit
3. Describe the task you want the AI agent to perform (e.g., "Sign up for an account and create a project")
4. Configure advanced options:
   - **Max Steps**: Maximum number of actions the agent can take (10-50)
   - **Stealth Mode**: Enable bot detection evasion
   - **CAPTCHA Solving**: Automatically solve CAPTCHAs
   - **Use Proxy**: Route traffic through proxy servers
5. Click "Start Audit"

### Monitoring an Audit

- Once started, you'll be redirected to the audit detail page
- Watch the live view to see the AI agent in action
- Monitor real-time status updates
- View execution steps as they happen
- Stop the audit at any time if needed

### Viewing Results

After completion, the audit detail page displays:
- ✅ Final audit results with UX feedback
- 📝 Complete list of execution steps
- 🎥 Video recordings (when enabled)
- 📸 Screenshots of key interactions
- 🔍 Performance metrics and insights

### Audit History

- View all past audits in the History page
- Filter by status (completed, failed, in progress)
- Quick access to audit details
- Track audit trends over time

## 🏗️ Project Structure

```
amrotest/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── audit/
│   │   │       ├── start/         # Start new audit
│   │   │       └── [jobId]/       # Get audit status & results
│   │   ├── audit/
│   │   │   ├── new/              # Create new audit form
│   │   │   ├── history/          # Audit history list
│   │   │   └── [jobId]/          # Audit detail & live view
│   │   ├── dashboard/            # Dashboard overview
│   │   ├── layout.tsx            # Root layout
│   │   ├── page.tsx              # Landing page
│   │   └── globals.css           # Global styles
│   ├── components/
│   │   └── Navbar.tsx            # Navigation component
│   ├── lib/
│   │   └── hyperbrowser.ts       # Hyperbrowser client
│   └── types/
│       └── index.ts              # TypeScript type definitions
├── public/                       # Static assets
├── .env.local                    # Environment variables (create this)
├── .env.example                  # Example environment file
├── tailwind.config.js            # Tailwind CSS configuration
├── tsconfig.json                 # TypeScript configuration
├── next.config.js                # Next.js configuration
└── package.json                  # Project dependencies
```

## 🎨 Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) with App Router
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **AI Agent**: [Hyperbrowser HyperAgent](https://docs.hyperbrowser.ai/)
- **UI Components**: [Headless UI](https://headlessui.com/)
- **Icons**: [Heroicons](https://heroicons.com/)
- **Notifications**: [React Hot Toast](https://react-hot-toast.com/)

## 🔑 API Routes

### POST `/api/audit/start`
Start a new audit task
```json
{
  "url": "https://example.com",
  "task": "Sign up and create a project",
  "maxSteps": 20,
  "useProxy": false,
  "solveCaptchas": false,
  "useStealth": true
}
```

### GET `/api/audit/[jobId]/status`
Get the current status of an audit

### GET `/api/audit/[jobId]`
Get the full audit result

### DELETE `/api/audit/[jobId]`
Stop a running audit

## 🎨 Theme Customization

The application uses a premium neon cyan dark theme. Colors can be customized in `tailwind.config.js`:

```js
colors: {
  'neon-cyan': '#00ffff',
  'dark-bg': '#0a0a0f',
  'dark-card': '#151520',
  'dark-border': '#252535',
}
```

## 🚧 Roadmap

- [ ] Database integration for persistent audit storage
- [ ] User authentication and multi-user support
- [ ] Advanced analytics and trends
- [ ] Scheduled audits
- [ ] Email notifications
- [ ] Webhook integrations
- [ ] Custom audit templates
- [ ] Team collaboration features
- [ ] API key management
- [ ] Export reports (PDF, JSON, CSV)

## 📝 License

ISC

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For support, please open an issue in the repository or contact the development team.

---

**Built with ❤️ using Hyperbrowser and Next.js**
