import { useState } from "react";
import { AlertCircle, Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface ResetDataModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onResetSuccess?: () => void;
}

export function ResetDataModal({
  open,
  onOpenChange,
  onResetSuccess,
}: ResetDataModalProps) {
  const [step, setStep] = useState<"confirm" | "warning" | "final">("confirm");
  const [confirmText, setConfirmText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [casesCount, setCasesCount] = useState<number | null>(null);

  const getCasesCountQuery = trpc.admin.getCasesCount.useQuery(undefined, {
    enabled: open && step === "confirm",
  });

  const resetDataMutation = trpc.admin.resetData.useMutation();
  const exportDataQuery = trpc.admin.exportData.useQuery();

  const handleExportBeforeReset = async () => {
    try {
      setIsLoading(true);
      const result = exportDataQuery.data;

      if (result?.success) {
        // Create blob and download
        const blob = new Blob([result.data], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = result.filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        toast.success(`Data exported: ${result.filename}`);
        setStep("warning");
      } else {
        toast.error("Failed to export data");
      }
    } catch (error: any) {
      const errorMsg = error?.message || "Failed to export data";
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = async () => {
    if (confirmText !== "RESET_ALL_DATA") {
      toast.error("Confirmation text does not match");
      return;
    }

    try {
      setIsLoading(true);
      const result = await resetDataMutation.mutateAsync({
        confirmText: "RESET_ALL_DATA",
        includeBackup: true,
      });

      if (result.success) {
        toast.success(result.message);
        setConfirmText("");
        setStep("confirm");
        onOpenChange(false);
        onResetSuccess?.();
      }
    } catch (error: any) {
      const errorMsg = error?.message || "Failed to reset data";
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setStep("confirm");
      setConfirmText("");
      setCasesCount(null);
    }
    onOpenChange(newOpen);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="max-w-md">
        {step === "confirm" && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-amber-600" />
                Reset DBD Data
              </AlertDialogTitle>
              <AlertDialogDescription>
                {getCasesCountQuery.data
                  ? `You have ${getCasesCountQuery.data.count} DBD cases in the database.`
                  : "Loading data count..."}
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-4">
              <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-semibold mb-2">Before you proceed:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>This action cannot be undone</li>
                  <li>All DBD case data will be permanently deleted</li>
                  <li>We recommend exporting a backup first</li>
                </ul>
              </div>
            </div>

            <AlertDialogFooter className="flex gap-2">
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <Button
                variant="outline"
                onClick={handleExportBeforeReset}
                disabled={isLoading || !getCasesCountQuery.data?.count}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Export & Continue
              </Button>
            </AlertDialogFooter>
          </>
        )}

        {step === "warning" && (
          <>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-600" />
                Final Confirmation
              </AlertDialogTitle>
              <AlertDialogDescription>
                Type "RESET_ALL_DATA" to confirm deletion of all cases
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-4">
              <div className="rounded-lg bg-red-50 p-4 text-sm text-red-900">
                <p className="font-semibold mb-2">Warning:</p>
                <p className="text-xs">
                  All DBD case records will be permanently deleted. This includes
                  patient names, case counts, and all associated data. Make sure
                  you have exported a backup.
                </p>
              </div>

              <div>
                <label className="text-sm font-medium">
                  Type confirmation text:
                </label>
                <Input
                  placeholder="RESET_ALL_DATA"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  className="mt-2 font-mono text-sm"
                />
              </div>
            </div>

            <AlertDialogFooter className="flex gap-2">
              <AlertDialogCancel
                onClick={() => {
                  setStep("confirm");
                  setConfirmText("");
                }}
              >
                Back
              </AlertDialogCancel>
              <Button
                variant="destructive"
                onClick={handleReset}
                disabled={
                  isLoading ||
                  confirmText !== "RESET_ALL_DATA" ||
                  resetDataMutation.isPending
                }
                className="gap-2"
              >
                <Trash2 className="h-4 w-4" />
                {isLoading ? "Resetting..." : "Reset All Data"}
              </Button>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
