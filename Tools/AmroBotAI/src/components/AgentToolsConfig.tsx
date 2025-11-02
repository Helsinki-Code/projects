/**
 * Agent Tools Configuration Component
 * Allows enabling/disabling and configuring specialized agents
 */

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Brain, Calendar, Ticket, Mail, Zap } from "lucide-react";

interface AgentTool {
  name: string;
  enabled: boolean;
  icon: any;
  title: string;
  description: string;
  color: string;
  badge?: string;
}

interface AgentToolsConfigProps {
  chatbotId?: string;
  onUpdate?: (tools: AgentTool[]) => void;
}

export function AgentToolsConfig({ chatbotId, onUpdate }: AgentToolsConfigProps) {
  const [tools, setTools] = useState<AgentTool[]>([
    {
      name: 'knowledge_base',
      enabled: true,
      icon: Brain,
      title: 'Knowledge Base (RAG)',
      description: 'Searches your knowledge base using AI-powered semantic search with Jina embeddings',
      color: 'from-purple-500 to-pink-600',
      badge: 'Always Active',
    },
    {
      name: 'calendar',
      enabled: false,
      icon: Calendar,
      title: 'Appointment Booking',
      description: 'Checks Google Calendar availability and books appointments with email confirmations',
      color: 'from-blue-500 to-cyan-600',
      badge: 'Requires Setup',
    },
    {
      name: 'ticket',
      enabled: true,
      icon: Ticket,
      title: 'Support Tickets',
      description: 'Creates structured support tickets with priority classification and email notifications',
      color: 'from-orange-500 to-red-600',
      badge: 'Recommended',
    },
    {
      name: 'email',
      enabled: false,
      icon: Mail,
      title: 'Email Notifications',
      description: 'Sends branded email notifications to customers and your team',
      color: 'from-green-500 to-emerald-600',
      badge: 'Pro Feature',
    },
  ]);

  const handleToggle = (toolName: string) => {
    // Knowledge base is always enabled
    if (toolName === 'knowledge_base') return;

    const updatedTools = tools.map(tool =>
      tool.name === toolName ? { ...tool, enabled: !tool.enabled } : tool
    );
    setTools(updatedTools);
    onUpdate?.(updatedTools);
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
          <Zap className="w-6 h-6 text-white" />
        </div>
        <div>
          <h3 className="text-lg font-semibold">AI Agent Tools</h3>
          <p className="text-sm text-muted-foreground">
            Enable specialized agents to handle specific tasks
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <div
              key={tool.name}
              className={`border rounded-lg p-4 transition-all ${
                tool.enabled ? 'border-primary bg-primary/5' : 'border-border'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${tool.color} flex items-center justify-center flex-shrink-0`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>

                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold">{tool.title}</h4>
                      {tool.badge && (
                        <Badge variant={tool.enabled ? "default" : "secondary"} className="text-xs">
                          {tool.badge}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{tool.description}</p>

                    {tool.enabled && (
                      <div className="mt-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                          Active and monitoring conversations
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <Switch
                  checked={tool.enabled}
                  onCheckedChange={() => handleToggle(tool.name)}
                  disabled={tool.name === 'knowledge_base'}
                />
              </div>

              {tool.name === 'calendar' && !tool.enabled && (
                <div className="mt-3 p-3 bg-muted rounded-lg text-xs text-muted-foreground">
                  💡 Connect your Google Calendar above to enable appointment booking
                </div>
              )}

              {tool.name === 'knowledge_base' && (
                <div className="mt-3 p-3 bg-muted rounded-lg text-xs text-muted-foreground">
                  🔒 This agent is always active and uses your knowledge base from the Knowledge tab
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-lg border border-blue-200 dark:border-blue-900">
        <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
          <Zap className="w-4 h-4 text-blue-600" />
          How Agent Tools Work
        </h4>
        <p className="text-xs text-muted-foreground">
          When a customer asks a question, our AI router automatically determines which agent should handle it:
        </p>
        <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
          <li>• "What are your hours?" → <span className="text-purple-600 font-medium">Knowledge Base</span></li>
          <li>• "Can I schedule a meeting?" → <span className="text-blue-600 font-medium">Calendar Agent</span></li>
          <li>• "I need help!" → <span className="text-orange-600 font-medium">Ticket Agent</span></li>
        </ul>
      </div>
    </Card>
  );
}
