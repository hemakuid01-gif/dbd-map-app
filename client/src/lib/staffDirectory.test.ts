import { describe, expect, it } from "vitest";
import { getStaffDirectoryPage } from "./staffDirectory";

const staff = [
  { id: 1, name: "Siti Aminah", email: "siti@puskesmas.id", isActive: true, createdAt: new Date("2026-08-02") },
  { id: 2, name: "Budi Santoso", email: "budi@puskesmas.id", isActive: false, createdAt: new Date("2026-08-03") },
  { id: 3, name: "Andi Pratama", email: "andi@puskesmas.id", isActive: true, createdAt: new Date("2026-08-01") },
];

describe("getStaffDirectoryPage", () => {
  it("filters staff by search text and active status", () => {
    const result = getStaffDirectoryPage(staff, { query: "siti", status: "active", sort: "newest", page: 1, pageSize: 10 });
    expect(result.items.map((member) => member.id)).toEqual([1]);
    expect(result.total).toBe(1);
  });

  it("sorts by name and keeps pagination inside valid page limits", () => {
    const result = getStaffDirectoryPage(staff, { query: "", status: "all", sort: "name_asc", page: 99, pageSize: 2 });
    expect(result.totalPages).toBe(2);
    expect(result.currentPage).toBe(2);
    expect(result.items.map((member) => member.name)).toEqual(["Siti Aminah"]);
  });
});
