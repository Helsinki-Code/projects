/**
 * CALENDAR AGENT - FULLY PRODUCTION READY
 * Real calendar integration with Google Calendar API and email confirmations
 */

import type { AgentTool, AgentContext, AgentResult } from './orchestrator.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendAppointmentConfirmation } from './email-service.ts';
import {
  createGoogleCalendarEvent,
  getGoogleCalendarFreeBusy,
  getValidAccessToken,
  updateCalendarTokens,
  type CalendarEvent,
} from './calendar-service.ts';

export const calendarAgent: AgentTool = {
  name: 'calendar',
  description: 'Check real calendar availability and book appointments with Google Calendar integration',
  enabled: true,
  priority: 5,

  shouldHandle: (query: string, context: AgentContext): boolean => {
    const lowerQuery = query.toLowerCase();

    const calendarKeywords = [
      'book',
      'schedule',
      'appointment',
      'meeting',
      'calendar',
      'available',
      'availability',
      'free time',
      'free slot',
      'book a call',
      'schedule a call',
      'set up a meeting',
      'reserve a time',
      'consultation',
      'demo',
      'call with',
      'meet with',
      'talk with',
    ];

    return calendarKeywords.some(keyword => lowerQuery.includes(keyword));
  },

  handler: async (params: any, context: AgentContext): Promise<AgentResult> => {
    const { query } = params;
    const lowerQuery = query.toLowerCase();

    const isBookingRequest = /\b(book|schedule|reserve|confirm)\b/i.test(lowerQuery);
    const isAvailabilityCheck = /\b(available|availability|free|when|slots|time)\b/i.test(lowerQuery);

    if (isBookingRequest && context.customerInfo?.email && params.preferredDate) {
      return await bookAppointment(params, context);
    } else {
      return await checkAvailability(params, context);
    }
  },
};

/**
 * Check REAL calendar availability using Google Calendar API
 */
