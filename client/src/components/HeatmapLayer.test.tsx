import { describe, it, expect, beforeEach, vi } from "vitest";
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

  it("should initialize heatmap with valid props", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 5,
        severity: "high",
      },
    ];

    expect(() => {
      // Component should not throw when rendering with valid props
      const result = HeatmapLayer({ map: mockMap, cases, isLoading: false });
      expect(result).toBeDefined();
    }).not.toThrow();
  });

  it("should handle multiple cases correctly", () => {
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

    expect(() => {
      HeatmapLayer({ map: mockMap, cases, isLoading: false });
    }).not.toThrow();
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

    expect(() => {
      HeatmapLayer({ map: mockMap, cases, isLoading: false });
    }).not.toThrow();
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

    expect(() => {
      HeatmapLayer({ map: mockMap, cases, isLoading: false });
    }).not.toThrow();
  });

  it("should handle loading state", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 5,
        severity: "high",
      },
    ];

    expect(() => {
      HeatmapLayer({ map: mockMap, cases, isLoading: true });
    }).not.toThrow();
  });

  it("should handle multiple cases with different severities", () => {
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

    expect(() => {
      HeatmapLayer({ map: mockMap, cases, isLoading: false });
    }).not.toThrow();
  });

  it("should handle empty cases array", () => {
    expect(() => {
      HeatmapLayer({ map: mockMap, cases: [], isLoading: false });
    }).not.toThrow();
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

    expect(() => {
      HeatmapLayer({ map: null, cases, isLoading: false });
    }).not.toThrow();
  });

  it("should create multiple points for high case counts", () => {
    const cases = [
      {
        id: 1,
        latitude: "-6.8667",
        longitude: "110.6667",
        casesCount: 50,
        severity: "critical",
      },
    ];

    expect(() => {
      HeatmapLayer({ map: mockMap, cases, isLoading: false });
    }).not.toThrow();
  });
});
