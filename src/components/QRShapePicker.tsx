import { Shapes } from "lucide-react";

export type DotStyle = "square" | "rounded" | "circle" | "diamond";
export type FrameStyle = "none" | "simple" | "rounded" | "badge";

export interface QRShapeOptions {
  dotStyle: DotStyle;
  frameStyle: FrameStyle;
}

const DOT_STYLES: { value: DotStyle; label: string; preview: (ctx: CanvasRenderingContext2D) => void }[] = [
  {
    value: "square",
    label: "Square",
    preview: (ctx) => { ctx.fillRect(2, 2, 12, 12); },
  },
  {
    value: "rounded",
    label: "Rounded",
    preview: (ctx) => {
      ctx.beginPath();
      ctx.roundRect(2, 2, 12, 12, 3);
      ctx.fill();
    },
  },
  {
    value: "circle",
    label: "Circle",
    preview: (ctx) => {
      ctx.beginPath();
      ctx.arc(8, 8, 6, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    value: "diamond",
    label: "Diamond",
    preview: (ctx) => {
      ctx.beginPath();
      ctx.moveTo(8, 1);
      ctx.lineTo(15, 8);
      ctx.lineTo(8, 15);
      ctx.lineTo(1, 8);
      ctx.closePath();
      ctx.fill();
    },
  },
];

const FRAME_STYLES: { value: FrameStyle; label: string }[] = [
  { value: "none", label: "None" },
  { value: "simple", label: "Border" },
  { value: "rounded", label: "Rounded" },
  { value: "badge", label: "Badge" },
];

interface Props {
  shape: QRShapeOptions;
  onChange: (shape: QRShapeOptions) => void;
}

function DotPreview({ style, active }: { style: typeof DOT_STYLES[0]; active: boolean }) {
  return (
    <canvas
      width={16}
      height={16}
      className="w-4 h-4"
      ref={(canvas) => {
        if (!canvas) return;
        const ctx = canvas.getContext("2d")!;
        ctx.clearRect(0, 0, 16, 16);
        ctx.fillStyle = active ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))";
        style.preview(ctx);
      }}
    />
  );
}

export default function QRShapePicker({ shape, onChange }: Props) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Shapes className="w-4 h-4 text-muted-foreground" />
        <span className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
          QR Shape
        </span>
      </div>

      {/* Dot styles */}
      <div>
        <span className="text-muted-foreground text-[10px] font-medium uppercase tracking-wider mb-1.5 block">
          Module Style
        </span>
        <div className="flex gap-2 flex-wrap">
          {DOT_STYLES.map((s) => {
            const active = shape.dotStyle === s.value;
            return (
              <button
                key={s.value}
                type="button"
                onClick={() => onChange({ ...shape, dotStyle: s.value })}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-display transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border/50 text-muted-foreground hover:border-primary/50"
                }`}
              >
                <DotPreview style={s} active={active} />
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Frame styles */}
      <div>
        <span className="text-muted-foreground text-[10px] font-medium uppercase tracking-wider mb-1.5 block">
          Frame
        </span>
        <div className="flex gap-2 flex-wrap">
          {FRAME_STYLES.map((f) => {
            const active = shape.frameStyle === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => onChange({ ...shape, frameStyle: f.value })}
                className={`px-2.5 py-1.5 rounded-md border text-xs font-display transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border/50 text-muted-foreground hover:border-primary/50"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
