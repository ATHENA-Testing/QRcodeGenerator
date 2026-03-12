import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { MapPin, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { getTrackingSession } from "@/lib/tracking-service";

export default function TrackingViewer() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [session, setSession] = useState<{
    session_name: string;
    latitude: number;
    longitude: number;
    is_active: boolean;
    updated_at: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;

    const fetchSession = async () => {
      const data = await getTrackingSession(sessionId);
      setSession(data);
      setLoading(false);
    };

    fetchSession();

    // Poll every 3 seconds for live updates
    const interval = setInterval(fetchSession, 3000);
    return () => clearInterval(interval);
  }, [sessionId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center max-w-sm">
          <p className="text-foreground font-display font-semibold">Session not found</p>
          <p className="text-sm text-muted-foreground mt-2">
            This tracking session may have expired or doesn't exist.
          </p>
        </Card>
      </div>
    );
  }

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${session.latitude},${session.longitude}`;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm">
        <div className="container max-w-lg mx-auto flex items-center gap-3 py-4 px-4">
          <div className={`p-2 rounded-lg ${session.is_active ? "bg-destructive" : "bg-muted"}`}>
            <MapPin className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-display font-bold text-foreground">
              {session.session_name}
            </h1>
            <p className="text-xs text-muted-foreground">
              {session.is_active ? (
                <span className="text-destructive">● Live tracking</span>
              ) : (
                "Tracking ended"
              )}
            </p>
          </div>
        </div>
      </header>

      <main className="container max-w-lg mx-auto px-4 py-8 space-y-4">
        <Card className="p-6 border-border/50">
          <div className="font-display text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Latitude</span>
              <span className="text-foreground font-semibold">{session.latitude.toFixed(6)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Longitude</span>
              <span className="text-foreground font-semibold">{session.longitude.toFixed(6)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Updated</span>
              <span className="text-foreground text-xs">
                {new Date(session.updated_at).toLocaleTimeString()}
              </span>
            </div>
          </div>
        </Card>

        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full"
        >
          <Card className="p-4 text-center geo-gradient text-primary-foreground font-display font-semibold hover:opacity-90 transition-opacity cursor-pointer">
            <MapPin className="w-5 h-5 inline mr-2" />
            Open in Google Maps
          </Card>
        </a>

        {/* Embedded map */}
        <Card className="overflow-hidden border-border/50">
          <iframe
            title="Location Map"
            width="100%"
            height="350"
            style={{ border: 0 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&q=${session.latitude},${session.longitude}&zoom=15`}
          />
        </Card>

        {session.is_active && (
          <p className="text-center text-xs text-muted-foreground animate-pulse">
            <RefreshCw className="w-3 h-3 inline mr-1" />
            Auto-refreshing every 3 seconds
          </p>
        )}
      </main>
    </div>
  );
}
