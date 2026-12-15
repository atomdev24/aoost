import { describe, expect, it } from "vitest";
import { frameProblems, PICTURE_MAX, type FrameDiag } from "./rules";

const ok: FrameDiag = {
  bp: "desktop",
  kind: "size",
  active: false,
  still: true,
  mode: "CSS1Compat",
  width: 1440,
  frameHeight: 3000,
  pageHeight: 3000,
  picture: { height: 3000, contentEnd: 2999 },
  sections: [],
  hangs: [],
};
const with_ = (p: Partial<FrameDiag>) => frameProblems([{ ...ok, ...p }]);

describe("frameProblems", () => {
  it("finds nothing wrong with a frame laid out like the site", () => {
    expect(with_({})).toEqual([]);
    // 2 px is rounding
    expect(with_({ frameHeight: 3002, picture: { height: 3002, contentEnd: 2999 } })).toEqual([]);
  });

  it("names quirks mode", () => {
    expect(with_({ mode: "BackCompat" })[0]).toMatch(/quirks mode/);
  });

  it("names a strip under the page and a cut-off bottom", () => {
    expect(with_({ frameHeight: 3120, picture: null })).toEqual([expect.stringMatching(/120 px taller than its page/)]);
    expect(with_({ frameHeight: 2900, picture: null })).toEqual([expect.stringMatching(/100 px shorter than its page: the bottom is cut off/)]);
  });

  it("lets a short page fill one screen", () => {
    expect(with_({ pageHeight: 400, frameHeight: 900, picture: null })).toEqual([]);
  });

  it("names a picture that doesn't match its frame or ends early", () => {
    expect(with_({ picture: { height: 2856, contentEnd: 2855 } })).toEqual([expect.stringMatching(/picture is 2856 px tall but the frame is 3000/)]);
    expect(with_({ picture: { height: 3000, contentEnd: 2800 } })).toEqual([expect.stringMatching(/ends 199 px above the bottom/)]);
  });

  it("doesn't count the picture height cap as a problem", () => {
    expect(with_({ frameHeight: 12000, pageHeight: 12000, picture: { height: PICTURE_MAX, contentEnd: PICTURE_MAX - 1 } })).toEqual([]);
  });

  it("names things hanging below the page", () => {
    expect(with_({ hangs: [{ what: "img.fixture", by: 60 }, { what: "div", by: 1 }] })).toEqual([expect.stringMatching(/img.fixture hangs 60 px below/)]);
  });
});
