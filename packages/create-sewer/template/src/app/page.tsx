import { Stage } from "@/components/stage/Stage";
import { Title } from "@/components/hud/Title";
import { Intro } from "@/scenes/Intro";

export default function Home() {
  return (
    <main className="relative h-dvh w-full">
      <Stage>
        <Intro />
      </Stage>
      <Title />
    </main>
  );
}
