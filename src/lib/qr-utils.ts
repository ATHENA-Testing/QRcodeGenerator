import QRCode from "qrcode";
import type { DotStyle, FrameStyle } from "@/components/QRShapePicker";

export function buildGoogleMapsLink(lat: number, lon: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Draw a single QR module with the chosen dot style */
function drawModule(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cellSize: number,
  style: DotStyle
) {
  const gap = cellSize * 0.08;
  const s = cellSize - gap * 2;

  switch (style) {
    case "circle":
      ctx.beginPath();
      ctx.arc(x + cellSize / 2, y + cellSize / 2, s / 2, 0, Math.PI * 2);
      ctx.fill();
      break;
    case "rounded":
      ctx.beginPath();
      ctx.roundRect(x + gap, y + gap, s, s, s * 0.3);
      ctx.fill();
      break;
    case "diamond": {
      const cx = x + cellSize / 2;
      const cy = y + cellSize / 2;
      const half = s / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - half);
      ctx.lineTo(cx + half, cy);
      ctx.lineTo(cx, cy + half);
      ctx.lineTo(cx - half, cy);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case "square":
    default:
      ctx.fillRect(x + gap, y + gap, s, s);
      break;
  }
}

/** Render QR matrix on canvas with custom dot style */
function renderQRMatrix(
  ctx: CanvasRenderingContext2D,
  modules: boolean[][],
  offsetX: number,
  offsetY: number,
  size: number,
  fgColor: string,
  bgColor: string,
  dotStyle: DotStyle
) {
  const count = modules.length;
  const cellSize = size / count;

  // Background
  ctx.fillStyle = bgColor;
  ctx.fillRect(offsetX, offsetY, size, size);

  // Modules
  ctx.fillStyle = fgColor;
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (modules[row][col]) {
        drawModule(ctx, offsetX + col * cellSize, offsetY + row * cellSize, cellSize, dotStyle);
      }
    }
  }
}

