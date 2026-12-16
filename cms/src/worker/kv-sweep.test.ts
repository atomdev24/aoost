import { describe, expect, it } from "vitest";
import { planSweep } from "./kv-sweep";

describe("nightly key/value tidy-up", () => {
  it("removes rows past their time and puts a limit on old connector registrations", () => {
    const now = 1_000_000;
    const plan = planSweep(
      [
        ["kv:oauth:code:a", { v: 1, exp: now - 1 }],
        ["kv:session:revoked:b", { v: 1, exp: now + 10 }],
        ["kv:oauth:client:old", { v: { id: "old" }, exp: 0 }],
        ["kv:insights:project", { v: "x", exp: 0 }],
      ],
      now,
      500,
    );
    expect(plan.remove).toEqual(["kv:oauth:code:a"]);
    expect(plan.limit).toEqual([["kv:oauth:client:old", { v: { id: "old" }, exp: now + 500 }]]);
  });
});
