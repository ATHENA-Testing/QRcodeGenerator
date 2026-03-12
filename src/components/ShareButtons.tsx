import { Share2, MessageCircle, Facebook, Instagram, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface ShareButtonsProps {
  imageDataURL: string;
  label: string;
}

async function dataURLtoBlob(dataURL: string): Promise<Blob> {
  const res = await fetch(dataURL);
  return res.blob();
}

export default function ShareButtons({ imageDataURL, label }: ShareButtonsProps) {
  const copyImageToClipboard = async () => {
    try {
      const blob = await dataURLtoBlob(imageDataURL);
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      toast.success("QR code copied to clipboard! Paste it in any app to share.");
    } catch {
      toast.error("Failed to copy image. Try downloading instead.");
    }
  };

  const shareNative = async () => {
    try {
      const blob = await dataURLtoBlob(imageDataURL);
      const file = new File([blob], `${label}-qr.png`, { type: "image/png" });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `QR Code - ${label}`,
          text: `Check out this QR Code for ${label}`,
          files: [file],
        });
        return;
      }
      // Fallback to clipboard
      await copyImageToClipboard();
    } catch {
      toast.error("Sharing cancelled or failed");
    }
  };

  const shareToWhatsApp = async () => {
    try {
      const blob = await dataURLtoBlob(imageDataURL);
      const file = new File([blob], `${label}-qr.png`, { type: "image/png" });

      // Try native share targeting WhatsApp via Web Share API (works on mobile)
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `QR Code - ${label}`,
          text: `Check out this QR Code for ${label}`,
          files: [file],
        });
        return;
      }

      // Fallback: use WhatsApp deep link (text only) + copy image
      await copyImageToClipboard();
      const text = encodeURIComponent(`Check out this QR Code: ${label}`);
      window.open(`https://api.whatsapp.com/send?text=${text}`, "_blank");
      toast.info("QR image copied! Paste it in the WhatsApp chat.");
    } catch {
      toast.error("Sharing cancelled or failed");
    }
  };

  const shareToFacebook = async () => {
    try {
      const blob = await dataURLtoBlob(imageDataURL);
      const file = new File([blob], `${label}-qr.png`, { type: "image/png" });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `QR Code - ${label}`,
          text: `Check out this QR Code for ${label}`,
          files: [file],
        });
        return;
      }

      await copyImageToClipboard();
      window.open("https://m.facebook.com/", "_blank");
      toast.info("QR image copied! Paste it in your Facebook post.");
    } catch {
      toast.error("Sharing cancelled or failed");
    }
  };

  const shareToInstagram = async () => {
    try {
      const blob = await dataURLtoBlob(imageDataURL);
      const file = new File([blob], `${label}-qr.png`, { type: "image/png" });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: `QR Code - ${label}`,
          text: `Check out this QR Code for ${label}`,
          files: [file],
        });
        return;
      }

      await copyImageToClipboard();
      toast.info("QR image copied! Open Instagram and paste it in your story or post.");
    } catch {
      toast.error("Sharing cancelled or failed");
    }
  };

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="outline"
        size="sm"
        onClick={shareNative}
        className="gap-1.5"
        title="Share"
      >
        <Share2 className="w-4 h-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={shareToWhatsApp}
        className="gap-1.5 text-green-600 hover:text-green-700"
        title="WhatsApp"
      >
        <MessageCircle className="w-4 h-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={shareToFacebook}
        className="gap-1.5 text-blue-600 hover:text-blue-700"
        title="Facebook"
      >
        <Facebook className="w-4 h-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={shareToInstagram}
        className="gap-1.5 text-pink-600 hover:text-pink-700"
        title="Instagram"
      >
        <Instagram className="w-4 h-4" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={copyImageToClipboard}
        className="gap-1.5"
        title="Copy QR to clipboard"
      >
        <Copy className="w-4 h-4" />
      </Button>
    </div>
  );
}
