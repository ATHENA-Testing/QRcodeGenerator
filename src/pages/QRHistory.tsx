import { useState, useEffect } from "react";
import { History, Download, ExternalLink, RefreshCw, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { downloadDataURL, buildFilename } from "@/lib/qr-utils";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";

interface QRRecord {
  id: string;
  label: string;
  latitude: number;
  longitude: number;
  google_maps_link: string;
  filename: string;
  storage_path: string | null;
  created_at: string;
}

export default function QRHistory() {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [records, setRecords] = useState<QRRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecords = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("qr_codes")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      toast.error("Failed to load QR history");
    } else {
      setRecords(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!authLoading && isAdmin) fetchRecords();
  }, [authLoading, isAdmin]);

  if (!authLoading && (!user || !isAdmin)) {
    return <Navigate to="/" replace />;
  }

  const getPublicUrl = (path: string) => {
    const { data } = supabase.storage.from("qr-images").getPublicUrl(path);
    return data.publicUrl;
  };

  const handleDownload = async (record: QRRecord) => {
    if (!record.storage_path) {
      toast.error("No image file available");
      return;
    }
    const url = getPublicUrl(record.storage_path);
    // Fetch and convert to data URL for download
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onload = () => {
        downloadDataURL(reader.result as string, buildFilename(record.label));
      };
      reader.readAsDataURL(blob);
    } catch {
      // Fallback: open in new tab
      window.open(url, "_blank");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container max-w-5xl mx-auto flex items-center justify-between py-4 px-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg geo-gradient">
              <History className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-display font-bold text-foreground">
                QR History
              </h1>
              <p className="text-xs text-muted-foreground">
                Previously generated QR codes
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchRecords} disabled={loading} className="gap-1.5">
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/">← Back</a>
            </Button>
          </div>
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 py-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <RefreshCw className="w-8 h-8 text-primary animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <Card className="p-12 text-center border-border/50">
            <History className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-40" />
            <p className="text-foreground font-display font-semibold">No QR codes yet</p>
            <p className="text-sm text-muted-foreground mt-1">
              Generate your first QR code to see it here
            </p>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {records.map((record) => (
              <Card key={record.id} className="overflow-hidden border-border/50 shadow-md hover:shadow-lg transition-shadow">
                {/* Thumbnail */}
                <div className="aspect-square bg-muted/30 flex items-center justify-center p-4">
                  {record.storage_path ? (
                    <img
                      src={getPublicUrl(record.storage_path)}
                      alt={record.label}
                      className="max-w-full max-h-full object-contain rounded"
                      loading="lazy"
                    />
                  ) : (
                    <div className="text-muted-foreground text-sm font-display">No preview</div>
                  )}
                </div>

                {/* Info */}
                <div className="p-4 space-y-2 border-t border-border/50">
                  <h3 className="font-display font-semibold text-foreground text-sm truncate">
                    {record.label}
                  </h3>
                  <div className="text-xs text-muted-foreground font-display space-y-0.5">
                    <p>{record.latitude.toFixed(6)}, {record.longitude.toFixed(6)}</p>
                    <p>{new Date(record.created_at).toLocaleDateString()} · {new Date(record.created_at).toLocaleTimeString()}</p>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 gap-1.5 text-xs"
                      onClick={() => handleDownload(record)}
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5 text-xs"
                      asChild
                    >
                      <a href={record.google_maps_link} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
