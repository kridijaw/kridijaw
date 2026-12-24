import { describe, expect, it } from "vitest";
import { stepFrames } from "./keyframes.ts";

describe("stepFrames", () => {
  it("groups the times of each style and holds the last one to the end", () => {
    expect(
      stepFrames("blink", 1000, [
        [0, "opacity:1"],
        [100, "opacity:0"],
        [250, "opacity:1"],
        [333.33, "opacity:0"],
      ]),
    ).toBe("@keyframes blink{0%,25%{opacity:1}10%,33.333%,100%{opacity:0}}");
  });

  it("does not repeat a key at the end of the loop", () => {
    expect(
      stepFrames("on", 1000, [
        [0, "opacity:1"],
        [1000, "opacity:0"],
      ]),
    ).toBe("@keyframes on{0%{opacity:1}100%{opacity:0}}");
  });
});
