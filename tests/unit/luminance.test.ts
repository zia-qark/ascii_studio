import { describe, expect, it } from "vitest";
import { clampByte, computeLuminance } from "@/engine/luminance";

describe("luminance", () => {
  it("computes BT.709 luminance accurately", () => {
    expect(computeLuminance(255, 0, 0, "bt709")).toBeCloseTo(54.213, 2);
    expect(computeLuminance(0, 255, 0, "bt709")).toBeCloseTo(182.376, 2);
    expect(computeLuminance(0, 0, 255, "bt709")).toBeCloseTo(18.411, 2);
    expect(computeLuminance(255, 255, 255, "bt709")).toBeCloseTo(255, 4);
    expect(computeLuminance(0, 0, 0, "bt709")).toBe(0);
  });

  it("supports alternative luminance models", () => {
    expect(computeLuminance(100, 150, 200, "average")).toBeCloseTo(150, 5);
    expect(computeLuminance(100, 150, 200, "max")).toBe(200);
    expect(computeLuminance(255, 0, 0, "bt601")).toBeCloseTo(76.245, 2);
  });

  it("clamps bytes to [0, 255]", () => {
    expect(clampByte(-12)).toBe(0);
    expect(clampByte(300)).toBe(255);
    expect(clampByte(127.6)).toBe(128);
  });
});
