import { describe, expect, it } from "vitest";
import {
  createHistory,
  MAX_HISTORY_SIZE,
  pushHistory,
  redoHistory,
  undoHistory,
} from "@/state/history";

describe("history management", () => {
  it("supports undo and redo", () => {
    let h = createHistory(0);
    h = pushHistory(h, 1, undefined, 1000);
    h = pushHistory(h, 2, undefined, 2000);
    expect(h.present).toBe(2);

    h = undoHistory(h);
    expect(h.present).toBe(1);

    h = redoHistory(h);
    expect(h.present).toBe(2);
  });

  it("groups rapid continuous slider updates with the same groupKey", () => {
    let h = createHistory(0);
    h = pushHistory(h, 10, "brightness", 1000);
    h = pushHistory(h, 20, "brightness", 1100);
    h = pushHistory(h, 30, "brightness", 1200);
    expect(h.present).toBe(30);
    expect(h.past).toEqual([0]);

    h = undoHistory(h);
    expect(h.present).toBe(0);
  });

  it("bounds history stack size", () => {
    let h = createHistory(0);
    for (let i = 1; i <= MAX_HISTORY_SIZE + 15; i++) {
      h = pushHistory(h, i, undefined, i * 1000);
    }
    expect(h.past.length).toBe(MAX_HISTORY_SIZE);
  });
});