/** Draw frame around the QR area */
function drawFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  frameStyle: FrameStyle,
  fgColor: string,
  bgColor: string,
  label?: string,
  fontSize: number = 24
) {
  if (frameStyle === "none") return;

  const strokeWidth = 4;
  ctx.strokeStyle = fgColor;
  ctx.lineWidth = strokeWidth;

  switch (frameStyle) {
    case "simple":
      ctx.strokeRect(x - 8, y - 8, w + 16, h + 16);
      break;
    case "rounded":
      ctx.beginPath();
      ctx.roundRect(x - 8, y - 8, w + 16, h + 16, 16);
      ctx.stroke();
      break;
    case "badge": {
      const badgePad = 12;
      const badgeH = label ? fontSize + badgePad * 2 : 0;
      const totalH = h + 16 + badgeH;
      ctx.beginPath();
      ctx.roundRect(x - 8, y - 8, w + 16, totalH, 16);
      ctx.stroke();

      if (label) {
        // Badge bar at bottom
        ctx.fillStyle = fgColor;
        const barY = y + h + 8;
        ctx.beginPath();
        ctx.roundRect(x - 8, barY, w + 16, badgeH, [0, 0, 16, 16]);
        ctx.fill();

        ctx.fillStyle = bgColor;
        ctx.font = `700 ${fontSize * 0.7}px Inter, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, x + w / 2, barY + badgeH / 2, w);
      }
      break;
    }
  }
}

export async function renderQRWithLogoAndLabel(options: {
  data: string;
  logoDataURL?: string | null;
  label?: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  logoScale?: number;
  fontSize?: number;
  labelColor?: string;
  padding?: number;
  dotStyle?: DotStyle;
  frameStyle?: FrameStyle;
}): Promise<string> {
  const {
    data,
    logoDataURL,
    label,
    size = 400,
    fgColor = "#000000",
    bgColor = "#ffffff",
    logoScale = 0.22,
    fontSize = 24,
    labelColor = "#000000",
    padding = 24,
    dotStyle = "square",
    frameStyle = "none",
  } = options;

  // Generate QR matrix
  const qrData = QRCode.create(data, { errorCorrectionLevel: "H" });
  const moduleCount = qrData.modules.size;
  const modules: boolean[][] = [];
  for (let r = 0; r < moduleCount; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < moduleCount; c++) {
      row.push(qrData.modules.get(r, c) === 1);
    }
    modules.push(row);
  }

  // Measure label (skip if badge frame handles it)
  const tempCanvas = document.createElement("canvas");
  const tempCtx = tempCanvas.getContext("2d")!;
  tempCtx.font = `600 ${fontSize}px Inter, sans-serif`;

  const showLabelBelow = label && frameStyle !== "badge";
  const lines = showLabelBelow ? wrapText(tempCtx, label, size - padding * 2) : [];
  const lineHeight = fontSize * 1.3;
  const labelHeight = lines.length > 0 ? lines.length * lineHeight + padding : 0;

  const frameExtra = frameStyle !== "none" ? 16 : 0;
  const badgeExtra = frameStyle === "badge" && label ? fontSize + 24 : 0;
  const canvasW = size + padding * 2 + frameExtra;
  const canvasH = size + padding * 2 + labelHeight + frameExtra + badgeExtra;

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d")!;

  // Background
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvasW, canvasH);

  const qrX = padding + frameExtra / 2;
  const qrY = padding + frameExtra / 2;

  // Draw QR with custom dots
  renderQRMatrix(ctx, modules, qrX, qrY, size, fgColor, bgColor, dotStyle);

  // Frame
  drawFrame(ctx, qrX, qrY, size, size, frameStyle, fgColor, bgColor, label, fontSize);

  // Logo overlay
  if (logoDataURL) {
    try {
      const logoImg = await loadImage(logoDataURL);
      const logoSize = size * logoScale;
      const logoBorder = 8;
      const bgSize = logoSize + logoBorder * 2;
      const cx = qrX + (size - bgSize) / 2;
      const cy = qrY + (size - bgSize) / 2;

      ctx.fillStyle = bgColor;
      ctx.beginPath();
      ctx.roundRect(cx, cy, bgSize, bgSize, 12);
      ctx.fill();

      const aspect = logoImg.height / logoImg.width;
      const lw = logoSize;
      const lh = logoSize * aspect;
      ctx.drawImage(
        logoImg,
        cx + logoBorder,
        cy + logoBorder + (logoSize - lh) / 2,
        lw,
        lh
      );
    } catch {
      // Skip logo on error
    }
  }

  // Label below (non-badge)
  if (lines.length > 0) {
    ctx.font = `600 ${fontSize}px Inter, sans-serif`;
    ctx.fillStyle = labelColor;
    ctx.textAlign = "center";
    const startY = qrY + size + frameExtra / 2 + fontSize;
    lines.forEach((line, i) => {
      ctx.fillText(line, canvasW / 2, startY + i * lineHeight);
    });
  }

  return canvas.toDataURL("image/png");
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const allLines: string[] = [];
  for (const block of text.split("\n")) {
    const words = block.split(" ");
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth || !current) {
        current = test;
      } else {
        allLines.push(current);
        current = word;
      }
    }
    if (current) allLines.push(current);
  }
  return allLines;
}

export function sanitizeFilename(name: string, fallback = "qr_code"): string {
  if (!name) return fallback;
  return name.replace(/[\\/:*?"<>|]/g, "_").trim() || fallback;
}

export function getTimestamp(): string {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}_${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}${String(d.getSeconds()).padStart(2, "0")}`;
}

export function randomSuffix(len = 6): string {
  return Math.random().toString(36).substring(2, 2 + len);
}

export function buildFilename(label: string): string {
  return `${sanitizeFilename(label)}_${getTimestamp()}_${randomSuffix()}.png`;
}

export function downloadDataURL(dataURL: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataURL;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
