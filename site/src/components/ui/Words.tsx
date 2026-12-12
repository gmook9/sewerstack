import { Fragment } from "react";

// Lets a command wrap at spaces only, so project-name never splits at the dash
export function Words({ text }: { text: string }) {
  return text.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="inline-block max-w-full indent-0">{word}</span>
    </Fragment>
  ));
}
