import { describe, it, expect } from "vitest";
import {
  COMMON_UNITS_OF_MEASURE,
  POPULAR_QUICK_UNITS,
} from "../UnitOfMeasureSelect";

describe("UnitOfMeasureSelect configuration", () => {
  it("contains essential manufacturing and industrial CMMS units", () => {
    const values = COMMON_UNITS_OF_MEASURE.map((u) => u.value);
    expect(values).toContain("Hours");
    expect(values).toContain("PSI");
    expect(values).toContain("°C");
    expect(values).toContain("°F");
    expect(values).toContain("RPM");
    expect(values).toContain("Cycles");
    expect(values).toContain("Bar");
    expect(values).toContain("Amps");
    expect(values).toContain("CFM");
    expect(values).toContain("GPM");
    expect(values).toContain("mm/s");
  });

  it("organizes units into logical industrial categories", () => {
    const categories = new Set(COMMON_UNITS_OF_MEASURE.map((u) => u.category));
    expect(categories.has("Runtime & Time")).toBe(true);
    expect(categories.has("Pressure")).toBe(true);
    expect(categories.has("Temperature")).toBe(true);
    expect(categories.has("Speed & Vibration")).toBe(true);
    expect(categories.has("Electrical")).toBe(true);
    expect(categories.has("Cycles & Counts")).toBe(true);
    expect(categories.has("Flow & Fluid")).toBe(true);
  });

  it("defines quick-select pills matching popular units", () => {
    expect(POPULAR_QUICK_UNITS).toEqual([
      "Hours",
      "PSI",
      "°C",
      "RPM",
      "Cycles",
      "Bar",
      "Amps",
      "CFM",
    ]);
  });
});

