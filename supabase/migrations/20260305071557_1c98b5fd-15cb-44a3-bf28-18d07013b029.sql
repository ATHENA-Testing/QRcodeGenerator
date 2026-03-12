
-- Create storage bucket for QR images
INSERT INTO storage.buckets (id, name, public) VALUES ('qr-images', 'qr-images', true);

-- Allow anyone to view QR images (public bucket)
CREATE POLICY "QR images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'qr-images');

-- Allow anyone to upload QR images (no auth required per user request)
CREATE POLICY "Anyone can upload QR images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'qr-images');

-- Table to store QR code metadata
CREATE TABLE public.qr_codes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  label TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  filename TEXT NOT NULL,
  storage_path TEXT,
  google_maps_link TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.qr_codes ENABLE ROW LEVEL SECURITY;

-- Public access since no auth
CREATE POLICY "Anyone can view QR codes"
ON public.qr_codes FOR SELECT USING (true);

CREATE POLICY "Anyone can insert QR codes"
ON public.qr_codes FOR INSERT WITH CHECK (true);

-- Table for live tracking sessions
CREATE TABLE public.tracking_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_name TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.tracking_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view tracking sessions"
ON public.tracking_sessions FOR SELECT USING (true);

CREATE POLICY "Anyone can create tracking sessions"
ON public.tracking_sessions FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update tracking sessions"
ON public.tracking_sessions FOR UPDATE USING (true);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_tracking_sessions_updated_at
BEFORE UPDATE ON public.tracking_sessions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
