// gap between sections where the tunnel shows through
// the first and last are tall, the ones between are shorter
const TALL = new Set(["examples", "outfall"]);

export function Shaft({ name }: { name: string }) {
  const height = TALL.has(name) ? "md:h-[55svh]" : "md:h-[40svh]";
  return (
    <div data-shaft={name} aria-hidden className={`pointer-events-none relative h-[34svh] ${height}`}>
      {/* soft edges so the cut into the tunnel isn't a hard line */}
      <div className="absolute inset-x-0 top-0 h-7 bg-linear-to-b from-tar to-transparent" />
      {name !== "outfall" && <div className="absolute inset-x-0 bottom-0 h-7 bg-linear-to-t from-tar to-transparent" />}
    </div>
  );
}
