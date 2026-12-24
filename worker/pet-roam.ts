import { type SideView, VIEWS } from "./chick-side.ts";
import { type StepKey, stepFrames } from "./keyframes.ts";
import { GAITS, isMove, type Script } from "./pet-script.ts";

// One frame of a walk, in the card's units.
export const STRIDE = 8;
// The units a slot of the script takes on each layout.
export const SLOT = { wide: 16, narrow: 8 };
export type RoamLayout = keyof typeof SLOT;
export type View = "front" | SideView;
export type Stage = {
  start: number;
  end: number;
  view: View;
  from: number;
  to: number;
  faces: 1 | -1;
};

export function stages({ beats }: Script, layout: RoamLayout): Stage[] {
  const slot = SLOT[layout];
  const list: Stage[] = [];
  let now = 0;
  let faces: Stage["faces"] = 1;
  const add = (stage: Omit<Stage, "start">) => {
    list.push({ start: now, ...stage });
    now = stage.end;
  };
  for (const beat of beats) {
    if (isMove(beat)) {
      const { kind, start, from, to } = beat;
      faces = to > from ? 1 : -1;
      // The script times a move for the wide layout.
      const end = start + ((beat.end - start) * slot) / SLOT.wide;
      add({ end, view: kind, from: from * slot, to: to * slot, faces });
      continue;
    }
    const at = beat.at * slot;
    const still = {
      view: beat.kind === "rest" ? "front" : "stand",
      from: at,
      to: at,
      faces,
    } as const;
    if (beat.kind === "twirl") {
      const facing = { ...still, view: "front" } as const;
      for (const [from, to] of beat.spans) {
        const quarter = (to - from) / 3;
        add({ ...facing, end: from });
        add({ ...still, end: from + quarter });
        add({ ...still, view: "back", end: from + 2 * quarter });
        add({ ...still, faces: faces === 1 ? -1 : 1, end: to });
      }
      add({ ...facing, end: beat.end });
      continue;
    }
    const act =
      beat.kind === "peck"
        ? ({ ...still, view: "bow" } as const)
        : ({ ...still, faces: faces === 1 ? -1 : 1 } as const);
    for (const [from, to] of beat.spans) {
      add({ ...still, end: from });
      add({ ...act, end: to });
    }
    add({ ...still, end: beat.end });
  }
  return list;
}

function shift(axis: "X" | "Y", units: number): string {
  return `transform:translate${axis}(${units === 0 ? "0" : `${units}px`})`;
}

function changes(list: Stage[], style: (stage: Stage) => string): StepKey[] {
  return list
    .map((stage): StepKey => [stage.start, style(stage)])
    .filter(([, now], i, keys) => i === 0 || now !== keys[i - 1][1]);
}

type Track = [name: string, keys: StepKey[]];

function tracks(list: Stage[]): Track[] {
  const roam = list
    .filter(({ from, to }) => from !== to)
    .flatMap(({ start, end, from, to }): StepKey[] => [
      [
        start,
        `${shift("X", from)};animation-timing-function:steps(${Math.abs(to - from) / STRIDE})`,
      ],
      [end, shift("X", to)],
    ]);
  const views = [...new Set(list.map(({ view }) => view))];
  return [
    ["roam", [[0, shift("X", list[0].from)], ...roam]],
    ["turn", changes(list, ({ faces }) => `transform:scaleX(${faces})`)],
    ...views.map(
      (name): Track => [name, changes(list, ({ view }) => `opacity:${view === name ? 1 : 0}`)],
    ),
  ];
}

type Loop = { selector: string; name: string; ms: number; styles: [level: string, lifted: string] };

function gaitLoops(mood: Script["mood"]): Loop[] {
  return Object.entries(GAITS[mood]).flatMap(([gait, { frame, lift }]): Loop[] => {
    const ms = frame * 2;
    const body: Loop["styles"] = [shift("Y", 0), shift("Y", -lift)];
    if (gait === "skip") return [{ selector: ".skip .bounce", name: "bounce", ms, styles: body }];
    const parts: [part: string, styles: Loop["styles"]][] = [
      ["stride", ["opacity:1", "opacity:0"]],
      ["pass", ["opacity:0", "opacity:1"]],
    ];
    if (gait !== "waddle") parts.push(["gait", body]);
    return parts.map(([part, styles]) => ({
      selector: `.${gait} .${part}`,
      name: gait === "walk" ? part : `${gait}${part}`,
      ms,
      styles,
    }));
  });
}

function cycleKeys(name: string, [level, lifted]: Loop["styles"]): string {
  return `@keyframes ${name}{0%,100%{${level}}50%{${lifted}}}`;
}

export function roamStyle(script: Script): { still: string; wide: string; narrow: string } {
  const { mood, cycle } = script;
  const wide = tracks(stages(script, "wide"));
  const narrow = tracks(stages(script, "narrow"));
  const loops = gaitLoops(mood);
  return {
    still: `.turn{transform-origin:92px 0}\n${[...VIEWS[mood], "pass"].map((name) => `.${name}`).join(",")}{opacity:0}`,
    wide: [
      ...wide.map(
        ([name, keys]) =>
          `.${name}{animation:${name} ${cycle}ms step-end infinite}\n${stepFrames(name, cycle, keys)}`,
      ),
      ...loops.map(
        ({ selector, name, ms, styles }) =>
          `${selector}{animation:${name} ${ms}ms step-end infinite}\n${cycleKeys(name, styles)}`,
      ),
    ].join("\n"),
    // An <img> can cross 500px while it loads: only renamed loops restart, so the feet need new names too.
    narrow: [
      ...narrow.map(([name]) => `.${name}{animation-name:${name}narrow}`),
      ...loops.map(({ selector, name }) => `${selector}{animation-name:${name}narrow}`),
      ...narrow.map(([name, keys]) => stepFrames(`${name}narrow`, cycle, keys)),
      ...loops.map(({ name, styles }) => cycleKeys(`${name}narrow`, styles)),
    ].join("\n"),
  };
}
