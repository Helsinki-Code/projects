-- Add crawl scheduling and progress tracking columns to knowledge_sources
ALTER TABLE public.knowledge_sources
ADD COLUMN IF NOT EXISTS crawl_frequency text DEFAULT 'once' CHECK (crawl_frequency IN ('once', 'hourly', 'daily', 'weekly', 'monthly')),
ADD COLUMN IF NOT EXISTS last_crawled_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS next_crawl_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS crawl_stats jsonb DEFAULT '{}'::jsonb;

-- Create index for efficient scheduling queries
CREATE INDEX IF NOT EXISTS idx_knowledge_sources_next_crawl ON public.knowledge_sources(next_crawl_at) WHERE next_crawl_at IS NOT NULL;

-- Enable realtime for knowledge_sources table
ALTER PUBLICATION supabase_realtime ADD TABLE public.knowledge_sources;

-- Create function to calculate next crawl time
CREATE OR REPLACE FUNCTION calculate_next_crawl_time(frequency text, base_time timestamp with time zone DEFAULT now())
RETURNS timestamp with time zone
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  CASE frequency
    WHEN 'hourly' THEN RETURN base_time + interval '1 hour';
    WHEN 'daily' THEN RETURN base_time + interval '1 day';
    WHEN 'weekly' THEN RETURN base_time + interval '7 days';
    WHEN 'monthly' THEN RETURN base_time + interval '30 days';
    ELSE RETURN NULL; -- 'once' should not have a next crawl time
  END CASE;
END;
$$;