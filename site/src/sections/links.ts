import type { IconName } from "@/components/ui/PixelIcon";

export const GITHUB = "https://github.com/gmook9/sewerstack";
export const README = "https://github.com/gmook9/sewerstack/tree/main/packages/create-sewer/template#readme";
export const CLI_SOURCE = "https://github.com/gmook9/sewerstack/blob/main/packages/create-sewer/index.js";
export const NPM = "https://www.npmjs.com/package/create-sewer";

// label, section id, icon
export const SECTIONS: readonly (readonly [string, string, IconName])[] = [
  ["Examples", "examples", "cube"],
  ["Files", "files", "folder"],
  ["Stack", "stack", "stack"],
  ["Deploy", "deploy", "cloud"],
  ["Docs", "docs", "book"],
];
