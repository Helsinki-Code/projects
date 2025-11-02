import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createBrowserRouter,
  RouterProvider,
} from "react-router-dom";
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
import BotCustomize from "./pages/BotCustomizeNew";
import BotAnalytics from "./pages/BotAnalytics";
import BotNotifications from "./pages/BotNotifications";
import BotAppointments from "./pages/BotAppointments";
import BotTickets from "./pages/BotTickets";
import Widget from "./pages/Widget";
import LiveChat from "./pages/LiveChat";
import LiveChatDashboard from "./pages/LiveChatDashboard";
import LiveChatDebug from "./pages/LiveChatDebug";
import TeamManagement from "./pages/TeamManagement";
import TeamMemberDashboard from "./pages/TeamMemberDashboard";
import TeamMemberSignup from "./pages/TeamMemberSignup";
import TeamMemberLogin from "./pages/TeamMemberLogin";
import AcceptInvitation from "./pages/AcceptInvitation";
import RejectInvitation from "./pages/RejectInvitation";
import CalendarOAuthCallback from "./pages/CalendarOAuthCallback";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const router = createBrowserRouter(
  [
    { path: "/", element: <Index /> },
    { path: "/auth", element: <Auth /> },
    { path: "/forgot-password", element: <ForgotPassword /> },
    { path: "/reset-password", element: <ResetPassword /> },
    { path: "/pricing", element: <Pricing /> },
    { path: "/contact", element: <Contact /> },
    { path: "/about", element: <About /> },
    { path: "/terms", element: <Terms /> },
    { path: "/privacy-policy", element: <Privacy /> },
    { path: "/dashboard", element: <Dashboard /> },
    { path: "/admin", element: <AdminDashboard /> },
    { path: "/bot/new", element: <BotCreate /> },
    { path: "/bot/:id", element: <BotCreate /> },
    { path: "/bot/:id/test", element: <BotTest /> },
    { path: "/bot/:id/knowledge", element: <BotKnowledge /> },
    { path: "/bot/:id/customize", element: <BotCustomize /> },
    { path: "/bot/:id/analytics", element: <BotAnalytics /> },
    { path: "/bot/:id/notifications", element: <BotNotifications /> },
    { path: "/bot/:id/appointments", element: <BotAppointments /> },
    { path: "/bot/:id/tickets", element: <BotTickets /> },
    { path: "/widget/:id", element: <Widget /> },
    { path: "/live-chat/:sessionId", element: <LiveChat /> },
    { path: "/live-chat-dashboard", element: <LiveChatDashboard /> },
    { path: "/live-chat-debug", element: <LiveChatDebug /> },
    { path: "/team-management", element: <TeamManagement /> },
    { path: "/team-dashboard", element: <TeamMemberDashboard /> },
    { path: "/team-signup", element: <TeamMemberSignup /> },
    { path: "/team-login", element: <TeamMemberLogin /> },
    { path: "/team-signin", element: <TeamMemberLogin /> }, // Alias for team-login
    { path: "/accept-invitation/:token", element: <AcceptInvitation /> },
    { path: "/reject-invitation/:token", element: <RejectInvitation /> },
    { path: "/calendar-oauth-callback", element: <CalendarOAuthCallback /> },
    { path: "*", element: <NotFound /> },
  ],
  ({
    future: {
      v7_startTransition: true,
      v7_relativeSplatPath: true,
    },
  } as any)
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <RouterProvider router={router} />
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
