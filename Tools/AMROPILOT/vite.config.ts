import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 5173,
    proxy: {
      // Production-ready API proxy routes to overcome CORS
      "/api/crawl": {
        target: "https://api.dataforseo.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/crawl/, ""),
        configure: (proxy, options) => {
          proxy.on("proxyReq", (proxyReq, req, res) => {
            // Add authentication headers for external APIs
            const auth = Buffer.from(`${process.env.VITE_DATAFORSEO_LOGIN}:${process.env.VITE_DATAFORSEO_PASSWORD}`).toString('base64');
            proxyReq.setHeader('Authorization', `Basic ${auth}`);
            proxyReq.setHeader('Content-Type', 'application/json');
          });
        },
      },
      "/api/dataforseo": {
        target: "https://api.dataforseo.com/v3",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/dataforseo/, ""),
        configure: (proxy, options) => {
          proxy.on("proxyReq", (proxyReq, req, res) => {
            const auth = Buffer.from(`${process.env.VITE_DATAFORSEO_LOGIN}:${process.env.VITE_DATAFORSEO_PASSWORD}`).toString('base64');
            proxyReq.setHeader('Authorization', `Basic ${auth}`);
            proxyReq.setHeader('Content-Type', 'application/json');
          });
          proxy.on("proxyRes", (proxyRes, req, res) => {
            if (proxyRes.statusCode === 401) {
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'DataForSEO authentication failed' }));
            }
          });
        },
      },
      "/api/proxy": {
        target: "http://localhost:3001",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      }
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Production build configuration
  build: {
    outDir: "dist",
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
        }
      }
    }
  },
  // Environment variables configuration for production
  define: {
    __IS_PROD__: mode === 'production',
    __API_BASE_URL__: JSON.stringify(
      mode === 'production'
        ? (process.env.NODE_ENV === 'production'
            ? 'https://amropilot.com'
            : 'https://test.amropilot.com')
        : 'http://localhost:8080'
    )
  }
}));
