### AI-Powered User Experience (UX) Auditing Service

- __The Big Idea:__ An automated service where AI agents act as real users to test and audit the end-to-end user experience of a web application, providing a detailed report with screenshots, recordings, and performance metrics.

- __The Problem It Solves:__ Traditional UI testing is based on rigid scripts that break easily with minor UI changes. Manual UX testing is expensive, slow, and subjective.

- __How Hyperbrowser Makes It Possible:__

  - __Goal-Oriented Agents:__ Use agents like `Gemini Computer Use` or `HyperAgent` to perform high-level tasks, not just follow scripts. For example: "Go to the website, sign up for a new account, create a project, and invite a collaborator."
  - __Human-like Interaction:__ The agents can navigate menus, click buttons, and fill forms based on their understanding of the screen, just like a human. They can identify confusing workflows or broken user journeys that a script would miss.
  - __Session Configuration:__ Easily simulate users from different countries (using proxies) or with different browser settings to test for localization and compatibility issues.

- __The "Unique" Edge:__ This moves beyond simple "did the button work?" testing to "was the user journey intuitive and efficient?". It provides qualitative feedback at the scale and speed of automation.

- __Monetization Strategy:__ A pay-per-audit model or a subscription service for continuous UX monitoring and regression testing.


I NAMED THIS APP AS "AmroTest"!!! AND I WANT IT TO FOLLOW PREMIUM EXCLUSIVE HIGHLY PROFESSIONAL ATTRACTIVE NEON CYAN DARK THEMED APPLICATION NOW!! 

BUILD IT IN REAL TIME NOW PLEASE! NO PLACEHOLDERS NO MOCKS NO SIMULATIONS NOTHING!!!

Agents
HyperAgent
Execute AI agent tasks using HyperAgent, our open-source Playwright-powered framework

HyperAgent is our open-source tool that supercharges Playwright with AI. To view the full details on HyperAgent, check out the HyperAgent Github Repo. Here, we will just go over using one of the features of HyperAgent which is being able to have it automatically execute tasks on your behalf on the web with just a simple call.
By default, HyperAgent tasks are handled in an asynchronous manner of first starting the task and then checking its status until it is completed. However, if you don’t want to handle the monitoring yourself, our SDKs provide a simple function that handles the whole flow and returns the data once the task is completed.
You can view your HyperAgent tasks in the dashboard.
​
How It Works
You can use HyperAgent in two ways:
Start and Wait: SDKs provide a startAndWait() method that blocks until the task completes and returns the result
Async Pattern: Start a task, get a job ID, then poll for status and results—useful for long-running tasks or when you want more control
​
Installation

npm

yarn

pip

uv

Copy

Ask AI
npm install @hyperbrowser/sdk dotenv
​
Quick Start
The simplest way to run a HyperAgent task is with the startAndWait() method, which handles everything for you:

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { config } from "dotenv";

config();

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

async function main() {
  const result = await client.agents.hyperAgent.startAndWait({
    task: "Go to Hacker News and tell me the title of the top post",
    llm: "gpt-4o",
    maxSteps: 20,
  });

  console.log(`Output:\n${result.data?.finalResult}`);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
});
​
Async Pattern
When you need more control, use the async pattern to start a task and poll for results:

Node.js

Python

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { config } from "dotenv";

config();

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

async function main() {
  try {
    // Start the task
    const task = await client.agents.hyperAgent.start({
      task: "What is the title of the first post on Hacker News today?",
      llm: "gpt-4o",
      maxSteps: 20,
    });

    console.log(`Task started: ${task.jobId}`);
    console.log(`Watch live: ${task.liveUrl}`);

    // Poll for completion
    let result;
    while (true) {
      result = await client.agents.hyperAgent.getStatus(task.jobId);
      console.log(`Status: ${result.status}`);

      if (result.status === "completed" || result.status === "failed") {
        break;
      }

      await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5s
    }

    const fullResult = await client.agents.hyperAgent.get(task.jobId);

    if (fullResult.status === "completed") {
      console.log("Result:", fullResult.data?.finalResult);
      console.log("Steps taken:", fullResult.data?.steps?.length);
    } else {
      console.error("Task failed:", fullResult.error);
    }
  } catch (err) {
    console.error(`Error: ${err.message}`);
  }
}

