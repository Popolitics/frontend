import { MORPH_NAMES, morphKeyframes, morphPath } from "@/lib/morphs";

const commands = (d: string) => (d.match(/[MCZ]/g) ?? []).join("");

describe("morphs library", () => {
  it.each(MORPH_NAMES)("%s: closed path, inside a reasonable frame", (name) => {
    const d = morphPath(name);
    expect(d.startsWith("M")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    const nums = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
    expect(Math.min(...nums)).toBeGreaterThan(-20);
    expect(Math.max(...nums)).toBeLessThan(120);
  });

  it.each(MORPH_NAMES)("%s: animatable keyframes (same structure, looping)", (name) => {
    const frames = morphKeyframes(name);
    expect(frames).toHaveLength(4);
    expect(frames[3]).toBe(frames[0]);
    frames.forEach((f) => expect(commands(f)).toBe(commands(morphPath(name))));
  });
});
