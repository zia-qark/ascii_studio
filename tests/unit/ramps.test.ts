import { describe, expect, it } from "vitest";
import {
  mapLuminanceToChar,
  measureGlyphDensity,
  resolveRamp,
} from "@/engine/ramps";

describe("character ramps and calibration", () => {
  it("resolves classic ramp from sparse (dark bg) to dense (bright)", () => {
    const ramp = resolveRamp({
      rampId: "classic",
      customRamp: "",
      reverseRamp: false,
      deduplicateRamp: false,
      preserveWhitespace: true,
      autoCalibrateDensity: false,
    });
    expect(ramp[0]).toBe(" ");
    expect(ramp[ramp.length - 1]).toBe("@");
  });

  it("reverses ramp when reverseRamp is true", () => {
    const ramp = resolveRamp({
      rampId: "classic",
      customRamp: "",
      reverseRamp: true,
      deduplicateRamp: false,
      preserveWhitespace: true,
      autoCalibrateDensity: false,
    });
    expect(ramp[0]).toBe("@");
    expect(ramp[ramp.length - 1]).toBe(" ");
  });

  it("handles empty custom ramp safely", () => {
    const ramp = resolveRamp({
      rampId: "custom",
      customRamp: "",
      reverseRamp: false,
      deduplicateRamp: false,
      preserveWhitespace: true,
      autoCalibrateDensity: false,
    });
    expect(ramp.length).toBeGreaterThan(1);
  });

  it("deduplicates and optionally strips whitespace", () => {
    const ramp = resolveRamp({
      rampId: "custom",
      customRamp: "aa  bb@@",
      reverseRamp: false,
      deduplicateRamp: true,
      preserveWhitespace: false,
      autoCalibrateDensity: false,
    });
    expect(ramp).toEqual(["@", "b", "a"]);
  });

  it("calibrates character density in ascending visual weight", () => {
    const ramp = resolveRamp({
      rampId: "custom",
      customRamp: "@ .#",
      reverseRamp: false,
      deduplicateRamp: false,
      preserveWhitespace: true,
      autoCalibrateDensity: true,
    });
    expect(ramp[0]).toBe(" ");
    expect(measureGlyphDensity(" ")).toBe(0);
    expect(measureGlyphDensity("@")).toBeGreaterThan(measureGlyphDensity("."));
  });

  it("maps luminance boundaries deterministically", () => {
    const ramp = [" ", ".", "#", "@"];
    expect(mapLuminanceToChar(0, ramp)).toBe(" ");
    expect(mapLuminanceToChar(255, ramp)).toBe("@");
  });
});
