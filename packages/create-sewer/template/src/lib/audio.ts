import { Howl, type HowlOptions } from "howler";

const sounds = new Map<string, Howl>();

// Loads once, then reuses. "/sfx/door.mp3" is public/sfx/door.mp3
// Client only
export function sound(src: string, options: Omit<HowlOptions, "src"> = {}) {
  let howl = sounds.get(src);
  if (!howl) {
    howl = new Howl({ src: [src], preload: true, ...options });
    sounds.set(src, howl);
  }
  return howl;
}

// Returns the play id so you can stop or fade it
export function play(src: string, volume = 1) {
  const howl = sound(src);
  const id = howl.play();
  howl.volume(volume, id);
  return id;
}
