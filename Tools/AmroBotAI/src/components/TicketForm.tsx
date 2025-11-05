import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, Loader2, Ticket } from "lucide-react";

interface TicketFormProps {
  chatbotId: string;
  conversationId?: string;
  initialMessages?: any[];
  onSuccess?: () => void;
  onBack?: () => void;
}

export default function TicketForm({ chatbotId, conversationId, initialMessages = [], onSuccess, onBack }: TicketFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    description: '',
    category: 'general'
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ticketNumber, setTicketNumber] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.subject || !formData.description) {
      alert('Please fill all required fields');
      return;
    }

    setSubmitting(true);

    try {
      // Build AI summary from chat history
      const aiSummary = initialMessages.length > 0
        ? initialMessages.slice(-10).map((msg: any) =>
            `${msg.role === 'user' ? 'Customer' : 'Bot'}: ${msg.content}`
          ).join('\n')
        : 'No chat history available';

      // Create ticket via Supabase function
      const { data, error } = await supabase.functions.invoke('create-support-ticket', {
        body: {
          chatbotId,
          conversationId,
          customerName: formData.name,
          customerEmail: formData.email,
          customerPhone: formData.phone,
          subject: formData.subject,
          description: formData.description,
          category: formData.category,
          aiSummary,
          priority: 3 // Default priority
        }
      });

      if (error) throw error;

      console.log('✅ Ticket created:', data);
      setTicketNumber(data.ticketNumber);
      setSubmitted(true);

      // Call success callback after 2 seconds
      setTimeout(() => {
        if (onSuccess) onSuccess();
      }, 2000);
    } catch (error: any) {
      console.error('Failed to create ticket:', error);
      alert('Failed to create ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center bg-white dark:bg-gray-900">
        <div className="bg-green-100 dark:bg-green-900 rounded-full w-20 h-20 flex items-center justify-center mb-6">
          <CheckCircle2 className="w-12 h-12 text-green-600 dark:text-green-300" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Ticket Submitted Successfully!
        </h2>
        <p className="text-gray-800 dark:text-gray-200 mb-4 font-medium">
          Your ticket number is: <span className="font-mono font-bold text-lg text-orange-600 dark:text-orange-400">{ticketNumber}</span>
        </p>
        <p className="text-sm text-gray-700 dark:text-gray-300 mb-6">
          We've received your support request and will get back to you shortly via email.
        </p>
        <Button onClick={onBack} variant="outline" className="text-gray-900 dark:text-white border-gray-300 dark:border-gray-600">
          Back to Chat
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b bg-gradient-to-r from-orange-500 to-orange-600 text-white">
        <div className="flex items-center gap-2">
          <Ticket className="w-6 h-6" />
          <div>
            <h2 className="font-bold text-lg">Create Support Ticket</h2>
            <p className="text-xs text-white/80">We'll get back to you soon</p>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-gray-900">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <Label htmlFor="name" className="text-sm font-semibold text-gray-900 dark:text-white">
              Full Name <span className="text-red-600 dark:text-red-400">*</span>
            </Label>
            <Input
              id="name"
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="John Doe"
              required
              className="mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
            />
          </div>

          {/* Email */}
          <div>
            <Label htmlFor="email" className="text-sm font-semibold text-gray-900 dark:text-white">
              Email Address <span className="text-red-600 dark:text-red-400">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="john@example.com"
              required
              className="mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
            />
          </div>

          {/* Phone */}
          <div>
            <Label htmlFor="phone" className="text-sm font-semibold text-gray-900 dark:text-white">
              Phone Number <span className="text-gray-500 dark:text-gray-400">(Optional)</span>
            </Label>
            <Input
              id="phone"
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+1 (555) 123-4567"
              className="mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
            />
          </div>

          {/* Category */}
          <div>
            <Label htmlFor="category" className="text-sm font-semibold text-gray-900 dark:text-white">
              Category
            </Label>
            <Select value={formData.category} onValueChange={(val) => setFormData({ ...formData, category: val })}>
              <SelectTrigger className="mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600">
                <SelectItem value="general">General Inquiry</SelectItem>
                <SelectItem value="technical">Technical Issue</SelectItem>
                <SelectItem value="billing">Billing Question</SelectItem>
                <SelectItem value="feature">Feature Request</SelectItem>
                <SelectItem value="bug">Bug Report</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Subject */}
          <div>
            <Label htmlFor="subject" className="text-sm font-semibold text-gray-900 dark:text-white">
              Subject <span className="text-red-600 dark:text-red-400">*</span>
            </Label>
            <Input
              id="subject"
              type="text"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              placeholder="Brief description of your issue"
              required
              className="mt-1 bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
            />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description" className="text-sm font-semibold text-gray-900 dark:text-white">
              Description <span className="text-red-600 dark:text-red-400">*</span>
            </Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Please provide detailed information about your issue..."
              required
              rows={5}
              className="mt-1 resize-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600"
            />
            <p className="text-xs text-gray-700 dark:text-gray-300 mt-1 font-medium">
              Please be as detailed as possible to help us assist you better.
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-2 pt-4">
            {onBack && (
              <Button
                type="button"
                onClick={onBack}
                variant="outline"
                className="flex-1 text-gray-900 dark:text-white border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800"
                disabled={submitting}
              >
                Cancel
              </Button>
            )}
            <Button
              type="submit"
              className="flex-1 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-semibold shadow-lg"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin text-white" />
                  <span className="text-white">Submitting...</span>
                </>
              ) : (
                <>
                  <Ticket className="w-4 h-4 mr-2 text-white" />
                  <span className="text-white">Submit Ticket</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
