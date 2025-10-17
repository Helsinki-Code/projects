-- Drop the insecure policy that allows anyone to view all active chatbots
DROP POLICY IF EXISTS "Anyone can view chatbot basic info" ON public.chatbots;

-- The "Users can view their own chatbots" policy already exists and correctly restricts access
-- It uses: auth.uid() = user_id which ensures users only see their own chatbots