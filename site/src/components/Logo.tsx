import { Rivets } from "./ui/Panel";

// Old paint on the tunnel wall, half flaked off. STACK on a corroded plate
export function Logo() {
  return (
    <h1 aria-label="Sewer Stack" className="inline-flex flex-col items-stretch select-none">
      <span aria-hidden className="relative block">
        <span className="logo-streaks pointer-events-none absolute inset-x-[-4%] top-[70%] h-[45%]" />
        <span className="logo-chipped relative block font-title text-[clamp(5rem,28vw,13.5rem)] -my-[0.09em] leading-none font-black tracking-[0.02em] uppercase">
          <span className="logo-shade absolute inset-0">Sewer</span>
          <span className="logo-paint relative">Sewer</span>
          <span className="logo-dirt absolute inset-0">Sewer</span>
        </span>
      </span>
      <span aria-hidden className="logo-plate relative mt-[clamp(0.75rem,2.5vw,1.25rem)] flex items-center gap-4 px-5 py-2 sm:px-6">
        <Rivets />
        <span className="logo-chipped font-title text-[clamp(1.6rem,8.5vw,3.4rem)] leading-none font-extrabold tracking-[0.5em] text-[#8f8a76] uppercase [margin-right:-0.5em]">
          Stack
        </span>
        <span className="h-[3px] flex-1 border-y border-[#070909] bg-[#2a2420]" />
      </span>
    </h1>
  );
}
