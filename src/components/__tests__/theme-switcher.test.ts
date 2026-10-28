import { describe, it, expect } from "vitest";
import { selectThemeSwitcherVariant } from "../theme-switcher";

describe("selectThemeSwitcherVariant", () => {
  it("returns hidden below 1024px", () => {
    expect(selectThemeSwitcherVariant(390)).toBe("hidden");
    expect(selectThemeSwitcherVariant(768)).toBe("hidden");
    expect(selectThemeSwitcherVariant(1023)).toBe("hidden");
  });

  it("returns topbar-compact between 1024px and 1279px", () => {
    expect(selectThemeSwitcherVariant(1024)).toBe("topbar-compact");
    expect(selectThemeSwitcherVariant(1200)).toBe("topbar-compact");
    expect(selectThemeSwitcherVariant(1279)).toBe("topbar-compact");
  });

  it("returns full at 1280px and above", () => {
    expect(selectThemeSwitcherVariant(1280)).toBe("full");
    expect(selectThemeSwitcherVariant(1440)).toBe("full");
    expect(selectThemeSwitcherVariant(1920)).toBe("full");
  });
});
