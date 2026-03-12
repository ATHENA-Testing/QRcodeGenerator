import { useState } from "react";
import { Palette } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

export interface QRColors {
  fgColor: string;
  bgColor: string;
}

const PRESETS: { name: string; fg: string; bg: string }[] = [
  { name: "Classic", fg: "#000000", bg: "#ffffff" },
  { name: "Ocean", fg: "#0369a1", bg: "#e0f2fe" },
  { name: "Forest", fg: "#166534", bg: "#f0fdf4" },
  { name: "Berry", fg: "#7e22ce", bg: "#faf5ff" },
  { name: "Lava", fg: "#dc2626", bg: "#fef2f2" },
  { name: "Night", fg: "#e2e8f0", bg: "#1e293b" },
];

interface ColorPickerProps {
  colors: QRColors;
  onChange: (colors: QRColors) => void;
}

export default function QRColorPicker({ colors, onChange }: ColorPickerProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Palette className="w-4 h-4 text-muted-foreground" />
        <span className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
          QR Colors
        </span>
      </div>

      {/* Presets */}
      <div className="flex gap-2 flex-wrap">
        {PRESETS.map((p) => (
          <button
            key={p.name}
            type="button"
            onClick={() => onChange({ fgColor: p.fg, bgColor: p.bg })}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-display transition-colors ${
              colors.fgColor === p.fg && colors.bgColor === p.bg
                ? "border-primary bg-primary/10 text-foreground"
                : "border-border/50 text-muted-foreground hover:border-primary/50"
            }`}
          >
            <span
              className="w-3 h-3 rounded-sm border border-border/50"
              style={{ background: p.fg }}
            />
            <span
              className="w-3 h-3 rounded-sm border border-border/50"
              style={{ background: p.bg }}
            />
            {p.name}
          </button>
        ))}
      </div>

      {/* Custom pickers */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
            Foreground
          </Label>
          <div className="flex gap-2 items-center">
            <input
              type="color"
              value={colors.fgColor}
              onChange={(e) => onChange({ ...colors, fgColor: e.target.value })}
              className="w-8 h-8 rounded cursor-pointer border border-border/50"
            />
            <Input
              value={colors.fgColor}
              onChange={(e) => onChange({ ...colors, fgColor: e.target.value })}
              className="text-xs font-display flex-1"
              maxLength={7}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
            Background
          </Label>
          <div className="flex gap-2 items-center">
            <input
              type="color"
              value={colors.bgColor}
              onChange={(e) => onChange({ ...colors, bgColor: e.target.value })}
              className="w-8 h-8 rounded cursor-pointer border border-border/50"
            />
            <Input
              value={colors.bgColor}
              onChange={(e) => onChange({ ...colors, bgColor: e.target.value })}
              className="text-xs font-display flex-1"
              maxLength={7}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
