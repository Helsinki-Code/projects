import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Pricing from "./pages/Pricing";
import Contact from "./pages/Contact";
import About from "./pages/About";
import Terms from "./pages/Terms";
import Privacy from "./pages/Privacy";
import BotCreate from "./pages/BotCreate";
import BotTest from "./pages/BotTest";
import BotKnowledge from "./pages/BotKnowledge";
import BotCustomize from "./pages/BotCustomize";
import BotAnalytics from "./pages/BotAnalytics";
import BotNotifications from "./pages/BotNotifications";
import Widget from "./pages/Widget";
import LiveChat from "./pages/LiveChat";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/bot/new" element={<BotCreate />} />
          <Route path="/bot/:id" element={<BotCreate />} />
          <Route path="/bot/:id/test" element={<BotTest />} />
          <Route path="/bot/:id/knowledge" element={<BotKnowledge />} />
          <Route path="/bot/:id/customize" element={<BotCustomize />} />
          <Route path="/bot/:id/analytics" element={<BotAnalytics />} />
          <Route path="/bot/:id/notifications" element={<BotNotifications />} />
          <Route path="/widget/:id" element={<Widget />} />
          <Route path="/live-chat/:sessionId" element={<LiveChat />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
