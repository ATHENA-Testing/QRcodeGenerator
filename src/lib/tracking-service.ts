import { supabase } from "@/integrations/supabase/client";

export async function createTrackingSession(
  name: string,
  lat: number,
  lon: number
): Promise<{ id: string } | { error: string }> {
  const { data, error } = await supabase
    .from("tracking_sessions")
    .insert({ session_name: name, latitude: lat, longitude: lon, is_active: true })
    .select("id")
    .single();

  if (error) return { error: error.message };
  return { id: data.id };
}

export async function updateTrackingLocation(
  sessionId: string,
  lat: number,
  lon: number
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("tracking_sessions")
    .update({ latitude: lat, longitude: lon })
    .eq("id", sessionId);

  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function stopTrackingSession(sessionId: string) {
  await supabase
    .from("tracking_sessions")
    .update({ is_active: false })
    .eq("id", sessionId);
}

export async function getTrackingSession(sessionId: string) {
  const { data, error } = await supabase
    .from("tracking_sessions")
    .select("*")
    .eq("id", sessionId)
    .single();

  if (error) return null;
  return data;
}
