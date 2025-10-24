-- Create chatbot_settings table for customization
CREATE TABLE public.chatbot_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID REFERENCES public.chatbots(id) ON DELETE CASCADE UNIQUE NOT NULL,
  theme_color TEXT DEFAULT '#3b82f6',
  position TEXT DEFAULT 'bottom-right' CHECK (position IN ('bottom-right', 'bottom-left', 'top-right', 'top-left')),
  avatar_url TEXT,
  welcome_message TEXT DEFAULT 'Hi! How can I help you today?',
  placeholder_text TEXT DEFAULT 'Type your message...',
  bot_name_display TEXT,
  show_branding BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.chatbot_settings ENABLE ROW LEVEL SECURITY;

-- Create analytics_events table for tracking
CREATE TABLE public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chatbot_id UUID REFERENCES public.chatbots(id) ON DELETE CASCADE NOT NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('widget_loaded', 'chat_opened', 'chat_closed', 'message_sent', 'message_received')),
  session_id TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- RLS Policies for chatbot_settings
CREATE POLICY "Users can view settings for their chatbots"
  ON public.chatbot_settings FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.chatbots
      WHERE chatbots.id = chatbot_settings.chatbot_id
      AND chatbots.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create settings for their chatbots"
  ON public.chatbot_settings FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.chatbots
      WHERE chatbots.id = chatbot_settings.chatbot_id
      AND chatbots.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update settings for their chatbots"
  ON public.chatbot_settings FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.chatbots
      WHERE chatbots.id = chatbot_settings.chatbot_id
      AND chatbots.user_id = auth.uid()
    )
  );

-- RLS Policies for analytics_events (public insert for widget)
CREATE POLICY "Anyone can create analytics events"
  ON public.analytics_events FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Chatbot owners can view analytics"
  ON public.analytics_events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.chatbots
      WHERE chatbots.id = analytics_events.chatbot_id
      AND chatbots.user_id = auth.uid()
    )
  );

-- Function to initialize default settings when chatbot is created
CREATE OR REPLACE FUNCTION public.create_default_chatbot_settings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.chatbot_settings (chatbot_id, bot_name_display)
  VALUES (NEW.id, NEW.name);
  RETURN NEW;
END;
$$;

-- Trigger to create default settings
CREATE TRIGGER on_chatbot_created
  AFTER INSERT ON public.chatbots
  FOR EACH ROW EXECUTE FUNCTION public.create_default_chatbot_settings();

-- Trigger for updated_at on settings
CREATE TRIGGER update_chatbot_settings_updated_at
  BEFORE UPDATE ON public.chatbot_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for analytics
ALTER PUBLICATION supabase_realtime ADD TABLE public.analytics_events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;