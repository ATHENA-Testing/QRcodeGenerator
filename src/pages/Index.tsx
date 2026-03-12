import { useState, useCallback } from "react";
import { QrCode, MapPin, Radio, History, FileSpreadsheet, LogOut, Shield, IndianRupee } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import QRForm from "@/components/QRForm";
import QRPreview from "@/components/QRPreview";
import LiveTracking from "@/components/LiveTracking";
import BatchQR from "@/components/BatchQR";
import StorageSettings from "@/components/StorageSettings";
import { buildGoogleMapsLink, renderQRWithLogoAndLabel } from "@/lib/qr-utils";
import { useSaveQR } from "@/lib/storage-service";
import { useAuth } from "@/hooks/useAuth";
import { useRazorpay } from "@/hooks/useRazorpay";
import { toast } from "sonner";

const Index = () => {
  const [qrImage, setQrImage] = useState<string | null>(null);
  const [currentLabel, setCurrentLabel] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastCoords, setLastCoords] = useState<{ lat: number; lon: number } | null>(null);
  const saveQR = useSaveQR();
  const { user, isAdmin, signOut } = useAuth();
  const { requiresPayment, initiatePayment, isPaying } = useRazorpay();

  const handleGenerate = async (data: {
    lat: number;
    lon: number;
    label: string;
    logoDataURL: string | null;
    fgColor: string;
    bgColor: string;
    dotStyle?: string;
    frameStyle?: string;
  }) => {
    setIsGenerating(true);
    try {
      // Non-admin users must pay first
      if (requiresPayment) {
        const paid = await initiatePayment(2500, "Generate 1 QR Code - ₹25");
        if (!paid) {
          setIsGenerating(false);
          return;
        }
      }

      const link = buildGoogleMapsLink(data.lat, data.lon);
      const imgDataURL = await renderQRWithLogoAndLabel({
        data: link,
        logoDataURL: data.logoDataURL,
        label: data.label,
        size: 400,
        logoScale: 0.22,
        fontSize: 24,
        padding: 24,
        fgColor: data.fgColor,
        bgColor: data.bgColor,
        dotStyle: data.dotStyle as any,
        frameStyle: data.frameStyle as any,
      });
      setQrImage(imgDataURL);
      setCurrentLabel(data.label);
      setLastCoords({ lat: data.lat, lon: data.lon });

      // Auto-save to configured storage
      const result = await saveQR(imgDataURL, data.label, data.lat, data.lon, link);
      if (result.success) {
        toast.success("QR saved to storage!");
      } else {
        toast.error(result.error || "Failed to save QR");
      }
    } catch (err) {
      console.error("QR generation failed:", err);
      toast.error("Failed to generate QR code");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLiveQR = useCallback((dataURL: string, label: string) => {
    setQrImage(dataURL);
    setCurrentLabel(label);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container max-w-5xl mx-auto flex items-center justify-between py-4 px-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg geo-gradient">
              <QrCode className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-display font-bold text-foreground">
                QR Code Generator
              </h1>
              <p className="text-xs text-muted-foreground">
                Location QR codes with live tracking
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Badge variant="secondary" className="gap-1 font-display text-xs">
                <Shield className="w-3 h-3" />
                Admin
              </Badge>
            )}
            <span className="text-xs text-muted-foreground hidden sm:block truncate max-w-[150px]">
              {user?.email}
            </span>
            {isAdmin && (
              <a href="/history" className="p-2 rounded-lg hover:bg-muted transition-colors" title="QR History">
                <History className="w-5 h-5 text-muted-foreground" />
              </a>
            )}
            {isAdmin && (
              <a href="/payments" className="p-2 rounded-lg hover:bg-muted transition-colors" title="Payment History">
                <IndianRupee className="w-5 h-5 text-muted-foreground" />
              </a>
            )}
            <StorageSettings />
            <Button variant="ghost" size="sm" onClick={signOut} title="Sign Out" className="p-2">
              <LogOut className="w-4 h-4 text-muted-foreground" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container max-w-5xl mx-auto px-4 py-8">
        <div className="grid md:grid-cols-[380px_1fr] gap-6">
          <div className="space-y-4">
            <Tabs defaultValue="static" className="w-full">
              <TabsList className="w-full grid grid-cols-3">
                <TabsTrigger value="static" className="gap-1.5 font-display text-xs">
                  <MapPin className="w-3.5 h-3.5" />
                  Static
                </TabsTrigger>
                <TabsTrigger value="batch" className="gap-1.5 font-display text-xs">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Batch
                </TabsTrigger>
                <TabsTrigger value="live" className="gap-1.5 font-display text-xs">
                  <Radio className="w-3.5 h-3.5" />
                  Live
                </TabsTrigger>
              </TabsList>
              <TabsContent value="static" className="mt-4">
                <QRForm onGenerate={handleGenerate} isGenerating={isGenerating || isPaying} showPrice={requiresPayment} />
              </TabsContent>
              <TabsContent value="batch" className="mt-4">
                <BatchQR />
              </TabsContent>
              <TabsContent value="live" className="mt-4">
                <LiveTracking onQRGenerated={handleLiveQR} />
              </TabsContent>
            </Tabs>
          </div>
          <QRPreview imageDataURL={qrImage} label={currentLabel} />
        </div>
      </main>
    </div>
  );
};

export default Index;
