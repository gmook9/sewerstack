// Plays public/sfx/zombies and gunshot through Web Audio so the board can meter them
// Ogg where the browser takes it, mp3 for older Safari

function src(name: string) {
  const ogg = new Audio().canPlayType('audio/ogg; codecs="vorbis"') !== "";
  return `/sfx/${name}.${ogg ? "ogg" : "mp3"}`;
}

async function load(ctx: AudioContext, name: string) {
  const res = await fetch(src(name));
  return ctx.decodeAudioData(await res.arrayBuffer());
}

export function createDrain() {
  const ctx = new AudioContext();
  const out = ctx.createGain();
  out.gain.value = 0.8;
  out.connect(ctx.destination);
  const meter = () => {
    const node = ctx.createAnalyser();
    node.fftSize = 1024;
    node.connect(out);
    return node;
  };
  const analyser = meter();
  const shotAnalyser = meter();

  const zombies = load(ctx, "zombies");
  const gunshot = load(ctx, "gunshot");
  let loop: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  // Bumped on stop so a late load doesn't start the loop again
  let run = 0;

  return {
    analyser,
    shotAnalyser,
    ctx,
    // sound(..., { loop: true, volume: 0 }), play(), then fade(0, 0.5, 2000)
    async start() {
      const mine = ++run;
      const buffer = await zombies;
      if (mine !== run || loop) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 2);
      source.connect(gain).connect(analyser);
      source.start();
      loop = { source, gain };
    },
    volume() {
      return loop ? loop.gain.gain.value : 0;
    },
    stop() {
      run++;
      loop?.source.stop();
      loop = null;
    },
    async fire() {
      const source = ctx.createBufferSource();
      source.buffer = await gunshot;
      source.connect(shotAnalyser);
      source.start();
    },
    close() {
      run++;
      loop?.source.stop();
      void ctx.close();
    },
  };
}

export type Drain = ReturnType<typeof createDrain>;
