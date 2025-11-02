import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import {
  Users, Bot, Database, Activity, Settings, Shield,
  TrendingUp, MessageSquare, Globe, Zap, Crown, UserCog,
  BarChart3, Search, Filter, Download, Eye, Trash2, CheckCircle2, LogOut,
  Calendar, Ticket, Clock, Mail
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import logo from "@/assets/amrobot-logo.png";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalBots: 0,
    totalConversations: 0,
    totalMessages: 0,
    activeUsers: 0,
    activeBots: 0,
    totalAppointments: 0,
    totalTickets: 0,
  });
  const [users, setUsers] = useState<any[]>([]);
  const [chatbots, setChatbots] = useState<any[]>([]);
  const [conversations, setConversations] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  useEffect(() => {
    checkAdminAccess();
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchAllData();
    }
  }, [isAdmin]);

  const checkAdminAccess = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data: roleData, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (error || !roleData) {
        toast({
          variant: "destructive",
          title: "Access Denied",
          description: "You don't have admin privileges",
        });
        navigate("/dashboard");
        return;
      }

      setIsAdmin(true);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
      navigate("/dashboard");
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      // Fetch all stats
      const [
        { count: totalUsers },
        { count: totalBots },
        { count: totalConversations },
        { count: totalMessages },
        { count: totalAppointments },
        { count: totalTickets },
        { data: usersData },
        { data: botsData },
        { data: conversationsData }
      ] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("chatbots").select("*", { count: "exact", head: true }),
        supabase.from("conversations").select("*", { count: "exact", head: true }),
        supabase.from("messages").select("*", { count: "exact", head: true }),
        supabase.from("appointments").select("*", { count: "exact", head: true }),
        supabase.from("tickets").select("*", { count: "exact", head: true }),
        supabase.from("profiles").select("*, user_roles(role)").order("created_at", { ascending: false }),
        supabase.from("chatbots").select("*, profiles(email)").order("created_at", { ascending: false }),
        supabase.from("conversations").select("*, chatbots(name)").order("created_at", { ascending: false }).limit(50)
      ]);

      setStats({
        totalUsers: totalUsers || 0,
        totalBots: totalBots || 0,
        totalConversations: totalConversations || 0,
        totalMessages: totalMessages || 0,
        activeUsers: usersData?.length || 0,
        activeBots: botsData?.filter(b => b.status === 'active').length || 0,
        totalAppointments: totalAppointments || 0,
        totalTickets: totalTickets || 0,
      });

      setUsers(usersData || []);
      setChatbots(botsData || []);
      setConversations(conversationsData || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading data",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleUserRole = async (userId: string, currentRole: string) => {
    try {
      const newRole = currentRole === "admin" ? "user" : "admin";
      
      if (newRole === "admin") {
        await supabase.from("user_roles").insert({ user_id: userId, role: "admin" });
      } else {
        await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", "admin");
      }

      toast({ title: `User role updated to ${newRole}` });
      fetchAllData();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating role",
        description: error.message,
      });
    }
  };

  const deleteChatbot = async (botId: string) => {
    if (!confirm("Are you sure you want to delete this chatbot?")) return;
    
    try {
      const { error } = await supabase.from("chatbots").delete().eq("id", botId);
      if (error) throw error;
      
      toast({ title: "Chatbot deleted successfully" });
      fetchAllData();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error deleting chatbot",
        description: error.message,
      });
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      navigate("/", { replace: true });
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const userRole = user.user_roles?.[0]?.role || "user";
    const matchesRole = roleFilter === "all" || userRole === roleFilter;
    return matchesSearch && matchesRole;
  });

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-destructive/5 flex items-center justify-center">
        <Card className="p-8 max-w-md text-center">
          <Shield className="w-16 h-16 mx-auto mb-4 text-destructive" />
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground">Checking admin privileges...</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-xl sticky top-0 z-40">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <img src={logo} alt="AmroBot Logo" className="w-12 h-12" />
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  Admin Control Center
                </h1>
                <p className="text-xs text-muted-foreground">System-wide management & analytics</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Button variant="outline" onClick={() => navigate("/dashboard")}>
                <Eye className="w-4 h-4 mr-2" />
                User View
              </Button>
              <Button variant="destructive" size="sm" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-4 mb-8">
          {[
            { icon: Users, label: "Total Users", value: stats.totalUsers, color: "text-blue-500" },
            { icon: Bot, label: "Total Bots", value: stats.totalBots, color: "text-purple-500" },
            { icon: MessageSquare, label: "Conversations", value: stats.totalConversations, color: "text-green-500" },
            { icon: Activity, label: "Messages", value: stats.totalMessages, color: "text-orange-500" },
            { icon: Calendar, label: "Appointments", value: stats.totalAppointments, color: "text-blue-600" },
            { icon: Ticket, label: "Tickets", value: stats.totalTickets, color: "text-red-500" },
            { icon: Users, label: "Active Users", value: stats.activeUsers, color: "text-cyan-500" },
            { icon: Zap, label: "Active Bots", value: stats.activeBots, color: "text-pink-500" },
          ].map((stat, idx) => (
            <Card key={idx} className="p-6 bg-gradient-to-br from-card via-card to-accent/5 border-border/50 hover:shadow-lg transition-all duration-300">
              <div className="flex items-center justify-between mb-3">
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
                <TrendingUp className="w-4 h-4 text-green-500" />
              </div>
              <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                {stat.value.toLocaleString()}
              </p>
            </Card>
          ))}
        </div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 lg:w-auto lg:inline-grid bg-card border border-border/50 p-1">
            <TabsTrigger value="users" className="gap-2">
              <UserCog className="w-4 h-4" />
              <span className="hidden sm:inline">Users</span>
            </TabsTrigger>
            <TabsTrigger value="bots" className="gap-2">
              <Bot className="w-4 h-4" />
              <span className="hidden sm:inline">Bots</span>
            </TabsTrigger>
            <TabsTrigger value="conversations" className="gap-2">
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Chats</span>
            </TabsTrigger>
            <TabsTrigger value="appointments" className="gap-2">
              <Calendar className="w-4 h-4" />
              <span className="hidden sm:inline">Appointments</span>
            </TabsTrigger>
            <TabsTrigger value="tickets" className="gap-2">
              <Ticket className="w-4 h-4" />
              <span className="hidden sm:inline">Tickets</span>
            </TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-4">
            <Card className="p-6">
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users by email or name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger className="w-full sm:w-48">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="admin">Admins</SelectItem>
                    <SelectItem value="user">Users</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="rounded-lg border border-border/50 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>User</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          Loading users...
                        </TableCell>
                      </TableRow>
                    ) : filteredUsers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          No users found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredUsers.map((user) => {
                        const userRole = user.user_roles?.[0]?.role || "user";
                        return (
                          <TableRow key={user.id} className="hover:bg-muted/30">
                            <TableCell className="font-medium">
                              {user.full_name || "Anonymous"}
                            </TableCell>
                            <TableCell>{user.email}</TableCell>
                            <TableCell>
                              <Badge variant={userRole === "admin" ? "default" : "secondary"} className="gap-1">
                                {userRole === "admin" && <Crown className="w-3 h-3" />}
                                {userRole}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {new Date(user.created_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => toggleUserRole(user.id, userRole)}
                              >
                                {userRole === "admin" ? "Remove Admin" : "Make Admin"}
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </TabsContent>

          {/* Chatbots Tab */}
          <TabsContent value="bots" className="space-y-4">
            <Card className="p-6">
              <div className="rounded-lg border border-border/50 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Bot Name</TableHead>
                      <TableHead>Owner</TableHead>
                      <TableHead>Model</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          Loading chatbots...
                        </TableCell>
                      </TableRow>
                    ) : chatbots.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          No chatbots found
                        </TableCell>
                      </TableRow>
                    ) : (
                      chatbots.map((bot) => (
                        <TableRow key={bot.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium">{bot.name}</TableCell>
                          <TableCell>{bot.profiles?.email || "Unknown"}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{bot.model}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={bot.status === "active" ? "default" : "secondary"}>
                              {bot.status === "active" && <CheckCircle2 className="w-3 h-3 mr-1" />}
                              {bot.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(bot.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-right space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(`/bot/${bot.id}`)}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => deleteChatbot(bot.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </TabsContent>

          {/* Conversations Tab */}
          <TabsContent value="conversations" className="space-y-4">
            <Card className="p-6">
              <div className="rounded-lg border border-border/50 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Chatbot</TableHead>
                      <TableHead>Session ID</TableHead>
                      <TableHead>User Email</TableHead>
                      <TableHead>Started</TableHead>
                      <TableHead>Last Activity</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          Loading conversations...
                        </TableCell>
                      </TableRow>
                    ) : conversations.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                          No conversations found
                        </TableCell>
                      </TableRow>
                    ) : (
                      conversations.map((conv) => (
                        <TableRow key={conv.id} className="hover:bg-muted/30">
                          <TableCell className="font-medium">
                            {conv.chatbots?.name || "Unknown Bot"}
                          </TableCell>
                          <TableCell>
                            <code className="text-xs bg-muted px-2 py-1 rounded">
                              {conv.session_id?.slice(0, 8)}...
                            </code>
                          </TableCell>
                          <TableCell>{conv.user_email || "Anonymous"}</TableCell>
                          <TableCell>
                            {new Date(conv.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            {new Date(conv.updated_at).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </TabsContent>

          {/* Appointments Tab */}
          <TabsContent value="appointments" className="space-y-4">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">All Appointments</h3>
                <Badge variant="outline">
                  <Calendar className="w-3 h-3 mr-1" />
                  System-wide view
                </Badge>
              </div>
              <div className="rounded-lg border border-border/50 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Chatbot</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Meeting Link</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        Appointments feature will load data here once chatbots start booking
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </Card>
          </TabsContent>

          {/* Tickets Tab */}
          <TabsContent value="tickets" className="space-y-4">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">All Support Tickets</h3>
                <Badge variant="outline">
                  <Ticket className="w-3 h-3 mr-1" />
                  System-wide view
                </Badge>
              </div>
              <div className="rounded-lg border border-border/50 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Ticket #</TableHead>
                      <TableHead>Chatbot</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        Tickets feature will load data here once customers start creating support requests
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
