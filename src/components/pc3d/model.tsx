"use client";

import { useEffect, useMemo, useRef, type DependencyList, type ReactNode } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

/*
 * The X Level rig, built from primitives (as the store's original model is) so every part can
 * move on its own. Units: the case is 2.0 long (x, front at -1), 2.2 tall (y), 1.0 deep (z, glass at +0.5).
 */

export type PartId = "glass" | "fans" | "radiator" | "cpu" | "ram" | "gpu" | "board" | "storage" | "psu";

/** Where each part travels in the exploded view (added to its resting position). */
export const EXPLODE: Record<PartId, [number, number, number]> = {
  glass: [0, 0, 1.55],
  fans: [-0.75, 0, 0.15],
  radiator: [0, 0.6, 0.15],
  cpu: [0, 0.12, 0.75],
  ram: [0.25, 0.25, 0.85],
  gpu: [0, -0.18, 1.05],
  board: [0, 0, -0.3],
  storage: [-0.35, -0.05, 0.6],
  psu: [0.25, -0.5, 0.6],
};

/** Resting position of each moving part. */
export const BASE: Record<PartId, [number, number, number]> = {
  glass: [0, 0, 0.5],
  fans: [-0.9, 0.15, 0],
  radiator: [0.1, 0.95, 0],
  cpu: [0.08, 0.5, -0.36],
  ram: [0.5, 0.48, -0.38],
  gpu: [0, -0.24, -0.16],
  board: [0.12, 0.2, -0.46],
  storage: [-0.02, -0.02, -0.43],
  psu: [0.45, -0.86, 0],
};

/** Fan speed scale: 0 under reduced motion. */
export const motionPrefs = { spin: 1 };

const DAMP = 6;

/* ---------- shared materials ---------- */

/** Light tone: the glass is tinted navy and more opaque, so the case stays dark and premium on a pale page. */
const GLASS = { dark: { color: "#2a1d14", opacity: 0.2 }, light: { color: "#0a2140", opacity: 0.42 } } as const;

export type Tone = keyof typeof GLASS;

/** Per-theme lighting colour (the visitor's pick in each theme). */
export type GlowByTone = Record<Tone, string>;

export const readTone = (): Tone => (document.documentElement.classList.contains("light") ? "light" : "dark");

/**
 * Runs `apply` now and again whenever the theme class on <html> changes, without a React render: a theme switch
 * recolours the scene in place instead of re-rendering hundreds of meshes inside the view-transition callback.
 */
