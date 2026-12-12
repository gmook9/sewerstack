import { Shaft } from "@/components/tunnel/Shaft";
import { TunnelLayer } from "@/components/tunnel/TunnelLayer";
import { Deploy } from "@/sections/Deploy";
import { Docs } from "@/sections/Docs";
import { ExamplesSection } from "@/sections/ExamplesSection";
import { Files } from "@/sections/Files";
import { Footer } from "@/sections/Footer";
import { Hero } from "@/sections/Hero";
import { Nav } from "@/sections/Nav";
import { Stack } from "@/sections/Stack";

// Rebuild once a day so package versions stay current
export const revalidate = 86400;

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <TunnelLayer />
        <Hero />
        <Shaft name="examples" />
        <ExamplesSection />
        <Shaft name="files" />
        <Files />
        <Shaft name="stack" />
        <Stack />
        <Shaft name="deploy" />
        <Deploy />
        <Shaft name="docs" />
        <Docs />
        <Shaft name="outfall" />
      </main>
      <Footer />
    </>
  );
}
