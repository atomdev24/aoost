import { describe, expect, it } from "vitest";
import { stickTop } from "./chrome-room";

describe("stickTop", () => {
  it("leaves a label alone below the chrome", () => expect(stickTop(200, 100, 900)).toBe(200));
  it("holds a label just below the chrome while its frame is in view", () => expect(stickTop(-300, 100, 900)).toBe(100));
  it("lets it go once the frame is scrolling away", () => expect(stickTop(-300, 100, 40)).toBe(40));
  it("never moves a label down past where it would be", () => expect(stickTop(-300, 100, -500)).toBe(-300));
});
