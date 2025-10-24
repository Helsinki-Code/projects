import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  MessageSquare,
  Phone,
  Mail,
  Settings,
  TestTube,
  CheckCircle,
  AlertTriangle,
  Clock,
  Shield,
  Smartphone,
  Globe,
  Users
} from "lucide-react";

interface TwilioCredentials {
  accountSid: string;
  authToken: string;
  whatsappNumber: string;
  smsNumber: string;
}

interface NotificationSettings {
  whatsappEnabled: boolean;
  whatsappNumber: string;
  smsEnabled: boolean;
  smsNumber: string;
  emailEnabled: boolean;
  emailAddress: string;
  voiceEnabled: boolean;
  voiceNumber: string;
  businessHoursStart: string;
  businessHoursEnd: string;
  businessTimezone: string;
  responseTimeoutMinutes: number;
  vipCustomerPatterns: string[];
}

interface NotificationSettingsProps {
  chatbotId: string;
  onConfigured?: () => void;
}

export default function NotificationSettings({ chatbotId, onConfigured }: NotificationSettingsProps) {
  const [twilioCredentials, setTwilioCredentials] = useState<TwilioCredentials>({
    accountSid: '',
    authToken: '',
    whatsappNumber: '',
    smsNumber: ''
  });

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    whatsappEnabled: false,
    whatsappNumber: '',
    smsEnabled: true,
    smsNumber: '',
    emailEnabled: true,
    emailAddress: '',
    voiceEnabled: false,
    voiceNumber: '',
    businessHoursStart: '09:00',
    businessHoursEnd: '17:00',
    businessTimezone: 'GMT',
    responseTimeoutMinutes: 5,
    vipCustomerPatterns: []
  });

  const [vipPattern, setVipPattern] = useState('');
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [twilioStatus, setTwilioStatus] = useState<any>(null);
  const [availableNumbers, setAvailableNumbers] = useState<any[]>([]);

  // Load existing settings
  useEffect(() => {
    loadTwilioStatus();
  }, [chatbotId]);

  const loadTwilioStatus = async () => {
    try {
      const response = await fetch('/api/twilio-integration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          action: 'get-twilio-status',
          chatbotId
        })
      });

      const result = await response.json();
      if (result.success) {
        setTwilioStatus(result);
      }
    } catch (error) {
      console.error('Failed to load Twilio status:', error);
    }
  };

  const handleTwilioSetup = async () => {
    if (!twilioCredentials.accountSid || !twilioCredentials.authToken) {
      toast.error('Please enter both Account SID and Auth Token');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/twilio-integration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          action: 'setup-twilio-credentials',
          chatbotId,
          ...twilioCredentials
        })
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Twilio credentials configured successfully!');
        await loadTwilioStatus();
        await discoverPhoneNumbers();
      } else {
        toast.error(result.message || 'Failed to configure Twilio credentials');
      }
    } catch (error) {
      toast.error('Failed to setup Twilio credentials');
      console.error('Twilio setup error:', error);
    } finally {
      setLoading(false);
    }
  };

  const discoverPhoneNumbers = async () => {
    try {
      const response = await fetch('/api/twilio-integration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          action: 'discover-twilio-numbers',
          chatbotId
        })
      });

      const result = await response.json();
      if (result.success) {
        setAvailableNumbers(result.phoneNumbers);
      }
    } catch (error) {
      console.error('Failed to discover phone numbers:', error);
    }
  };

  const handleNotificationSave = async () => {
    if (notificationSettings.smsEnabled && !notificationSettings.smsNumber) {
      toast.error('SMS number is required when SMS is enabled');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/twilio-integration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          action: 'configure-notifications',
          chatbotId,
          ...notificationSettings
        })
      });

      const result = await response.json();

      if (result.success) {
        toast.success('Notification settings saved successfully!');
        onConfigured?.();
      } else {
        toast.error(result.message || 'Failed to save notification settings');
      }
    } catch (error) {
      toast.error('Failed to save notification settings');
      console.error('Notification save error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTestNotifications = async () => {
    setTesting(true);
    try {
      const response = await fetch('/api/twilio-integration', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          action: 'test-notifications',
          chatbotId
        })
      });

      const result = await response.json();

      if (result.success) {
        const { testResults } = result;
        let message = 'Test Results:\n';

        if (testResults.whatsapp.success) message += '✅ WhatsApp delivered\n';
        else if (testResults.whatsapp.error) message += `❌ WhatsApp failed: ${testResults.whatsapp.error}\n`;

        if (testResults.sms.success) message += '✅ SMS delivered\n';
        else if (testResults.sms.error) message += `❌ SMS failed: ${testResults.sms.error}\n`;

        if (testResults.email.success) message += '✅ Email sent\n';
        else if (testResults.email.error) message += `❌ Email failed: ${testResults.email.error}\n`;

        toast.success(message);
      } else {
        toast.error('Test notifications failed');
      }
    } catch (error) {
      toast.error('Failed to test notifications');
      console.error('Test notifications error:', error);
    } finally {
      setTesting(false);
    }
  };

  const addVipPattern = () => {
    if (vipPattern && !notificationSettings.vipCustomerPatterns.includes(vipPattern)) {
      setNotificationSettings(prev => ({
        ...prev,
        vipCustomerPatterns: [...prev.vipCustomerPatterns, vipPattern]
      }));
      setVipPattern('');
    }
  };

  const removeVipPattern = (pattern: string) => {
    setNotificationSettings(prev => ({
      ...prev,
      vipCustomerPatterns: prev.vipCustomerPatterns.filter(p => p !== pattern)
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
          <MessageSquare className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h3 className="text-2xl font-bold">Live Chat Notifications</h3>
          <p className="text-muted-foreground">Configure real-time alerts for customer escalations</p>
        </div>
        {twilioStatus?.twilioConfigured && (
          <Badge variant="secondary" className="ml-auto">
            <CheckCircle className="w-4 h-4 mr-1" />
            Configured
          </Badge>
        )}
      </div>

      <Tabs defaultValue="twilio" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="twilio" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Twilio Setup
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="w-4 h-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="advanced" className="flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Advanced
          </TabsTrigger>
        </TabsList>

        {/* Twilio Setup Tab */}
        <TabsContent value="twilio" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="w-5 h-5" />
                Connect Your Twilio Account
              </CardTitle>
              <CardDescription>
                Enter your Twilio credentials to enable WhatsApp and SMS notifications.
                Your credentials are encrypted and stored securely.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!twilioStatus?.twilioConfigured ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="accountSid">Account SID</Label>
                      <Input
                        id="accountSid"
                        type="text"
                        placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                        value={twilioCredentials.accountSid}
                        onChange={(e) => setTwilioCredentials(prev => ({ ...prev, accountSid: e.target.value }))}
                      />
                      <p className="text-xs text-muted-foreground">
                        Found in your Twilio Console dashboard
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="authToken">Auth Token</Label>
                      <Input
                        id="authToken"
                        type="password"
                        placeholder="Enter your auth token"
                        value={twilioCredentials.authToken}
                        onChange={(e) => setTwilioCredentials(prev => ({ ...prev, authToken: e.target.value }))}
                      />
                      <p className="text-xs text-muted-foreground">
                        Click "show" in your Twilio Console to reveal
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="smsNumber">SMS Number</Label>
                      <Input
                        id="smsNumber"
                        type="text"
                        placeholder="+1234567890"
                        value={twilioCredentials.smsNumber}
                        onChange={(e) => setTwilioCredentials(prev => ({ ...prev, smsNumber: e.target.value }))}
                      />
                      <p className="text-xs text-muted-foreground">
                        Your Twilio phone number for SMS
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsappNumber">WhatsApp Number (Optional)</Label>
                      <Input
                        id="whatsappNumber"
                        type="text"
                        placeholder="+1234567890"
                        value={twilioCredentials.whatsappNumber}
                        onChange={(e) => setTwilioCredentials(prev => ({ ...prev, whatsappNumber: e.target.value }))}
                      />
                      <p className="text-xs text-muted-foreground">
                        Your verified WhatsApp Business number
                      </p>
                    </div>
                  </div>

                  <Button
                    onClick={handleTwilioSetup}
                    disabled={loading}
                    className="w-full md:w-auto"
                  >
                    {loading ? 'Configuring...' : 'Connect Twilio Account'}
                  </Button>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <div>
                      <p className="font-medium text-green-800 dark:text-green-200">
                        Twilio Account Connected
                      </p>
                      <p className="text-sm text-green-600 dark:text-green-300">
                        Last verified: {new Date(twilioStatus.lastVerified).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {availableNumbers.length > 0 && (
                    <div className="space-y-2">
                      <Label>Available Phone Numbers</Label>
                      <div className="grid gap-2">
                        {availableNumbers.map((number, index) => (
                          <div key={index} className="flex items-center justify-between p-2 border rounded">
                            <span className="font-mono">{number.phone_number}</span>
                            <Badge variant="outline">
                              {number.capabilities.voice && 'Voice'}
                              {number.capabilities.sms && ' SMS'}
                              {number.capabilities.mms && ' MMS'}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button
                    variant="outline"
                    onClick={() => setTwilioStatus(null)}
                    className="w-full md:w-auto"
                  >
                    Reconfigure Credentials
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="w-5 h-5" />
                Notification Channels
              </CardTitle>
              <CardDescription>
                Configure how you want to receive live chat alerts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* WhatsApp Notifications */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <MessageSquare className="w-5 h-5 text-green-600" />
                    <div>
                      <Label className="text-base font-medium">WhatsApp Notifications</Label>
                      <p className="text-sm text-muted-foreground">Get instant alerts on WhatsApp</p>
                    </div>
                  </div>
                  <Switch
                    checked={notificationSettings.whatsappEnabled}
                    onCheckedChange={(checked) =>
                      setNotificationSettings(prev => ({ ...prev, whatsappEnabled: checked }))
                    }
                  />
                </div>
                {notificationSettings.whatsappEnabled && (
                  <div className="ml-8 space-y-2">
                    <Label htmlFor="whatsappNotifyNumber">Your WhatsApp Number</Label>
                    <Input
                      id="whatsappNotifyNumber"
                      type="text"
                      placeholder="+1234567890"
                      value={notificationSettings.whatsappNumber}
                      onChange={(e) => setNotificationSettings(prev => ({
                        ...prev,
                        whatsappNumber: e.target.value
                      }))}
                    />
                    <p className="text-xs text-muted-foreground">
                      Number where you want to receive WhatsApp alerts
                    </p>
                  </div>
                )}
              </div>

              <Separator />

              {/* SMS Notifications */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Smartphone className="w-5 h-5 text-blue-600" />
                    <div>
                      <Label className="text-base font-medium">SMS Notifications</Label>
                      <p className="text-sm text-muted-foreground">Reliable SMS fallback alerts</p>
                    </div>
                  </div>
                  <Switch
                    checked={notificationSettings.smsEnabled}
                    onCheckedChange={(checked) =>
                      setNotificationSettings(prev => ({ ...prev, smsEnabled: checked }))
                    }
                  />
                </div>
                {notificationSettings.smsEnabled && (
                  <div className="ml-8 space-y-2">
                    <Label htmlFor="smsNotifyNumber">Your Mobile Number</Label>
                    <Input
                      id="smsNotifyNumber"
                      type="text"
                      placeholder="+1234567890"
                      value={notificationSettings.smsNumber}
                      onChange={(e) => setNotificationSettings(prev => ({
                        ...prev,
                        smsNumber: e.target.value
                      }))}
                    />
                    <p className="text-xs text-muted-foreground">
                      Number where you want to receive SMS alerts
                    </p>
                  </div>
                )}
              </div>

              <Separator />

              {/* Email Notifications */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-purple-600" />
                    <div>
                      <Label className="text-base font-medium">Email Notifications</Label>
                      <p className="text-sm text-muted-foreground">Professional email summaries</p>
                    </div>
                  </div>
                  <Switch
                    checked={notificationSettings.emailEnabled}
                    onCheckedChange={(checked) =>
                      setNotificationSettings(prev => ({ ...prev, emailEnabled: checked }))
                    }
                  />
                </div>
                {notificationSettings.emailEnabled && (
                  <div className="ml-8 space-y-2">
                    <Label htmlFor="emailAddress">Email Address</Label>
                    <Input
                      id="emailAddress"
                      type="email"
                      placeholder="you@company.com"
                      value={notificationSettings.emailAddress}
                      onChange={(e) => setNotificationSettings(prev => ({
                        ...prev,
                        emailAddress: e.target.value
                      }))}
                    />
                  </div>
                )}
              </div>

              <Separator />

              {/* Voice Notifications */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-red-600" />
                    <div>
                      <Label className="text-base font-medium">Voice Call Alerts</Label>
                      <p className="text-sm text-muted-foreground">Emergency calls for VIP customers</p>
                    </div>
                  </div>
                  <Switch
                    checked={notificationSettings.voiceEnabled}
                    onCheckedChange={(checked) =>
                      setNotificationSettings(prev => ({ ...prev, voiceEnabled: checked }))
                    }
                  />
                </div>
                {notificationSettings.voiceEnabled && (
                  <div className="ml-8 space-y-2">
                    <Label htmlFor="voiceNumber">Phone Number</Label>
                    <Input
                      id="voiceNumber"
                      type="text"
                      placeholder="+1234567890"
                      value={notificationSettings.voiceNumber}
                      onChange={(e) => setNotificationSettings(prev => ({
                        ...prev,
                        voiceNumber: e.target.value
                      }))}
                    />
                    <p className="text-xs text-muted-foreground">
                      Only called for VIP customers requiring immediate attention
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Business Hours */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Business Hours & Timing
              </CardTitle>
              <CardDescription>
                Configure when you're available for live chats
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="businessStart">Business Hours Start</Label>
                  <Input
                    id="businessStart"
                    type="time"
                    value={notificationSettings.businessHoursStart}
                    onChange={(e) => setNotificationSettings(prev => ({
                      ...prev,
                      businessHoursStart: e.target.value
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="businessEnd">Business Hours End</Label>
                  <Input
                    id="businessEnd"
                    type="time"
                    value={notificationSettings.businessHoursEnd}
                    onChange={(e) => setNotificationSettings(prev => ({
                      ...prev,
                      businessHoursEnd: e.target.value
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="responseTimeout">Response Timeout (minutes)</Label>
                  <Input
                    id="responseTimeout"
                    type="number"
                    min="1"
                    max="60"
                    value={notificationSettings.responseTimeoutMinutes}
                    onChange={(e) => setNotificationSettings(prev => ({
                      ...prev,
                      responseTimeoutMinutes: parseInt(e.target.value) || 5
                    }))}
                  />
                  <p className="text-xs text-muted-foreground">
                    Time before trying next notification channel
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Advanced Tab */}
        <TabsContent value="advanced" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                VIP Customer Patterns
              </CardTitle>
              <CardDescription>
                Define patterns to automatically identify VIP customers for priority notifications
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="e.g., *@enterprise.com, *@vip-client.com"
                  value={vipPattern}
                  onChange={(e) => setVipPattern(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addVipPattern()}
                />
                <Button onClick={addVipPattern} variant="outline">
                  Add Pattern
                </Button>
              </div>

              {notificationSettings.vipCustomerPatterns.length > 0 && (
                <div className="space-y-2">
                  <Label>VIP Patterns</Label>
                  <div className="flex flex-wrap gap-2">
                    {notificationSettings.vipCustomerPatterns.map((pattern) => (
                      <Badge
                        key={pattern}
                        variant="secondary"
                        className="cursor-pointer"
                        onClick={() => removeVipPattern(pattern)}
                      >
                        {pattern} ✕
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Click a pattern to remove it. VIP customers trigger voice calls (if enabled).
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Test Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TestTube className="w-5 h-5" />
                Test Notifications
              </CardTitle>
              <CardDescription>
                Send test messages to verify your notification setup
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={handleTestNotifications}
                disabled={testing || !twilioStatus?.twilioConfigured}
                variant="outline"
              >
                {testing ? 'Sending Test Messages...' : 'Send Test Notifications'}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end pt-6">
        <Button
          onClick={handleNotificationSave}
          disabled={loading || !twilioStatus?.twilioConfigured}
          size="lg"
        >
          {loading ? 'Saving...' : 'Save Notification Settings'}
        </Button>
      </div>
    </div>
  );
}