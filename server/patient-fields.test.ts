import { describe, expect, it } from "vitest";
import { calculateAge } from "./db";

describe("calculateAge", () => {
  it("calculates age at the report date after the birthday", () => {
    expect(calculateAge("2000-04-10", "2026-08-15")).toBe(26);
  });

  it("does not increment age before the birthday", () => {
    expect(calculateAge("2000-09-10", "2026-08-15")).toBe(25);
  });

  it("returns null when date of birth is missing or invalid", () => {
    expect(calculateAge(undefined, "2026-08-15")).toBeNull();
    expect(calculateAge("not-a-date", "2026-08-15")).toBeNull();
  });

  it("rejects implausible ages", () => {
    expect(calculateAge("2030-01-01", "2026-08-15")).toBeNull();
  });
});
