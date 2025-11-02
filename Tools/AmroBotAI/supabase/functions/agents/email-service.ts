/**
 * EMAIL SERVICE - PRODUCTION READY
 * Sends emails using Resend API (same as existing system)
 */

export interface EmailTemplate {
  to: string[];
  subject: string;
  html: string;
  from?: string;
  replyTo?: string;
  tags?: Array<{ name: string; value: string }>;
}

/**
 * Send email using Resend API
 */
export async function sendEmail(template: EmailTemplate): Promise<{ success: boolean; emailId?: string; error?: string }> {
  try {
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (!resendApiKey) {
      console.error('RESEND_API_KEY not configured');
      throw new Error('Email service not configured');
    }

    console.log(`📧 Sending email to: ${template.to.join(', ')}`);

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: template.from || 'AmroBot AI <alerts@agentic-ai.ltd>',
        to: template.to,
        reply_to: template.replyTo,
        subject: template.subject,
        html: template.html,
        tags: template.tags || []
      })
    });

    if (!emailResponse.ok) {
      const errorText = await emailResponse.text();
      console.error('Resend API error:', errorText);
      throw new Error(`Failed to send email: ${errorText}`);
    }

    const emailResult = await emailResponse.json();
    console.log('✅ Email sent successfully:', emailResult.id);

    return { success: true, emailId: emailResult.id };

  } catch (error: any) {
    console.error('❌ Email sending failed:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send appointment confirmation email
 */
export async function sendAppointmentConfirmation(
  appointment: any,
  customerInfo: any,
  chatbotName: string,
  ownerEmail: string,
  timezone: string
): Promise<{ success: boolean; emailId?: string }> {

  const startTime = new Date(appointment.start_time);
  const formattedDateTime = startTime.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: timezone,
  });

  const dateOnly = startTime.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: timezone,
  });

  const timeOnly = startTime.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: timezone,
  });

  // Customer email
  const customerEmailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Appointment Confirmation</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background-color: white;">

        <!-- Header -->
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px; font-weight: bold;">✅ Appointment Confirmed!</h1>
          <p style="color: #f0f0f0; margin: 15px 0 0 0; font-size: 16px;">${chatbotName}</p>
        </div>

        <!-- Main Content -->
        <div style="padding: 40px 30px;">
          <h2 style="color: #333; margin-top: 0; font-size: 22px;">Hi ${customerInfo.name},</h2>

          <p style="color: #666; font-size: 16px; line-height: 1.6;">
            Great news! Your appointment has been confirmed. We're looking forward to speaking with you!
          </p>

          <!-- Appointment Details -->
          <div style="background: linear-gradient(135deg, #e3f2fd 0%, #f3e5f5 100%); border-radius: 12px; padding: 30px; margin: 30px 0;">
            <h3 style="color: #1976d2; margin-top: 0; font-size: 20px; text-align: center;">📅 Appointment Details</h3>

            <div style="background: white; border-radius: 8px; padding: 25px; margin-top: 20px;">
              <div style="margin: 15px 0;">
                <span style="color: #999; font-size: 14px; display: block; margin-bottom: 5px;">📆 Date</span>
                <strong style="color: #333; font-size: 18px;">${dateOnly}</strong>
              </div>

              <div style="margin: 15px 0;">
                <span style="color: #999; font-size: 14px; display: block; margin-bottom: 5px;">⏰ Time</span>
                <strong style="color: #333; font-size: 18px;">${timeOnly}</strong>
              </div>

              <div style="margin: 15px 0;">
                <span style="color: #999; font-size: 14px; display: block; margin-bottom: 5px;">⏱️ Duration</span>
                <strong style="color: #333; font-size: 18px;">${appointment.duration_minutes} minutes</strong>
              </div>

              <div style="margin: 15px 0;">
                <span style="color: #999; font-size: 14px; display: block; margin-bottom: 5px;">🌍 Timezone</span>
                <strong style="color: #333; font-size: 16px;">${timezone}</strong>
              </div>
            </div>
          </div>

          <!-- Meeting Link (if available) -->
          ${appointment.meeting_link ? `
            <div style="text-align: center; margin: 30px 0;">
              <a href="${appointment.meeting_link}"
                 style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white; padding: 18px 40px; text-decoration: none; border-radius: 12px;
                        font-weight: bold; font-size: 18px; box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);">
                🎥 Join Meeting
              </a>
              <p style="color: #999; font-size: 14px; margin-top: 15px;">
                Click this link at your appointment time
              </p>
            </div>
          ` : ''}

          <!-- Reminder -->
          <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 20px; margin: 25px 0; border-radius: 0 8px 8px 0;">
            <p style="color: #856404; margin: 0; font-size: 15px;">
              ⏰ <strong>Reminder:</strong> You'll receive a reminder email 24 hours before your appointment.
            </p>
          </div>

          <!-- Need to Reschedule? -->
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <h4 style="color: #333; margin-top: 0; font-size: 16px;">Need to Reschedule?</h4>
            <p style="color: #666; font-size: 14px; line-height: 1.6; margin: 10px 0;">
              If you need to change your appointment time, please reply to this email or contact us at
              <a href="mailto:${ownerEmail}" style="color: #667eea; text-decoration: none;">${ownerEmail}</a>
            </p>
          </div>

          <p style="color: #666; font-size: 16px; line-height: 1.6; margin-top: 30px;">
            Thank you for booking with us!<br>
            We're excited to connect with you.
          </p>
        </div>

        <!-- Footer -->
        <div style="background: #f8f9fa; padding: 25px; text-align: center; border-top: 1px solid #eee;">
          <p style="color: #999; font-size: 14px; margin: 0;">
            Powered by <strong style="color: #667eea;">AmroBot AI</strong><br>
            <small style="color: #ccc;">Appointment ID: ${appointment.id}</small>
          </p>
        </div>
      </div>
    </body>
    </html>
  `;

  // Send to customer
  const customerResult = await sendEmail({
    to: [customerInfo.email],
    subject: `✅ Your Appointment is Confirmed - ${dateOnly}`,
    html: customerEmailHtml,
    replyTo: ownerEmail,
    tags: [
      { name: 'type', value: 'appointment-confirmation' },
      { name: 'appointment_id', value: appointment.id }
    ]
  });

  // Owner notification email
  const ownerEmailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>New Appointment Booked</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 8px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; color: white;">
          <h1 style="margin: 0; font-size: 24px;">📅 New Appointment Booked</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.9;">via ${chatbotName}</p>
        </div>

        <div style="padding: 30px;">
          <h2 style="color: #333; margin-top: 0;">Customer Details:</h2>
          <p style="color: #666; margin: 5px 0;"><strong>Name:</strong> ${customerInfo.name}</p>
          <p style="color: #666; margin: 5px 0;"><strong>Email:</strong> ${customerInfo.email}</p>
          ${customerInfo.phone ? `<p style="color: #666; margin: 5px 0;"><strong>Phone:</strong> ${customerInfo.phone}</p>` : ''}

          <h2 style="color: #333; margin-top: 30px;">Appointment:</h2>
          <p style="color: #666; margin: 5px 0;"><strong>Date & Time:</strong> ${formattedDateTime}</p>
          <p style="color: #666; margin: 5px 0;"><strong>Duration:</strong> ${appointment.duration_minutes} minutes</p>

          <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin-top: 20px;">
            <p style="color: #1976d2; margin: 0; font-size: 14px;">
              ✅ Customer has been sent a confirmation email
            </p>
          </div>
        </div>

        <div style="background: #f8f9fa; padding: 20px; text-align: center; font-size: 12px; color: #999;">
          AmroBot AI • Appointment ID: ${appointment.id}
        </div>
      </div>
    </body>
    </html>
  `;

  // Send to owner
  await sendEmail({
    to: [ownerEmail],
    subject: `📅 New Appointment: ${customerInfo.name} - ${dateOnly}`,
    html: ownerEmailHtml,
    replyTo: customerInfo.email,
    tags: [
      { name: 'type', value: 'appointment-notification' },
      { name: 'appointment_id', value: appointment.id }
    ]
  });

  return customerResult;
}

