import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Upload, AlertCircle, CheckCircle, Loader2 } from "lucide-react";

interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
}

export default function ImportData({ onImportSuccess }: { onImportSuccess?: () => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const importMutation = trpc.cases.importBulk.useMutation({
    onSuccess: (result) => {
      setImportResult(result);
      toast.success(`Imported ${result.success} cases successfully`);
      if (result.failed > 0) {
        toast.warning(`${result.failed} cases failed to import`);
      }
      setIsImporting(false);
      onImportSuccess?.();
    },
    onError: (error) => {
      toast.error(error.message || "Import failed");
      setIsImporting(false);
    },
  });

  const parseCSV = (text: string): any[] => {
    const lines = text.split("\n").filter((line) => line.trim());
    if (lines.length === 0) return [];

    // Parse headers - handle quoted values and normalize to lowercase
    const headerLine = lines[0];
    const headers = headerLine.split(",").map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
    const data: any[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      // Simple CSV parser that handles quoted values
      const values: string[] = [];
      let current = "";
      let inQuotes = false;

      for (let j = 0; j < line.length; j++) {
        const char = line[j];
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          values.push(current.trim().replace(/^"|"$/g, ''));
          current = "";
        } else {
          current += char;
        }
      }
      values.push(current.trim().replace(/^"|"$/g, ''));

      const row: any = {};
      headers.forEach((header, index) => {
        row[header] = values[index] || "";
      });

      data.push(row);
    }

    return data;
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = ["text/csv", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"];
    if (!validTypes.includes(file.type) && !file.name.endsWith(".csv")) {
      toast.error("Please upload a CSV or Excel file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be less than 5MB");
      return;
    }

    setIsImporting(true);
    setImportResult(null);

    try {
      const text = await file.text();
      const csvData = parseCSV(text);

      if (csvData.length === 0) {
        toast.error("CSV file is empty");
        setIsImporting(false);
        return;
      }

      // Send to backend for processing
      await importMutation.mutateAsync(csvData);
    } catch (error) {
      toast.error("Failed to read file");
      setIsImporting(false);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Card className="p-6">
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Import Case Data</h3>
          <p className="text-sm text-muted-foreground">
            Upload a CSV or Excel file to bulk import case data. Required columns: regencyId, provinceId, latitude, longitude, casesCount, deathsCount, severity, reportDate. Optional columns: patientName, dateOfBirth, gender, identityNumber, address, travelHistory, description
          </p>
        </div>

        {/* File Upload Area */}
        <div
          className="border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 text-center cursor-pointer hover:border-muted-foreground/50 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileSelect}
            disabled={isImporting}
            className="hidden"
          />

          <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">
            {isImporting ? "Processing..." : "Click to upload or drag and drop"}
          </p>
          <p className="text-xs text-muted-foreground mt-1">CSV or Excel file (max 5MB)</p>
        </div>

        {/* Import Result */}
        {importResult && (
          <div className="space-y-2">
            <div className="flex items-start gap-3 p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-green-900 dark:text-green-100">
                  Import completed: {importResult.success} successful
                </p>
                {importResult.failed > 0 && (
                  <p className="text-sm text-green-800 dark:text-green-200 mt-1">
                    {importResult.failed} cases failed
                  </p>
                )}
              </div>
            </div>

            {importResult.errors.length > 0 && (
              <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950 rounded-lg border border-red-200 dark:border-red-800">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="font-medium text-red-900 dark:text-red-100">Errors:</p>
                  <ul className="text-sm text-red-800 dark:text-red-200 mt-2 space-y-1">
                    {importResult.errors.slice(0, 5).map((error, idx) => (
                      <li key={idx}>• {error}</li>
                    ))}
                    {importResult.errors.length > 5 && (
                      <li>• ... and {importResult.errors.length - 5} more errors</li>
                    )}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="gap-2"
          >
            {isImporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Select File
              </>
            )}
          </Button>

          {importResult && (
            <Button
              variant="outline"
              onClick={() => setImportResult(null)}
            >
              Clear Results
            </Button>
          )}
        </div>

        {/* CSV Format Example */}
        <div className="pt-4 border-t border-muted">
          <p className="text-sm font-medium text-foreground mb-2">CSV Format Example:</p>
          <div className="bg-muted p-3 rounded text-xs font-mono overflow-x-auto">
            <pre>{`regencyId,provinceId,latitude,longitude,casesCount,deathsCount,severity,reportDate,patientName,dateOfBirth,gender,identityNumber,address,travelHistory
9,9,-6.595259,110.670477,1,0,medium,2026-05-03,John Doe,1990-05-15,male,1234567890123456,Jl. Merdeka No. 1,Jakarta,Traveled to Surabaya
8,9,-6.123456,110.456789,2,1,high,2026-05-04,Jane Smith,1985-03-20,female,,Jl. Sudirman No. 5,Bandung,Visited Yogyakarta last week`}</pre>
          </div>
        </div>
      </div>
    </Card>
  );
}