main();
​
Stop a Running Task
Stop a task before it completes:

Node.js

Python

cURL

Copy

Ask AI
await client.agents.hyperAgent.stop("job-id");
​
Parameters
​
task
stringrequired
Natural language description of what you want HyperAgent to accomplish. Be specific for best results.
​
llm
stringdefault:"gpt-4o"
LLM model to use. Available options:
"gpt-4o" - GPT-4o (recommended)
"gpt-4o-mini" - GPT-4o Mini
"gpt-4.1" - GPT-4.1
"gpt-4.1-mini" - GPT-4.1 Mini
​
maxSteps
numberdefault:"20"
Maximum number of actions HyperAgent can take (clicks, typing, navigation, etc.). Increase for complex tasks.
​
sessionId
string
ID of an existing browser session to reuse. Useful for multi-step workflows that need to maintain the same browser session.
​
keepBrowserOpen
booleandefault:"false"
Keep the browser session alive after task completion.
​
sessionOptions
object
Session configuration (proxy, stealth, captcha solving, etc.). Only applies when creating a new session. If you provide an existing sessionId, these options are ignored.
​
useCustomApiKeys
booleandefault:"false"
Use your own LLM API keys instead of consuming Hyperbrowser credits for LLM calls. You will only be charged for browser usage.
​
apiKeys
object
API key for openai. Required when useCustomApiKeys is true.

Copy

Ask AI
{
  openai: "..."
}
The agent may not complete the task within the specified maxSteps. If that happens, try increasing the maxSteps parameter.
Additionally, the browser session used by the AI Agent will time out based on your team’s default Session Timeout settings or the session’s timeoutMinutes parameter if provided. You can adjust the default Session Timeout in the Settings page.
​
Reuse Browser Sessions
You can pass in an existing sessionId to the HyperAgent task so that it can execute the task on an existing session. Also, if you want to keep the session open after executing the task, you can supply the keepBrowserOpen parameter.

Node.js

Python

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { config } from "dotenv";

config();

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

const main = async () => {
  const session = await client.sessions.create();

  try {
    const result = await client.agents.hyperAgent.startAndWait({
      task: "What is the title of the first post on Hacker News today?",
      sessionId: session.id,
      keepBrowserOpen: true,
    });

    console.log(`Output:\n${result.data?.finalResult}`);

    const result2 = await client.agents.hyperAgent.startAndWait({
      task: "Tell me how many upvotes the first post has.",
      sessionId: session.id,
    });

    console.log(`\nOutput:\n${result2.data?.finalResult}`);
  } catch (err) {
    console.error(`Error: ${err}`);
  } finally {
    await client.sessions.stop(session.id);
  }
};

main().catch((err) => {
  console.error(`Error: ${err.message}`);
});
Always set keepBrowserOpen: true on tasks that you want to reuse the session from. Otherwise, the session will be automatically closed when the task completes.
​
Using Your Own API Keys
Bring your own LLM API keys to avoid consuming Hyperbrowser credits for LLM calls. You’ll still be charged for browser session usage, but save on token costs.

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { config } from "dotenv";

config();

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

const main = async () => {
  const result = await client.agents.hyperAgent.startAndWait({
    task: "What is the title of the first post on Hacker News today?",
    llm: "gpt-4o",
    useCustomApiKeys: true,
    apiKeys: {
      openai: "<OPENAI_API_KEY>",
    },
  });

  console.log(`Output:\n\n${result.data?.finalResult}`);
};

main().catch((err) => {
  console.error(`Error: ${err.message}`);
});
​
Session Configuration
Customize the browser session used by HyperAgent with session options.

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { config } from "dotenv";

config();

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

const main = async () => {
  const result = await client.agents.hyperAgent.startAndWait({
    task: "What is the title of the first post on Hacker News today?",
    llm: "gpt-4o",
    sessionOptions: {
      acceptCookies: true,
    }
  });

  console.log(`Output:\n\n${result.data?.finalResult}`);
};

main().catch((err) => {
  console.error(`Error: ${err.message}`);
});


