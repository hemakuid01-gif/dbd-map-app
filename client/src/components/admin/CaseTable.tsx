import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { clinicalStatusLabels, clinicalStatuses, type ClinicalStatus } from "@shared/clinical-status";
import { trpc } from "@/lib/trpc";
import { ChevronDown, ChevronUp, Download, Loader2, Search, Trash2, UsersRound, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type SortField = "reportDate" | "clinicalStatus";
type SortOrder = "asc" | "desc";

interface CaseTableProps { refreshTrigger?: number; }

const statusClass: Record<ClinicalStatus, string> = {
  outpatient: "bg-sky-100 text-sky-800",
  inpatient: "bg-amber-100 text-amber-800",
  recovered: "bg-emerald-100 text-emerald-800",
  deceased: "bg-rose-100 text-rose-800",
};

export default function CaseTable({ refreshTrigger }: CaseTableProps) {
  const utils = trpc.useUtils();
  const [sortField, setSortField] = useState<SortField>("reportDate");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ClinicalStatus | "all">("all");
  const pageSize = 10;
  const { data: paginatedCases, isLoading, isFetching, refetch } = trpc.cases.managementList.useQuery({
    search: searchQuery.trim() || undefined,
    clinicalStatus: statusFilter === "all" ? undefined : statusFilter,
    limit: pageSize,
    offset: (page - 1) * pageSize,
    sortField,
    sortOrder,
  }, { refetchInterval: 30000, refetchIntervalInBackground: false });
  const cases = paginatedCases?.items ?? [];
  const totalPatients = paginatedCases?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalPatients / pageSize));

  const refreshPatientData = async () => {
    await Promise.all([utils.cases.stats.invalidate(), utils.cases.weeklyTrend.invalidate(), utils.cases.patientRecap.invalidate(), utils.prediction.jeparaAnalysis.invalidate()]);
    await refetch();
  };
  const deleteMutation = trpc.cases.delete.useMutation({
    onSuccess: () => { toast.success("Data pasien berhasil dihapus."); void refreshPatientData(); },
    onError: (error) => toast.error(error.message || "Data pasien gagal dihapus."),
  });
  const updateStatusMutation = trpc.cases.update.useMutation({
    onSuccess: () => { toast.success("Status klinis pasien diperbarui."); void refreshPatientData(); },
    onError: (error) => toast.error(error.message || "Status klinis belum dapat diperbarui."),
  });

  useEffect(() => { if (refreshTrigger !== undefined) void refetch(); }, [refreshTrigger, refetch]);

  const handleSort = (field: SortField) => { if (sortField === field) setSortOrder((value) => value === "asc" ? "desc" : "asc"); else { setSortField(field); setSortOrder("desc"); } setPage(1); };
  const clearSearch = () => { setSearchQuery(""); setPage(1); };
  const exportCurrentPage = () => {
    const csv = [["Tanggal Laporan", "Nama Pasien", "Umur", "Jenis Kelamin", "Kecamatan", "Puskesmas", "Fasyankes Diagnosa", "Status Klinis", "Catatan", "Latitude", "Longitude"], ...cases.map((item: any) => [new Date(item.reportDate).toLocaleDateString("id-ID"), item.patientName || "", item.age ?? "", item.gender === "male" ? "Laki-laki" : item.gender === "female" ? "Perempuan" : item.gender || "", item.regencyName || "", item.puskesmasName || "", item.fasyankesName || "", clinicalStatusLabels[item.clinicalStatus as ClinicalStatus] || "", item.description || "", item.latitude, item.longitude])].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a"); link.href = url; link.download = `daftar-pasien-dbd-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(url);
    toast.success("Daftar pasien pada halaman ini berhasil diekspor.");
  };
  const SortIcon = ({ field }: { field: SortField }) => sortField !== field ? <ChevronUp className="h-4 w-4 opacity-30" /> : sortOrder === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />;

  return <Card className="overflow-hidden border-slate-200 shadow-sm">
    <div className="flex flex-col gap-4 border-b bg-gradient-to-r from-slate-50 to-teal-50/50 p-5 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex items-center gap-2"><UsersRound className="h-5 w-5 text-teal-700" /><h3 className="text-lg font-semibold">Daftar Pasien DBD</h3></div><p className="mt-1 text-sm text-muted-foreground">Satu baris mewakili satu pasien dan satu laporan kasus.</p></div><Button onClick={exportCurrentPage} variant="outline" className="gap-2"><Download className="h-4 w-4" /> Ekspor CSV</Button></div>
    <div className="space-y-3 p-5"><div className="flex flex-col gap-2 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input placeholder="Cari pasien, catatan, atau lokasi..." value={searchQuery} onChange={(event) => { setSearchQuery(event.target.value); setPage(1); }} className="pl-10 pr-9" />{searchQuery ? <button onClick={clearSearch} aria-label="Hapus pencarian" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button> : null}</div><Select value={statusFilter} onValueChange={(value) => { setStatusFilter(value as ClinicalStatus | "all"); setPage(1); }}><SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Semua status" /></SelectTrigger><SelectContent><SelectItem value="all">Semua status</SelectItem>{clinicalStatuses.map((status) => <SelectItem key={status} value={status}>{clinicalStatusLabels[status]}</SelectItem>)}</SelectContent></Select></div>{searchQuery || statusFilter !== "all" ? <p className="text-xs text-muted-foreground">Ditemukan {totalPatients} pasien.</p> : null}</div>
    {isLoading ? <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Memuat daftar pasien...</div> : totalPatients === 0 ? <div className="py-12 text-center"><p className="font-medium">Belum ada pasien pada daftar ini.</p><p className="mt-1 text-sm text-muted-foreground">Gunakan form Laporan Pasien Baru untuk menambahkan catatan pertama.</p></div> : <><div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead onClick={() => handleSort("reportDate")} className="cursor-pointer hover:bg-muted"><span className="flex items-center gap-2">Tanggal <SortIcon field="reportDate" /></span></TableHead><TableHead>Pasien</TableHead><TableHead>Lokasi</TableHead><TableHead>Fasilitas</TableHead><TableHead onClick={() => handleSort("clinicalStatus")} className="cursor-pointer hover:bg-muted"><span className="flex items-center gap-2">Status klinis <SortIcon field="clinicalStatus" /></span></TableHead><TableHead className="text-right">Aksi</TableHead></TableRow></TableHeader><TableBody>{cases.map((item: any) => { const status = item.clinicalStatus as ClinicalStatus; return <TableRow key={item.id}><TableCell className="whitespace-nowrap">{new Date(item.reportDate).toLocaleDateString("id-ID")}</TableCell><TableCell><p className="font-medium">{item.patientName || "Pasien tanpa nama"}</p><p className="text-xs text-muted-foreground">{item.age ?? "Umur —"}{item.weight ? ` · ${item.weight} kg` : ""}</p></TableCell><TableCell><p>{item.regencyName || "—"}</p><p className="text-xs text-muted-foreground">{item.provinceName || ""}</p></TableCell><TableCell><p className="text-sm">{item.puskesmasName || "Puskesmas —"}</p><p className="text-xs text-muted-foreground">{item.fasyankesName || "Fasyankes —"}</p></TableCell><TableCell><Select value={status} onValueChange={(value) => updateStatusMutation.mutate({ id: item.id, clinicalStatus: value as ClinicalStatus })} disabled={updateStatusMutation.isPending}><SelectTrigger className={`h-8 w-36 border-0 text-xs font-medium ${statusClass[status] || "bg-slate-100"}`}><SelectValue /></SelectTrigger><SelectContent>{clinicalStatuses.map((candidate) => <SelectItem key={candidate} value={candidate}>{clinicalStatusLabels[candidate]}</SelectItem>)}</SelectContent></Select></TableCell><TableCell className="text-right"><Button onClick={() => { if (confirm("Hapus catatan pasien ini?")) deleteMutation.mutate(item.id); }} variant="ghost" size="icon" aria-label={`Hapus ${item.patientName || "pasien"}`} className="text-destructive hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-4 w-4" /></Button></TableCell></TableRow>; })}</TableBody></Table></div><div className="flex flex-col gap-3 border-t px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between"><p className="text-muted-foreground">Halaman {page} dari {totalPages} · {totalPatients} pasien {isFetching ? "· memperbarui..." : ""}</p><div className="flex gap-2"><Button onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page === 1} variant="outline" size="sm">Sebelumnya</Button><Button onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page === totalPages} variant="outline" size="sm">Berikutnya</Button></div></div></>}
  </Card>;
}
