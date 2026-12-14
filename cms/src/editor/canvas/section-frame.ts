import { resolve, setOnly } from "../../responsive/resolve";
import { DEFAULT_FRAME_FIT, type Breakpoint, type FrameFit, type Section } from "../../schema";

/** A section's background picture frame at a size (the whole background is per size, so its frame is too). */
export const sectionFrameAt = (s: Section, bp: Breakpoint): FrameFit => ({ ...DEFAULT_FRAME_FIT, ...(resolve(s.layout, bp).background?.frame ?? {}) });

/** The section with its background picture's frame set at one size only (other sizes keep what they showed). */
export function withSectionFrame(s: Section, bp: Breakpoint, frame: FrameFit): Section {
  const bg = resolve(s.layout, bp).background ?? {};
  return { ...s, layout: setOnly(s.layout, bp, { background: { ...bg, frame } }) };
}
