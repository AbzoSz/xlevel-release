/*
 * A small additive ember/spark emitter for the intro. One canvas, one rAF loop,
 * a hard particle cap, devicePixelRatio capped at 2, paused while the tab is hidden.
 */

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  kind: 0 | 1; // 0 ember (soft, rising), 1 spark (streak, falling)
};

const MAX_PARTICLES = 240;
const TAU = Math.PI * 2;

export type FireEmitter = {
  /** Emit from a point this frame. `rate` is particles per 16ms; dir is the travel direction of the stroke. */
  emitAt: (x: number, y: number, dirX: number, dirY: number, rate: number) => void;
  burst: (x: number, y: number, count: number) => void;
  stop: () => void;
  destroy: () => void;
};

export function createFire(canvas: HTMLCanvasElement, onTick?: (t: number) => void): FireEmitter {
  // colour ramps come from the theme (intro.css): young → dying, for falling sparks and rising embers
  const style = getComputedStyle(canvas);
  const ramp = (name: string, fallback: number[]) => {
    const v = style.getPropertyValue(name).trim().split(/\s+/).map(Number);
    return v.length === 3 && v.every((n) => Number.isFinite(n)) ? v : fallback;
  };
  const SPARK = [ramp("--xl-spark-young", [255, 235, 150]), ramp("--xl-spark-old", [255, 65, 0])];
  const EMBER = [ramp("--xl-ember-young", [255, 235, 150]), ramp("--xl-ember-old", [255, 65, 0])];
  const ctx = canvas.getContext("2d", { alpha: true })!;
  const pool: Particle[] = [];
  let raf = 0;
  let last = performance.now();
  let running = true;
  let dpr = 1;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
  };
  resize();
  window.addEventListener("resize", resize);

  const spawn = (x: number, y: number, dirX: number, dirY: number, kind: 0 | 1) => {
    if (pool.length >= MAX_PARTICLES) pool.shift();
    // sparks fly back along the stroke and outwards; embers drift up
    const spread = (Math.random() - 0.5) * 2.4;
    const nx = -dirY;
    const ny = dirX;
    const speed = kind === 1 ? 2.2 + Math.random() * 4.2 : 0.4 + Math.random() * 1.2;
    pool.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: (-dirX * 0.6 + nx * spread) * speed,
      vy: (-dirY * 0.6 + ny * spread) * speed - (kind === 0 ? 0.6 : 0),
      life: 0,
      max: kind === 1 ? 260 + Math.random() * 320 : 600 + Math.random() * 700,
      size: kind === 1 ? 1 + Math.random() * 1.4 : 1.6 + Math.random() * 2.8,
      kind,
    });
  };

  const frame = (now: number) => {
    const dt = Math.min(now - last, 48);
    last = now;
    onTick?.(now);
    const w = canvas.width;
    const h = canvas.height;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    const k = dt / 16;
    for (let i = pool.length - 1; i >= 0; i--) {
      const p = pool[i];
      p.life += dt;
      if (p.life >= p.max) {
        pool.splice(i, 1);
        continue;
      }
      const t = p.life / p.max;
      if (p.kind === 1) {
        p.vy += 0.09 * k; // sparks fall
        p.vx *= 0.985;
      } else {
        p.vy -= 0.012 * k; // embers rise and wander
        p.vx += (Math.random() - 0.5) * 0.08 * k;
      }
      const px = p.x;
      const py = p.y;
      p.x += p.vx * k;
      p.y += p.vy * k;
      // hot and pale when young, the theme's colour as it cools (molten → char red in dark; blue or gold in light)
      const [young, old] = p.kind === 1 ? SPARK : EMBER;
      const [r, g, bl] = young.map((c, i) => Math.round(c + (old[i] - c) * t));
      const a = (1 - t) * (p.kind === 1 ? 0.95 : 0.7);
      ctx.strokeStyle = ctx.fillStyle = `rgba(${r},${g},${bl},${a})`;
      if (p.kind === 1) {
        ctx.lineWidth = p.size * dpr;
        ctx.beginPath();
        ctx.moveTo(px * dpr, py * dpr);
        ctx.lineTo((p.x + p.vx * 1.6) * dpr, (p.y + p.vy * 1.6) * dpr);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x * dpr, p.y * dpr, p.size * (1 - t * 0.5) * dpr, 0, TAU);
        ctx.fill();
      }
    }
    if (running || pool.length) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  const onVisibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener("visibilitychange", onVisibility);

  return {
    emitAt(x, y, dirX, dirY, rate) {
      const n = rate * (0.6 + Math.random() * 0.8);
      for (let i = 0; i < n; i++) spawn(x, y, dirX, dirY, Math.random() < 0.55 ? 1 : 0);
    },
    burst(x, y, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU;
        spawn(x, y, Math.cos(a), Math.sin(a), Math.random() < 0.7 ? 1 : 0);
      }
    },
    stop() {
      running = false;
    },
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      pool.length = 0;
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
