import { InstallCommand } from "@/components/InstallCommand";
import { Logo } from "@/components/Logo";
import { ModelToolsLine } from "@/components/ModelTools";

// Transparent: the tunnel layer behind the page shows through
export function Hero() {
  return (
    <section data-hero className="relative z-10 flex min-h-[max(94svh,40rem)] items-end overflow-hidden pt-20">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-linear-to-t from-tar via-tar/75 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-2/3 bg-linear-to-r from-tar/70 to-transparent lg:block" />

      <div className="relative mx-auto w-full max-w-7xl px-6 pb-12 sm:px-10 sm:pb-20">
        <Logo />
        <div className="mt-7 flex flex-col gap-8 sm:mt-9 lg:flex-row lg:items-end lg:justify-between">
          <p className="max-w-md text-[19px] leading-[30px] text-mist/85">
            Build 3D games and cutscenes with the JavaScript ecosystem. Ship them anywhere, Steam included.
          </p>
          <InstallCommand />
        </div>
        <ModelToolsLine className="mt-8 text-[14.5px] text-silt sm:mt-10" />
      </div>
    </section>
  );
}
