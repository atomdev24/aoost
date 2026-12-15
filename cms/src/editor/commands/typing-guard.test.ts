import { beforeEach, describe, expect, it } from "vitest";
import { BURST_MS, inTypingBurst, isLetterShortcut, isPrintable, resetTypingGuard } from "./typing-guard";

const k = (key: string, mods: Partial<{ metaKey: boolean; ctrlKey: boolean; altKey: boolean }> = {}) => ({ key, metaKey: false, ctrlKey: false, altKey: false, ...mods });

describe("typing guard", () => {
  beforeEach(() => resetTypingGuard());

  it("treats plain characters as printable, not ⌘ or Alt combos", () => {
    expect(isPrintable(k("a"))).toBe(true);
    expect(isPrintable(k("?"))).toBe(true);
    expect(isPrintable(k("a", { metaKey: true }))).toBe(false);
    expect(isPrintable(k("Enter"))).toBe(false);
    expect(isPrintable(k(" "))).toBe(false);
  });

  it("only letters count as one-letter shortcuts", () => {
    expect(isLetterShortcut(k("i"))).toBe(true);
    expect(isLetterShortcut(k("?"))).toBe(false);
    expect(isLetterShortcut(k("/"))).toBe(false);
  });

  it("a letter soon after another is typing; a lone letter is a shortcut", () => {
    expect(inTypingBurst(k("t"), 1000)).toBe(false);
    expect(inTypingBurst(k("h"), 1100)).toBe(true);
    expect(inTypingBurst(k("i"), 1100 + BURST_MS + 1)).toBe(false);
  });
});

describe("adding shortcuts wait", () => {
  it("a letter right after F cancels it; on its own it runs", async () => {
    const { deferAdd, cancelAdd, ADD_DELAY_MS } = await import("./typing-guard");
    let ran = 0;
    deferAdd(() => ran++);
    expect(cancelAdd()).toBe(true);
    deferAdd(() => ran++);
    await new Promise((r) => setTimeout(r, ADD_DELAY_MS + 30));
    expect(ran).toBe(1);
  });
});

describe("a burst ends", () => {
  it("on Esc, Enter or a click, so R, draw, Esc, R still picks the tool", async () => {
    const { endBurst } = await import("./typing-guard");
    resetTypingGuard();
    expect(inTypingBurst(k("r"), 1000)).toBe(false);
    expect(inTypingBurst(k("Escape"), 1100)).toBe(false);
    expect(inTypingBurst(k("r"), 1200)).toBe(false);
    endBurst();
    expect(inTypingBurst(k("r"), 1250)).toBe(false);
  });
  it("but not on Shift alone (a capital letter mid-word)", () => {
    resetTypingGuard();
    inTypingBurst(k("h"), 1000);
    inTypingBurst(k("Shift"), 1050);
    expect(inTypingBurst(k("I"), 1100)).toBe(true);
  });
});
