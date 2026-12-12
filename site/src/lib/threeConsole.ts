import { setConsoleFunction } from "three";

// R3F 9 still makes a THREE.Clock for every canvas, which warns since three r183
// Drop that one line and pass everything else through as three would
const CLOCK = "THREE.Clock: This module has been deprecated";

setConsoleFunction((type: "log" | "warn" | "error", message: string, ...params: unknown[]) => {
  if (type === "warn" && message.startsWith(CLOCK)) return;
  const trace = params[0] as { isStackTrace?: boolean; getError: (m: string) => Error } | undefined;
  if (trace?.isStackTrace) console[type](trace.getError(message));
  else console[type](message, ...params);
});
