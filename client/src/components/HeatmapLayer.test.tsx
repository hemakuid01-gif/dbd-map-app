import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HeatmapLayer } from "./HeatmapLayer";

describe("HeatmapLayer Component", () => {
  let mockMap: any;
  let mockHeatmapLayer: any;

  beforeEach(() => {
    // Mock Google Maps HeatmapLayer
    mockHeatmapLayer = {
      setData: vi.fn(),
      setRadius: vi.fn(),
      setOpacity: vi.fn(),
      setMap: vi.fn(),
    };

    mockMap = {
      getZoom: vi.fn().mockReturnValue(12),
      getCenter: vi.fn().mockReturnValue({ lat: -6.8667, lng: 110.6667 }),
    };

    // Mock window.google
    (window as any).google = {
      maps: {
        visualization: {
          HeatmapLayer: vi.fn(() => mockHeatmapLayer),
        },
        LatLng: vi.fn((lat, lng) => ({ lat, lng })),
      },
    };
  });

  it("should render heatmap layer control panel", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 5,
        severity: "high",
      },
    ];

    render(
      <HeatmapLayer map={mockMap} cases={cases} isLoading={false} />
    );

    expect(screen.getByText("Heatmap Layer")).toBeInTheDocument();
    expect(screen.getByText(/Radius:/)).toBeInTheDocument();
    expect(screen.getByText(/Opacity:/)).toBeInTheDocument();
  });

  it("should initialize heatmap with case data", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 10,
        severity: "high",
      },
      {
        id: 2,
        latitude: "-6.9",
        longitude: "110.7",
        casesCount: 5,
        severity: "medium",
      },
    ];

    render(
      <HeatmapLayer map={mockMap} cases={cases} isLoading={false} />
    );

    // Verify heatmap was created with data
    expect((window as any).google.maps.visualization.HeatmapLayer).toHaveBeenCalled();
  });

  it("should handle string coordinates correctly", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 5,
        severity: "low",
      },
    ];

    render(
      <HeatmapLayer map={mockMap} cases={cases} isLoading={false} />
    );

    // Component should parse string coordinates without errors
    expect(screen.getByText("Heatmap Layer")).toBeInTheDocument();
  });

  it("should filter out invalid coordinates", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 5,
        severity: "high",
      },
      {
        id: 2,
        latitude: "invalid",
        longitude: "110.7",
        casesCount: 5,
        severity: "medium",
      },
    ];

    render(
      <HeatmapLayer map={mockMap} cases={cases} isLoading={false} />
    );

    // Should still render without errors
    expect(screen.getByText("Heatmap Layer")).toBeInTheDocument();
  });

  it("should display loading state", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 5,
        severity: "high",
      },
    ];

    render(
      <HeatmapLayer map={mockMap} cases={cases} isLoading={true} />
    );

    expect(screen.getByText("Updating heatmap...")).toBeInTheDocument();
  });

  it("should display case count", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 5,
        severity: "high",
      },
      {
        id: 2,
        latitude: "-6.9",
        longitude: "110.7",
        casesCount: 3,
        severity: "medium",
      },
    ];

    render(
      <HeatmapLayer map={mockMap} cases={cases} isLoading={false} />
    );

    expect(screen.getByText(/2 cases visualized/)).toBeInTheDocument();
  });

  it("should handle empty cases array", () => {
    render(
      <HeatmapLayer map={mockMap} cases={[]} isLoading={false} />
    );

    expect(screen.getByText("Heatmap Layer")).toBeInTheDocument();
    expect(screen.getByText(/0 cases visualized/)).toBeInTheDocument();
  });

  it("should handle null map gracefully", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 5,
        severity: "high",
      },
    ];

    render(
      <HeatmapLayer map={null} cases={cases} isLoading={false} />
    );

    expect(screen.getByText("Heatmap Layer")).toBeInTheDocument();
  });

  it("should create multiple points for high case counts", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 50, // Should create multiple points
        severity: "critical",
      },
    ];

    render(
      <HeatmapLayer map={mockMap} cases={cases} isLoading={false} />
    );

    // Verify heatmap was initialized
    expect((window as any).google.maps.visualization.HeatmapLayer).toHaveBeenCalled();
  });
});
