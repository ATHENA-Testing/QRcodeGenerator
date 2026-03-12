import { useState, useRef } from "react";
import { FileSpreadsheet, Upload, Play, Download, X, CheckCircle2, AlertCircle, Loader2, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { buildGoogleMapsLink, renderQRWithLogoAndLabel, buildFilename, downloadDataURL } from "@/lib/qr-utils";
import { useSaveQR } from "@/lib/storage-service";
import { useRazorpay } from "@/hooks/useRazorpay";
import * as XLSX from "xlsx";
import JSZip from "jszip";
import { saveAs } from "file-saver";

interface CSVRow {
  lat: number;
  lon: number;
  label: string;
}

interface BatchResult {
  label: string;
  status: "pending" | "generating" | "done" | "error";
  error?: string;
  dataURL?: string;
}

function parseCSV(text: string): { rows: CSVRow[]; errors: string[] } {
  const lines = text.trim().split(/\r?\n/);
  const rows: CSVRow[] = [];
  const errors: string[] = [];

  // Detect header row
  const first = lines[0]?.toLowerCase() ?? "";
  const startIdx = (first.includes("lat") || first.includes("label")) ? 1 : 0;

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Support comma and semicolon delimiters
    const parts = line.includes(";") ? line.split(";") : line.split(",");

    if (parts.length < 2) {
      errors.push(`Row ${i + 1}: Not enough columns`);
      continue;
    }

    const lat = parseFloat(parts[0].trim());
    const lon = parseFloat(parts[1].trim());
    const label = parts[2]?.trim() || `Location_${i}`;

    if (isNaN(lat) || isNaN(lon)) {
      errors.push(`Row ${i + 1}: Invalid coordinates`);
      continue;
    }
    if (lat < -90 || lat > 90) {
      errors.push(`Row ${i + 1}: Latitude out of range (-90 to 90)`);
      continue;
    }
    if (lon < -180 || lon > 180) {
      errors.push(`Row ${i + 1}: Longitude out of range (-180 to 180)`);
      continue;
    }

    rows.push({ lat, lon, label: label.substring(0, 100) });
  }

  return { rows, errors };
}

