import { describe, expect, it, beforeEach } from "vitest";
import { heightChanged, isQuiet, noteInput, QUIET_MS, resetInput, waitForQuiet } from "./capture-gate";

const still = { moving: false, interacting: false };

describe("when still pictures may be taken", () => {
  beforeEach(() => resetInput());

  it("waits for a quiet moment after the last input, not only for the board to stop", () => {
    noteInput(undefined, 1000);
    expect(isQuiet(still, 1000 + QUIET_MS - 1)).toBe(false);
    expect(waitForQuiet(still, 1500)).toBe(QUIET_MS - 500);
    expect(isQuiet(still, 1000 + QUIET_MS)).toBe(true);
    expect(waitForQuiet(still, 1000 + QUIET_MS)).toBe(0);
  });

  it("never while the board moves or is being dragged", () => {
    expect(isQuiet({ moving: true, interacting: false }, 1e9)).toBe(false);
    expect(isQuiet({ moving: false, interacting: true }, 1e9)).toBe(false);
    expect(waitForQuiet({ moving: true, interacting: false }, 1e9)).toBe(400);
  });

  it("ignores a pointer moving with no button down (hovering isn't working)", () => {
    noteInput({ type: "pointermove", buttons: 0 } as unknown as Event, 5000);
    expect(isQuiet(still, 5001)).toBe(true);
    noteInput({ type: "pointermove", buttons: 1 } as unknown as Event, 5000);
    expect(isQuiet(still, 5001)).toBe(false);
  });

  it("counts a height change only past a few pixels", () => {
    expect(heightChanged(8600, 8602)).toBe(false);
    expect(heightChanged(8600, 8640)).toBe(true);
    expect(heightChanged(undefined, 800)).toBe(true);
  });
});
