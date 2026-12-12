"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

// Same rules as the CLI's toPackageName, plus no leading ~ so the shell can't expand it
export function toPackageName(value: string) {
  return (
    value
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/^[._]/, "")
      .replace(/[^a-z0-9-~]+/g, "-")
      .replace(/^[-~]+|-+$/g, "") || "project-name"
  );
}

type Ctx = { name: string; raw: string; setRaw: (value: string) => void };

const ProjectNameContext = createContext<Ctx>({ name: "project-name", raw: "", setRaw: () => {} });

export function ProjectNameProvider({ children }: { children: ReactNode }) {
  const [raw, setRaw] = useState("");
  const name = raw ? toPackageName(raw) : "project-name";
  return <ProjectNameContext value={{ name, raw, setRaw }}>{children}</ProjectNameContext>;
}

// The name typed in the hero, cleaned up like the CLI does
export function useProjectName() {
  return useContext(ProjectNameContext);
}