export default function BatchQR() {
  const [csvRows, setCsvRows] = useState<CSVRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [results, setResults] = useState<BatchResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const saveQR = useSaveQR();
  const { requiresPayment, initiatePayment, isPaying } = useRazorpay();

  const handleParsed = (rows: CSVRow[], errors: string[]) => {
    setCsvRows(rows);
    setParseErrors(errors);
    setResults([]);
    setProgress(0);
    if (rows.length > 0) {
      toast.success(`Parsed ${rows.length} locations`);
    } else {
      toast.error("No valid rows found");
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();

    if (ext === "csv") {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const { rows, errors } = parseCSV(ev.target?.result as string);
        handleParsed(rows, errors);
      };
      reader.readAsText(file);
    } else if (ext === "xlsx" || ext === "xls") {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const wb = XLSX.read(ev.target?.result, { type: "array" });
          const sheet = wb.Sheets[wb.SheetNames[0]];
          const csvText = XLSX.utils.sheet_to_csv(sheet);
          const { rows, errors } = parseCSV(csvText);
          handleParsed(rows, errors);
        } catch {
          toast.error("Failed to parse Excel file");
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      toast.error("Please upload a .csv, .xlsx, or .xls file");
    }
  };

  const batchAmount = csvRows.length * 1000; // ₹10 per entry = 1000 paise

  const handleGenerate = async () => {
    if (csvRows.length === 0) return;

    // Payment gate for non-admin users
    if (requiresPayment) {
      const paid = await initiatePayment(batchAmount, `Batch QR: ${csvRows.length} codes @ ₹10 each`);
      if (!paid) return;
    }

    setIsProcessing(true);
    const batchResults: BatchResult[] = csvRows.map((r) => ({
      label: r.label,
      status: "pending",
    }));
    setResults([...batchResults]);

    for (let i = 0; i < csvRows.length; i++) {
      batchResults[i].status = "generating";
      setResults([...batchResults]);

      try {
        const row = csvRows[i];
        const link = buildGoogleMapsLink(row.lat, row.lon);
        const dataURL = await renderQRWithLogoAndLabel({
          data: link,
          label: row.label,
          size: 400,
          fontSize: 22,
          padding: 24,
        });

        // Save to storage
        await saveQR(dataURL, row.label, row.lat, row.lon, link);

        batchResults[i] = { ...batchResults[i], status: "done", dataURL };
      } catch (err) {
        batchResults[i] = {
          ...batchResults[i],
          status: "error",
          error: err instanceof Error ? err.message : "Generation failed",
        };
      }

      setProgress(((i + 1) / csvRows.length) * 100);
      setResults([...batchResults]);
    }

    const doneCount = batchResults.filter((r) => r.status === "done").length;
    const errCount = batchResults.filter((r) => r.status === "error").length;
    toast.success(`Batch complete: ${doneCount} generated, ${errCount} failed`);
    setIsProcessing(false);
  };

  const downloadAll = () => {
    const doneResults = results.filter((r) => r.status === "done" && r.dataURL);
    doneResults.forEach((r) => {
      downloadDataURL(r.dataURL!, buildFilename(r.label));
    });
  };

  const downloadAllAsZip = async () => {
    const doneResults = results.filter((r) => r.status === "done" && r.dataURL);
    if (doneResults.length === 0) return;

    const zip = new JSZip();
    doneResults.forEach((r) => {
      const base64 = r.dataURL!.split(",")[1];
      zip.file(buildFilename(r.label), base64, { base64: true });
    });

    const blob = await zip.generateAsync({ type: "blob" });
    saveAs(blob, `QR_Batch_${new Date().toISOString().slice(0, 10)}.zip`);
    toast.success(`Downloaded ${doneResults.length} QR codes as ZIP`);
  };

  const downloadSingle = (r: BatchResult) => {
    if (r.dataURL) {
      downloadDataURL(r.dataURL, buildFilename(r.label));
    }
  };

  const reset = () => {
    setCsvRows([]);
    setParseErrors([]);
    setResults([]);
    setProgress(0);
    if (fileRef.current) fileRef.current.value = "";
  };

  const doneCount = results.filter((r) => r.status === "done").length;

  return (
    <Card className="p-6 space-y-4 border-border/50 shadow-lg">
      <div className="flex items-center gap-2">
        <div className="p-2 rounded-lg geo-gradient">
          <FileSpreadsheet className="w-5 h-5 text-primary-foreground" />
        </div>
        <h2 className="text-lg font-display font-semibold text-foreground">
          Batch Generate
        </h2>
        {csvRows.length > 0 && (
          <span className="ml-auto text-xs font-display text-muted-foreground">
            {csvRows.length} locations
          </span>
        )}
      </div>

      {/* CSV Upload */}
      {csvRows.length === 0 ? (
        <div className="space-y-3">
          <label className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
            <Upload className="w-6 h-6 text-muted-foreground" />
            <span className="text-sm text-muted-foreground font-display">
              Upload CSV or Excel file
            </span>
            <span className="text-xs text-muted-foreground">
              Format: latitude, longitude, label (.csv, .xlsx, .xls)
            </span>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          <div className="p-3 rounded-lg bg-muted/50 border border-border/50">
            <p className="text-xs font-display text-muted-foreground font-semibold mb-1">
              CSV Example:
            </p>
            <pre className="text-xs text-muted-foreground font-display leading-relaxed">
{`latitude,longitude,label
17.4302,78.2690,Office
28.6139,77.2090,Delhi HQ
19.0760,72.8777,Mumbai Branch`}
            </pre>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Parse errors */}
          {parseErrors.length > 0 && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-xs space-y-0.5">
              {parseErrors.slice(0, 3).map((err, i) => (
                <p key={i} className="text-destructive font-display">⚠ {err}</p>
              ))}
              {parseErrors.length > 3 && (
                <p className="text-destructive font-display">
                  +{parseErrors.length - 3} more warnings
                </p>
              )}
            </div>
          )}

          {/* Preview table */}
          <div className="max-h-40 overflow-y-auto rounded-lg border border-border/50">
            <table className="w-full text-xs font-display">
              <thead className="bg-muted/50 sticky top-0">
                <tr>
                  <th className="text-left p-2 text-muted-foreground">#</th>
                  <th className="text-left p-2 text-muted-foreground">Label</th>
                  <th className="text-right p-2 text-muted-foreground">Lat</th>
                  <th className="text-right p-2 text-muted-foreground">Lon</th>
                  <th className="text-center p-2 text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {csvRows.map((row, i) => {
                  const r = results[i];
                  return (
                    <tr key={i} className="border-t border-border/30">
                      <td className="p-2 text-muted-foreground">{i + 1}</td>
                      <td className="p-2 text-foreground truncate max-w-[120px]">{row.label}</td>
                      <td className="p-2 text-right text-muted-foreground">{row.lat.toFixed(4)}</td>
                      <td className="p-2 text-right text-muted-foreground">{row.lon.toFixed(4)}</td>
                      <td className="p-2 text-center">
                        {r?.status === "done" && (
                          <button onClick={() => downloadSingle(r)} title="Download">
                            <CheckCircle2 className="w-4 h-4 text-accent inline" />
                          </button>
                        )}
                        {r?.status === "error" && (
                          <span title={r.error}>
                            <AlertCircle className="w-4 h-4 text-destructive inline" />
                          </span>
                        )}
                        {r?.status === "generating" && (
                          <Loader2 className="w-4 h-4 text-primary inline animate-spin" />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Progress */}
          {isProcessing && (
            <div className="space-y-1">
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-muted-foreground font-display text-center">
                {Math.round(progress)}% complete
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2">
            {!isProcessing && results.length === 0 && (
              <Button
                onClick={handleGenerate}
                className="flex-1 gap-2 geo-gradient text-primary-foreground font-display font-semibold hover:opacity-90 transition-opacity"
                disabled={isPaying}
              >
                <Play className="w-4 h-4" />
                {isPaying ? "Processing..." : requiresPayment ? `Pay ₹${csvRows.length * 10} & Generate ${csvRows.length} QR` : `Generate ${csvRows.length} QR Codes`}
              </Button>
            )}

            {doneCount > 0 && !isProcessing && (
              <>
                <Button
                  onClick={downloadAllAsZip}
                  className="flex-1 gap-2 geo-gradient text-primary-foreground font-display font-semibold hover:opacity-90 transition-opacity"
                >
                  <Archive className="w-4 h-4" />
                  ZIP ({doneCount})
                </Button>
                <Button
                  onClick={downloadAll}
                  variant="outline"
                  className="flex-1 gap-2 font-display"
                >
                  <Download className="w-4 h-4" />
                  Individual ({doneCount})
                </Button>
              </>
            )}

            <Button
              onClick={reset}
              variant="ghost"
              size="icon"
              className="shrink-0"
              disabled={isProcessing}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
