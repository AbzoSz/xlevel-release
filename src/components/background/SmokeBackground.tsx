"use client";

import { useEffect, useRef } from "react";
import { cn } from "cn";

/*
 * Light-mode smoke: soft, slowly rising smoke over the light theme's pale ground, cool blue on the left and the brand's
 * warm orange on the right, mixing in the middle.
 *
 * Originally ported from Investor Jinni's ShaderBackground (raw WebGL, one full-screen pass). The look now:
 *  - domain warping, p + k·fbm(p + k·fbm(p)), bends the noise into curls; the density is a soft threshold of the warped
 *    field (billows with feathered edges), plus faint low-power strands inside them. No sharp ridged lines: those read
 *    as light through water rather than smoke
 *  - the field drifts upward over time, so it rises like smoke
 *  - a slow low-frequency mask leaves clear ground between the plumes
 *  - colour by horizontal position (blue → orange) with a little drift from the warp, denser tint in the thick parts
 *  - a luminance floor (relative luminance 0.72) keeps the dark text at WCAG AA on the densest smoke
 *  - every colour comes from the --smoke-* tokens
 *  - mounted once and kept: paused and hidden in dark mode, resumed when light mode comes on
 *  - cost: drawn at a fraction of CSS resolution with DPR capped, ~30fps, paused when the tab is hidden or the page
 *    isn't in light mode, a single still frame under prefers-reduced-motion
 *  - Next.js: a client component that renders an empty layer on the server and starts after mount, so no mismatch
 */

const VERT = `
attribute vec2 a_position;
void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
`;

