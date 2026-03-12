import { supabase } from "@/integrations/supabase/client";
import { sanitizeFilename, getTimestamp } from "@/lib/qr-utils";
import { useSettings } from "@/lib/settings-store";

function dataURLToBlob(dataURL: string): Blob {
  const parts = dataURL.split(",");
  const mime = parts[0].match(/:(.*?);/)?.[1] || "image/png";
  const bytes = atob(parts[1]);
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export async function saveQRToCloud(
  imageDataURL: string,
  label: string,
  lat: number,
  lon: number,
  googleMapsLink: string
): Promise<{ success: boolean; error?: string }> {
  const timestamp = getTimestamp();
  const filename = `${sanitizeFilename(label)}_${timestamp}.png`;
  const blob = dataURLToBlob(imageDataURL);

  // Upload image to storage
  const { error: uploadErr } = await supabase.storage
    .from("qr-images")
    .upload(filename, blob, { contentType: "image/png", upsert: false });

  if (uploadErr) return { success: false, error: uploadErr.message };

  // Save metadata
  const { error: insertErr } = await supabase.from("qr_codes").insert({
    label,
    latitude: lat,
    longitude: lon,
    filename,
    storage_path: filename,
    google_maps_link: googleMapsLink,
  });

  if (insertErr) return { success: false, error: insertErr.message };
  return { success: true };
}

// Google Drive upload using Google Identity Services + gapi
export async function saveQRToGoogleDrive(
  imageDataURL: string,
  label: string,
  clientId: string,
  folderId?: string
): Promise<{ success: boolean; error?: string }> {
  if (!clientId) return { success: false, error: "Google Drive Client ID not configured. Open Storage settings to add it." };

  try {
    // Dynamically load Google Identity Services
    await loadGisScript();

    const accessToken = await getGoogleAccessToken(clientId);
    const timestamp = getTimestamp();
    const filename = `${sanitizeFilename(label)}_${timestamp}.png`;
    const blob = dataURLToBlob(imageDataURL);

    // Upload file using Drive API v3
    const metadata: Record<string, unknown> = {
      name: filename,
      mimeType: "image/png",
    };
    if (folderId) metadata.parents = [folderId];

    const form = new FormData();
    form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
    form.append("file", blob);

    const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    });

    if (!res.ok) {
      const errBody = await res.text();
      return { success: false, error: `Drive upload failed: ${errBody}` };
    }

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown Google Drive error";
    return { success: false, error: msg };
  }
}

function loadGisScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.getElementById("google-gis-script")) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.id = "google-gis-script";
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Identity Services"));
    document.head.appendChild(script);
  });
}

function getGoogleAccessToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: "https://www.googleapis.com/auth/drive.file",
      callback: (response: any) => {
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response.access_token);
        }
      },
    });
    tokenClient.requestAccessToken();
  });
}

export function useSaveQR() {
  const { storage } = useSettings();

  return async (
    imageDataURL: string,
    label: string,
    lat: number,
    lon: number,
    googleMapsLink: string
  ) => {
    if (storage.mode === "gdrive") {
      return saveQRToGoogleDrive(imageDataURL, label, storage.gdriveClientId, storage.gdriveFolderId || undefined);
    }
    return saveQRToCloud(imageDataURL, label, lat, lon, googleMapsLink);
  };
}
