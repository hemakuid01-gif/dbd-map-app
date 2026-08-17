export type StaffDirectoryMember = {
  id: number;
  name: string | null;
  email: string | null;
  isActive: boolean;
  createdAt: Date;
};

export type StaffStatusFilter = "all" | "active" | "inactive";
export type StaffSortOrder = "newest" | "oldest" | "name_asc" | "name_desc";

export function getStaffDirectoryPage(
  staff: StaffDirectoryMember[],
  options: { query: string; status: StaffStatusFilter; sort: StaffSortOrder; page: number; pageSize: number }
) {
  const normalizedQuery = options.query.trim().toLocaleLowerCase("id-ID");
  const filtered = staff.filter((member) => {
    const matchesStatus = options.status === "all" || (options.status === "active" ? member.isActive : !member.isActive);
    const searchable = `${member.name ?? ""} ${member.email ?? ""}`.toLocaleLowerCase("id-ID");
    return matchesStatus && (!normalizedQuery || searchable.includes(normalizedQuery));
  });
  const sorted = [...filtered].sort((first, second) => {
    if (options.sort === "newest") return new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime();
    if (options.sort === "oldest") return new Date(first.createdAt).getTime() - new Date(second.createdAt).getTime();
    const direction = options.sort === "name_asc" ? 1 : -1;
    return direction * (first.name ?? "").localeCompare(second.name ?? "", "id-ID", { sensitivity: "base" });
  });
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / options.pageSize));
  const currentPage = Math.min(Math.max(1, options.page), totalPages);
  const start = (currentPage - 1) * options.pageSize;
  return { items: sorted.slice(start, start + options.pageSize), total, totalPages, currentPage, start };
}
