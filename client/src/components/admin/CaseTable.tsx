import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Trash2, Download, ChevronUp, ChevronDown } from "lucide-react";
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
  const pageSize = 10;

  const { data: cases = [], isLoading, refetch } = trpc.cases.list.useQuery({});
  const deleteMutation = trpc.cases.delete.useMutation({
    onSuccess: () => {
      toast.success("Case deleted successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete case");
    },
  });

  // Sort and paginate data
  const sortedAndPaginatedData = useMemo(() => {
    let sorted = [...cases];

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
  }, [cases, sortField, sortOrder, page]);

  const totalPages = Math.ceil(cases.length / pageSize);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
    setPage(1);
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this case?")) {
      await deleteMutation.mutateAsync(id);
    }
  };

  const handleExport = () => {
    const csv = [
      ["Date", "Province", "Regency", "Cases", "Deaths", "Severity"],
      ...cases.map((c: any) => [
        new Date(c.reportDate).toLocaleDateString(),
        c.province?.name || "N/A",
        c.regency?.name || "N/A",
        c.casesCount,
        c.deathsCount,
        c.severity,
      ]),
    ]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dbd-cases-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success("Data exported successfully");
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
        <h3 className="text-lg font-semibold text-foreground">DBD Cases Data</h3>
        <Button onClick={handleExport} variant="outline" className="gap-2">
          <Download className="w-4 h-4" />
          Export CSV
        </Button>
      </div>

      {isLoading ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Loading cases...</p>
        </div>
      ) : cases.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">No cases reported yet</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead
                    className="cursor-pointer hover:bg-muted"
                    onClick={() => handleSort("reportDate")}
                  >
                    <div className="flex items-center gap-2">
                      Date <SortIcon field="reportDate" />
                    </div>
                  </TableHead>
                  <TableHead>Province</TableHead>
                  <TableHead>Regency</TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted"
                    onClick={() => handleSort("casesCount")}
                  >
                    <div className="flex items-center gap-2">
                      Cases <SortIcon field="casesCount" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted"
                    onClick={() => handleSort("deathsCount")}
                  >
                    <div className="flex items-center gap-2">
                      Deaths <SortIcon field="deathsCount" />
                    </div>
                  </TableHead>
                  <TableHead
                    className="cursor-pointer hover:bg-muted"
                    onClick={() => handleSort("severity")}
                  >
                    <div className="flex items-center gap-2">
                      Severity <SortIcon field="severity" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedAndPaginatedData.map((caseData: any) => (
                  <TableRow key={caseData.id}>
                    <TableCell className="font-medium">
                      {new Date(caseData.reportDate).toLocaleDateString()}
                    </TableCell>
                    <TableCell>{caseData.province?.name || "N/A"}</TableCell>
                    <TableCell>{caseData.regency?.name || "N/A"}</TableCell>
                    <TableCell>{caseData.casesCount}</TableCell>
                    <TableCell>{caseData.deathsCount}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(caseData.severity)}`}>
                        {caseData.severity.charAt(0).toUpperCase() + caseData.severity.slice(1)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(caseData.id)}
                        disabled={deleteMutation.isPending}
                        className="gap-2"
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
              Showing {sortedAndPaginatedData.length > 0 ? (page - 1) * pageSize + 1 : 0} to{" "}
              {Math.min(page * pageSize, cases.length)} of {cases.length} cases
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
              >
                Previous
              </Button>
              <span className="flex items-center px-3 text-sm">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
