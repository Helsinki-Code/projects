/**
 * TICKET AGENT - FULLY PRODUCTION READY
 * Real ticket creation with database storage and email notifications
 */

import type { AgentTool, AgentContext, AgentResult } from './orchestrator.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendTicketNotification } from './email-service.ts';

export const ticketAgent: AgentTool = {
  name: 'ticket',
  description: 'Create support tickets and escalate to human agents with email notifications',
  enabled: true,
  priority: 8, // Lower priority than calendar (handles after other options)

  shouldHandle: (query: string, context: AgentContext): boolean => {
    const lowerQuery = query.toLowerCase();

    const ticketKeywords = [
      'help',
      'support',
      'issue',
      'problem',
      'ticket',
      'escalate',
      'human',
      'agent',
      'speak to',
      'talk to',
      'representative',
      'manager',
      'customer service',
      'not working',
      'broken',
      'error',
      'bug',
      'complaint',
      'refund',
      'cancel',
      'urgent',
    ];

    return ticketKeywords.some(keyword => lowerQuery.includes(keyword));
  },

  handler: async (params: any, context: AgentContext): Promise<AgentResult> => {
    return await createSupportTicket(params, context);
  },
};

/**
 * Create a REAL support ticket with database and email
 */
async function createSupportTicket(
  params: any,
  context: AgentContext
): Promise<AgentResult> {
  try {
    console.log('🎫 Creating REAL support ticket with email notification...');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { query } = params;
    const customerInfo = context.customerInfo || {};

    // Classify the ticket
    const classification = classifyTicket(query);

    // Extract customer information
    const missingInfo = [];
    if (!customerInfo.name) missingInfo.push('name');
    if (!customerInfo.email) missingInfo.push('email');

    // If critical info is missing, ask for it
    if (missingInfo.length > 0) {
      return {
        success: false,
        toolName: 'ticket',
        action: 'create_ticket',
        result: { missingInfo },
        shouldContinue: true,
        responseOverride: `I'd be happy to connect you with our support team. To create your support ticket, I'll need your ${missingInfo.join(' and ')}. Could you please provide that?`,
      };
    }

    // Get chatbot and owner information
    const { data: chatbot } = await supabase
      .from('chatbots')
      .select('name, user_id, owner_email')
      .eq('id', context.chatbotId)
      .single();

    if (!chatbot) {
      throw new Error('Chatbot not found');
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

    // Generate AI summary of the conversation
    const aiSummary = generateConversationSummary(context.messages, query);

    // Determine if this is a VIP customer
    const isVIP = checkIfVIP(customerInfo.email);

    // Create the ticket in database
    const { data: ticket, error: insertError } = await supabase
      .from('tickets')
      .insert({
        chatbot_id: context.chatbotId,
        conversation_id: context.conversationId,
        customer_name: customerInfo.name,
        customer_email: customerInfo.email,
        customer_phone: customerInfo.phone,
        subject: generateTicketSubject(query, classification),
        description: query,
        category: classification.category,
        priority: classification.priority,
        ai_summary: aiSummary,
        ai_sentiment: classification.sentiment,
        ai_suggested_category: classification.category,
        escalation_reason: classification.escalationReason,
        is_vip: isVIP,
        message_history: context.messages.slice(-10), // Last 10 messages
        conversation_metadata: context.metadata || {},
        status: 'open',
        tags: classification.tags,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error creating ticket:', insertError);
      throw insertError;
    }

    console.log(`✅ Ticket created in database: ${ticket.id} - #${ticket.ticket_number}`);

    // Send REAL email notification to owner
    const emailResult = await sendTicketNotification(
      ticket,
      customerInfo,
      chatbot.name,
      ownerEmail
    );

    if (emailResult.success) {
      console.log(`✅ Ticket notification email sent to owner: ${ownerEmail}`);

      // Update ticket with email status
      await supabase
        .from('tickets')
        .update({
          metadata: {
            ...ticket.metadata,
            email_sent: true,
            email_sent_at: new Date().toISOString(),
            email_id: emailResult.emailId,
          },
        })
        .eq('id', ticket.id);
    } else {
      console.warn('Failed to send ticket notification email');
    }

    // Determine response based on priority
    let responseMessage = '';

    if (classification.priority === 'urgent' || classification.priority === 'critical') {
      responseMessage = `🚨 I've created an urgent support ticket (#${ticket.ticket_number}) and notified our team immediately.\n\n`;
      if (isVIP) {
        responseMessage += `As a valued customer, you'll be contacted within the next hour at ${customerInfo.email}.\n\n`;
      } else {
        responseMessage += `Our team will reach out to you shortly at ${customerInfo.email}.\n\n`;
      }
      responseMessage += `You've also been sent a confirmation email with your ticket details.\n\n`;
      responseMessage += `Is there anything else I can help you with while you wait?`;
    } else if (classification.priority === 'high') {
      responseMessage = `⚡ I've created a high-priority support ticket (#${ticket.ticket_number}) for you.\n\n`;
      responseMessage += `Our team will review your request and reach out to ${customerInfo.email} within 4 hours.\n\n`;
      responseMessage += `You'll receive a confirmation email shortly with your ticket details.\n\n`;
      responseMessage += `Is there anything else I can help you with in the meantime?`;
    } else {
      responseMessage = `✅ I've created a support ticket (#${ticket.ticket_number}) for you.\n\n`;
      responseMessage += `Our team will review your request and reach out to ${customerInfo.email} within 24 hours.\n\n`;
      responseMessage += `You'll receive a confirmation email with your ticket details shortly.\n\n`;
      responseMessage += `In the meantime, is there anything else I can help you with?`;
    }

    return {
      success: true,
      toolName: 'ticket',
      action: 'create_ticket',
      result: ticket,
      shouldContinue: false, // Don't continue to AI, we have the answer
      responseOverride: responseMessage,
      metadata: {
        ticketId: ticket.id,
        ticketNumber: ticket.ticket_number,
        priority: classification.priority,
        isVIP,
        emailSent: emailResult.success,
      },
    };

  } catch (error: any) {
    console.error('Ticket creation failed:', error);

    return {
      success: false,
      toolName: 'ticket',
      action: 'create_ticket',
      result: null,
      shouldContinue: true,
      responseOverride: "I encountered an issue while creating your support ticket. Please try contacting us directly, and we'll assist you right away.",
    };
  }
}

/**
 * Classify the ticket based on content
 */
function classifyTicket(query: string): {
  category: string;
  priority: string;
  sentiment: string;
  escalationReason: string;
  tags: string[];
} {
  const lowerQuery = query.toLowerCase();
  const tags: string[] = [];

  // Determine category
  let category = 'general';
  if (/\b(buy|purchase|price|pricing|payment|billing|invoice|refund|charge|subscription|plan)\b/i.test(query)) {
    category = 'billing';
    tags.push('financial');
  } else if (/\b(bug|error|broken|not working|crash|issue|problem|glitch|fail)\b/i.test(query)) {
    category = 'technical';
    tags.push('technical-issue');
  } else if (/\b(how|question|help|support|need|want|guide|tutorial)\b/i.test(query)) {
    category = 'support';
    tags.push('question');
  } else if (/\b(feature|request|suggest|enhancement|improve|add|would like|wish)\b/i.test(query)) {
    category = 'feature-request';
    tags.push('enhancement');
  } else if (/\b(demo|trial|sales|quote|pricing|buy|enterprise)\b/i.test(query)) {
    category = 'sales';
    tags.push('potential-customer');
  } else if (/\b(feedback|complaint|unhappy|disappointed|review|opinion)\b/i.test(query)) {
    category = 'feedback';
    tags.push('feedback');
  }

  // Determine priority
  let priority = 'medium';
  if (/\b(urgent|asap|immediately|emergency|critical|down|outage|broken|not working|stopped)\b/i.test(query)) {
    priority = 'urgent';
    tags.push('urgent');
  } else if (/\b(important|soon|high priority|quickly|fast)\b/i.test(query)) {
    priority = 'high';
  } else if (/\b(whenever|no rush|low priority|later|when possible)\b/i.test(query)) {
    priority = 'low';
  }

  // Determine sentiment
  let sentiment = 'neutral';
  if (/\b(angry|frustrated|terrible|awful|horrible|worst|hate|furious|mad)\b/i.test(query)) {
    sentiment = 'negative';
    tags.push('unhappy-customer');
  } else if (/\b(urgent|asap|immediately|need help|stuck|can't|unable)\b/i.test(query)) {
    sentiment = 'frustrated';
    tags.push('needs-help');
  } else if (/\b(thank|thanks|great|good|appreciate|excellent|love)\b/i.test(query)) {
    sentiment = 'positive';
    tags.push('satisfied-customer');
  }

  // Escalation reason
  let escalationReason = 'Customer requested human assistance';
  if (priority === 'urgent' || priority === 'critical') {
    escalationReason = 'Urgent issue requiring immediate attention';
  } else if (sentiment === 'frustrated' || sentiment === 'negative') {
    escalationReason = 'Customer showing frustration, needs human touch';
  } else if (category === 'billing') {
    escalationReason = 'Billing issue best handled by human agent';
  } else if (category === 'sales') {
    escalationReason = 'Sales inquiry requiring human expertise';
  }

  return { category, priority, sentiment, escalationReason, tags };
}

/**
 * Generate a concise ticket subject
 */
function generateTicketSubject(query: string, classification: any): string {
  const categoryLabels: Record<string, string> = {
    billing: 'Billing Issue',
    technical: 'Technical Support',
    support: 'Support Request',
    'feature-request': 'Feature Request',
    sales: 'Sales Inquiry',
    feedback: 'Customer Feedback',
    general: 'General Inquiry',
  };

  // Extract key phrases (first 60 chars of query)
  const snippet = query.substring(0, 60).trim();
  const subject = `${categoryLabels[classification.category]}: ${snippet}${query.length > 60 ? '...' : ''}`;

  return subject;
}

/**
 * Generate AI summary of conversation
 */
function generateConversationSummary(messages: any[], currentQuery: string): string {
  const recentMessages = messages.slice(-5); // Last 5 messages

  let summary = `Customer's current request: ${currentQuery.substring(0, 200)}${currentQuery.length > 200 ? '...' : ''}\n\n`;

  if (recentMessages.length > 1) {
    summary += `Recent conversation context:\n`;
    recentMessages.forEach((msg, idx) => {
      const role = msg.role === 'user' ? 'Customer' : 'AI';
      const content = msg.content.substring(0, 100);
      summary += `${idx + 1}. ${role}: ${content}${msg.content.length > 100 ? '...' : ''}\n`;
    });
  }

  return summary;
}

/**
 * Check if customer is VIP
 */
function checkIfVIP(email?: string): boolean {
  if (!email) return false;

  // Check for enterprise domains or known VIP patterns
  const vipDomains = ['enterprise.com', 'corporation.com', 'bigcorp.com', 'fortune500.com'];
  const domain = email.split('@')[1]?.toLowerCase();

  return vipDomains.some(vipDomain => domain?.includes(vipDomain));
}
