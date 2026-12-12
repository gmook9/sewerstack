import { PixelIcon } from "@/components/ui/PixelIcon";

function BlenderLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0">
      <g stroke="#f5792a" strokeLinecap="round" fill="none">
        <path d="M2.5 9h9" strokeWidth="3" />
        <path d="M7 13.5h4" strokeWidth="2.4" />
        <path d="M3.5 20.5 10 15" strokeWidth="2.6" />
      </g>
      <circle cx="15" cy="14" r="7.5" fill="#f5792a" />
      <circle cx="15" cy="14" r="4.6" fill="#0c0f11" />
      <circle cx="15" cy="14" r="2.7" fill="#4b8fd1" />
    </svg>
  );
}

const chip =
  "group flex items-center gap-1.5 border border-[#070909] bg-tar/85 py-1 pr-2 pl-1.5 font-mono text-xs text-silt shadow-[inset_0_1px_0_rgb(205_211_204/0.08)] transition-colors duration-[120ms] hover:text-mist focus-visible:text-mist";

function Out() {
  return <PixelIcon name="external" className="size-2.5 text-dim transition-colors duration-[120ms] group-hover:text-sodium" />;
}

// Where models come from. Used on the Models preview and in the docs
export function ModelTools({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <a href="https://3dsewer.com/" target="_blank" rel="noopener" className={chip}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/links/3dsewer.ico" alt="" width={14} height={14} className="size-3.5 [image-rendering:pixelated]" />
        3DSewer
        <Out />
      </a>
      <a href="https://www.blender.org" target="_blank" rel="noopener" className={chip}>
        <BlenderLogo />
        Blender
        <Out />
      </a>
    </div>
  );
}

const inline =
  "group inline-flex items-center gap-1.5 align-middle text-mist underline decoration-seam underline-offset-4 transition-colors duration-[120ms] hover:text-sodium hover:decoration-sodium/60";

// One line version for running text
export function ModelToolsLine({ className = "" }: { className?: string }) {
  return (
    <p className={className}>
      Use{" "}
      <a href="https://3dsewer.com/" target="_blank" rel="noopener" className={inline}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/links/3dsewer.ico" alt="" width={14} height={14} className="size-3.5 [image-rendering:pixelated]" />
        3DSewer
      </a>{" "}
      or{" "}
      <a href="https://www.blender.org/" target="_blank" rel="noopener" className={inline}>
        <BlenderLogo />
        Blender
      </a>{" "}
      to make models
    </p>
  );
}
