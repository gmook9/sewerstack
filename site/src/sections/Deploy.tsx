import type { ReactNode } from "react";
import { DeployLine } from "@/components/deploy/DeployLine";
import { css } from "@/components/deploy/parts";
import { SteamLine } from "@/components/deploy/SteamLine";
import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";
import { Section } from "./Section";

// One deploy target: a stencilled plate heading, then its map
function Target({ id, icon, title, children }: { id: string; icon: IconName; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20">
      <h3 id={`${id}-title`} className="mb-6 flex items-center gap-3 sm:mb-8 sm:gap-4">
        <span aria-hidden className="bevel grid size-10 shrink-0 place-items-center text-sodium">
          <PixelIcon name={icon} className="size-5" />
        </span>
        <span className="font-title text-[24px] leading-none min-[360px]:text-[26px] font-extrabold tracking-[0.04em] whitespace-nowrap text-mist uppercase sm:text-[32px]">
          {title}
        </span>
        <span aria-hidden className="h-px min-w-6 flex-1 bg-[linear-gradient(90deg,#2c3538,transparent)]" />
      </h3>
      {children}
    </section>
  );
}

export function Deploy() {
  return (
    <Section id="deploy" title="Deploy" icon="cloud">
      <style>{css}</style>
      <Target id="deploy-web" icon="cloud" title="Deploy on web">
        <DeployLine />
      </Target>
      <div className="mt-20 sm:mt-28">
        <Target id="deploy-steam" icon="gamepad" title="Deploy on Steam">
          <SteamLine />
        </Target>
      </div>
    </Section>
  );
}
