import { createHighlighter, type ThemeRegistration } from "shiki";
import type { Token } from "@/components/examples/types";

const theme: ThemeRegistration = {
  name: "sewer",
  type: "dark",
  colors: {
    "editor.background": "#0c0f11",
    "editor.foreground": "#cdd3cc",
  },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#7f8984", fontStyle: "italic" } },
    { scope: ["keyword", "storage", "storage.type", "keyword.control", "keyword.operator.new"], settings: { foreground: "#e3a04a" } },
    { scope: ["string", "string.quoted", "string.template"], settings: { foreground: "#7fbcaa" } },
    { scope: ["constant.numeric", "constant.language"], settings: { foreground: "#e6c47e" } },
    { scope: ["entity.name.function", "support.function", "meta.function-call"], settings: { foreground: "#e8ebe4" } },
    { scope: ["entity.name.type", "support.type", "entity.name.class", "support.class"], settings: { foreground: "#a8c0cf" } },
    { scope: ["entity.name.tag", "support.class.component"], settings: { foreground: "#a8c0cf" } },
    { scope: ["entity.other.attribute-name"], settings: { foreground: "#c2a77d" } },
    { scope: ["variable", "variable.other", "meta.object-literal.key"], settings: { foreground: "#cdd3cc" } },
    { scope: ["punctuation", "meta.brace", "keyword.operator"], settings: { foreground: "#87918c" } },
  ],
};

const highlighter = createHighlighter({ themes: [theme], langs: ["tsx", "sql", "bash"] });

// Source as coloured tokens per line
export async function tokenize(code: string, lang: "tsx" | "sql" | "bash"): Promise<Token[][]> {
  const h = await highlighter;
  const lines = h.codeToTokensBase(code.trimEnd(), { lang, theme });
  return lines.map((line) =>
    line.map((token) => ({
      text: token.content,
      color: token.color,
      italic: (token.fontStyle ?? 0) > 0 && ((token.fontStyle ?? 0) & 1) === 1,
    })),
  );
}
