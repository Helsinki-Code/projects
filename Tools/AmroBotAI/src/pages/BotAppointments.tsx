import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Calendar, Clock, Mail, Phone, User, Video, CheckCircle2, XCircle, AlertCircle, Loader2 } from "lucide-react";
import logo from "@/assets/amrobot-logo.png";
import { Badge } from "@/components/ui/badge";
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

export default function BotAppointments() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [botName, setBotName] = useState("");
  const [calendarSettings, setCalendarSettings] = useState<any>(null);
  const [connectingCalendly, setConnectingCalendly] = useState(false);
  const [calendlyUrl, setCalendlyUrl] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, [id, statusFilter]);

  const fetchAppointments = async () => {
    setLoading(true);
    try {
      // Get bot info AND calendar settings
      const { data: bot } = await supabase
        .from("chatbots")
        .select("name, calendar_settings")
        .eq("id", id)
        .single();

      if (bot) {
        setBotName(bot.name);
        setCalendarSettings(bot.calendar_settings);
      }

      // Build query
      let query = supabase
        .from("appointments")
        .select("*")
        .eq("chatbot_id", id)
        .order("start_time", { ascending: true });

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setAppointments(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading appointments",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const updateAppointmentStatus = async (appointmentId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("appointments")
        .update({ status: newStatus })
        .eq("id", appointmentId);

      if (error) throw error;

      toast({ title: `Appointment ${newStatus}` });
      fetchAppointments();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating appointment",
        description: error.message,
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      scheduled: { variant: "outline", icon: Clock, color: "text-blue-600" },
      confirmed: { variant: "default", icon: CheckCircle2, color: "text-green-600" },
      cancelled: { variant: "destructive", icon: XCircle, color: "text-red-600" },
      completed: { variant: "secondary", icon: CheckCircle2, color: "text-gray-600" },
      "no-show": { variant: "destructive", icon: AlertCircle, color: "text-orange-600" },
    };

    const config = variants[status] || variants.scheduled;
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="gap-1">
        <Icon className="w-3 h-3" />
        {status}
      </Badge>
    );
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
      time: date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
    };
  };

  const connectCalendly = async () => {
    try {
      setConnectingCalendly(true);

      const { data, error } = await supabase.functions.invoke('calendly-oauth', {
        body: { action: 'get_auth_url' }
      });

      if (error) throw error;
      if (!data?.success || !data?.authUrl) throw new Error('Failed to get authorization URL');

      // Encode chatbotId and provider in state parameter
      const state = `${id}|calendly`;
      const authUrl = `${data.authUrl}&state=${encodeURIComponent(state)}`;
      window.location.href = authUrl;

    } catch (error: any) {
      console.error('Connect error:', error);
      toast({
        variant: 'destructive',
        title: 'Connection Failed',
        description: error.message,
      });
      setConnectingCalendly(false);
    }
  };

  const disconnectCalendly = async () => {
    if (!window.confirm('Disconnect Calendly?')) return;

    try {
      const { error } = await supabase
        .from('chatbots')
        .update({ calendar_settings: null })
        .eq('id', id);

      if (error) throw error;

      toast({ title: 'Calendly Disconnected' });
      setCalendarSettings(null);
      fetchAppointments();

    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <img src={logo} alt="AmroBot Logo" className="w-8 h-8" />
            <Button variant="ghost" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-14 h-14 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Calendar className="w-7 h-7 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">Appointments</h1>
            <p className="text-muted-foreground">{botName}</p>
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="no-show">No-Show</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Calendly Integration Card */}
        <Card className="mb-6 bg-gradient-to-r from-purple-500/10 to-pink-500/10 border-purple-500/20">
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-purple-500" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Calendly Integration</h3>
                  <p className="text-sm text-muted-foreground">
                    {calendarSettings?.provider === 'calendly'
                      ? `Connected • ${calendarSettings.scheduling_url}`
                      : 'Enable appointment booking through Calendly'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {calendarSettings?.provider === 'calendly' ? (
                  <>
                    <Badge variant="default" className="bg-green-500/20 text-green-600 border-green-500/30">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Connected
                    </Badge>
                    <Button
                      variant="outline"
                      onClick={() => window.open(calendarSettings.scheduling_url, '_blank')}
                      className="border-purple-500/30"
                    >
                      View Schedule
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={disconnectCalendly}
                      size="sm"
                    >
                      Disconnect
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={connectCalendly}
                    disabled={connectingCalendly}
                    className="bg-purple-500 hover:bg-purple-600"
                  >
                    {connectingCalendly ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <Calendar className="w-4 h-4 mr-2" />
                        Connect Calendly
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>

            {calendarSettings?.provider === 'calendly' && (
              <div className="mt-4 pt-4 border-t border-purple-500/20">
                <p className="text-xs text-muted-foreground">
                  ✨ Appointment booking is enabled. Customers can schedule meetings through your chatbot!
                </p>
              </div>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Customer</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Meeting Link</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Loading appointments...
                    </TableCell>
                  </TableRow>
                ) : appointments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No appointments found
                    </TableCell>
                  </TableRow>
                ) : (
                  appointments.map((apt) => {
                    const dateTime = formatDateTime(apt.start_time);
                    return (
                      <TableRow key={apt.id} className="hover:bg-muted/30">
                        <TableCell>
                          <div>
                            <div className="font-medium flex items-center gap-2">
                              <User className="w-4 h-4 text-muted-foreground" />
                              {apt.customer_name}
                            </div>
                            <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                              <Mail className="w-3 h-3" />
                              {apt.customer_email}
                            </div>
                            {apt.customer_phone && (
                              <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                                <Phone className="w-3 h-3" />
                                {apt.customer_phone}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{dateTime.date}</div>
                          <div className="text-sm text-muted-foreground">{dateTime.time}</div>
                          <div className="text-xs text-muted-foreground mt-1">{apt.timezone}</div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-sm">
                            <Clock className="w-4 h-4" />
                            {apt.duration_minutes} min
                          </div>
                        </TableCell>
                        <TableCell>{getStatusBadge(apt.status)}</TableCell>
                        <TableCell>
                          {apt.meeting_link ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => window.open(apt.meeting_link, '_blank')}
                            >
                              <Video className="w-4 h-4 mr-2" />
                              Join
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">No link</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {apt.status === 'scheduled' && (
                            <div className="flex gap-2 justify-end">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
                              >
                                Confirm
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => updateAppointmentStatus(apt.id, 'cancelled')}
                              >
                                Cancel
                              </Button>
                            </div>
                          )}
                          {apt.status === 'confirmed' && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                            >
                              Mark Complete
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </main>
    </div>
  );
}