Stealth Mode
Configure anti-detection features for your browser sessions

Stealth mode applies anti-detection techniques to help your automated browser sessions bypass bot detection. Use it when interacting with sites that employ bot protection mechanisms.
​
Basic Usage
Enable standard stealth mode when creating a session:

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { config } from "dotenv";

config();

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

const session = await client.sessions.create({
  useStealth: true,
});
​
Ultra Stealth Mode
For more advanced bot detection evasion, use ultra stealth mode:
Ultra stealth is only available on enterprise plans. Contact us at info@hyperbrowser.ai to learn more.

Node.js

Python

cURL

Copy

Ask AI
const session = await client.sessions.create({
  useUltraStealth: true,
  useProxy: true,
});
​
Combine with Proxies
Stealth mode is most effective when combined with proxies:

Node.js

Python

cURL

Copy

Ask AI
const session = await client.sessions.create({
  useStealth: true,
  useProxy: true,
});
​
Tips
Use ultra stealth for challenging sites - useUltraStealth / use_ultra_stealth provides the strongest protection
Combine with proxies - Pair stealth with proxies for better results


Proxy Configuration
Route your sessions through proxy servers for geo-targeting and IP rotation

Route browser sessions through proxy servers to access geo-restricted content, rotate IPs, and distribute requests across different locations.
Proxy features require a paid plan.
​
Quick Start
Enable Hyperbrowser’s managed proxy network with a single parameter:

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { config } from "dotenv";

config();

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

const session = await client.sessions.create({
  useProxy: true,
});

console.log("Session ID:", session.id);
console.log("WebSocket endpoint:", session.wsEndpoint);
​
Country-Level Targeting
Target specific countries using ISO 3166-1 alpha-2 country codes. Hyperbrowser supports 100+ countries including:
Region	Countries
North America	US, CA, MX
Europe	GB, DE, FR, ES, IT, NL, SE, CH
Asia Pacific	JP, AU, SG, IN, KR, HK, CN
South America	BR, AR, CL
Middle East	AE, SA, IL

Node.js

Python

cURL

Copy

Ask AI
// Target specific countries
const usSession = await client.sessions.create({
  useProxy: true,
  proxyCountry: "US",
});

const gbSession = await client.sessions.create({
  useProxy: true,
  proxyCountry: "GB",
});

const jpSession = await client.sessions.create({
  useProxy: true,
  proxyCountry: "JP",
});
​
US State-Level Targeting
For US proxies, target specific states for more precise geo-targeting:

Node.js

Python

cURL

Copy

Ask AI
// Target California
const caSession = await client.sessions.create({
  useProxy: true,
  proxyCountry: "US",
  proxyState: "CA",
});

// Target New York
const nySession = await client.sessions.create({
  useProxy: true,
  proxyCountry: "US",
  proxyState: "NY",
});

// Target Texas
const txSession = await client.sessions.create({
  useProxy: true,
  proxyCountry: "US",
  proxyState: "TX",
});
State codes use the standard two-letter US state abbreviations (AL, AK, AZ, AR, CA, etc.)
​
City-Level Targeting
Target specific cities for ultra-precise geo-location. Common cities include New York, Los Angeles, Chicago, London, Tokyo, and more.

Node.js

Python

cURL

Copy

Ask AI
// Target New York City
const nycSession = await client.sessions.create({
  useProxy: true,
  proxyCountry: "US",
  proxyCity: "new york",
});

// Target London
const londonSession = await client.sessions.create({
  useProxy: true,
  proxyCountry: "GB",
  proxyCity: "london",
});
proxyCity and proxyState are mutually exclusive. Use one or the other, not both.
While Hyperbrowser supports nearly all countries and a lot of cities, not all areas are guaranteed to be available. Especially for areas with low population density, separate testing should be done to ensure that adequate coverage is available.
​
Custom Proxy Servers
Use your own proxy infrastructure by providing server credentials. Supports HTTP, HTTPS, SOCKS5, SOCKS5h proxies.

Node.js

Python

cURL

Copy

Ask AI
const session = await client.sessions.create({
  useProxy: true,
  proxyServer: "scheme://proxy.example.com:8080",
  proxyServerUsername: "proxy-username",
  proxyServerPassword: "proxy-password",
});

