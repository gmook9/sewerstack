export type Token = { text: string; color?: string; italic?: boolean };

// A number in the shown source that a slider can change
export type Knob = {
  name: string;
  min: number;
  max: number;
  step: number;
  value: number;
  line: number;
  token: number;
};

// Lines hidden behind a one-line toggle. `auto` opens it when a lit line is inside
export type Fold = { start: number; end: number; label: string; auto: boolean };

export type PreviewKey = "game" | "scene" | "shots" | "subtitle" | "sound" | "models" | "leaderboard" | "schema";

export type Example = {
  id: string;
  label: string;
  path: string;
  note: string;
  tip?: string;
  code: string;
  lines: Token[][];
  // Line indexes to light up, by name
  marks: Record<string, number[]>;
  knobs: Knob[];
  folds: Fold[];
  docs: { label: string; href: string };
  preview: PreviewKey;
};

export type PreviewProps = {
  example: Example;
  values: Record<string, number>;
  setValue: (name: string, value: number) => void;
  focus: string | null;
  setFocus: (mark: string | null, reveal?: boolean) => void;
};