const FRAG = `
precision mediump float;
uniform float u_time;
uniform vec2 u_resolution;
uniform float u_scroll;
uniform vec3 u_base;    // the page ground
uniform vec3 u_base2;   // lifted ground, toward the middle
uniform vec3 u_blue;    // blue smoke body
uniform vec3 u_blueHi;  // blue where the smoke is thickest
uniform vec3 u_gold;    // warm smoke body
uniform vec3 u_goldHi;  // warm where the smoke is thickest

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float total = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.857, 0.515, -0.515, 0.857);
  for (int i = 0; i < OCTAVES; i++) {
    total += amp * valueNoise(p);
    p = rot * p * 2.03;
    amp *= 0.5;
  }
  return total;
}
vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / u_resolution.y;
  float aspect = u_resolution.x / u_resolution.y;
  float t = u_time * 0.03;
  // stretched a little vertically and drifting up: smoke rises in tall plumes
  vec2 p = uv * vec2(1.5, 1.0) + vec2(0.0, -0.15 * u_scroll - t * 1.2);

  // domain warp: the curls
  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p + 2.6 * q + vec2(1.7, 9.2) + 0.5 * t), fbm(p + 2.6 * q + vec2(8.3, 2.8) - 0.4 * t));
  float n1 = fbm(p + 2.4 * r);                          // the billows
  float n2 = fbm(p * 2.4 + 2.0 * r + vec2(3.1, 7.7));   // finer wisps inside them

  // clear ground between the plumes: only some regions carry smoke at any time
  float body0 = fbm(p * 0.55 + q - vec2(t * 0.4, 0.0));
  float mask = smoothstep(0.12, 0.52, body0);
  float dens = n1 * 0.72 + n2 * 0.38;
  float smoke = smoothstep(0.3, 0.72, dens) * mask;
  // soft strands (a low-power ridge) so the curls read as drifting smoke
  float strand = pow(1.0 - abs(2.0 * n2 - 1.0), 3.0) * smoothstep(0.3, 0.7, dens) * mask;
  smoke = clamp(smoke + strand * 0.3, 0.0, 1.0);

  // blue on the left, orange on the right, a soft mix in the middle that drifts with the warp
  float side = smoothstep(-0.4, 0.4, uv.x / aspect + 0.2 * (r.x - 0.5));
  vec3 body = mix(u_blue, u_gold, side);
  vec3 core = mix(u_blueHi, u_goldHi, side);
  vec3 tint = mix(body, core, smoothstep(0.5, 1.0, smoke));

  // the pale ground, a little lifted toward the middle of the screen
  vec3 col = mix(u_base, u_base2, 0.7 * (1.0 - smoothstep(0.1, 1.0, length(uv * vec2(0.7, 1.0)))));
  col = mix(col, tint, smoke);

  // luminance floor: the dark text keeps WCAG AA on the densest smoke
  vec3 lin = toLinear(col);
  float lum = dot(lin, vec3(0.2126, 0.7152, 0.0722));
  lin = mix(lin, vec3(1.0), clamp((0.72 - lum) / max(1.0 - lum, 1e-4), 0.0, 1.0));
  col = pow(lin, vec3(1.0 / 2.2));
  col += (hash21(gl_FragCoord.xy + u_time) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

const TOKENS = ["--smoke-base", "--smoke-base-2", "--smoke-blue", "--smoke-blue-hi", "--smoke-gold", "--smoke-gold-hi"] as const;

function readColor(style: CSSStyleDeclaration, name: string): [number, number, number] {
  const hex = style.getPropertyValue(name).trim().replace("#", "");
  const n = parseInt(hex.length === 3 ? hex.replace(/(.)/g, "$1$1") : hex, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type);
  if (!sh) return null;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    // the page falls back to its CSS wash, so say why instead of failing silently
    console.warn("SmokeBackground: shader compile failed", gl.getShaderInfoLog(sh));
    gl.deleteShader(sh);
    return null;
  }
  return sh;
}

/** high: 5 noise octaves at half resolution, 30 fps; medium: 3 octaves at a third, 24 fps (src/lib/quality.ts). */
export function SmokeBackground({ className, quality = "high" }: { className?: string; quality?: "high" | "medium" }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // a fresh canvas per run: cleanup loses the context, and a lost context can't be reused (StrictMode runs this twice)
    const canvas = document.createElement("canvas");
    canvas.className = "smoke__canvas block size-full";
    host.appendChild(canvas);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const narrow = window.innerWidth < 768;
    // the smoke is soft, so a fraction of the CSS resolution looks the same and costs a fraction of the work
    const medium = quality === "medium";
    const scale = (narrow ? 0.35 : 0.5) * (medium ? 0.7 : 1) * Math.min(window.devicePixelRatio || 1, 1.5);
    const frameMs = narrow || medium ? 1000 / 24 : 1000 / 30;

    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power" }) as WebGLRenderingContext | null;
    // without WebGL the CSS wash under the canvas stays as the background
    const fail = () => canvas.remove();
    if (!gl) return fail();
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, `#define OCTAVES ${medium ? 3 : 5}\n${FRAG}`);
    const program = gl.createProgram();
    if (!vs || !fs || !program) return fail();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return fail();
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(program, n);
    const uTime = u("u_time");
    const uRes = u("u_resolution");
    const uScroll = u("u_scroll");

    // the colours are tokens on :root, read once here; a theme switch never has to resolve styles to recolour
    const names = ["u_base", "u_base2", "u_blue", "u_blueHi", "u_gold", "u_goldHi"];
    const style = getComputedStyle(document.documentElement);
    TOKENS.forEach((t, i) => gl.uniform3fv(u(names[i]), readColor(style, t)));
    const isLight = () => document.documentElement.classList.contains("light");

    const resize = () => {
      const w = Math.max(1, Math.round(window.innerWidth * scale));
      const h = Math.max(1, Math.round(window.innerHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
    };
    resize();

    let scroll = 0;
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scroll = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    };
    onScroll();

    const draw = (time: number) => {
      gl.uniform1f(uTime, time);
      gl.uniform1f(uScroll, scroll);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let raf = 0;
    let last = 0;
    let clock = 12; // a representative still for reduced motion
    let prev = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < frameMs) return;
      if (prev) clock += (now - prev) / 1000;
      prev = now;
      last = now;
      draw(clock);
    };
    const start = () => {
      if (reduced || raf || !isLight()) return;
      prev = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    let light = isLight();
    if (light) draw(clock);
    requestAnimationFrame(() => canvas.classList.add("smoke__canvas--shown"));
    start();

    // Mounted once, kept for the life of the page. A theme switch only pauses it (dark) or draws a frame and resumes it
    // (light): no context, shader or buffer is ever created again. The observer runs in a microtask right
    // after the class changes, so the view transition captures the new state with the smoke already drawn.
    const themeWatch = new MutationObserver(() => {
      const next = isLight();
      if (next === light) return;
      light = next;
      if (light) {
        draw(clock);
        start();
      } else {
        stop();
      }
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resize();
        if (light) draw(clock);
      }, 150);
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      themeWatch.disconnect();
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, []);

  return (
    <div ref={hostRef} aria-hidden="true" className={cn("smoke pointer-events-none fixed inset-0 -z-10 overflow-hidden", className)} />
  );
}
