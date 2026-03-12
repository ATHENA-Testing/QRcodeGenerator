import { Settings, Cloud, HardDrive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useSettings, type StorageMode } from "@/lib/settings-store";

export default function StorageSettings() {
  const { storage, setStorageMode, setGdriveClientId, setGdriveFolderId } = useSettings();

  const modes: { value: StorageMode; label: string; icon: typeof Cloud; desc: string }[] = [
    {
      value: "cloud",
      label: "Lovable Cloud",
      icon: Cloud,
      desc: "QR codes saved to built-in cloud storage. No setup required.",
    },
    {
      value: "gdrive",
      label: "Google Drive",
      icon: HardDrive,
      desc: "Save QR codes to your personal Google Drive folder.",
    },
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Settings className="w-4 h-4" />
          Storage
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Storage Configuration</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          {modes.map((m) => {
            const Icon = m.icon;
            const active = storage.mode === m.value;
            return (
              <Card
                key={m.value}
                className={`p-4 cursor-pointer transition-all border-2 ${
                  active
                    ? "border-primary bg-primary/5"
                    : "border-border/50 hover:border-border"
                }`}
                onClick={() => setStorageMode(m.value)}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${active ? "geo-gradient" : "bg-muted"}`}>
                    <Icon className={`w-4 h-4 ${active ? "text-primary-foreground" : "text-muted-foreground"}`} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm text-foreground">{m.label}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{m.desc}</p>
                  </div>
                  <div className={`w-4 h-4 rounded-full border-2 mt-0.5 ${
                    active ? "border-primary bg-primary" : "border-border"
                  }`}>
                    {active && (
                      <div className="w-1.5 h-1.5 rounded-full bg-primary-foreground m-auto mt-[3px]" />
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {storage.mode === "gdrive" && (
          <div className="space-y-3 mt-4 p-4 rounded-lg bg-muted/50 border border-border/50">
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
              Google Drive Configuration
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="gdrive-client-id" className="text-xs text-muted-foreground">
                OAuth Client ID
              </Label>
              <Input
                id="gdrive-client-id"
                value={storage.gdriveClientId}
                onChange={(e) => setGdriveClientId(e.target.value)}
                placeholder="your-client-id.apps.googleusercontent.com"
                className="text-xs font-display"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="gdrive-folder" className="text-xs text-muted-foreground">
                Folder ID (optional — defaults to root)
              </Label>
              <Input
                id="gdrive-folder"
                value={storage.gdriveFolderId}
                onChange={(e) => setGdriveFolderId(e.target.value)}
                placeholder="1abc2def3ghi..."
                className="text-xs font-display"
              />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              To get a Client ID, create an OAuth 2.0 credential in the{" "}
              <a
                href="https://console.cloud.google.com/apis/credentials"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                Google Cloud Console
              </a>
              . Enable the Google Drive API and add your app's URL as an authorized JavaScript origin.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
