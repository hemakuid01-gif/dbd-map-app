import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

type AccountPaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
};

export function AccountPagination({ page, pageSize, total, onPageChange }: AccountPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : page * pageSize + 1;
  const last = Math.min((page + 1) * pageSize, total);

  return (
    <div className="flex flex-col gap-3 border-t px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted-foreground">Menampilkan {first}–{last} dari {total} akun</p>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" className="gap-1" onClick={() => onPageChange(page - 1)} disabled={page === 0}>
          <ChevronLeft className="h-4 w-4" /> Sebelumnya
        </Button>
        <span className="min-w-20 text-center text-xs text-muted-foreground">Halaman {page + 1} / {totalPages}</span>
        <Button variant="outline" size="sm" className="gap-1" onClick={() => onPageChange(page + 1)} disabled={page + 1 >= totalPages}>
          Berikutnya <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
