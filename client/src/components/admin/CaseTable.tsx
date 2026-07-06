import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Trash2, Download, ChevronUp, ChevronDown, Search, X, Check, Clock } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type SortField = "reportDate" | "casesCount" | "deathsCount" | "severity";
type SortOrder = "asc" | "desc";

interface CaseTableProps {
  refreshTrigger?: number;
}

export default function CaseTable({ refreshTrigger }: CaseTableProps) {
  const [sortField, setSortField] = useState<SortField>("reportDate");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const pageSize = 10;

  const { data: cases = [], isLoading, refetch } = trpc.cases.list.useQuery({});
  const deleteMutation = trpc.cases.delete.useMutation({
    onSuccess: () => {
      toast.success("Kasus berhasil dihapus");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Gagal menghapus kasus");
    },
  });

  const updateVerificationMutation = trpc.cases.updateVerification.useMutation({
    onSuccess: () => {
      toast.success("Status verifikasi berhasil diperbarui");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Gagal memperbarui status verifikasi");
    },
  });

  const handleToggleVerification = async (id: number, currentStatus: boolean) => {
    await updateVerificationMutation.mutateAsync({
      id,
      isVerified: !currentStatus,
    });
  };

  // Filter cases based on search query
  const filteredCases = useMemo(() => {
    return cases.filter((c: any) => {
      const searchLower = searchQuery.toLowerCase();
      return (
        (c.patientName?.toLowerCase() || "").includes(searchLower) ||
        (c.description?.toLowerCase() || "").includes(searchLower) ||
        (c.regencyName?.toLowerCase() || "").includes(searchLower) ||
        (c.provinceName?.toLowerCase() || "").includes(searchLower) ||
        c.casesCount.toString().includes(searchQuery)
      );
    });
  }, [cases, searchQuery]);

  // Sort and paginate filtered data
  const sortedAndPaginatedData = useMemo(() => {
    let sorted = [...filteredCases];

    // Sort
    sorted.sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];

      if (sortField === "reportDate") {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }

      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    // Paginate
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return sorted.slice(start, end);
  }, [filteredCases, sortField, sortOrder, page]);

  const totalPages = Math.ceil(filteredCases.length / pageSize);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setPage(1);
  };

  const handleDelete = async (id: number) => {
    if (confirm("Apakah Anda yakin ingin menghapus kasus ini?")) {
      await deleteMutation.mutateAsync(id);
    }
  };

  const handleExport = () => {
    const csv = [
      ["Tanggal", "Provinsi", "Kecamatan", "Nama Pasien", "Tanggal Lahir", "Jenis Kelamin", "Nomor Identitas", "Alamat", "Riwayat Perjalanan", "Kasus", "Kematian", "Severity", "Deskripsi", "Status Verifikasi", "Latitude", "Longitude"],
      ...filteredCases.map((c: any) => [
        new Date(c.reportDate).toLocaleDateString("id-ID"),
        c.provinceName || "N/A",
        c.regencyName || "N/A",
        c.patientName || "",
        c.dateOfBirth ? new Date(c.dateOfBirth).toLocaleDateString("id-ID") : "",
        c.gender || "",
        c.identityNumber || "",
        c.address || "",
        c.travelHistory || "",
        c.casesCount,
        c.deathsCount,
        c.severity,
        c.description || "",
        c.isVerified ? "Terverifikasi" : "Menunggu",
        c.latitude,
        c.longitude,
      ]),
    ]
      .map((row) => row.map((cell) => {
        // Escape quotes and wrap in quotes if contains comma or quote
        const str = String(cell);
        if (str.includes(",") || str.includes('"') || str.includes("\n")) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return `"${str}"`;
      }).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `dbd-cases-${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Data berhasil diexport");
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "low":
        return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100";
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100";
      case "high":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-100";
      case "critical":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronUp className="w-4 h-4 opacity-30" />;
    return sortOrder === "asc" ? (
      <ChevronUp className="w-4 h-4" />
    ) : (
      <ChevronDown className="w-4 h-4" />
    );
  };

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-foreground">Data Kasus DBD</h3>
        <Button onClick={handleExport} variant="outline" className="gap-2">
          <Download className="w-4 h-4" />
          Export CSV
        </Button>
      </div>

      {/* Search Bar */}
      <div className="mb-4 flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari nama pasien, deskripsi, lokasi, atau jumlah kasus..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="pl-10"
          />
          {searchQuery && (
            <button
              onClick={handleClearSearch}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Search Results Info */}
      {searchQuery && (
        <div className="mb-4 text-sm text-muted-foreground">
          Ditemukan {filteredCases.length} kasus dari {cases.length} total
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Memuat kasus...</p>
        </div>
      ) : cases.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Belum ada kasus yang dilaporkan</p>
        </div>
      ) : filteredCases.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Tidak ada kasus yang cocok dengan pencarian</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead
                    onClick={() => handleSort("reportDate")}
                    className="cursor-pointer hover:bg-muted"
                  >
                    <div className="flex items-center gap-2">
                      Tanggal
                      <SortIcon field="reportDate" />
                    </div>
                  </TableHead>
                  <TableHead>Provinsi</TableHead>
                  <TableHead>Kecamatan</TableHead>
                  <TableHead
                    onClick={() => handleSort("casesCount")}
                    className="cursor-pointer hover:bg-muted"
                  >
                    <div className="flex items-center gap-2">
                      Kasus
                      <SortIcon field="casesCount" />
                    </div>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort("deathsCount")}
                    className="cursor-pointer hover:bg-muted"
                  >
                    <div className="flex items-center gap-2">
                      Kematian
                      <SortIcon field="deathsCount" />
                    </div>
                  </TableHead>
                  <TableHead
                    onClick={() => handleSort("severity")}
                    className="cursor-pointer hover:bg-muted"
                  >
                    <div className="flex items-center gap-2">
                      Severity
                      <SortIcon field="severity" />
                    </div>
                  </TableHead>
                  <TableHead>Status Verifikasi</TableHead>
                  <TableHead>Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedAndPaginatedData.map((caseItem: any) => (
                  <TableRow key={caseItem.id}>
                    <TableCell>{new Date(caseItem.reportDate).toLocaleDateString("id-ID")}</TableCell>
                    <TableCell>{caseItem.provinceName || "N/A"}</TableCell>
                    <TableCell>{caseItem.regencyName || "N/A"}</TableCell>
                    <TableCell>{caseItem.casesCount}</TableCell>
                    <TableCell>{caseItem.deathsCount}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(caseItem.severity)}`}>
                        {caseItem.severity}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        onClick={() => handleToggleVerification(caseItem.id, caseItem.isVerified)}
                        variant="ghost"
                        size="sm"
                        className={caseItem.isVerified ? "text-green-600 hover:text-green-700 hover:bg-green-50" : "text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50"}
                        title={caseItem.isVerified ? "Klik untuk batalkan verifikasi" : "Klik untuk verifikasi"}
                      >
                        {caseItem.isVerified ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Clock className="w-4 h-4" />
                        )}
                      </Button>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {caseItem.isVerified ? "Terverifikasi" : "Menunggu"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        onClick={() => handleDelete(caseItem.id)}
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-6">
            <p className="text-sm text-muted-foreground">
              Halaman {page} dari {totalPages} ({filteredCases.length} kasus)
            </p>
            <div className="flex gap-2">
              <Button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                variant="outline"
                size="sm"
              >
                Sebelumnya
              </Button>
              <Button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                variant="outline"
                size="sm"
              >
                Berikutnya
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
