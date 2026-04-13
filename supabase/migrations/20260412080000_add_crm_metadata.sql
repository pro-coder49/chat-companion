-- Add metadata column to conversations
ALTER TABLE public.conversations ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- Create a table to store the labels for your custom CRM fields
-- This ensures that field names (like "Travel Date") are saved across all devices
CREATE TABLE IF NOT EXISTS public.crm_field_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL UNIQUE, -- Human readable name
  key TEXT NOT NULL UNIQUE,    -- Database key (lowercase, no spaces)
  type TEXT DEFAULT 'text',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS so authenticated users can manage fields
ALTER TABLE public.crm_field_definitions ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "Authenticated users can manage field definitions"
    ON public.crm_field_definitions FOR ALL TO authenticated USING (true);
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Enable Realtime for field definitions
-- Check if it's already in the publication first to avoid errors
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND schemaname = 'public' 
    AND tablename = 'crm_field_definitions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.crm_field_definitions;
  END IF;
END $$;
