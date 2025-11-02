/**
 * GOOGLE CALENDAR SERVICE - PRODUCTION READY
 * Handles calendar operations with Google Calendar API
 */

export interface CalendarEvent {
  summary: string;
  description: string;
  start: {
    dateTime: string;
    timeZone: string;
  };
  end: {
    dateTime: string;
    timeZone: string;
  };
  attendees: Array<{
    email: string;
    displayName?: string;
  }>;
  conferenceData?: {
    createRequest: {
      requestId: string;
      conferenceSolutionKey: {
        type: string;
      };
    };
  };
}

/**
 * Create Google Calendar event
 */
export async function createGoogleCalendarEvent(
  accessToken: string,
  calendarId: string,
  event: CalendarEvent
): Promise<{ success: boolean; event?: any; error?: string }> {
  try {
    console.log(`📅 Creating Google Calendar event in calendar: ${calendarId}`);

    const response = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?conferenceDataVersion=1`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(event),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Google Calendar API error:', error);

      // Check if token expired
      if (response.status === 401) {
        throw new Error('Calendar access token expired - needs refresh');
      }

      throw new Error(`Failed to create calendar event: ${error}`);
    }

    const createdEvent = await response.json();
    console.log('✅ Calendar event created:', createdEvent.id);

    return {
      success: true,
      event: {
        id: createdEvent.id,
        htmlLink: createdEvent.htmlLink,
        hangoutLink: createdEvent.hangoutLink,
        conferenceData: createdEvent.conferenceData,
      },
    };
  } catch (error: any) {
    console.error('❌ Calendar event creation failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get free/busy information from Google Calendar
 */
export async function getGoogleCalendarFreeBusy(
  accessToken: string,
  calendarId: string,
  timeMin: string,
  timeMax: string,
  timezone: string
): Promise<{ success: boolean; busy?: any[]; error?: string }> {
  try {
    console.log(`🔍 Checking calendar availability from ${timeMin} to ${timeMax}`);

    const response = await fetch('https://www.googleapis.com/calendar/v3/freeBusy', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        timeMin,
        timeMax,
        timeZone: timezone,
        items: [{ id: calendarId }],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Google Calendar freebusy error:', error);

      if (response.status === 401) {
        throw new Error('Calendar access token expired - needs refresh');
      }

      throw new Error(`Failed to check calendar: ${error}`);
    }

    const data = await response.json();
    const busySlots = data.calendars[calendarId]?.busy || [];

    console.log(`✅ Found ${busySlots.length} busy time slots`);

    return { success: true, busy: busySlots };
  } catch (error: any) {
    console.error('❌ Calendar freebusy check failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Refresh Google OAuth access token
 */
export async function refreshGoogleAccessToken(refreshToken: string): Promise<{ success: boolean; accessToken?: string; expiresIn?: number; error?: string }> {
  try {
    const clientId = Deno.env.get('GOOGLE_CALENDAR_CLIENT_ID');
    const clientSecret = Deno.env.get('GOOGLE_CALENDAR_CLIENT_SECRET');

    if (!clientId || !clientSecret) {
      throw new Error('Google Calendar credentials not configured');
    }

    console.log('🔄 Refreshing Google access token...');

    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Token refresh error:', error);
      throw new Error(`Failed to refresh token: ${error}`);
    }

    const data = await response.json();
    console.log('✅ Access token refreshed successfully');

    return {
      success: true,
      accessToken: data.access_token,
      expiresIn: data.expires_in,
    };
  } catch (error: any) {
    console.error('❌ Token refresh failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Helper to get valid access token (refresh if needed)
 */
export async function getValidAccessToken(
  currentAccessToken: string,
  refreshToken: string,
  tokenExpiresAt?: string
): Promise<string> {
  // Check if token is still valid (with 5 minute buffer)
  if (tokenExpiresAt) {
    const expiryTime = new Date(tokenExpiresAt).getTime();
    const now = Date.now();
    const bufferTime = 5 * 60 * 1000; // 5 minutes

    if (now < expiryTime - bufferTime) {
      // Token still valid
      return currentAccessToken;
    }
  }

  // Token expired or about to expire, refresh it
  console.log('⏰ Access token expired or expiring soon, refreshing...');
  const refreshResult = await refreshGoogleAccessToken(refreshToken);

  if (!refreshResult.success || !refreshResult.accessToken) {
    throw new Error('Failed to refresh access token');
  }

  return refreshResult.accessToken;
}

/**
 * Update calendar integration tokens in database
 */
export async function updateCalendarTokens(
  supabase: any,
  chatbotId: string,
  accessToken: string,
  expiresIn: number
): Promise<void> {
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

  const { data: chatbot } = await supabase
    .from('chatbots')
    .select('calendar_integration')
    .eq('id', chatbotId)
    .single();

  if (chatbot?.calendar_integration) {
    const updatedIntegration = {
      ...chatbot.calendar_integration,
      access_token: accessToken,
      token_expires_at: expiresAt,
    };

    await supabase
      .from('chatbots')
      .update({ calendar_integration: updatedIntegration })
      .eq('id', chatbotId);

    console.log('✅ Calendar tokens updated in database');
  }
}
