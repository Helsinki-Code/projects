/**
 * GOOGLE CALENDAR APPOINTMENT BOOKING
 * Handles availability checking and appointment creation via Google Calendar API
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, chatbotId, appointmentData } = await req.json();

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get chatbot calendar config
    const { data: chatbot, error: chatbotError } = await supabase
      .from('chatbots')
      .select('calendar_integration, name, user_id')
      .eq('id', chatbotId)
      .single();

    if (chatbotError || !chatbot) {
      throw new Error('Chatbot not found');
    }

    const calendarConfig = chatbot.calendar_integration;
    if (!calendarConfig || !calendarConfig.access_token) {
      throw new Error('Google Calendar not connected');
    }

    if (action === 'check_availability') {
      const availability = await checkAvailability(
        calendarConfig,
        appointmentData.date,
        appointmentData.timezone || calendarConfig.timezone
      );
      return jsonResponse({ success: true, availability });
    }

    if (action === 'book_appointment') {
      const result = await bookAppointment(
        supabase,
        chatbotId,
        calendarConfig,
        appointmentData,
        chatbot
      );
      return jsonResponse({ success: true, appointment: result });
    }

    throw new Error('Invalid action');

  } catch (error: any) {
    console.error('Calendar booking error:', error);
    return jsonResponse(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
});

async function checkAvailability(
  calendarConfig: any,
  date: string, // YYYY-MM-DD
  timezone: string
): Promise<string[]> {
  try {
    const dayOfWeek = new Date(date).toLocaleDateString('en-US', { weekday: 'lower case'});
    const businessHours = calendarConfig.business_hours?.[dayOfWeek];

    if (!businessHours || !businessHours.enabled) {
      return []; // Not available on this day
    }

    // Get busy times from Google Calendar
    const startOfDay = `${date}T00:00:00${getTimezoneOffset(timezone)}`;
    const endOfDay = `${date}T23:59:59${getTimezoneOffset(timezone)}`;

    const busyTimes = await getGoogleCalendarBusyTimes(
      calendarConfig.access_token,
      calendarConfig.refresh_token,
      calendarConfig.calendar_id || 'primary',
      startOfDay,
      endOfDay
    );

    // Generate available slots
    const slots = generateAvailableSlots(
      date,
      businessHours.start,
      businessHours.end,
      busyTimes,
      calendarConfig.booking_settings?.default_duration || 30,
      calendarConfig.booking_settings?.buffer_minutes || 0,
      calendarConfig.booking_settings?.min_notice_hours || 24
    );

    return slots;
  } catch (error) {
    console.error('Availability check error:', error);
    return [];
  }
}

async function getGoogleCalendarBusyTimes(
  accessToken: string,
  refreshToken: string,
  calendarId: string,
  timeMin: string,
  timeMax: string
): Promise<Array<{ start: string; end: string }>> {
  try {
    // Try with access token first
    let token = accessToken;

    const response = await fetch(
      'https://www.googleapis.com/calendar/v3/freeBusy',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          timeMin,
          timeMax,
          items: [{ id: calendarId }],
        }),
      }
    );

    // If access token expired, refresh it
    if (response.status === 401 && refreshToken) {
      token = await refreshGoogleToken(refreshToken);
      // Retry with new token
      const retryResponse = await fetch(
        'https://www.googleapis.com/calendar/v3/freeBusy',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            timeMin,
            timeMax,
            items: [{ id: calendarId }],
          }),
        }
      );

      if (!retryResponse.ok) {
        throw new Error('Failed to fetch calendar busy times after token refresh');
      }

      const data = await retryResponse.json();
      return data.calendars[calendarId]?.busy || [];
    }

    if (!response.ok) {
      throw new Error(`Calendar API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.calendars[calendarId]?.busy || [];
  } catch (error) {
    console.error('Google Calendar busy times error:', error);
    return [];
  }
}

async function refreshGoogleToken(refreshToken: string): Promise<string> {
  const clientId = Deno.env.get('GOOGLE_CALENDAR_CLIENT_ID');
  const clientSecret = Deno.env.get('GOOGLE_CALENDAR_CLIENT_SECRET');

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId!,
      client_secret: clientSecret!,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to refresh token');
  }

  const data = await response.json();
  return data.access_token;
}

function generateAvailableSlots(
  date: string,
  startTime: string,
  endTime: string,
  busyTimes: Array<{ start: string; end: string }>,
  durationMinutes: number,
  bufferMinutes: number,
  minNoticeHours: number
): string[] {
  const slots: string[] = [];
  const start = new Date(`${date}T${startTime}`);
  const end = new Date(`${date}T${endTime}`);
  const now = new Date();
  const minBookingTime = new Date(now.getTime() + minNoticeHours * 60 * 60 * 1000);

  const slotDuration = durationMinutes + bufferMinutes;
  let currentSlot = new Date(start);

  while (currentSlot.getTime() + durationMinutes * 60 * 1000 <= end.getTime()) {
    const slotEnd = new Date(currentSlot.getTime() + durationMinutes * 60 * 1000);

    // Check if slot is in the future (respecting min notice)
    if (currentSlot < minBookingTime) {
      currentSlot = new Date(currentSlot.getTime() + slotDuration * 60 * 1000);
      continue;
    }

    // Check if slot conflicts with busy times
    const isAvailable = !busyTimes.some((busy) => {
      const busyStart = new Date(busy.start);
      const busyEnd = new Date(busy.end);
      return (
        (currentSlot >= busyStart && currentSlot < busyEnd) ||
        (slotEnd > busyStart && slotEnd <= busyEnd) ||
        (currentSlot <= busyStart && slotEnd >= busyEnd)
      );
    });

    if (isAvailable) {
      slots.push(currentSlot.toISOString());
    }

    currentSlot = new Date(currentSlot.getTime() + slotDuration * 60 * 1000);
  }

  return slots;
}

async function bookAppointment(
  supabase: any,
  chatbotId: string,
  calendarConfig: any,
  appointmentData: any,
  chatbot: any
) {
  const {
    customerName,
    customerEmail,
    customerPhone,
    startTime,
    endTime,
    timezone,
    title,
    description,
    conversationId,
  } = appointmentData;

  // Create Google Calendar event
  const googleEvent = await createGoogleCalendarEvent(
    calendarConfig.access_token,
    calendarConfig.refresh_token,
    calendarConfig.calendar_id || 'primary',
    {
      summary: title || `Meeting with ${customerName}`,
      description: description || '',
      start: { dateTime: startTime, timeZone: timezone },
      end: { dateTime: endTime, timeZone: timezone },
      attendees: [{ email: customerEmail }],
      conferenceData: {
        createRequest: {
          requestId: `meet-${Date.now()}`,
          conferenceSolutionKey: { type: 'hangoutsMeet' },
        },
      },
    }
  );

  // Store in database
  const durationMinutes = Math.round(
    (new Date(endTime).getTime() - new Date(startTime).getTime()) / 60000
  );

  const { data: appointment, error } = await supabase
    .from('appointments')
    .insert({
      chatbot_id: chatbotId,
      conversation_id: conversationId,
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: customerPhone,
      title: title || `Meeting with ${customerName}`,
      description: description || '',
      start_time: startTime,
      end_time: endTime,
      timezone: timezone,
      duration_minutes: durationMinutes,
      calendar_provider: 'google',
      external_event_id: googleEvent.id,
      meeting_link: googleEvent.hangoutLink || googleEvent.htmlLink,
      status: 'scheduled',
      booking_method: 'ai-agent',
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  // Send confirmation email
  await sendAppointmentConfirmation(
    customerEmail,
    appointment,
    chatbot.name
  );

  // Notify owner
  const { data: ownerData } = await supabase.auth.admin.getUserById(chatbot.user_id);
  const ownerEmail = ownerData?.user?.email || ownerData?.email;
  if (ownerEmail) {
    await sendOwnerNotification(ownerEmail, appointment, chatbot.name);
  }

  return appointment;
}

async function createGoogleCalendarEvent(
  accessToken: string,
  refreshToken: string,
  calendarId: string,
  eventData: any
): Promise<any> {
  let token = accessToken;

  const response = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?conferenceDataVersion=1`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(eventData),
    }
  );

  if (response.status === 401 && refreshToken) {
    token = await refreshGoogleToken(refreshToken);
    const retryResponse = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?conferenceDataVersion=1`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(eventData),
      }
    );

    if (!retryResponse.ok) {
      throw new Error('Failed to create calendar event after token refresh');
    }

    return await retryResponse.json();
  }

  if (!response.ok) {
    throw new Error(`Failed to create calendar event: ${response.statusText}`);
  }

  return await response.json();
}

async function sendAppointmentConfirmation(
  customerEmail: string,
  appointment: any,
  botName: string
) {
  const resendKey = Deno.env.get('RESEND_API_KEY');
  if (!resendKey) return;

  const startTime = new Date(appointment.start_time);
  const formattedDate = startTime.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formattedTime = startTime.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const html = `
    <!DOCTYPE html>
    <html><head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f5f5f5;">
      <div style="max-width:600px;margin:0 auto;background:white;">
        <div style="background:linear-gradient(135deg,#667eea 0%,#764ba2 100%);padding:30px;color:white;text-align:center;">
          <h1 style="margin:0;font-size:28px;">📅 Appointment Confirmed!</h1>
          <p style="margin:10px 0 0 0;opacity:0.9;">Your meeting is scheduled</p>
        </div>
        <div style="padding:30px;">
          <div style="background:#e8f5e9;border-left:4px solid #4caf50;padding:20px;border-radius:0 8px 8px 0;margin-bottom:20px;">
            <h2 style="margin:0 0 10px 0;color:#2e7d32;">✅ Successfully Booked</h2>
            <p style="margin:0;color:#1b5e20;">Your appointment has been added to the calendar</p>
          </div>

          <div style="background:#f8f9fa;padding:20px;border-radius:8px;margin:20px 0;">
            <h3 style="margin:0 0 15px 0;">Meeting Details:</h3>
            <p style="margin:5px 0;"><strong>📅 Date:</strong> ${formattedDate}</p>
            <p style="margin:5px 0;"><strong>🕐 Time:</strong> ${formattedTime} (${appointment.timezone})</p>
            <p style="margin:5px 0;"><strong>⏱️ Duration:</strong> ${appointment.duration_minutes} minutes</p>
            ${appointment.meeting_link ? `<p style="margin:5px 0;"><strong>🎥 Meeting Link:</strong> <a href="${appointment.meeting_link}" style="color:#667eea;">Join Meeting</a></p>` : ''}
          </div>

          <div style="text-align:center;margin:30px 0;">
            <a href="${appointment.meeting_link || '#'}" style="display:inline-block;background:#667eea;color:white;padding:15px 40px;text-decoration:none;border-radius:8px;font-weight:bold;">
              ${appointment.meeting_link ? 'Join Meeting' : 'View Calendar'}
            </a>
          </div>

          <div style="background:#fff3cd;border-left:4px solid#ffc107;padding:15px;border-radius:0 8px 8px 0;margin:20px 0;">
            <p style="margin:0;color:#856404;"><strong>📝 Note:</strong> Please join the meeting at the scheduled time. A calendar invite has been sent to your email.</p>
          </div>
        </div>
        <div style="background:#f8f9fa;padding:20px;text-align:center;font-size:12px;color:#999;">
          ${botName} • Powered by AmroBot AI
        </div>
      </div>
    </body></html>
  `;

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'AmroBot AI <appointments@agentic-ai.ltd>',
        to: [customerEmail],
        subject: `✅ Appointment Confirmed - ${formattedDate} at ${formattedTime}`,
        html,
      }),
    });
    console.log('✅ Confirmation email sent to customer');
  } catch (error) {
    console.error('Failed to send confirmation email:', error);
  }
}

async function sendOwnerNotification(
  ownerEmail: string,
  appointment: any,
  botName: string
) {
  const resendKey = Deno.env.get('RESEND_API_KEY');
  if (!resendKey) return;

  const startTime = new Date(appointment.start_time);
  const formattedDate = startTime.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formattedTime = startTime.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const html = `
    <!DOCTYPE html>
    <html><head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f5f5f5;">
      <div style="max-width:600px;margin:0 auto;background:white;">
        <div style="background:linear-gradient(135deg,#4f46e5 0%,#7c3aed 100%);padding:30px;color:white;text-align:center;">
          <h1 style="margin:0;font-size:24px;">📅 New Appointment Booked</h1>
          <p style="margin:10px 0 0 0;opacity:0.9;">${botName}</p>
        </div>
        <div style="padding:30px;">
          <h2 style="color:#333;">Appointment Details:</h2>
          <div style="background:#f8f9fa;padding:20px;border-radius:8px;margin:20px 0;">
            <p><strong>Customer:</strong> ${appointment.customer_name}</p>
            <p><strong>Email:</strong> ${appointment.customer_email}</p>
            ${appointment.customer_phone ? `<p><strong>Phone:</strong> ${appointment.customer_phone}</p>` : ''}
            <p><strong>Date:</strong> ${formattedDate}</p>
            <p><strong>Time:</strong> ${formattedTime} (${appointment.timezone})</p>
            <p><strong>Duration:</strong> ${appointment.duration_minutes} minutes</p>
            ${appointment.meeting_link ? `<p><strong>Meeting Link:</strong> <a href="${appointment.meeting_link}">${appointment.meeting_link}</a></p>` : ''}
          </div>
          <div style="text-align:center;">
            <a href="${appointment.meeting_link || '#'}" style="display:inline-block;background:#4f46e5;color:white;padding:12px 30px;text-decoration:none;border-radius:6px;font-weight:bold;">View Appointment</a>
          </div>
        </div>
        <div style="background:#f8f9fa;padding:20px;text-align:center;font-size:12px;color:#999;">
          AmroBot AI • Calendar Integration
        </div>
      </div>
    </body></html>
  `;

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'AmroBot AI <appointments@agentic-ai.ltd>',
        to: [ownerEmail],
        subject: `📅 New Appointment: ${appointment.customer_name} - ${formattedDate}`,
        html,
      }),
    });
    console.log('✅ Notification email sent to owner');
  } catch (error) {
    console.error('Failed to send owner notification:', error);
  }
}

function getTimezoneOffset(timezone: string): string {
  // Simplified timezone offset - in production, use a proper timezone library
  const offsets: Record<string, string> = {
    'America/New_York': '-05:00',
    'America/Chicago': '-06:00',
    'America/Denver': '-07:00',
    'America/Los_Angeles': '-08:00',
    'Europe/London': '+00:00',
    'Europe/Paris': '+01:00',
    'Asia/Tokyo': '+09:00',
    'Australia/Sydney': '+10:00',
    'UTC': '+00:00',
  };
  return offsets[timezone] || '+00:00';
}

function jsonResponse(data: any, options: ResponseInit = {}) {
  return new Response(JSON.stringify(data), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
    ...options,
  });
}