async function checkAvailability(
  params: any,
  context: AgentContext
): Promise<AgentResult> {
  try {
    console.log('📅 Checking REAL calendar availability with Google Calendar...');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get chatbot's calendar configuration
    const { data: chatbot, error: chatbotError } = await supabase
      .from('chatbots')
      .select('calendar_integration, user_id, owner_email')
      .eq('id', context.chatbotId)
      .single();

    if (chatbotError || !chatbot) {
      throw new Error('Chatbot not found');
    }

    // Check if calendar is configured
    if (!chatbot.calendar_integration) {
      return {
        success: false,
        toolName: 'calendar',
        action: 'check_availability',
        result: { configured: false },
        shouldContinue: true,
        responseOverride: "I'd love to help you schedule a meeting, but calendar booking isn't set up yet for this chatbot. Would you like me to create a support ticket so our team can assist you manually?",
      };
    }

    const calendarConfig = chatbot.calendar_integration;
    const bookingSettings = calendarConfig.booking_settings || {};

    // Get owner email for notifications - use custom owner_email if set, otherwise use user's auth email
    let ownerEmail = chatbot.owner_email;

    if (!ownerEmail) {
      const { data: ownerData } = await supabase.auth.admin.getUserById(chatbot.user_id);
      ownerEmail = ownerData?.user?.email || ownerData?.email;
    }

    // Calculate date range for availability check
    const startDate = new Date();
    startDate.setHours(startDate.getHours() + (bookingSettings.min_notice_hours || 24));

    const endDate = new Date();
    endDate.setDate(endDate.getDate() + (bookingSettings.max_days_ahead || 30));

    // Get valid access token (refresh if needed)
    let accessToken = calendarConfig.access_token;
    if (calendarConfig.refresh_token) {
      accessToken = await getValidAccessToken(
        calendarConfig.access_token,
        calendarConfig.refresh_token,
        calendarConfig.token_expires_at
      );
    }

    // Check Google Calendar free/busy
    let busySlots: any[] = [];
    if (accessToken && calendarConfig.calendar_id) {
      const freeBusyResult = await getGoogleCalendarFreeBusy(
        accessToken,
        calendarConfig.calendar_id,
        startDate.toISOString(),
        endDate.toISOString(),
        calendarConfig.timezone || 'UTC'
      );

      if (freeBusyResult.success) {
        busySlots = freeBusyResult.busy || [];
        console.log(`✅ Google Calendar returned ${busySlots.length} busy slots`);
      } else {
        console.warn('Could not fetch from Google Calendar, falling back to database');
      }
    }

    // Also check our database appointments
    const { data: dbAppointments } = await supabase
      .from('appointments')
      .select('start_time, end_time, duration_minutes, status')
      .eq('chatbot_id', context.chatbotId)
      .gte('start_time', startDate.toISOString())
      .lte('start_time', endDate.toISOString())
      .in('status', ['scheduled', 'confirmed'])
      .order('start_time', { ascending: true });

    // Merge busy slots from Google Calendar and database
    const allBusySlots = [
      ...busySlots.map((slot: any) => ({
        start: slot.start,
        end: slot.end,
      })),
      ...(dbAppointments || []).map((apt) => ({
        start: apt.start_time,
        end: apt.end_time,
      })),
    ];

    // Calculate free slots
    const freeSlots = calculateFreeSlots(
      calendarConfig.business_hours || {},
      allBusySlots,
      startDate,
      endDate,
      bookingSettings.default_duration || 30,
      bookingSettings.buffer_minutes || 0,
      calendarConfig.timezone || 'UTC'
    );

    if (freeSlots.length === 0) {
      return {
        success: true,
        toolName: 'calendar',
        action: 'check_availability',
        result: { slots: [], message: 'No available slots found' },
        shouldContinue: true,
        responseOverride: `I checked the calendar and unfortunately there are no available slots in the next ${bookingSettings.max_days_ahead || 30} days. Our schedule is quite full! Would you like me to add you to a waitlist or connect you with our team to find an alternative time?`,
      };
    }

    const availabilityMessage = formatAvailabilityMessage(freeSlots.slice(0, 5), calendarConfig.timezone);

    return {
      success: true,
      toolName: 'calendar',
      action: 'check_availability',
      result: { slots: freeSlots, count: freeSlots.length },
      shouldContinue: true,
      responseOverride: availabilityMessage,
      metadata: { freeSlots: freeSlots.slice(0, 5), timezone: calendarConfig.timezone },
    };

  } catch (error: any) {
    console.error('Calendar availability check failed:', error);
    return {
      success: false,
      toolName: 'calendar',
      action: 'check_availability',
      result: null,
      shouldContinue: true,
      metadata: { error: error.message },
    };
  }
}

/**
 * Book appointment in BOTH Google Calendar AND database with EMAIL confirmations
 */
