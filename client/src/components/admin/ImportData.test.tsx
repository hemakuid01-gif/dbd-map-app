import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ImportData from "./ImportData";

// Mock trpc
vi.mock("@/lib/trpc", () => ({
  trpc: {
    cases: {
      importBulk: {
        useMutation: vi.fn(() => ({
          mutateAsync: vi.fn(),
          isPending: false,
        })),
      },
    },
  },
}));

// Mock sonner
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

describe("ImportData Component", () => {
  it("renders import data component", () => {
    render(<ImportData />);
    expect(screen.getByText("Import Case Data")).toBeDefined();
  });

  it("shows file upload area", () => {
    render(<ImportData />);
    expect(screen.getByText(/Click to upload or drag and drop/i)).toBeDefined();
  });

  it("shows CSV format example", () => {
    render(<ImportData />);
    expect(screen.getByText("CSV Format Example:")).toBeDefined();
  });

  it("has select file button", () => {
    render(<ImportData />);
    const buttons = screen.getAllByText("Select File");
    expect(buttons.length).toBeGreaterThan(0);
  });

  it("displays required columns info", () => {
    render(<ImportData />);
    expect(screen.getByText(/Required columns:/i)).toBeDefined();
  });

  it("shows file size limit", () => {
    render(<ImportData />);
    expect(screen.getByText(/max 5MB/i)).toBeDefined();
  });
});
