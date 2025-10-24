-- Fix function search path for calculate_next_crawl_time
DROP FUNCTION IF EXISTS calculate_next_crawl_time(text, timestamp with time zone);

CREATE OR REPLACE FUNCTION calculate_next_crawl_time(frequency text, base_time timestamp with time zone DEFAULT now())
RETURNS timestamp with time zone
LANGUAGE plpgsql
IMMUTABLE
SECURITY DEFINER
SET search_path = public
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