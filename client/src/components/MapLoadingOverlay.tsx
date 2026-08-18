import { LoaderCircle, Map } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function MapLoadingOverlay() {
  return <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/72 p-6 backdrop-blur-[2px]" role="status" aria-live="polite"><div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-900/95 p-5 text-white shadow-2xl"><div className="flex items-center gap-3"><div className="rounded-xl bg-teal-400/15 p-2"><Map className="h-5 w-5 text-teal-300" /></div><div><p className="font-semibold">Menyiapkan peta DBD Jepara</p><p className="mt-0.5 text-sm text-slate-300">Memuat peta, wilayah, dan data kasus…</p></div><LoaderCircle className="ml-auto h-5 w-5 animate-spin text-teal-300" /></div><div className="mt-5 space-y-3"><Skeleton className="h-3 w-4/5 bg-slate-700" /><Skeleton className="h-3 w-full bg-slate-700" /><Skeleton className="h-28 w-full rounded-xl bg-slate-800" /></div></div></div>;
}
