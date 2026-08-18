import { cn } from "@/lib/utils";
import { AlertTriangle, House, RotateCcw } from "lucide-react";
import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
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
      return (
        <div className="flex items-center justify-center min-h-screen p-8 bg-background">
          <div className="flex flex-col items-center w-full max-w-xl rounded-2xl border bg-card p-8 text-center shadow-sm">
            <AlertTriangle
              size={48}
              className="text-destructive mb-6 flex-shrink-0"
            />

            <h2 className="text-xl font-semibold">Halaman belum dapat ditampilkan</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">Terjadi kendala saat menampilkan halaman ini. Data Anda tidak akan diubah. Silakan coba lagi atau kembali ke beranda.</p>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button
                onClick={this.handleTryAgain}
                className={cn(
                  "flex items-center justify-center gap-2 px-4 py-2 rounded-lg",
                  "bg-primary text-primary-foreground",
                  "hover:opacity-90 cursor-pointer"
                )}
              >
                <RotateCcw size={16} />
                Coba lagi
              </button>
              <button
                onClick={() => { window.location.href = "/"; }}
                className="flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted"
              >
                <House size={16} />
                Kembali ke beranda
              </button>
            </div>
            {import.meta.env.DEV && this.state.error?.message ? <p className="mt-5 max-w-full break-words text-xs text-muted-foreground">Info pengembangan: {this.state.error.message}</p> : null}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
