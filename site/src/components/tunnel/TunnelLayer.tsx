"use client";

import { PerformanceMonitor } from "@react-three/drei";
import "@/lib/threeConsole";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { Color, type AmbientLight, type FogExp2, type HemisphereLight, type PerspectiveCamera } from "three";
import { Dither } from "./Dither";
import { Fixtures, LampLights, type Clock } from "./Fixtures";
import { CAMERA_Z, JUNCTIONS, LEVELS, OUTFALL_AT, cameraDy, levelAt } from "./layout";
import { grimeNoise, rippleNormals } from "./maps";
import { Mist } from "./Mist";
import { Shell } from "./Shell";
import { Signs } from "./Signs";
import { Drips, Water } from "./Water";

const EYE: [number, number] = [0.15, -0.1];
const LINES = 420; // internal render height
const PORTRAIT_BACK = 2.2; // phones stand further back so the signs fit across

// scroll position -> metres walked, through one control point per shaft
type Track = { scroll: number; points: [number, number][] };

function walked({ scroll, points }: Track) {
  if (points.length < 2) return 0;
  for (let i = 1; i < points.length; i++) {
    const [s0, d0] = points[i - 1];
    const [s1, d1] = points[i];
    if (scroll > s1) continue;
    // linger a little near each stop, catch up in between
    const t = Math.max(0, scroll - s0) / Math.max(1, s1 - s0);
    const eased = t * 0.45 + t * t * (3 - 2 * t) * 0.55;
    return d0 + (d1 - d0) * eased;
  }
  return points[points.length - 1][1];
}

function Rig({ track, reduced, still }: { track: RefObject<Track>; reduced: boolean; still: number }) {
  const pointer = useRef({ x: 0, y: 0 });
  const dist = useRef(0);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);

  useEffect(() => invalidate(), [still, invalidate]);

  useFrame(({ camera, size }, delta) => {
    const cam = camera as PerspectiveCamera;
    const fov = size.width < size.height ? 68 : 50;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    const target = reduced ? still : walked(track.current);
    if (reduced || Math.abs(target - dist.current) > 8) dist.current = target;
    else dist.current += (target - dist.current) * (1 - Math.exp(-Math.min(delta, 0.1) * 5));

    const bob = reduced ? 0 : Math.sin((dist.current / 1.6) * Math.PI * 2) * 0.012;
    const ease = reduced ? 1 : 0.035;
    cam.position.z = CAMERA_Z - dist.current + (size.width < size.height ? PORTRAIT_BACK : 0);
    const floor = cameraDy(cam.position.z);
    cam.position.x += (EYE[0] + pointer.current.x * 0.18 - cam.position.x) * ease;
    const eye = EYE[1] - pointer.current.y * 0.1 + bob;
    const y = cam.position.y - floor;
    cam.position.y = floor + y + (eye - y) * ease;
    cam.lookAt(0.55 + cam.position.x * 0.4, floor - 0.3, cam.position.z - 12);
  });

  return null;
}

function Sewer({
  moving,
  low,
  clock,
  power,
}: {
  moving: boolean;
  low: boolean;
  clock: RefObject<Clock>;
  power: RefObject<(number | null)[]>;
}) {
  const grime = useMemo(() => grimeNoise(), []);
  const ripples = useMemo(() => rippleNormals(), []);

  const fog = useRef<FogExp2>(null);
  const ambient = useRef<AmbientLight>(null);
  const sky = useRef<HemisphereLight>(null);
  const shade = useRef(0);

  useFrame(({ clock: c, camera, scene }) => {
    startClock(clock.current, c.elapsedTime);
    // the air goes colder and greener the deeper you are
    const cool = LEVELS[levelAt(camera.position.z - 2)].cool;
    const k = cool - shade.current;
    if (Math.abs(k) < 0.001) return;
    shade.current = moving ? shade.current + Math.sign(k) * Math.min(Math.abs(k), 0.02) : cool;
    const s = shade.current;
    fog.current?.color.copy(AIR_WARM).lerp(AIR_COOL, s);
    if (scene.background instanceof Color) scene.background.copy(AIR_WARM).lerp(AIR_COOL, s);
    if (ambient.current) ambient.current.intensity = 0.14 + s * 0.05;
    sky.current?.color.copy(SKY_WARM).lerp(SKY_COOL, s);
  });

  return (
    <>
      <color attach="background" args={["#111d19"]} />
      <fogExp2 ref={fog} attach="fog" args={["#111d19", 0.05]} />
      <ambientLight ref={ambient} intensity={0.14} color="#35554a" />
      <hemisphereLight ref={sky} intensity={0.32} color="#2f5a4c" groundColor="#0a0d0a" />

      <Suspense fallback={null}>
        <Shell grime={grime} />
      </Suspense>
      <Fixtures clock={clock} />
      <LampLights clock={clock} />
      <Signs power={power} clock={clock} />
      <Water ripples={ripples} moving={moving} low={low} />
      <Mist noise={grime} moving={moving} />
      {moving && <Drips />}
    </>
  );
}

