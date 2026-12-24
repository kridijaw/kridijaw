export type StepKey = [ms: number, style: string];

// Held poses on a loop of `cycle` ms. One block per style, since a track repeats a handful of them.
export function stepFrames(name: string, cycle: number, keys: StepKey[]): string {
  const blocks = new Map<string, string[]>();
  for (const [ms, style] of keys) {
    const at = `${Math.round((ms / cycle) * 1000000) / 10000}%`;
    blocks.set(style, [...(blocks.get(style) ?? []), at]);
  }
  const [ms, style] = keys[keys.length - 1];
  if (ms !== cycle) blocks.get(style)?.push("100%");
  return `@keyframes ${name}{${[...blocks].map(([css, times]) => `${times.join(",")}{${css}}`).join("")}}`;
}
