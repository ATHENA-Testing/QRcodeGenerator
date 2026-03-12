import { useState, useCallback } from "react";
import { MapPin, Upload, Navigation, X, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import QRColorPicker, { type QRColors } from "@/components/QRColorPicker";
import QRShapePicker, { type QRShapeOptions, type DotStyle, type FrameStyle } from "@/components/QRShapePicker";

interface QRFormProps {
  onGenerate: (data: {
    lat: number;
    lon: number;
    label: string;
    logoDataURL: string | null;
    fgColor: string;
    bgColor: string;
    dotStyle: DotStyle;
    frameStyle: FrameStyle;
  }) => void;
  isGenerating: boolean;
  showPrice?: boolean;
}

export default function QRForm({ onGenerate, isGenerating, showPrice }: QRFormProps) {
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [label, setLabel] = useState("");
  const [logoDataURL, setLogoDataURL] = useState<string | null>(null);
  const [logoName, setLogoName] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [colors, setColors] = useState<QRColors>({ fgColor: "#000000", bgColor: "#ffffff" });
  const [shape, setShape] = useState<QRShapeOptions>({ dotStyle: "square", frameStyle: "none" });

  const handleLogoUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => setLogoDataURL(ev.target?.result as string);
    reader.readAsDataURL(file);
  }, []);

  const removeLogo = () => {
    setLogoDataURL(null);
    setLogoName(null);
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLon(pos.coords.longitude.toFixed(6));
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate({
      lat: parseFloat(lat),
      lon: parseFloat(lon),
      label,
      logoDataURL,
      fgColor: colors.fgColor,
      bgColor: colors.bgColor,
      dotStyle: shape.dotStyle,
      frameStyle: shape.frameStyle,
    });
  };

  return (
    <Card className="p-6 space-y-5 border-border/50 shadow-lg">
      <div className="flex items-center gap-2 mb-2">
        <div className="p-2 rounded-lg geo-gradient">
          <MapPin className="w-5 h-5 text-primary-foreground" />
        </div>
        <h2 className="text-lg font-display font-semibold text-foreground">
          Coordinates
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="lat" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
              Latitude
            </Label>
            <Input
              id="lat"
              type="number"
              step="any"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              className="font-display text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lon" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
              Longitude
            </Label>
            <Input
              id="lon"
              type="number"
              step="any"
              value={lon}
              onChange={(e) => setLon(e.target.value)}
              className="font-display text-sm"
            />
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full gap-2"
          onClick={useCurrentLocation}
          disabled={locating}
        >
          <Navigation className="w-4 h-4" />
          {locating ? "Detecting..." : "Use Current Location"}
        </Button>

        <div className="space-y-1.5">
          <Label htmlFor="label" className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
            Label / Filename
          </Label>
          <Input
            id="label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Enter label text"
            className="text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
            Logo (optional)
          </Label>
          {logoDataURL ? (
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 border border-border/50">
              <img src={logoDataURL} alt="Logo" className="w-10 h-10 rounded object-contain" />
              <span className="text-sm text-foreground truncate flex-1">{logoName}</span>
              <Button type="button" variant="ghost" size="sm" onClick={removeLogo} className="p-1 h-auto">
                <X className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <label className="flex items-center justify-center gap-2 p-4 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
              <Upload className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Upload PNG/JPG</span>
              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleLogoUpload}
                className="hidden"
              />
            </label>
          )}
        </div>

        <QRColorPicker colors={colors} onChange={setColors} />
        <QRShapePicker shape={shape} onChange={setShape} />

        <Button
          type="submit"
          className="w-full gap-2 geo-gradient text-primary-foreground font-display font-semibold shadow-md hover:opacity-90 transition-opacity"
          disabled={isGenerating}
        >
          <QrCode className="w-5 h-5" />
          {isGenerating ? "Processing..." : showPrice ? "Pay ₹25 & Generate QR" : "Generate QR Code"}
        </Button>
      </form>
    </Card>
  );
}
