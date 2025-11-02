/**
 * Calendar Integration Component
 * For BotCreate page - allows users to connect Google Calendar
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Calendar, Check, X, Clock, Globe } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CalendarIntegrationProps {
  chatbotId?: string;
  calendarConfig?: any;
  onUpdate?: (config: any) => void;
}

export function CalendarIntegration({
  chatbotId,
  calendarConfig,
  onUpdate,
}: CalendarIntegrationProps) {
  const { toast } = useToast();
  const [isConnected, setIsConnected] = useState(!!calendarConfig?.access_token);
  const [businessHours, setBusinessHours] = useState(calendarConfig?.business_hours || {
    monday: { enabled: true, start: "09:00", end: "17:00" },
    tuesday: { enabled: true, start: "09:00", end: "17:00" },
    wednesday: { enabled: true, start: "09:00", end: "17:00" },
    thursday: { enabled: true, start: "09:00", end: "17:00" },
    friday: { enabled: true, start: "09:00", end: "17:00" },
    saturday: { enabled: false, start: "09:00", end: "17:00" },
    sunday: { enabled: false, start: "09:00", end: "17:00" },
  });

  const [bookingSettings, setBookingSettings] = useState(calendarConfig?.booking_settings || {
    min_notice_hours: 24,
    max_days_ahead: 30,
    default_duration: 30,
    buffer_minutes: 0,
  });

  const [timezone, setTimezone] = useState(calendarConfig?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone);

  const handleConnectGoogleCalendar = () => {
    if (!chatbotId) {
      toast({
        variant: "destructive",
        title: "Save bot first",
        description: "Please save your bot before connecting Google Calendar",
      });
      return;
    }

    // Redirect to Google OAuth
    const clientId = import.meta.env.VITE_GOOGLE_CALENDAR_CLIENT_ID;
    const redirectUri = `${window.location.origin}/calendar-oauth-callback`;
    const scope = "https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/calendar.events";

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
      `client_id=${clientId}&` +
      `redirect_uri=${encodeURIComponent(redirectUri)}&` +
      `response_type=code&` +
      `scope=${encodeURIComponent(scope)}&` +
      `access_type=offline&` +
      `state=${chatbotId}&` +
      `prompt=consent`;

    window.location.href = authUrl;
  };

  const handleDisconnect = () => {
    setIsConnected(false);
    onUpdate?.({
      ...calendarConfig,
      access_token: null,
      refresh_token: null,
      calendar_id: null,
    });

    toast({
      title: "Calendar disconnected",
      description: "Google Calendar has been disconnected from this bot",
    });
  };

  const handleSaveSettings = () => {
    const config = {
      ...calendarConfig,
      business_hours: businessHours,
      booking_settings: bookingSettings,
      timezone,
    };

    onUpdate?.(config);

    toast({
      title: "Settings saved",
      description: "Calendar settings have been updated",
    });
  };

  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Calendar className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Calendar Integration</h3>
            <p className="text-sm text-muted-foreground">
              {isConnected ? "Connected to Google Calendar" : "Enable appointment booking"}
            </p>
          </div>
        </div>

        {isConnected ? (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
              <Check className="w-4 h-4" />
              <span className="text-sm font-medium">Connected</span>
            </div>
            <Button variant="outline" size="sm" onClick={handleDisconnect}>
              <X className="w-4 h-4 mr-2" />
              Disconnect
            </Button>
          </div>
        ) : (
          <Button onClick={handleConnectGoogleCalendar}>
            <Calendar className="w-4 h-4 mr-2" />
            Connect Google Calendar
          </Button>
        )}
      </div>

      {isConnected && (
        <div className="space-y-6">
          {/* Timezone */}
          <div>
            <Label className="flex items-center gap-2 mb-2">
              <Globe className="w-4 h-4" />
              Timezone
            </Label>
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                <SelectItem value="Europe/London">London (GMT)</SelectItem>
                <SelectItem value="Europe/Paris">Paris (CET)</SelectItem>
                <SelectItem value="Asia/Tokyo">Tokyo (JST)</SelectItem>
                <SelectItem value="Australia/Sydney">Sydney (AEST)</SelectItem>
                <SelectItem value="UTC">UTC</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Booking Settings */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Minimum Notice (hours)</Label>
              <Input
                type="number"
                value={bookingSettings.min_notice_hours}
                onChange={(e) => setBookingSettings({
                  ...bookingSettings,
                  min_notice_hours: parseInt(e.target.value)
                })}
                min={1}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Customers must book at least this far in advance
              </p>
            </div>

            <div>
              <Label>Booking Window (days)</Label>
              <Input
                type="number"
                value={bookingSettings.max_days_ahead}
                onChange={(e) => setBookingSettings({
                  ...bookingSettings,
                  max_days_ahead: parseInt(e.target.value)
                })}
                min={1}
              />
              <p className="text-xs text-muted-foreground mt-1">
                How far ahead customers can book
              </p>
            </div>

            <div>
              <Label>Meeting Duration (minutes)</Label>
              <Select
                value={bookingSettings.default_duration.toString()}
                onValueChange={(value) => setBookingSettings({
                  ...bookingSettings,
                  default_duration: parseInt(value)
                })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">1 hour</SelectItem>
                  <SelectItem value="90">1.5 hours</SelectItem>
                  <SelectItem value="120">2 hours</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Buffer Time (minutes)</Label>
              <Input
                type="number"
                value={bookingSettings.buffer_minutes}
                onChange={(e) => setBookingSettings({
                  ...bookingSettings,
                  buffer_minutes: parseInt(e.target.value)
                })}
                min={0}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Gap between appointments
              </p>
            </div>
          </div>

          {/* Business Hours */}
          <div>
            <Label className="flex items-center gap-2 mb-4">
              <Clock className="w-4 h-4" />
              Business Hours
            </Label>
            <div className="space-y-3">
              {days.map((day) => (
                <div key={day} className="flex items-center gap-4">
                  <div className="w-28">
                    <Switch
                      checked={businessHours[day]?.enabled}
                      onCheckedChange={(checked) => setBusinessHours({
                        ...businessHours,
                        [day]: { ...businessHours[day], enabled: checked }
                      })}
                    />
                    <span className="ml-2 text-sm capitalize">{day}</span>
                  </div>

                  {businessHours[day]?.enabled && (
                    <>
                      <Input
                        type="time"
                        value={businessHours[day].start}
                        onChange={(e) => setBusinessHours({
                          ...businessHours,
                          [day]: { ...businessHours[day], start: e.target.value }
                        })}
                        className="w-32"
                      />
                      <span className="text-muted-foreground">to</span>
                      <Input
                        type="time"
                        value={businessHours[day].end}
                        onChange={(e) => setBusinessHours({
                          ...businessHours,
                          [day]: { ...businessHours[day], end: e.target.value }
                        })}
                        className="w-32"
                      />
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Button onClick={handleSaveSettings} className="w-full">
            Save Calendar Settings
          </Button>
        </div>
      )}
    </Card>
  );
}