const AIR_WARM = new Color("#111d19");
const AIR_COOL = new Color("#0b1d1c");
const SKY_WARM = new Color("#2f5a4c");
const SKY_COOL = new Color("#2a6a62");

function startClock(clock: Clock, t: number) {
  if (clock.start < 0) clock.start = t;
}

let webglSupport: boolean | null = null;
function hasWebGL() {
  if (webglSupport === null) {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      webglSupport = !!gl;
      // hand the probe context back straight away
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}
const noSubscribe = () => () => {};

// sits behind the whole page, shows through the hero and the shafts
export function TunnelLayer() {
  const webgl = useSyncExternalStore(noSubscribe, hasWebGL, () => null);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [dpr, setDpr] = useState(1);
  const [low, setLow] = useState(false);
  const [still, setStill] = useState(0);
  const track = useRef<Track>({ scroll: 0, points: [] });
  const power = useRef<(number | null)[]>(JUNCTIONS.map(() => null));
  const clock = useRef<Clock>({ start: -1, still: false });

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      setReduced(query.matches);
      clock.current.still = query.matches;
    };
    syncMotion();
    query.addEventListener("change", syncMotion);

    const measure = () => {
      const vh = window.innerHeight;
      const points: [number, number][] = [[0, 0]];
      const stops = [...JUNCTIONS.map((j) => [j.shaft, j.at] as const), ["outfall", OUTFALL_AT] as const];
      for (const [shaft, at] of stops) {
        const el = document.querySelector(`[data-shaft="${shaft}"]`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const s = r.top + window.scrollY + r.height / 2 - vh / 2;
        if (s > points[points.length - 1][0]) points.push([s, at]);
      }
      track.current.points = points;
      setDpr(Math.min(1, LINES / vh));
    };

    const onScroll = () => {
      track.current.scroll = window.scrollY;
      if (query.matches) {
        // still frames: whichever stop is nearest the current scroll
        let best = 0;
        let bestGap = Infinity;
        for (const [s, d] of track.current.points) {
          const gap = Math.abs(s - window.scrollY);
          if (gap < bestGap) {
            bestGap = gap;
            best = d;
          }
        }
        setStill(best);
      }
    };

    measure();
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    const resize = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    resize.observe(document.body);

    const shown = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) shown.add(entry.target);
        else shown.delete(entry.target);
        const i = JUNCTIONS.findIndex((j) => j.shaft === (entry.target as HTMLElement).dataset.shaft);
        if (entry.isIntersecting && i >= 0 && power.current[i] === null) power.current[i] = performance.now() / 1000;
      }
      setVisible(shown.size > 0);
    });
    document.querySelectorAll("[data-hero], [data-shaft]").forEach((el) => observer.observe(el));

    return () => {
      query.removeEventListener("change", syncMotion);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      resize.disconnect();
      observer.disconnect();
    };
  }, []);

  if (webgl === false) {
    return <div className="fixed inset-0 z-0 bg-linear-to-b from-[#111d19] to-tar" aria-hidden />;
  }

  return (
    <div className="fixed inset-0 z-0 bg-[#111d19]" aria-hidden>
      {webgl && (
        <Canvas
          className="[&_canvas]:[image-rendering:pixelated]"
          frameloop={!visible ? "never" : reduced ? "demand" : "always"}
          dpr={dpr}
          camera={{ position: [EYE[0], EYE[1], CAMERA_Z], fov: 50, near: 0.05, far: 80 }}
          gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }}
        >
          <PerformanceMonitor onDecline={() => setLow(true)} />
          <Rig track={track} reduced={reduced} still={still} />
          <Sewer moving={!reduced} low={low} clock={clock} power={power} />
          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur={!low} intensity={0.75} luminanceThreshold={1} luminanceSmoothing={0.3} radius={0.75} />
            <ToneMapping mode={ToneMappingMode.AGX} />
            <Vignette offset={0.2} darkness={0.7} />
            <ChromaticAberration offset={[0.00139, 0]} radialModulation={false} modulationOffset={0} />
            <Dither />
          </EffectComposer>
        </Canvas>
      )}
      <div className="crt absolute inset-0" />
    </div>
  );
}