/**
 * Send ticket creation notification
 */
export async function sendTicketNotification(
  ticket: any,
  customerInfo: any,
  chatbotName: string,
  ownerEmail: string
): Promise<{ success: boolean; emailId?: string }> {

  const priorityColors: Record<string, string> = {
    low: '#28a745',
    medium: '#ffc107',
    high: '#ff9800',
    urgent: '#dc3545',
    critical: '#8b0000'
  };

  const priorityEmojis: Record<string, string> = {
    low: '🟢',
    medium: '🟡',
    high: '🟠',
    urgent: '🔴',
    critical: '🚨'
  };

  // Owner notification
  const ownerEmailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>New Support Ticket</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
      <div style="max-width: 600px; margin: 0 auto; background-color: white;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; color: white; text-align: center;">
          <h1 style="margin: 0; font-size: 24px;">🎫 New Support Ticket</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.9;">${chatbotName}</p>
        </div>

        <div style="padding: 30px;">
          <!-- Priority Badge -->
          <div style="text-align: center; margin-bottom: 20px;">
            <span style="background: ${priorityColors[ticket.priority]}; color: white; padding: 8px 20px; border-radius: 20px; font-size: 14px; font-weight: bold;">
              ${priorityEmojis[ticket.priority]} ${ticket.priority.toUpperCase()} PRIORITY
            </span>
          </div>

          <!-- Ticket Info -->
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="color: #999; font-size: 12px; margin: 0 0 5px 0;">TICKET NUMBER</p>
            <p style="color: #333; font-size: 20px; font-weight: bold; margin: 0; font-family: monospace;">${ticket.ticket_number}</p>
          </div>

          <h2 style="color: #333; margin-top: 25px;">Customer Information:</h2>
          <p style="color: #666; margin: 5px 0;"><strong>Name:</strong> ${customerInfo.name || 'Not provided'}</p>
          <p style="color: #666; margin: 5px 0;"><strong>Email:</strong> ${customerInfo.email || 'Not provided'}</p>
          ${customerInfo.phone ? `<p style="color: #666; margin: 5px 0;"><strong>Phone:</strong> ${customerInfo.phone}</p>` : ''}
          ${ticket.is_vip ? `<p style="margin: 10px 0;"><span style="background: #ffd700; color: #333; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: bold;">👑 VIP CUSTOMER</span></p>` : ''}

          <h2 style="color: #333; margin-top: 25px;">Issue Details:</h2>
          <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 15px 0; border-radius: 0 8px 8px 0;">
            <p style="color: #333; margin: 0; font-size: 14px; line-height: 1.6;"><strong>Subject:</strong> ${ticket.subject}</p>
          </div>

          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <p style="color: #333; margin: 0; font-size: 14px; line-height: 1.6;">${ticket.description}</p>
          </div>

          ${ticket.ai_summary ? `
            <h3 style="color: #333; margin-top: 20px; font-size: 16px;">🤖 AI Summary:</h3>
            <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin: 10px 0;">
              <p style="color: #1976d2; margin: 0; font-size: 13px; line-height: 1.6;">${ticket.ai_summary}</p>
            </div>
          ` : ''}

          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <p style="color: #666; margin: 0; font-size: 14px;"><strong>Category:</strong> ${ticket.category}</p>
            <p style="color: #666; margin: 10px 0 0 0; font-size: 14px;"><strong>Created:</strong> ${new Date(ticket.created_at).toLocaleString()}</p>
          </div>
        </div>

        <div style="background: #f8f9fa; padding: 20px; text-align: center; font-size: 12px; color: #999;">
          AmroBot AI • Reply to this email to respond to the customer
        </div>
      </div>
    </body>
    </html>
  `;

  // Send to owner
  return await sendEmail({
    to: [ownerEmail],
    subject: `${priorityEmojis[ticket.priority]} New Ticket #${ticket.ticket_number}: ${ticket.subject}`,
    html: ownerEmailHtml,
    replyTo: customerInfo.email,
    tags: [
      { name: 'type', value: 'ticket-notification' },
      { name: 'ticket_id', value: ticket.id },
      { name: 'priority', value: ticket.priority }
    ]
  });
}