export function useThemeEffect(apply: (tone: Tone) => void, deps: DependencyList) {
  useEffect(() => {
    let tone = readTone();
    apply(tone);
    const watch = new MutationObserver(() => {
      const next = readTone();
      if (next === tone) return;
      tone = next;
      apply(next);
    });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => watch.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/**
 * Created once for the life of the canvas. A theme or lighting change recolours them in place (below): new material
 * instances would mean new shader programs and a visible hitch in the middle of the theme switch.
 */
function useMaterials(glows: GlowByTone) {
  const mats = useMemo(() => {
    const tone = readTone();
    const glow = new THREE.Color(glows[tone]);
    return {
      metal: new THREE.MeshStandardMaterial({ color: "#121214", metalness: 0.85, roughness: 0.38 }),
      metalLight: new THREE.MeshStandardMaterial({ color: "#2a2a2e", metalness: 0.9, roughness: 0.3 }),
      plastic: new THREE.MeshStandardMaterial({ color: "#0b0b0c", metalness: 0.2, roughness: 0.6 }),
      rubber: new THREE.MeshStandardMaterial({ color: "#060606", metalness: 0, roughness: 0.9 }),
      blade: new THREE.MeshStandardMaterial({ color: "#18181a", metalness: 0.3, roughness: 0.45, transparent: true, opacity: 0.92 }),
      rgb: new THREE.MeshStandardMaterial({ color: glow, emissive: glow, emissiveIntensity: 2.6, toneMapped: false }),
      rgbSoft: new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
      glass: new THREE.MeshPhysicalMaterial({
        color: GLASS[tone].color,
        metalness: 0,
        roughness: 0.06,
        transparent: true,
        opacity: GLASS[tone].opacity,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.6,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    };
    // the first values only; later ones are applied in place by the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useThemeEffect(
    (tone) => {
      mats.rgb.color.set(glows[tone]);
      mats.rgb.emissive.set(glows[tone]);
      mats.rgbSoft.color.set(glows[tone]);
      mats.glass.color.set(GLASS[tone].color);
      mats.glass.opacity = GLASS[tone].opacity;
    },
    [mats, glows.dark, glows.light]
  );
  return mats;
}

type Mats = ReturnType<typeof useMaterials>;

/* ---------- canvas textures (no font or image downloads) ---------- */

function useCanvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, key = "") {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, key]);
}

const FONT = "800 64px Archivo, 'Arial Black', Arial, sans-serif";

/* ---------- a part: rests, explodes, highlights, reports hover/click ---------- */

function Part({
  id,
  position = [0, 0, 0],
  exploded,
  onHover,
  onSelect,
  children,
}: {
  id: PartId;
  position?: [number, number, number];
  exploded: boolean;
  onHover?: (id: PartId | null) => void;
  onSelect?: (id: PartId) => void;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const base = useMemo(() => new THREE.Vector3(...position), [position]);
  const offset = useMemo(() => new THREE.Vector3(...EXPLODE[id]), [id]);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const k = exploded ? 1 : 0;
    g.position.x = THREE.MathUtils.damp(g.position.x, base.x + offset.x * k, DAMP, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, base.y + offset.y * k, DAMP, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, base.z + offset.z * k, DAMP, dt);
  });
  const interactive = id !== "glass";
  return (
    <group
      ref={ref}
      position={position}
      onPointerOver={
        interactive
          ? (e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              onHover?.(id);
            }
          : undefined
      }
      onPointerOut={interactive ? () => onHover?.(null) : undefined}
      onClick={
        interactive
          ? (e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              onSelect?.(id);
            }
          : undefined
      }
    >
      {children}
    </group>
  );
}

/* ---------- a 120mm fan: frame, glowing ring, spinning blades ---------- */

function Fan({ m, size = 0.42, speed = 6, rotation = [0, 0, 0] as [number, number, number], position = [0, 0, 0] as [number, number, number] }: {
  m: Mats;
  size?: number;
  speed?: number;
  rotation?: [number, number, number];
  position?: [number, number, number];
}) {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rotor.current) rotor.current.rotation.z -= dt * speed * motionPrefs.spin;
  });
  const r = size * 0.44;
  const bar = size * 0.08;
  return (
    <group position={position} rotation={rotation}>
      {/* square frame */}
      {[
        [0, size / 2 - bar / 2, size, bar],
        [0, -size / 2 + bar / 2, size, bar],
        [size / 2 - bar / 2, 0, bar, size],
        [-size / 2 + bar / 2, 0, bar, size],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0]} material={m.plastic}>
          <boxGeometry args={[w, h, 0.05]} />
        </mesh>
      ))}
      {/* RGB ring and its halo */}
      <mesh material={m.rgb} position={[0, 0, 0.028]}>
        <torusGeometry args={[r, size * 0.022, 12, 64]} />
      </mesh>
      <mesh material={m.rgbSoft} position={[0, 0, 0.03]}>
        <ringGeometry args={[r * 0.78, r * 1.22, 64]} />
      </mesh>
      {/* rotor */}
      <group ref={rotor}>
        <mesh material={m.plastic} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[size * 0.12, size * 0.12, 0.05, 24]} />
        </mesh>
        <mesh material={m.rgb} position={[0, 0, 0.027]}>
          <circleGeometry args={[size * 0.05, 24]} />
        </mesh>
        {Array.from({ length: 7 }, (_, i) => (
          <group key={i} rotation={[0, 0, (i / 7) * Math.PI * 2]}>
            <mesh material={m.blade} position={[0, r * 0.55, 0]} rotation={[0.42, 0, 0.2]}>
              <boxGeometry args={[size * 0.13, r * 0.78, 0.006]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/* ---------- the rig ---------- */

// 512px WebP: the emblem is drawn a few hundred pixels wide at most (the PNG originals are 0.1 and 2 MB)
const MARKS = ["/brand/xlevel-mark.webp", "/brand/xlevel-mark-light.webp"];

export function Rig({
  glows,
  exploded,
  hovered,
  onHover,
  onSelect,
}: {
  glows: GlowByTone;
  exploded: boolean;
  hovered: PartId | null;
  onHover: (id: PartId | null) => void;
  onSelect: (id: PartId) => void;
}) {
  const m = useMaterials(glows);
  // the CPU block wears the logo of the current theme (the light emblem is cropped from the light logo). Both load up
  // front: asking for the other one on a theme switch would suspend, and Suspense would unmount the whole scene.
  const marks = useTexture(MARKS, (loaded) => {
    (Array.isArray(loaded) ? loaded : [loaded]).forEach((t) => (t.colorSpace = THREE.SRGBColorSpace));
  });
  const markMat = useRef<THREE.MeshStandardMaterial>(null);
  // the current theme's glow, read when a hover highlights the board
  const glowNow = useRef(glows.dark);
  useThemeEffect(
    (tone) => {
      glowNow.current = glows[tone];
      const mat = markMat.current;
      if (!mat) return;
      // swapping one texture for another needs no shader recompile
      mat.map = mat.emissiveMap = marks[tone === "light" ? 1 : 0];
    },
    [marks, glows.dark, glows.light]
  );

  const pcb = useCanvasTexture(1024, 1200, (ctx) => {
    ctx.fillStyle = "#0e0d0c";
    ctx.fillRect(0, 0, 1024, 1200);
    // traces
    ctx.strokeStyle = "rgba(244,133,9,0.16)";
    ctx.lineWidth = 3;
    let s = 7;
    const rand = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 90; i++) {
      let x = rand() * 1024;
      let y = rand() * 1200;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 4; j++) {
        if (rand() > 0.5) x += (rand() - 0.5) * 260;
        else y += (rand() - 0.5) * 260;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(245,239,230,0.22)";
    ctx.font = FONT.replace("64px", "54px");
    ctx.fillText("X LEVEL  Z-SERIES", 70, 1110);
    ctx.font = "600 30px Arial, sans-serif";
    ctx.fillText("PCIe 5.0 x16", 90, 640);
    ctx.fillText("DDR5", 760, 90);
  });

  const gpuFace = useCanvasTexture(1200, 420, (ctx) => {
    ctx.fillStyle = "#0b0a0a";
    ctx.fillRect(0, 0, 1200, 420);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < 12; i++) ctx.fillRect(40 + i * 95, 40, 60, 6);
    ctx.fillStyle = "#f5efe6";
    ctx.font = FONT.replace("64px", "92px");
    ctx.textBaseline = "middle";
    ctx.fillText("X LEVEL", 360, 230);
  });

  const psuFace = useCanvasTexture(800, 400, (ctx) => {
    ctx.fillStyle = "#121212";
    ctx.fillRect(0, 0, 800, 400);
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * 10);
      ctx.lineTo(800, i * 10);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(245,239,230,0.7)";
    ctx.font = FONT.replace("64px", "56px");
    ctx.fillText("850W GOLD", 60, 230);
  });

  const hl = (id: PartId) => hovered === id;

  return (
    <group>
      {/* ---------- chassis (static) ---------- */}
      <group>
        <mesh position={[0, 0, -0.5]} material={m.metal}>
          <boxGeometry args={[2.0, 2.2, 0.04]} />
        </mesh>
        <mesh position={[0, 1.1, 0]} material={m.metal}>
          <boxGeometry args={[2.04, 0.05, 1.04]} />
        </mesh>
        <mesh position={[0, -1.1, 0]} material={m.metal}>
          <boxGeometry args={[2.04, 0.05, 1.04]} />
        </mesh>
        <mesh position={[1.0, 0, 0]} material={m.metal}>
          <boxGeometry args={[0.04, 2.2, 1.0]} />
        </mesh>
        {/* front pillars and the RGB edge strip */}
        {[0.5, -0.5].map((z) => (
          <mesh key={z} position={[-1.0, 0, z]} material={m.metalLight}>
            <boxGeometry args={[0.05, 2.2, 0.05]} />
          </mesh>
        ))}
        <mesh position={[-0.985, 0, 0.47]} material={m.rgb}>
          <boxGeometry args={[0.012, 2.0, 0.012]} />
        </mesh>
        <mesh position={[0.985, 0, 0.47]} material={m.rgb}>
          <boxGeometry args={[0.012, 2.0, 0.012]} />
        </mesh>
        {/* front glass */}
        <mesh position={[-1.0, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.glass}>
          <planeGeometry args={[1.0, 2.2]} />
        </mesh>
        {/* feet */}
        {[
          [-0.8, -0.4],
          [-0.8, 0.4],
          [0.8, -0.4],
          [0.8, 0.4],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x, -1.16, z]} material={m.rubber}>
            <cylinderGeometry args={[0.07, 0.08, 0.07, 20]} />
          </mesh>
        ))}
        {/* rear exhaust fan */}
        <Fan m={m} size={0.4} position={[0.96, 0.62, 0]} rotation={[0, -Math.PI / 2, 0]} />
      </group>

      {/* ---------- side glass ---------- */}
      <Part id="glass" position={BASE.glass} exploded={exploded}>
        <mesh material={m.glass}>
          <planeGeometry args={[2.0, 2.2]} />
        </mesh>
      </Part>

      {/* ---------- motherboard ---------- */}
      <Part id="board" position={BASE.board} exploded={exploded} onHover={onHover} onSelect={onSelect}>
        <mesh>
          <boxGeometry args={[1.3, 1.5, 0.03]} />
          <meshStandardMaterial map={pcb} metalness={0.4} roughness={0.55} emissive={hl("board") ? glowNow.current : "#000000"} emissiveIntensity={hl("board") ? 0.25 : 0} />
        </mesh>
        {/* VRM heatsinks and PCIe slot */}
        <mesh position={[-0.42, 0.45, 0.07]} material={m.metalLight}>
          <boxGeometry args={[0.16, 0.5, 0.12]} />
        </mesh>
        <mesh position={[-0.05, 0.66, 0.07]} material={m.metalLight}>
          <boxGeometry args={[0.5, 0.12, 0.12]} />
        </mesh>
        <mesh position={[-0.1, -0.33, 0.03]} material={m.plastic}>
          <boxGeometry args={[0.9, 0.05, 0.04]} />
        </mesh>
        <mesh position={[0.35, -0.55, 0.04]} material={m.metalLight}>
          <boxGeometry args={[0.3, 0.26, 0.05]} />
        </mesh>
      </Part>

      {/* ---------- NVMe storage ---------- */}
      <Part id="storage" position={BASE.storage} exploded={exploded} onHover={onHover} onSelect={onSelect}>
        <mesh material={m.metalLight}>
          <boxGeometry args={[0.5, 0.1, 0.02]} />
        </mesh>
        <mesh position={[0, 0, 0.012]} material={hl("storage") ? m.rgb : m.plastic}>
          <boxGeometry args={[0.46, 0.012, 0.004]} />
        </mesh>
      </Part>

      {/* ---------- CPU: AIO pump with the X mark, and its tubes ---------- */}
      <Part id="cpu" position={BASE.cpu} exploded={exploded} onHover={onHover} onSelect={onSelect}>
        <mesh rotation={[Math.PI / 2, 0, 0]} material={m.metal}>
          <cylinderGeometry args={[0.2, 0.2, 0.12, 48]} />
        </mesh>
        <mesh position={[0, 0, 0.062]}>
          <circleGeometry args={[0.16, 48]} />
          <meshStandardMaterial ref={markMat} map={marks[0]} emissiveMap={marks[0]} emissive="#ffffff" emissiveIntensity={hl("cpu") ? 2.2 : 1.4} toneMapped={false} transparent />
        </mesh>
        <mesh position={[0, 0, 0.064]} material={m.rgb}>
          <torusGeometry args={[0.18, 0.012, 10, 64]} />
        </mesh>
        <mesh position={[0, 0, 0.07]} material={m.rgbSoft}>
          <ringGeometry args={[0.13, 0.26, 64]} />
        </mesh>
        {[-0.07, 0.07].map((x) => (
          <mesh key={x} material={m.rubber}>
            <tubeGeometry args={[new THREE.CatmullRomCurve3([new THREE.Vector3(x, 0.15, 0.02), new THREE.Vector3(x + 0.05, 0.38, 0.25), new THREE.Vector3(x + 0.2, 0.46, 0.34)]), 24, 0.028, 10, false]} />
          </mesh>
        ))}
      </Part>

      {/* ---------- top radiator with two fans ---------- */}
      <Part id="radiator" position={BASE.radiator} exploded={exploded} onHover={onHover} onSelect={onSelect}>
        <mesh material={m.metal}>
          <boxGeometry args={[1.3, 0.1, 0.55]} />
        </mesh>
        {[-0.3, 0.3].map((x) => (
          <Fan key={x} m={m} size={0.48} position={[x, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]} speed={5} />
        ))}
      </Part>

      {/* ---------- RAM ---------- */}
      <Part id="ram" position={BASE.ram} exploded={exploded} onHover={onHover} onSelect={onSelect}>
        {[0, 0.075, 0.15, 0.225].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh material={m.metal}>
              <boxGeometry args={[0.04, 0.6, 0.14]} />
            </mesh>
            <mesh position={[0, 0, 0.08]} material={m.rgb}>
              <boxGeometry args={[0.042, 0.6, 0.02]} />
            </mesh>
          </group>
        ))}
      </Part>

      {/* ---------- GPU ---------- */}
      <Part id="gpu" position={BASE.gpu} exploded={exploded} onHover={onHover} onSelect={onSelect}>
        <mesh material={m.metal}>
          <boxGeometry args={[1.2, 0.17, 0.56]} />
        </mesh>
        {/* face toward the glass, with the X Level name */}
        <mesh position={[0, 0, 0.282]}>
          <planeGeometry args={[1.2, 0.17]} />
          <meshStandardMaterial map={gpuFace} metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.07, 0.285]} material={m.rgb}>
          <boxGeometry args={[1.12, 0.01, 0.006]} />
        </mesh>
        <mesh position={[0, -0.07, 0.285]} material={hl("gpu") ? m.rgb : m.metalLight}>
          <boxGeometry args={[1.12, 0.006, 0.006]} />
        </mesh>
        {[-0.3, 0.3].map((x) => (
          <Fan key={x} m={m} size={0.4} position={[x, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]} speed={7} />
        ))}
        {/* bracket */}
        <mesh position={[0.6, 0, -0.02]} material={m.metalLight}>
          <boxGeometry args={[0.02, 0.26, 0.6]} />
        </mesh>
      </Part>

      {/* ---------- front intake fans ---------- */}
      <Part id="fans" position={BASE.fans} exploded={exploded} onHover={onHover} onSelect={onSelect}>
        {[0.55, 0, -0.55].map((y) => (
          <Fan key={y} m={m} size={0.5} position={[0, y, 0]} rotation={[0, Math.PI / 2, 0]} speed={hl("fans") ? 12 : 6} />
        ))}
      </Part>

      {/* ---------- PSU ---------- */}
      <Part id="psu" position={BASE.psu} exploded={exploded} onHover={onHover} onSelect={onSelect}>
        <mesh material={m.metal}>
          <boxGeometry args={[0.85, 0.4, 0.75]} />
        </mesh>
        <mesh position={[0, 0, 0.377]}>
          <planeGeometry args={[0.85, 0.4]} />
          <meshStandardMaterial map={psuFace} metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.205, 0.3]} material={hl("psu") ? m.rgb : m.metalLight}>
          <boxGeometry args={[0.8, 0.008, 0.01]} />
        </mesh>
        <mesh material={m.rubber}>
          <tubeGeometry args={[new THREE.CatmullRomCurve3([new THREE.Vector3(-0.3, 0.2, 0.1), new THREE.Vector3(-0.55, 0.5, 0.05), new THREE.Vector3(-0.55, 1.0, -0.2)]), 24, 0.03, 10, false]} />
        </mesh>
      </Part>
    </group>
  );
}
