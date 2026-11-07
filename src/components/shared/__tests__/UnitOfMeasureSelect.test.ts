import { describe, it, expect } from "vitest";
import {
  COMMON_UNITS_OF_MEASURE,
  PARTS_UNITS_OF_MEASURE,
  POPULAR_METER_QUICK_UNITS,
  POPULAR_PARTS_QUICK_UNITS,
} from "../UnitOfMeasureSelect";

describe("UnitOfMeasureSelect configuration", () => {
  it("contains essential manufacturing and industrial CMMS meter units", () => {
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

  it("contains essential parts inventory units (discrete, packaging, fluids, length, mass)", () => {
    const values = PARTS_UNITS_OF_MEASURE.map((u) => u.value);
    expect(values).toContain("pcs");
    expect(values).toContain("ea");
    expect(values).toContain("box");
    expect(values).toContain("pack");
    expect(values).toContain("case");
    expect(values).toContain("roll");
    expect(values).toContain("spool");
    expect(values).toContain("tube");
    expect(values).toContain("can");
    expect(values).toContain("L");
    expect(values).toContain("gal");
    expect(values).toContain("ft");
    expect(values).toContain("m");
    expect(values).toContain("kg");
  });

  it("organizes parts units into logical inventory categories", () => {
    const categories = new Set(PARTS_UNITS_OF_MEASURE.map((u) => u.category));
    expect(categories.has("Count & Individual")).toBe(true);
    expect(categories.has("Packaging & Containers")).toBe(true);
    expect(categories.has("Volume & Fluids")).toBe(true);
    expect(categories.has("Length & Linear")).toBe(true);
    expect(categories.has("Weight & Mass")).toBe(true);
  });

  it("defines quick-select pills for meters and parts", () => {
    expect(POPULAR_METER_QUICK_UNITS).toEqual([
      "Hours",
      "PSI",
      "°C",
      "RPM",
      "Cycles",
      "Bar",
      "Amps",
      "CFM",
    ]);

    expect(POPULAR_PARTS_QUICK_UNITS).toContain("pcs");
    expect(POPULAR_PARTS_QUICK_UNITS).toContain("box");
    expect(POPULAR_PARTS_QUICK_UNITS).toContain("tube");
    expect(POPULAR_PARTS_QUICK_UNITS).toContain("gal");
    expect(POPULAR_PARTS_QUICK_UNITS).toContain("L");
  });
});
