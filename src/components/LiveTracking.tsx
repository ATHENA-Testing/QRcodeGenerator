import { useState, useEffect, useRef, useCallback } from "react";
import { Radio, StopCircle, Copy, Check, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  createTrackingSession,
  updateTrackingLocation,
  stopTrackingSession,
} from "@/lib/tracking-service";
import { buildGoogleMapsLink, renderQRWithLogoAndLabel } from "@/lib/qr-utils";
import { useRazorpay } from "@/hooks/useRazorpay";

interface LiveTrackingProps {
  onQRGenerated: (dataURL: string, label: string) => void;
}

export default function LiveTracking({ onQRGenerated }: LiveTrackingProps) {
  const [sessionName, setSessionName] = useState("Live Tracker");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorDialog, setErrorDialog] = useState<{ open: boolean; title: string; message: string }>({
    open: false, title: "", message: "",
  });
  const watchRef = useRef<number | null>(null);
  const { requiresPayment, initiatePayment, isPaying } = useRazorpay();

  const trackingURL = sessionId
    ? `${window.location.origin}/track/${sessionId}`
    : null;

  // Network offline detection
  useEffect(() => {
    const handleOffline = () => {
      if (isTracking) {
        setErrorDialog({
          open: true,
          title: "Network Lost",
          message: "Your internet connection was lost. Live tracking updates will resume automatically when the connection is restored.",
        });
        toast.error("Network connection lost");
      }
    };
    const handleOnline = () => {
      if (isTracking) {
        toast.success("Network restored — tracking resumed");
      }
    };
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [isTracking]);

  const startTracking = useCallback(async () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation not supported");
      return;
    }

    // Payment gate for non-admin users: ₹100 = 10000 paise
    if (requiresPayment) {
      const paid = await initiatePayment(10000, "Live Tracking Session - ₹100");
      if (!paid) return;
    }

    setIsTracking(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setCoords({ lat, lon });

        const result = await createTrackingSession(sessionName, lat, lon);
        if ("error" in result) {
          toast.error(result.error);
          setIsTracking(false);
          return;
        }

        setSessionId(result.id);
        toast.success("Live tracking started!");

        // Generate QR for the tracking page
        const trackURL = `${window.location.origin}/track/${result.id}`;
        const qr = await renderQRWithLogoAndLabel({
          data: trackURL,
          label: `🔴 ${sessionName}`,
          size: 400,
          fontSize: 22,
        });
        onQRGenerated(qr, sessionName);

        // Start watching position
        watchRef.current = navigator.geolocation.watchPosition(
          async (p) => {
            const newLat = p.coords.latitude;
            const newLon = p.coords.longitude;
            setCoords({ lat: newLat, lon: newLon });
            await updateTrackingLocation(result.id, newLat, newLon);
          },
          (geoErr) => {
            setErrorDialog({
              open: true,
              title: "Tracking Error",
              message: `Location update failed: ${geoErr.message}. Tracking will retry automatically.`,
            });
          },
          { enableHighAccuracy: true, maximumAge: 3000 }
        );
      },
      (err) => {
        setErrorDialog({
          open: true,
          title: "Location Access Denied",
          message: "Please allow location access in your browser settings to use live tracking.",
        });
        setIsTracking(false);
      },
      { enableHighAccuracy: true }
    );
  }, [sessionName, onQRGenerated]);

  const stopTracking = useCallback(async () => {
    if (watchRef.current !== null) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
    if (sessionId) {
      await stopTrackingSession(sessionId);
    }
    setIsTracking(false);
    setSessionId(null);
    setCoords(null);
    toast.info("Tracking stopped");
  }, [sessionId]);

  useEffect(() => {
    return () => {
      if (watchRef.current !== null) {
        navigator.geolocation.clearWatch(watchRef.current);
      }
    };
  }, []);

  const copyURL = () => {
    if (!trackingURL) return;
    navigator.clipboard.writeText(trackingURL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
    <Card className="p-6 space-y-4 border-border/50 shadow-lg">
      <div className="flex items-center gap-2">
        <div className={`p-2 rounded-lg ${isTracking ? "bg-destructive" : "geo-gradient"}`}>
          <Radio className="w-5 h-5 text-primary-foreground" />
        </div>
        <h2 className="text-lg font-display font-semibold text-foreground">
          Live Tracking
        </h2>
        {isTracking && (
          <span className="ml-auto text-xs font-display text-destructive animate-pulse">
            ● LIVE
          </span>
        )}
      </div>

      {!isTracking ? (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
              Session Name
            </Label>
            <Input
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder="e.g. Delivery Route"
              className="text-sm"
            />
          </div>
          <Button
            onClick={startTracking}
            className="w-full gap-2 bg-destructive text-destructive-foreground font-display font-semibold hover:bg-destructive/90"
            disabled={isPaying}
          >
            <Radio className="w-4 h-4" />
            {isPaying ? "Processing..." : requiresPayment ? "Pay ₹100 & Start Live Tracking" : "Start Live Tracking"}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {coords && (
            <div className="p-3 rounded-lg bg-muted/50 border border-border/50 font-display text-xs space-y-1">
              <p>
                <span className="text-muted-foreground">LAT:</span>{" "}
                <span className="text-foreground">{coords.lat.toFixed(6)}</span>
              </p>
              <p>
                <span className="text-muted-foreground">LON:</span>{" "}
                <span className="text-foreground">{coords.lon.toFixed(6)}</span>
              </p>
            </div>
          )}

          {trackingURL && (
            <div className="flex gap-2">
              <Input
                value={trackingURL}
                readOnly
                className="text-xs font-display flex-1"
              />
              <Button variant="outline" size="sm" onClick={copyURL} className="shrink-0">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          )}

          <Button
            onClick={stopTracking}
            variant="outline"
            className="w-full gap-2 border-destructive text-destructive hover:bg-destructive/10 font-display"
          >
            <StopCircle className="w-4 h-4" />
            Stop Tracking
          </Button>
        </div>
      )}
    </Card>

    <Dialog open={errorDialog.open} onOpenChange={(open) => setErrorDialog((prev) => ({ ...prev, open }))}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display">
            <WifiOff className="w-5 h-5 text-destructive" />
            {errorDialog.title}
          </DialogTitle>
          <DialogDescription>{errorDialog.message}</DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
    </>
  );
}
