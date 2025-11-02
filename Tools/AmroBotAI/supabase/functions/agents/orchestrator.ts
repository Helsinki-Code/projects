/**
 * AGENT ORCHESTRATOR
 * Routes user queries to specialized agents based on intent
 */

export interface AgentTool {
  name: string;
  description: string;
  enabled: boolean;
  priority: number;
  handler: (params: any, context: AgentContext) => Promise<AgentResult>;
  shouldHandle: (query: string, context: AgentContext) => boolean;
}

export interface AgentContext {
  chatbotId: string;
  conversationId?: string;
  sessionId: string;
  messages: Array<{ role: string; content: string }>;
  customerInfo?: {
    name?: string;
    email?: string;
    phone?: string;
    isVIP?: boolean;
  };
  metadata?: Record<string, any>;
}

export interface AgentResult {
  success: boolean;
  toolName: string;
  action: string;
  result: any;
  shouldContinue: boolean; // Continue to AI or return immediately
  responseOverride?: string; // Override AI response with this
  metadata?: Record<string, any>;
}

export class AgentOrchestrator {
  private tools: Map<string, AgentTool> = new Map();
  private supabase: any;

  constructor(supabaseClient: any) {
    this.supabase = supabaseClient;
  }

  /**
   * Register an agent tool
   */
  registerTool(tool: AgentTool) {
    this.tools.set(tool.name, tool);
    console.log(`✅ Registered agent tool: ${tool.name}`);
  }

  /**
   * Determine which tool should handle the query
   */
  async routeQuery(query: string, context: AgentContext): Promise<AgentTool | null> {
    // Get enabled tools for this chatbot from database
    const { data: enabledTools } = await this.supabase
      .from('agent_tools')
      .select('tool_name, tool_priority, configuration')
      .eq('chatbot_id', context.chatbotId)
      .eq('tool_enabled', true)
      .order('tool_priority', { ascending: true });

    if (!enabledTools || enabledTools.length === 0) {
      console.log('ℹ️ No enabled tools found for this chatbot');
      return null;
    }

    const lowerQuery = query.toLowerCase();

    // Priority-based routing
    const sortedTools = Array.from(this.tools.values())
      .filter(tool => {
        // Check if tool is enabled for this chatbot
        const enabledTool = enabledTools.find(et => et.tool_name === tool.name);
        return enabledTool && tool.enabled;
      })
      .sort((a, b) => a.priority - b.priority);

    // Try each tool's shouldHandle method
    for (const tool of sortedTools) {
      if (tool.shouldHandle(lowerQuery, context)) {
        console.log(`🎯 Routing to agent: ${tool.name}`);
        return tool;
      }
    }

    // Intent-based fallback routing
    const intents = this.detectIntents(lowerQuery);
    console.log(`🔍 Detected intents: ${intents.join(', ')}`);

    for (const intent of intents) {
      const tool = this.getToolForIntent(intent, sortedTools);
      if (tool) {
        console.log(`🎯 Routing to agent via intent (${intent}): ${tool.name}`);
        return tool;
      }
    }

    console.log('ℹ️ No specific agent matched, continuing to general AI');
    return null;
  }

  /**
   * Execute the selected agent tool
   */
  async executeTool(
    tool: AgentTool,
    query: string,
    context: AgentContext
  ): Promise<AgentResult> {
    const startTime = Date.now();

    try {
      console.log(`⚙️ Executing agent tool: ${tool.name}`);

      // Extract parameters from query based on tool
      const params = this.extractParameters(query, tool.name, context);

      // Execute the tool
      const result = await tool.handler(params, context);

      const executionTime = Date.now() - startTime;

      // Log the execution
      await this.logExecution({
        chatbot_id: context.chatbotId,
        conversation_id: context.conversationId,
        tool_name: tool.name,
        tool_action: result.action,
        input_parameters: params,
        output_result: result.result,
        execution_status: result.success ? 'success' : 'failure',
        execution_time_ms: executionTime,
        user_query: query,
      });

      // Update tool usage count
      await this.supabase
        .from('agent_tools')
        .update({
          usage_count: this.supabase.raw('usage_count + 1'),
          last_used_at: new Date().toISOString(),
        })
        .eq('chatbot_id', context.chatbotId)
        .eq('tool_name', tool.name);

      console.log(`✅ Tool execution completed in ${executionTime}ms`);
      return result;

    } catch (error: any) {
      const executionTime = Date.now() - startTime;

      console.error(`❌ Tool execution failed: ${error.message}`);

      // Log the failure
      await this.logExecution({
        chatbot_id: context.chatbotId,
        conversation_id: context.conversationId,
        tool_name: tool.name,
        tool_action: 'error',
        input_parameters: { query },
        output_result: null,
        execution_status: 'failure',
        execution_time_ms: executionTime,
        error_message: error.message,
        user_query: query,
      });

      return {
        success: false,
        toolName: tool.name,
        action: 'error',
        result: null,
        shouldContinue: true, // Continue to AI on error
        metadata: { error: error.message },
      };
    }
  }

