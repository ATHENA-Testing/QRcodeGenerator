import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { downloadDataURL, buildFilename } from "@/lib/qr-utils";
import ShareButtons from "@/components/ShareButtons";

interface QRPreviewProps {
  imageDataURL: string | null;
  label: string;
}

export default function QRPreview({ imageDataURL, label }: QRPreviewProps) {
  const handleDownload = () => {
    if (!imageDataURL) return;
    const filename = buildFilename(label);
    downloadDataURL(imageDataURL, filename);
  };

  const handlePrint = () => {
    if (!imageDataURL) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <html><head><title>Print QR - ${label}</title></head>
      <body style="display:flex;justify-content:center;align-items:center;min-height:100vh;margin:0;">
        <img src="${imageDataURL}" style="max-width:90%;max-height:90vh;" onload="window.print();window.close();" />
      </body></html>
    `);
    printWindow.document.close();
  };

  return (
    <Card className="p-6 border-border/50 shadow-lg flex flex-col items-center">
      <div className="flex items-center justify-between w-full mb-4">
        <h2 className="text-lg font-display font-semibold text-foreground">
          Preview
        </h2>
        {imageDataURL && (
          <div className="flex items-center gap-2">
            <ShareButtons imageDataURL={imageDataURL} label={label} />
            <Button
              onClick={handlePrint}
              size="sm"
              variant="outline"
              className="gap-2 font-display font-medium"
              title="Print QR Code"
            >
              <Printer className="w-4 h-4" />
            </Button>
            <Button
              onClick={handleDownload}
              size="sm"
              className="gap-2 geo-gradient text-primary-foreground font-display font-medium hover:opacity-90 transition-opacity"
            >
              <Download className="w-4 h-4" />
              Download
            </Button>
          </div>
        )}
      </div>

      {imageDataURL ? (
        <div className="rounded-xl overflow-hidden border border-border/50 bg-card shadow-inner">
          <img
            src={imageDataURL}
            alt="Generated QR Code"
            className="max-w-full"
            style={{ maxHeight: 420 }}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-border flex items-center justify-center mb-4">
            <span className="text-4xl opacity-30">⬜</span>
          </div>
          <p className="text-sm font-medium">
            Fill in coordinates and click <span className="text-primary font-semibold">Generate</span>
          </p>
        </div>
      )}
    </Card>
  );
}
