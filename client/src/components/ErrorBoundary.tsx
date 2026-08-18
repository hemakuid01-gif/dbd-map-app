import { cn } from "@/lib/utils";
import { AlertTriangle, House, ImagePlus, RotateCcw, X } from "lucide-react";
import { Component, ReactNode, useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { buildIssueReportInput } from "@/lib/issueReport";
import { Textarea } from "@/components/ui/textarea";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

function ErrorFallback({ error, onTryAgain }: { error: Error | null; onTryAgain: () => void }) {
  const [description, setDescription] = useState("");
  const [screenshot, setScreenshot] = useState<string | undefined>();
  const [screenshotName, setScreenshotName] = useState("");
  const [screenshotError, setScreenshotError] = useState<string | null>(null);
  const reportIssue = trpc.system.reportIssue.useMutation({
    onSuccess: () => toast.success("Laporan masalah sudah dikirim ke admin."),
    onError: (reportError) => toast.error(reportError.message || "Laporan belum dapat dikirim."),
  });
  const selectScreenshot = (file?: File) => {
    setScreenshotError(null);
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setScreenshotError("Gunakan gambar JPEG, PNG, atau WEBP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setScreenshotError("Ukuran tangkapan layar maksimal 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setScreenshot(typeof reader.result === "string" ? reader.result : undefined);
      setScreenshotName(file.name);
    };
    reader.onerror = () => setScreenshotError("Tangkapan layar belum dapat dibaca.");
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-8 bg-background">
      <div className="flex flex-col items-center w-full max-w-xl rounded-2xl border bg-card p-8 text-center shadow-sm">
        <AlertTriangle size={48} className="text-destructive mb-6 flex-shrink-0" />
        <h2 className="text-xl font-semibold">Halaman belum dapat ditampilkan</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">Terjadi kendala saat menampilkan halaman ini. Data Anda tidak akan diubah. Silakan coba lagi atau kembali ke beranda.</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button onClick={onTryAgain} className={cn("flex items-center justify-center gap-2 px-4 py-2 rounded-lg", "bg-primary text-primary-foreground", "hover:opacity-90 cursor-pointer")}><RotateCcw size={16} />Coba lagi</button>
          <button onClick={() => { window.location.href = "/"; }} className="flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted"><House size={16} />Kembali ke beranda</button>
        </div>
        <div className="mt-5 w-full max-w-md text-left"><label htmlFor="issue-description" className="text-sm font-medium text-foreground">Ceritakan masalahnya <span className="font-normal text-muted-foreground">(opsional)</span></label><Textarea id="issue-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} placeholder="Contoh: tombol pencarian lokasi tidak merespons setelah saya memilih Kecamatan." className="mt-2 min-h-24 resize-y" /><p className="mt-1 text-xs leading-5 text-muted-foreground">Jangan sertakan nama pasien, NIK, alamat, nomor telepon, atau data kesehatan.</p></div>
        <div className="mt-4 w-full max-w-md text-left"><label htmlFor="issue-screenshot" className="text-sm font-medium text-foreground">Tangkapan layar <span className="font-normal text-muted-foreground">(opsional)</span></label><label htmlFor="issue-screenshot" className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-3 text-sm text-muted-foreground transition-colors hover:bg-muted"><ImagePlus className="h-4 w-4" />Pilih JPEG, PNG, atau WEBP · maks. 2 MB</label><input id="issue-screenshot" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => selectScreenshot(event.target.files?.[0])} />{screenshot ? <div className="mt-2 flex items-center gap-2 rounded-lg border bg-muted/30 p-2"><img src={screenshot} alt="Pratinjau tangkapan layar masalah" className="h-12 w-16 rounded object-cover" /><span className="min-w-0 flex-1 truncate text-xs">{screenshotName}</span><button type="button" onClick={() => { setScreenshot(undefined); setScreenshotName(""); }} aria-label="Hapus tangkapan layar" className="rounded p-1 hover:bg-muted"><X className="h-4 w-4" /></button></div> : null}{screenshotError ? <p role="alert" className="mt-1 text-xs text-destructive">{screenshotError}</p> : null}<p className="mt-1 text-xs leading-5 text-muted-foreground">Pastikan gambar tidak memuat identitas atau data kesehatan pasien.</p></div>
        <button type="button" disabled={reportIssue.isPending} onClick={() => reportIssue.mutate(buildIssueReportInput(window.location.pathname, error, description, screenshot))} className="mt-4 text-sm font-medium text-teal-700 underline underline-offset-4 disabled:opacity-60">{reportIssue.isPending ? "Mengirim laporan…" : "Laporkan Masalah"}</button>
        {import.meta.env.DEV && error?.message ? <p className="mt-5 max-w-full break-words text-xs text-muted-foreground">Info pengembangan: {error.message}</p> : null}
      </div>
    </div>
  );
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  handleTryAgain = () => this.setState({ hasError: false, error: null });

  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} onTryAgain={this.handleTryAgain} />;
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