CAPTCHA Solving
Learn how to solve CAPTCHAs in your browser sessions

Hyperbrowser can automatically detect and solve CAPTCHAs when you enable it during session creation.
CAPTCHA solving requires being on a paid plan.
​
Enable CAPTCHA Solving
Set the session creation parameter to enable solving:

Node.js

Python

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { config } from "dotenv";

config();

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

async function main() {
  const session = await client.sessions.create({
    solveCaptchas: true,
  });

  try {
    console.log("Session Live URL:", session.liveUrl);
    console.log("WS Endpoint:", session.wsEndpoint);
    // ... connect with Playwright/Puppeteer and automate
  } finally {
    await client.sessions.stop(session.id);
  }
}

main().catch(console.error);
Some sites require proxies to be enabled for CAPTCHA solving to work reliably.
​
Waiting for CAPTCHA Solve
Solving can take time. When navigating to pages that might contain CAPTCHAs, add appropriate waits:
Node.js

Copy

Ask AI
const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));

await page.goto("https://news.ycombinator.com/", { waitUntil: "networkidle0" });
await sleep(20_000);
A better approach is to wait on session events so you know exactly when a CAPTCHA is detected and when it is solved. Below is an example using Playwright, but you can adapt the same logic for Puppeteer or other libraries.

Node.js

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { config } from "dotenv";
import { chromium } from "playwright";

config();

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const MAX_DETECTION_TRIES = 10;
const MAX_SOLVED_TRIES = 30;

const waitForCaptcha = async (sessionId: string, startTimestamp: number) => {
  let solved = false;
  let detected = false;
  let detectionTries = 0;
  let solvedTries = 0;

  console.log("Waiting for captcha detection...");
  while (!detected && detectionTries < MAX_DETECTION_TRIES) {
    const resp = await client.sessions.eventLogs.list(sessionId, {
      startTimestamp,
      types: ["captcha_detected"],
    });
    const data = resp.data;
    detected = data.length > 0;
    detectionTries++;
    await sleep(1000);
  }
  if (detected) {
    console.log("Captcha detected!");
  } else {
    console.log("Captcha not detected!");
    return;
  }

  console.log("Waiting for captcha solving...");
  while (!solved && solvedTries < MAX_SOLVED_TRIES) {
    const resp = await client.sessions.eventLogs.list(sessionId, {
      startTimestamp,
      types: ["captcha_solved"],
    });
    const data = resp.data;
    solved = data.length > 0;
    solvedTries++;
    await sleep(1000);
  }
  if (solved) {
    console.log("Captcha solved!");
  } else {
    console.log("Captcha not solved!");
  }
};

const main = async () => {
  const session = await client.sessions.create({
    solveCaptchas: true,
  });
  console.log("Session Live URL:", session.liveUrl);

  try {
    const browser = await chromium.connectOverCDP(session.wsEndpoint);
    const context = browser.contexts()[0];
    const page = context.pages()[0];
    const startTimestamp = Date.now();
    await page.goto("https://2captcha.com/demo/cloudflare-turnstile");

    await waitForCaptcha(session.id, startTimestamp);
    await sleep(5_000);
  } catch (err) {
    console.error(`Error: ${err}`);
  } finally {
    await client.sessions.stop(session.id);
  }
};

main();


Recordings
Record and replay your browser sessions with web recordings and video replays

Record and replay your browser sessions to debug failures, analyze behavior, and share reproducible bug reports. Hyperbrowser supports both web recordings (using rrweb) that capture DOM changes and interactions in a lightweight format, and traditional MP4 video recordings for easy sharing.
Session recording playback demo
​
Recording Types
Hyperbrowser supports two types of recordings:
Web Recording (rrweb): Captures DOM changes, interactions, and network requests in a lightweight JSON format that can be replayed with the rrweb player
Video Recording (MP4): Records the session as a standard video file for easy sharing and viewing
​
Enabling Session Recording
To record a session, set enableWebRecording to true when creating a new session. This will record all browser interactions, DOM changes, and network requests for the duration of the session.
The rrweb session recording is enabled by default, so you don’t need to explicitly set the enableWebRecording/enable_web_recording parameter to true/True.

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