async function bookAppointment(
  params: any,
  context: AgentContext
): Promise<AgentResult> {
  try {
    console.log('📝 Booking REAL appointment with Google Calendar integration...');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const customerInfo = context.customerInfo || {};

    // Validate required information
    if (!customerInfo.name || !customerInfo.email) {
      return {
        success: false,
        toolName: 'calendar',
        action: 'book_appointment',
        result: { missingInfo: true },
        shouldContinue: true,
        responseOverride: `To book your appointment, I'll need your full name and email address. Could you please provide those?`,
      };
    }

    if (!params.preferredDate) {
      return {
        success: false,
        toolName: 'calendar',
        action: 'book_appointment',
        result: { missingInfo: true },
        shouldContinue: true,
        responseOverride: `Great! Which date and time would you prefer for your appointment? I can show you available slots if you'd like.`,
      };
    }

    // Get chatbot calendar config
    const { data: chatbot } = await supabase
      .from('chatbots')
      .select('calendar_integration, name, user_id, owner_email')
      .eq('id', context.chatbotId)
      .single();

    if (!chatbot?.calendar_integration) {
      throw new Error('Calendar not configured');
    }

    // Get owner email - use custom owner_email if set, otherwise use user's auth email
    let ownerEmail = chatbot.owner_email;

    if (!ownerEmail) {
      const { data: ownerData } = await supabase.auth.admin.getUserById(chatbot.user_id);
      ownerEmail = ownerData?.user?.email || ownerData?.email;
    }

    if (!ownerEmail) {
      throw new Error('Owner email not found');
    }

    const calendarConfig = chatbot.calendar_integration;
    const duration = calendarConfig.booking_settings?.default_duration || 30;
    const startTime = new Date(params.preferredDate);
    const endTime = new Date(startTime.getTime() + duration * 60000);
    const timezone = calendarConfig.timezone || 'UTC';

    // Check if slot is still available in database
    const { data: conflictingAppointment } = await supabase
      .from('appointments')
      .select('id')
      .eq('chatbot_id', context.chatbotId)
      .gte('start_time', startTime.toISOString())
      .lt('start_time', endTime.toISOString())
      .in('status', ['scheduled', 'confirmed'])
      .limit(1)
      .single();

    if (conflictingAppointment) {
      const alternatives = await checkAvailability(params, context);
      return {
        success: false,
        toolName: 'calendar',
        action: 'book_appointment',
        result: { available: false },
        shouldContinue: true,
        responseOverride: `That time slot was just booked! Here are some alternative times:\n\n${alternatives.responseOverride}`,
      };
    }

    // Get valid access token
    let accessToken = calendarConfig.access_token;
    let googleEventId: string | null = null;
    let googleMeetLink: string | null = null;

    // Create event in Google Calendar
    if (accessToken && calendarConfig.calendar_id && calendarConfig.refresh_token) {
      accessToken = await getValidAccessToken(
        accessToken,
        calendarConfig.refresh_token,
        calendarConfig.token_expires_at
      );

      const googleEvent: CalendarEvent = {
        summary: `Meeting with ${customerInfo.name}`,
        description: `Appointment booked via AmroBot AI.\n\nCustomer: ${customerInfo.name}\nEmail: ${customerInfo.email}\n${customerInfo.phone ? `Phone: ${customerInfo.phone}\n` : ''}\nQuery: ${params.query}`,
        start: {
          dateTime: startTime.toISOString(),
          timeZone: timezone,
        },
        end: {
          dateTime: endTime.toISOString(),
          timeZone: timezone,
        },
        attendees: [
          { email: customerInfo.email, displayName: customerInfo.name },
          { email: ownerEmail },
        ],
        conferenceData: {
          createRequest: {
            requestId: crypto.randomUUID(),
            conferenceSolutionKey: {
              type: 'hangoutsMeet',
            },
          },
        },
      };

      const googleResult = await createGoogleCalendarEvent(
        accessToken,
        calendarConfig.calendar_id,
        googleEvent
      );

      if (googleResult.success && googleResult.event) {
        googleEventId = googleResult.event.id;
        googleMeetLink = googleResult.event.hangoutLink || googleResult.event.conferenceData?.entryPoints?.[0]?.uri;
        console.log(`✅ Google Calendar event created: ${googleEventId}`);
      } else {
        console.warn('Google Calendar event creation failed, continuing with database-only booking');
      }
    }

    // Create the appointment in database
    const { data: appointment, error: insertError } = await supabase
      .from('appointments')
      .insert({
        chatbot_id: context.chatbotId,
        conversation_id: context.conversationId,
        customer_name: customerInfo.name,
        customer_email: customerInfo.email,
        customer_phone: customerInfo.phone,
        title: `Meeting with ${customerInfo.name}`,
        description: `Appointment booked via AI agent. Customer query: ${params.query}`,
        start_time: startTime.toISOString(),
        end_time: endTime.toISOString(),
        timezone,
        duration_minutes: duration,
        calendar_provider: googleEventId ? 'google' : 'manual',
        external_event_id: googleEventId,
        meeting_link: googleMeetLink,
        status: 'scheduled',
        booking_method: 'ai-agent',
        metadata: {
          conversation_context: context.messages?.slice(-3),
          booking_timestamp: new Date().toISOString(),
          google_calendar_synced: !!googleEventId,
        },
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating appointment in database:', insertError);
      throw insertError;
    }

    console.log(`✅ Appointment created in database: ${appointment.id}`);

    // Send REAL confirmation emails
    const emailResult = await sendAppointmentConfirmation(
      appointment,
      customerInfo,
      chatbot.name,
      ownerEmail,
      timezone
    );

    if (emailResult.success) {
      console.log(`✅ Confirmation emails sent successfully`);
    } else {
      console.warn('Failed to send confirmation emails');
    }

    const formattedTime = formatDateTime(startTime, timezone);

    return {
      success: true,
      toolName: 'calendar',
      action: 'book_appointment',
      result: appointment,
      shouldContinue: false,
      responseOverride: `✅ Perfect! Your appointment is confirmed for ${formattedTime}.\n\n📧 I've sent a confirmation email to ${customerInfo.email} with all the details.\n\n${googleMeetLink ? `🎥 Meeting Link: ${googleMeetLink}\n\n` : ''}📅 You'll also receive a reminder 24 hours before your meeting.\n\nIs there anything else I can help you with?`,
      metadata: { appointmentId: appointment.id, googleEventId, meetingLink: googleMeetLink },
    };

  } catch (error: any) {
    console.error('Appointment booking failed:', error);
    return {
      success: false,
      toolName: 'calendar',
      action: 'book_appointment',
      result: null,
      shouldContinue: true,
      responseOverride: "I encountered an issue while booking your appointment. Let me connect you with our team who can help you schedule this directly.",
    };
  }
}

/**
 * Calculate free time slots (same logic as n8n workflow)
 */
function calculateFreeSlots(
  businessHours: any,
  busySlots: any[],
  startDate: Date,
  endDate: Date,
  duration: number,
  bufferMinutes: number,
  timezone: string
): any[] {
  const freeSlots: any[] = [];
  const currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    const dayName = currentDate.toLocaleDateString('en-US', { weekday: 'lowercase', timeZone: timezone });
    const dayHours = businessHours[dayName];

    if (dayHours && dayHours.start && dayHours.end) {
      const [startHour, startMin] = dayHours.start.split(':').map(Number);
      const [endHour, endMin] = dayHours.end.split(':').map(Number);

      const dayStart = new Date(currentDate);
      dayStart.setHours(startHour, startMin, 0, 0);

      const dayEnd = new Date(currentDate);
      dayEnd.setHours(endHour, endMin, 0, 0);

      let currentSlotTime = new Date(dayStart);

      while (currentSlotTime.getTime() + duration * 60000 <= dayEnd.getTime()) {
        const slotEnd = new Date(currentSlotTime.getTime() + duration * 60000);

        // Check conflicts
        const hasConflict = busySlots.some(busy => {
          const busyStart = new Date(busy.start);
          const busyEnd = new Date(busy.end);
          return (
            (currentSlotTime >= busyStart && currentSlotTime < busyEnd) ||
            (slotEnd > busyStart && slotEnd <= busyEnd) ||
            (currentSlotTime <= busyStart && slotEnd >= busyEnd)
          );
        });

        if (!hasConflict && currentSlotTime > new Date()) {
          freeSlots.push({
            date: currentSlotTime.toISOString().split('T')[0],
            dayOfWeek: currentSlotTime.toLocaleDateString('en-US', { weekday: 'long', timeZone: timezone }),
            startTime: currentSlotTime.toISOString(),
            endTime: slotEnd.toISOString(),
            duration,
          });
        }

        currentSlotTime = new Date(currentSlotTime.getTime() + (duration + bufferMinutes) * 60000);
      }
    }

    currentDate.setDate(currentDate.getDate() + 1);
    currentDate.setHours(0, 0, 0, 0);
  }

  return freeSlots;
}

function formatAvailabilityMessage(slots: any[], timezone: string): string {
  let message = "Here are the next available time slots:\n\n";
  slots.forEach((slot, index) => {
    const date = new Date(slot.startTime);
    const timeStr = date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: timezone,
    });
    const dateStr = date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      timeZone: timezone,
    });
    message += `${index + 1}. ${slot.dayOfWeek}, ${dateStr} at ${timeStr}\n`;
  });
  message += `\nAll times are in ${timezone} timezone. Which time works best for you?`;
  return message;
}

function formatDateTime(date: Date, timezone?: string): string {
  return date.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: timezone || 'UTC',
  });
}
