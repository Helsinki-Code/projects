-- Create storage bucket for knowledge documents
INSERT INTO storage.buckets (id, name, public) 
VALUES ('knowledge-documents', 'knowledge-documents', false);

-- RLS policies for knowledge documents storage
CREATE POLICY "Users can upload documents for their bots"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'knowledge-documents' AND
    EXISTS (
      SELECT 1 FROM public.chatbots
      WHERE chatbots.user_id = auth.uid()
      AND chatbots.id::text = (storage.foldername(name))[1]
    )
  );

CREATE POLICY "Users can view documents for their bots"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'knowledge-documents' AND
    EXISTS (
      SELECT 1 FROM public.chatbots
      WHERE chatbots.user_id = auth.uid()
      AND chatbots.id::text = (storage.foldername(name))[1]
    )
  );

CREATE POLICY "Users can delete documents for their bots"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'knowledge-documents' AND
    EXISTS (
      SELECT 1 FROM public.chatbots
      WHERE chatbots.user_id = auth.uid()
      AND chatbots.id::text = (storage.foldername(name))[1]
    )
  );