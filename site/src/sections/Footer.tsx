import { PlateCommand } from "@/components/InstallCommand";
import { Rivets } from "@/components/ui/Panel";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { cliVersion } from "@/lib/content";
import { GitHubIcon } from "./Icons";
import { GITHUB, NPM } from "./links";

const link = "flex items-center gap-2 transition-colors duration-120 hover:text-mist";

// a plate bolted up at the outfall, the tunnel still shows behind it
export function Footer() {
  return (
    <footer className="relative z-10 px-5 pt-6 pb-10 sm:px-10 sm:pb-16">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-transparent via-tar/60 to-tar" />
      <div className="bevel relative mx-auto max-w-[560px]">
        <Rivets />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pt-5 pb-4">
          <p className="flex items-baseline gap-3">
            <span className="glow font-display text-[24px] leading-none font-black text-sodium [font-variation-settings:'ROND'_100] select-none">
              {cliVersion()}
            </span>
            <span className="font-mono text-[13px] text-mist/80">create-sewer</span>
          </p>
          <nav aria-label="Project links" className="flex items-center gap-5 font-mono text-[13px] text-silt">
            <a href="#docs" className={link}>
              <PixelIcon name="book" className="size-3" />
              Docs
            </a>
            <a href={NPM} className={link}>
              <PixelIcon name="cube" className="size-3" />
              npm
            </a>
            <a href={GITHUB} aria-label="GitHub repository" className={link}>
              <GitHubIcon className="size-5" />
            </a>
          </nav>
        </div>
        <div className="border-t border-[#070909] p-1.5 shadow-[inset_0_1px_0_#222a2e]">
          <PlateCommand />
        </div>
      </div>
    </footer>
  );
}