  /**
   * Detect user intents from query
   */
  private detectIntents(query: string): string[] {
    const intents: string[] = [];

    // Calendar/Appointment intents
    if (
      /\b(book|schedule|appointment|meeting|calendar|available|availability|time|slot|free)\b/i.test(query)
    ) {
      intents.push('calendar');
    }

    // Support/Ticket intents
    if (
      /\b(help|support|issue|problem|ticket|escalate|human|agent|speak|talk|representative|manager)\b/i.test(query)
    ) {
      intents.push('support');
    }

    // FAQ/Knowledge intents
    if (
      /\b(what|how|why|when|where|who|explain|tell|about|info|information)\b/i.test(query)
    ) {
      intents.push('knowledge');
    }

    // Email/Contact intents
    if (
      /\b(email|contact|reach|message|send)\b/i.test(query)
    ) {
      intents.push('email');
    }

    return intents;
  }

  /**
   * Get tool for specific intent
   */
  private getToolForIntent(intent: string, tools: AgentTool[]): AgentTool | null {
    const intentMap: Record<string, string> = {
      calendar: 'calendar',
      support: 'ticket',
      knowledge: 'knowledge_base',
      email: 'email',
    };

    const toolName = intentMap[intent];
    if (!toolName) return null;

    return tools.find(t => t.name === toolName) || null;
  }

  /**
   * Extract parameters from query for specific tool
   */
  private extractParameters(
    query: string,
    toolName: string,
    context: AgentContext
  ): any {
    const params: any = { query };

    // Extract common information
    const emailMatch = query.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
    if (emailMatch) {
      params.email = emailMatch[0];
    }

    const phoneMatch = query.match(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/);
    if (phoneMatch) {
      params.phone = phoneMatch[0];
    }

    // Tool-specific parameter extraction
    if (toolName === 'calendar') {
      // Extract date/time information
      const today = new Date();
      params.preferredDate = today.toISOString();

      // Simple date detection
      if (/\b(today|tonight)\b/i.test(query)) {
        params.preferredDate = today.toISOString();
      } else if (/\b(tomorrow)\b/i.test(query)) {
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        params.preferredDate = tomorrow.toISOString();
      } else if (/\b(next week|monday|tuesday|wednesday|thursday|friday)\b/i.test(query)) {
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        params.preferredDate = nextWeek.toISOString();
      }

      // Extract time if mentioned
      const timeMatch = query.match(/\b(\d{1,2}):?(\d{2})?\s*(am|pm)?\b/i);
      if (timeMatch) {
        params.preferredTime = timeMatch[0];
      }
    }

    return params;
  }

  /**
   * Log tool execution
   */
  private async logExecution(logData: any) {
    try {
      await this.supabase.from('agent_logs').insert(logData);
    } catch (error) {
      console.error('Failed to log agent execution:', error);
    }
  }

  /**
   * Get all registered tools
   */
  getTools(): AgentTool[] {
    return Array.from(this.tools.values());
  }
}

/**
 * Helper to check if customer explicitly requested human
 */
export function detectHumanRequest(query: string): boolean {
  const lowerQuery = query.toLowerCase();

  const humanTriggers = [
    'talk to human',
    'speak to human',
    'human agent',
    'talk to a human',
    'speak to a human',
    'connect to a human',
    'transfer to human',
    'connect to human',
    'i want to talk to human',
    'need to speak to someone',
    'talk to someone',
    'speak to someone',
    'connect me to',
    'escalate',
    'manager',
    'representative',
    'live chat',
    'customer service',
    'support agent',
    'real person',
    'actual person',
  ];

  return humanTriggers.some(trigger => lowerQuery.includes(trigger));
}

/**
 * Extract customer information from conversation
 */
export function extractCustomerInfo(messages: any[]): {
  name?: string;
  email?: string;
  phone?: string;
} {
  const info: any = {};

  for (const message of messages) {
    if (message.role === 'user') {
      const content = message.content;

      // Extract name
      if (!info.name) {
        const nameMatch = content.match(/(?:i'm|i am|my name is|call me)\s+([a-zA-Z]+(?:\s+[a-zA-Z]+)?)/i);
        if (nameMatch) {
          info.name = nameMatch[1];
        }
      }

      // Extract email
      if (!info.email) {
        const emailMatch = content.match(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/);
        if (emailMatch) {
          info.email = emailMatch[0];
        }
      }

      // Extract phone
      if (!info.phone) {
        const phoneMatch = content.match(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/);
        if (phoneMatch) {
          info.phone = phoneMatch[0];
        }
      }
    }
  }

  return info;
}