const session = await client.sessions.create({
  enableWebRecording: true,
});

console.log(`Session ID: ${session.id}`);
​
Enabling Video Recording
To create a video screen recording (MP4 format), set both enableWebRecording and enableVideoWebRecording to true. Both must be set to true/True.

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

const session = await client.sessions.create({
  enableWebRecording: true,
  enableVideoWebRecording: true,
});

console.log(`Session ID: ${session.id}`);
enableWebRecording must be true for video recording to work.
​
Retrieving Recordings
To retrieve a recording, you need to:
Note the session id when you create the session
Ensure the session has been stopped before fetching the recording
Poll the recording URL endpoint until the status is completed or failed
​
Get Web Recording URL
Retrieve the URL for the rrweb recording:

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

// Poll until recording is ready
let recordingData = await client.sessions.getRecordingURL("session-id");

while (recordingData.status === "pending" || recordingData.status === "in_progress") {
  console.log(`Recording status: ${recordingData.status}, waiting...`);
  await new Promise(resolve => setTimeout(resolve, 1000));
  recordingData = await client.sessions.getRecordingURL("session-id");
}

console.log(recordingData.status); // "not_enabled" | "completed" | "failed"

if (recordingData.status === "completed" && recordingData.recordingUrl) {
  // Fetch the recording data
  const response = await fetch(recordingData.recordingUrl);
  const recordingEvents = await response.json();
  console.log("Recording events:", recordingEvents);
} else if (recordingData.status === "failed") {
  console.error("Recording failed:", recordingData.error);
}
​
Get Video Recording URL
Retrieve the URL for the video recording (MP4):

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

// Poll until video recording is ready
let recordingData = await client.sessions.getVideoRecordingURL("session-id");

while (recordingData.status === "pending" || recordingData.status === "in_progress") {
  console.log(`Video recording status: ${recordingData.status}, waiting...`);
  await new Promise(resolve => setTimeout(resolve, 1000));
  recordingData = await client.sessions.getVideoRecordingURL("session-id");
}

console.log(recordingData.status); // "not_enabled" | "completed" | "failed"

if (recordingData.status === "completed" && recordingData.recordingUrl) {
  console.log(`Download video: ${recordingData.recordingUrl}`);
} else if (recordingData.status === "failed") {
  console.error("Video recording failed:", recordingData.error);
}
​
Response Format
Both recording endpoints return the same response structure:

Copy

Ask AI
{
  "status": "completed",
  "recordingUrl": "https://...",
  "error": null
}
Status values:
not_enabled - Recording was not enabled for this session
pending - Recording is queued for processing
in_progress - Recording is being processed
completed - Recording is ready (check recordingUrl)
failed - Recording failed (check error for details)
​
Replaying rrweb Recordings
​
Using the rrweb Player
Once you have the recording data, you can replay it using rrweb’s player:

Copy

Ask AI
<!-- Include rrweb player -->
<script src="https://cdn.jsdelivr.net/npm/rrweb-player@latest/dist/index.js"></script>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/rrweb-player@latest/dist/style.css" />

<!-- Player container -->
<div id="player"></div>

<script>
  // If using rrweb npm package
  import rrwebPlayer from "rrweb-player";
  import "rrweb-player/dist/style.css";

  const recordingData = YOUR_RECORDING_DATA;

  const replayer = new rrwebPlayer({
    target: document.getElementById('player'),
    props: {
      events: recordingData,
      showController: true,
      autoPlay: true,
    },
  });
</script>
This launches an interactive player UI that allows you to play, pause, rewind, and inspect the recorded session.
​
Building a Custom Player
You can also use rrweb’s APIs to build your own playback UI. Refer to the rrweb documentation for details on customizing the Replayer.
​
Complete Example
Here’s a full workflow that creates a session, performs automation, and retrieves the recording:

Node.js

Python

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { chromium } from "playwright-core";
import { config } from "dotenv";

