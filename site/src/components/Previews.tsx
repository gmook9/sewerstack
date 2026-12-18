"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { PreviewKey, PreviewProps } from "./examples/types";
import { Frame } from "./examples/ui";
import { PixelIcon } from "./ui/PixelIcon";

// Placeholder while a 3D preview's code loads, same size as the real thing
function Loading() {
  return (
    <Frame>
      <span className="absolute inset-0 flex items-center justify-center gap-2 font-mono text-xs text-silt">
        <PixelIcon name="cube" className="size-4 text-dim" />
        Loading
      </span>
    </Frame>
  );
}

export const previews: Record<PreviewKey, ComponentType<PreviewProps>> = {
  game: dynamic(() => import("./examples/GamePreview"), { ssr: false, loading: Loading }),
  scene: dynamic(() => import("./examples/ScenePreview"), { ssr: false, loading: Loading }),
  shots: dynamic(() => import("./examples/ShotsPreview"), { ssr: false, loading: Loading }),
  subtitle: dynamic(() => import("./examples/SubtitlePreview"), { ssr: false, loading: Loading }),
  sound: dynamic(() => import("./examples/SoundPreview"), { ssr: false }),
  models: dynamic(() => import("./examples/ModelsPreview"), { ssr: false, loading: Loading }),
  leaderboard: dynamic(() => import("./examples/LeaderboardPreview")),
  schema: dynamic(() => import("./examples/SchemaPreview")),
};
