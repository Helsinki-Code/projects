-- Allow public read access to chatbot_settings for widget
CREATE POLICY "Anyone can view chatbot settings"
  ON public.chatbot_settings FOR SELECT
  USING (true);

-- Allow public read access to chatbot info for widget
CREATE POLICY "Anyone can view chatbot basic info"
  ON public.chatbots FOR SELECT
  USING (status = 'active');