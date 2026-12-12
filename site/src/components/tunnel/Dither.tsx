"use client";

import { Effect } from "postprocessing";
import { useState } from "react";

// 4x4 ordered dither, then 32 levels per channel, done in display space
const fragmentShader = /* glsl */ `
  float bayer2(vec2 a) {
    a = floor(a);
    return fract(dot(a, vec2(0.5, a.y * 0.75)));
  }

  float bayer4(vec2 a) {
    return bayer2(0.5 * a) * 0.25 + bayer2(a);
  }

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec3 c = pow(max(inputColor.rgb, 0.0), vec3(1.0 / 2.2));
    float b = bayer4(floor(uv * resolution)) - 0.5;
    c = floor(c * 31.0 + 0.5 + b) / 31.0;
    outputColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(2.2)), inputColor.a);
  }
`;

class DitherEffect extends Effect {
  constructor() {
    super("DitherEffect", fragmentShader);
  }
}

export function Dither() {
  const [effect] = useState(() => new DitherEffect());
  return <primitive object={effect} dispose={null} />;
}
