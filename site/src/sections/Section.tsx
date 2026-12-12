import type { ReactNode } from "react";
import { PixelIcon, type IconName } from "@/components/ui/PixelIcon";

// Full width heading row like a chapter card, content underneath
export function Section({
  id,
  title,
  icon,
  children,
}: {
  id: string;
  title: string;
  icon: IconName;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="relative z-10 bg-tar">
      <div className="mx-auto max-w-[1280px] px-5 pt-12 pb-16 sm:px-10 sm:pt-16 sm:pb-24">
        <header id={id} className="flex items-center gap-4 sm:gap-5">
          <span
            aria-hidden
            className="bevel relative grid size-12 shrink-0 place-items-center text-sodium sm:size-14"
          >
            <PixelIcon name={icon} className="size-6 sm:size-7" />
          </span>
          <div className="min-w-0 flex-1">
            <h2
              id={`${id}-title`}
              className="font-display text-[32px] leading-none font-black uppercase select-none [font-variation-settings:'ROND'_100] sm:text-[44px]"
            >
              {title}
            </h2>
          </div>
        </header>
        {/* pipe rule under the heading, joints every so often */}
        <div aria-hidden className="relative mt-5 h-2 border-y border-[#070909] bg-[linear-gradient(180deg,#2c3538,#171d20)]">
          <span className="absolute inset-y-[-3px] left-0 w-3 border border-[#070909] bg-[#2c3538]" />
          <span className="absolute inset-y-[-3px] left-1/3 w-3 border border-[#070909] bg-[#2c3538]" />
          <span className="absolute inset-y-[-3px] left-2/3 w-3 border border-[#070909] bg-[#2c3538]" />
          <span className="absolute inset-y-[-3px] right-0 w-3 border border-[#070909] bg-[#2c3538]" />
        </div>
        <div className="mt-10 min-w-0 sm:mt-12">{children}</div>
      </div>
    </section>
  );
}
