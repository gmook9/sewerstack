import { Examples } from "@/components/Examples";
import { examples } from "@/lib/content";
import { Section } from "./Section";

export async function ExamplesSection() {
  const list = await examples();
  return (
    <Section id="examples" title="Examples" icon="cube">
      <Examples examples={list} />
    </Section>
  );
}