config();

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runWithRecording() {
  // Create session with recording enabled
  const session = await client.sessions.create({
    enableWebRecording: true,
    enableVideoWebRecording: true,
  });

  console.log(`Session created: ${session.id}`);

  try {
    // Connect and run automation
    const browser = await chromium.connectOverCDP(session.wsEndpoint);
    const defaultContext = browser.contexts()[0];
    const page = defaultContext.pages()[0];

    await page.goto("https://example.com");
    await page.click("a");
    await page.goto("https://hackernews.com");
  } catch (error) {
    console.error("Error during automation:", error);
  } finally {
    // Stop the session
    await client.sessions.stop(session.id);
  }

  // Poll for web recording
  console.log("Waiting for web recording to be processed...");
  let webRecording = await client.sessions.getRecordingURL(session.id);
  while (
    webRecording.status === "pending" ||
    webRecording.status === "in_progress"
  ) {
    await sleep(1000);
    webRecording = await client.sessions.getRecordingURL(session.id);
  }
  if (webRecording.status === "completed") {
    console.log(`Web recording: ${webRecording.recordingUrl}`);
  } else if (webRecording.status === "failed") {
    console.error("Web recording failed:", webRecording.error);
  }

  // Poll for video recording
  console.log("Waiting for video recording to be processed...");
  let videoRecording = await client.sessions.getVideoRecordingURL(session.id);
  while (
    videoRecording.status === "pending" ||
    videoRecording.status === "in_progress"
  ) {
    await sleep(1000);
    videoRecording = await client.sessions.getVideoRecordingURL(session.id);
  }
  if (videoRecording.status === "completed") {
    console.log(`Video recording: ${videoRecording.recordingUrl}`);
  } else if (videoRecording.status === "failed") {
    console.error("Video recording failed:", videoRecording.error);
  }
}

runWithRecording();


Live View
Watch and interact with your browser sessions in real-time

Live View Demo
Live View lets you observe your browser sessions in real-time as they execute. This is essential for debugging automation scripts, monitoring long-running tasks, demonstrating workflows, or enabling human-in-the-loop interactions.
​
How it Works
Every Hyperbrowser session automatically includes a unique liveUrl that streams the browser session in real-time. The URL remains valid as long as the session is active and the embedded authentication token hasn’t expired (tokens expire after 12 hours).
When you create or retrieve a session, you’ll receive a liveUrl that looks like:

Copy

Ask AI
https://app.hyperbrowser.ai/live?token=<TOKEN>
You can open this URL in any modern browser to watch the session live, or embed it in your application.
​
Getting the Live URL

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

const session = await client.sessions.create();

// Access the Live View URL
console.log("Live View:", session.liveUrl);
console.log("Share this URL to let others watch in real-time");
​
Embedding Live View
You can embed Live View directly into your application using an iframe. This is useful for creating custom monitoring dashboards or providing seamless live views to end-users:

Copy

Ask AI
<iframe 
  src="https://app.hyperbrowser.ai/live?token=<TOKEN>"
  width="100%"
  height="600"
  frameborder="0"
></iframe>
​
Securing Live View
Live View URLs are secured with authentication and encryption. Only users with the correct URL can access the Live View.
Anyone with the URL can view (and potentially interact with) the session. Be sure to protect Live View URLs as sensitive secrets, especially if you’re embedding them in a public web page.
Token Expiration: The token in the liveUrl will expire after 12 hours. To get a refreshed token, simply call the GET request for the session which will return a new liveUrl with an updated token.

Node.js

Python

cURL

Copy

Ask AI
// Get a fresh Live View URL
const session = await client.sessions.get("session-id");
console.log("Refreshed Live View:", session.liveUrl);
​
Disabling Live View Interactions
By default, Live View allows users to interact with the session. To disable this, you can set the viewOnlyLiveView parameter to true when creating the session. This will make the Live View read-only and prevent users from interacting with the session.

Node.js

Python

cURL

Copy

Ask AI
import { Hyperbrowser } from "@hyperbrowser/sdk";

const client = new Hyperbrowser({
  apiKey: process.env.HYPERBROWSER_API_KEY,
});

const session = await client.sessions.create({
  viewOnlyLiveView: true,
});

// Access the Live View URL
console.log("Live View:", session.liveUrl);
console.log("Share this URL to let others watch in real-time");