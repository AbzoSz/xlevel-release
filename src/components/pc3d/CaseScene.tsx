"use client";

/* A react-three-fiber scene: three.js objects (materials, meshes, refs to them) are mutated every frame in useFrame,
   outside React's render. The React Compiler's immutability and refs rules model React state and don't apply here. */
/* eslint-disable react-hooks/immutability, react-hooks/refs */

import { forwardRef, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, PerformanceMonitor, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Layers, Rotate3d, X } from "lucide-react";
import { Link } from "@/i18n/navigation";

/*
 * The hero's PC: a tempered-glass case built from primitives (no model file to download), lit by a small baked
 * environment of soft boxes so the metal and glass read as real. Drag to turn it; "Explore the build" pulls the parts
 * apart and pins a card to each one, showing the product the store sells for that part.
 */

export type CasePartKey = "gpu" | "cooler" | "ram" | "motherboard" | "psu" | "fans";

/** One card per part; `title`/`price`/`image` are empty when no product backs that part. */
export type CasePart = { key: CasePartKey; label: string; title: string | null; price: string | null; image: string | null; href: string };

export type CaseSceneText = { dragHint: string; explore: string; close: string; browse: string; canvasLabel: string };

/* case size in scene units: width (side to side), height, depth (front to back), panel thickness */
const W = 0.95;
const H = 2;
const D = 1.95;
const T = 0.035;

/** Where each part slides to when the build opens (`off`), and the point its card's line attaches to (`anchor`). */
const EXPLODE: Record<CasePartKey, { off: [number, number, number]; anchor: [number, number, number] }> = {
  fans: { off: [0.12, 0, 0.62], anchor: [0, 0.1, 0.9] },
  motherboard: { off: [-0.55, 0.05, 0], anchor: [-0.38, 0.75, -0.6] },
  cooler: { off: [0.28, 0.5, 0], anchor: [0.05, 0.92, -0.1] },
  ram: { off: [0.5, 0.28, 0.12], anchor: [-0.25, 0.55, 0.05] },
  gpu: { off: [0.75, -0.05, 0.05], anchor: [0.05, -0.08, -0.3] },
  psu: { off: [0.25, -0.5, 0], anchor: [0, -0.78, 0.1] },
};
const PART_KEYS = Object.keys(EXPLODE) as CasePartKey[];

const smooth = (x: number) => x * x * (3 - 2 * x);

/* ---------- canvas textures, drawn once and shared ---------- */

const textures = new Map<string, THREE.CanvasTexture>();
function canvasTexture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const hit = textures.get(key);
  if (hit) return hit;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textures.set(key, tex);
  return tex;
}

const wordmark = () =>
  canvasTexture("wordmark", 1024, 256, (c) => {
    c.fillStyle = "#ffffff";
    c.font = "900 150px 'Orbitron', 'Arial Black', sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("X LEVEL", 512, 136);
  });

const radialGlow = (key: string, mid: number) =>
  canvasTexture(key, 256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, `rgba(255,255,255,${mid})`);
    g.addColorStop(0.6, "rgba(255,255,255,0.08)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });

/** The motherboard's face: dark PCB, a faint grid, traces from a seeded random walk, the slots and a silkscreen. */
const pcbTexture = () =>
  canvasTexture("pcb", 1024, 1024, (c) => {
    c.fillStyle = "#0b0d12";
    c.fillRect(0, 0, 1024, 1024);
    c.strokeStyle = "rgba(255,255,255,0.025)";
    for (let i = 0; i < 1024; i += 32) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, 1024);
      c.moveTo(0, i);
      c.lineTo(1024, i);
      c.stroke();
    }
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.lineCap = "round";
    for (let i = 0; i < 140; i++) {
      c.strokeStyle = `rgba(150,170,210,${0.05 + rand() * 0.08})`;
      c.lineWidth = 1 + rand() * 2;
      let x = rand() * 1024;
      let y = rand() * 1024;
      c.beginPath();
      c.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        if (rand() > 0.5) x += (rand() - 0.5) * 300;
        else y += (rand() - 0.5) * 300;
        c.lineTo(x, y);
      }
      c.stroke();
      c.fillStyle = "rgba(200,210,230,0.18)";
      c.beginPath();
      c.arc(x, y, 2.5, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#1b1f29";
    [620, 760, 880].forEach((y) => c.fillRect(120, y, 620, 26));
    c.fillStyle = "rgba(255,255,255,0.08)";
    [620, 760, 880].forEach((y) => c.fillRect(120, y + 10, 620, 4));
    c.fillStyle = "rgba(255,255,255,0.22)";
    c.font = "700 34px Arial, sans-serif";
    c.fillText("X LEVEL  Z-SERIES", 110, 1000);
    c.font = "600 18px Arial, sans-serif";
    c.fillText("PCIe 5.0 x16", 120, 610);
    c.fillText("DDR5 DIMM", 840, 120);
  });

/** Perforated dust-filter mesh for the top panel and PSU shroud. */
const meshTexture = () => {
  const tex = canvasTexture("mesh", 128, 128, (c) => {
    c.fillStyle = "#15171d";
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = "#050608";
    for (let y = 0; y < 128; y += 16)
      for (let x = (y / 16) % 2 ? 8 : 0; x < 128; x += 16) {
        c.beginPath();
        c.arc(x + 4, y + 8, 5, 0, Math.PI * 2);
        c.fill();
      }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
};

/** The pump cap: a dark disc with a ring and the X. */
const emblemTexture = () =>
  canvasTexture("emblem", 256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, "#1a1d26");
    g.addColorStop(1, "#07080b");
    c.fillStyle = g;
    c.beginPath();
    c.arc(128, 128, 128, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "rgba(255,255,255,0.12)";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(128, 128, 100, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = "#ffffff";
    c.font = "900 120px 'Orbitron', 'Arial Black', sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("X", 128, 136);
  });

/* ---------- materials and shared geometry ---------- */

function useMaterials(rgbColor: string) {
  const mats = useMemo(() => {
    const rgb = new THREE.Color(rgbColor);
    // the second lighting colour sits a little round the hue wheel (blue → violet)
    const accent = rgb.clone().offsetHSL(0.12, 0, 0);
    const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
    return {
      shell: std({ color: "#111319", metalness: 0.75, roughness: 0.32, transparent: true }),
      shellInner: std({ color: "#060709", metalness: 0.1, roughness: 0.85, envMapIntensity: 0.15 }),
      mesh: std({ map: meshTexture(), metalness: 0.5, roughness: 0.6, transparent: true }),
      glass: new THREE.MeshPhysicalMaterial({
        color: "#1c2233",
        metalness: 0,
        roughness: 0.04,
        transparent: true,
        opacity: 0.16,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.3,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      frame: std({ color: "#07080b", metalness: 0.6, roughness: 0.4, transparent: true }),
      pcb: std({ map: pcbTexture(), metalness: 0.35, roughness: 0.55 }),
      metal: std({ color: "#8a919c", metalness: 0.95, roughness: 0.28 }),
      darkMetal: std({ color: "#1d2028", metalness: 0.85, roughness: 0.3 }),
      plastic: std({ color: "#121318", metalness: 0.3, roughness: 0.45 }),
      gpuShroud: std({ color: "#1a1c23", metalness: 0.8, roughness: 0.28 }),
      blade: std({ color: "#16181f", metalness: 0.1, roughness: 0.45, transparent: true, opacity: 0.92 }),
      cable: std({ color: "#0c0d10", metalness: 0.1, roughness: 0.8 }),
      // the lighting itself: unlit and outside tone mapping, so it stays saturated and reads as emitted light
      rgb: new THREE.MeshBasicMaterial({ color: rgb.clone(), toneMapped: false }),
      rgbAccent: new THREE.MeshBasicMaterial({ color: accent.clone(), toneMapped: false }),
      glow: new THREE.MeshBasicMaterial({
        map: radialGlow("glow", 0.45),
        color: rgb.clone(),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      logo: new THREE.MeshBasicMaterial({ map: wordmark(), transparent: true, toneMapped: false, opacity: 0.92 }),
      logoRgb: new THREE.MeshBasicMaterial({ map: wordmark(), color: rgb.clone(), transparent: true, toneMapped: false }),
      emblem: std({ map: emblemTexture(), metalness: 0.4, roughness: 0.25 }),
      base: { rgb, accent },
    };
  }, [rgbColor]);
  useEffect(
    () => () => {
      for (const m of Object.values(mats)) if (m instanceof THREE.Material) m.dispose();
    },
    [mats]
  );
  return mats;
}
type Mats = ReturnType<typeof useMaterials>;

/** A 120mm fan: frame with corner pads, two lit rings, nine curved blades and a lit hub ring. */
function useFanGeometry() {
  const geo = useMemo(() => {
    const blades: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++) {
      const b = new THREE.BoxGeometry(0.17, 0.006, 0.075);
      b.translate(0.105, 0, 0);
      b.rotateX(0.38);
      b.rotateY((i / 9) * Math.PI * 2);
      blades.push(b);
    }
    const blade = mergeGeometries([...blades, new THREE.CylinderGeometry(0.055, 0.055, 0.03, 28)])!;
    blade.rotateX(Math.PI / 2);
    const s = 0.48;
    const bar = 0.035;
    const frameParts = [
      new THREE.BoxGeometry(s, bar, 0.05).translate(0, s / 2 - bar / 2, 0),
      new THREE.BoxGeometry(s, bar, 0.05).translate(0, -s / 2 + bar / 2, 0),
      new THREE.BoxGeometry(bar, s, 0.05).translate(s / 2 - bar / 2, 0, 0),
      new THREE.BoxGeometry(bar, s, 0.05).translate(-s / 2 + bar / 2, 0, 0),
    ];
    for (const [x, y] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      frameParts.push(new THREE.BoxGeometry(0.07, 0.07, 0.05).translate((x * 0.41) / 2, (y * 0.41) / 2, 0));
    return {
      blade,
      frame: mergeGeometries(frameParts)!,
      ring: new THREE.TorusGeometry(0.215, 0.011, 10, 64),
      hubRing: new THREE.TorusGeometry(0.07, 0.006, 8, 40),
    };
  }, []);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);
  return geo;
}
type FanGeo = ReturnType<typeof useFanGeometry>;

const Fan = forwardRef<
  THREE.Group,
  { position: [number, number, number]; rotation?: [number, number, number]; scale?: number; mats: Mats; geo: FanGeo; ringMat?: THREE.Material }
>(function Fan({ position, rotation, scale = 1, mats, geo, ringMat }, ref) {
  const ring = ringMat ?? mats.rgb;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geo.frame} material={mats.plastic} />
      <mesh geometry={geo.ring} material={ring} position={[0, 0, 0.02]} />
      <mesh geometry={geo.ring} material={ring} position={[0, 0, -0.02]} />
      <group ref={ref} userData={{ spin: true }}>
        <mesh geometry={geo.blade} material={mats.blade} />
        <mesh geometry={geo.hubRing} material={ring} position={[0, 0, 0.018]} />
      </group>
    </group>
  );
});

function Cable({ points, radius = 0.016, material }: { points: [number, number, number][]; radius?: number; material: THREE.Material }) {
  const geometry = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 48, radius, 10, false), [points, radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={material} />;
}

/* ---------- the case ---------- */

type PartHandlers = {
  onPartOver: (key: CasePartKey) => void;
  onPartOut: (key: CasePartKey) => void;
  onPartClick: (key: CasePartKey, dragDistance: number) => void;
};

function PCCase({
  rgbColor,
  explodeRef,
  hoveredRef,
  reducedMotion,
  onPartOver,
  onPartOut,
  onPartClick,
}: { rgbColor: string; explodeRef: React.RefObject<number>; hoveredRef: React.RefObject<CasePartKey | null>; reducedMotion: boolean } & PartHandlers) {
  const m = useMaterials(rgbColor);
  const fan = useFanGeometry();
  const partRefs = useRef<Partial<Record<CasePartKey, THREE.Group>>>({});
  const sidePanel = useRef<THREE.Group>(null);
  const topPanel = useRef<THREE.Group>(null);
  const frontPanel = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  const spinners = useRef<THREE.Object3D[]>([]);
  const time = useRef(0);

  useEffect(() => {
    const list: THREE.Object3D[] = [];
    root.current?.traverse((o) => o.userData.spin && list.push(o));
    spinners.current = list;
  }, []);

  const fading = useMemo(() => [m.shell, m.mesh, m.frame], [m]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    time.current += dt;
    const t = time.current;
    const raw = explodeRef.current ?? 0;
    const e = smooth(raw);
    // fans slow down as the build opens, so the blades can be seen
    const spin = reducedMotion ? 1.2 : 7 - 4 * e;
    for (const s of spinners.current) s.rotation.z += dt * spin;

    // the lighting breathes and drifts a little in hue
    const pulse = reducedMotion ? 1 : 0.82 + 0.18 * Math.sin(t * 1.6);
    const drift = reducedMotion ? 0 : 0.035 * Math.sin(t * 0.35);
    m.rgb.color.copy(m.base.rgb).offsetHSL(drift, 0, 0).multiplyScalar(pulse);
    m.rgbAccent.color.copy(m.base.accent).offsetHSL(-drift, 0, 0).multiplyScalar(pulse);
    m.logoRgb.color.copy(m.rgb.color);
    m.glow.opacity = 0.35 + 0.25 * pulse;

    for (const key of PART_KEYS) {
      const g = partRefs.current[key];
      if (!g) continue;
      const [x, y, z] = EXPLODE[key].off;
      g.position.set(x * e, y * e, z * e);
      const lifted = hoveredRef.current === key && raw > 0.5;
      g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, lifted ? 1.045 : 1, 10, dt));
    }
    // the side and top panels slide off, the front swings forward, and the shell fades back
    if (sidePanel.current) {
      sidePanel.current.position.x = 0.9 * e;
      sidePanel.current.visible = e < 0.98;
    }
    if (topPanel.current) topPanel.current.position.y = 0.9 * e;
    if (frontPanel.current) frontPanel.current.position.z = 1.1 * e;
    const shellOpacity = 1 - 0.85 * e;
    for (const mat of fading) mat.opacity = shellOpacity;
    m.glass.opacity = 0.16 * (1 - e);

    // rises into place on load, then floats gently
    if (root.current) {
      const intro = 1 - Math.pow(1 - Math.min(t / 1.4, 1), 3);
      root.current.position.y = -(1 - intro) * 0.25 + (reducedMotion ? 0 : 0.012 * Math.sin(t * 0.9));
      root.current.scale.setScalar(0.94 + 0.06 * intro);
    }
  });

  const part = (key: CasePartKey) => ({
    ref: (g: THREE.Group | null) => {
      if (g) partRefs.current[key] = g;
    },
    onPointerOver: (ev: ThreeEvent<PointerEvent>) => {
      ev.stopPropagation();
      onPartOver(key);
    },
    onPointerOut: () => onPartOut(key),
    onClick: (ev: ThreeEvent<MouseEvent>) => {
      ev.stopPropagation();
      onPartClick(key, ev.delta);
    },
  });

  // the motherboard tray's face (x), the case's inner width and depth, and the top of the PSU shroud
  const tray = -W / 2 + T + 0.012;
  const innerW = W - 2 * T;
  const innerD = D - 2 * T;
  const shroudTop = -H / 2 + 0.36;

  return (
    <group ref={root}>
      {/* shell: back wall, floor, rear panel, feet */}
      <group>
        <RoundedBox args={[T, H, D]} radius={0.012} smoothness={2} position={[-W / 2 + T / 2, 0, 0]} material={m.shell} />
        <RoundedBox args={[W, T, D]} radius={0.012} smoothness={2} position={[0, -H / 2 + T / 2, 0]} material={m.shell} />
        {[
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ].map(([x, z], i) => (
          <mesh key={i} position={[x * (W / 2 - 0.1), -H / 2 - 0.03, z * (D / 2 - 0.18)]} material={m.darkMetal}>
            <cylinderGeometry args={[0.06, 0.07, 0.06, 20]} />
          </mesh>
        ))}
        <RoundedBox args={[W, H, T]} radius={0.012} smoothness={2} position={[0, 0, -D / 2 + T / 2]} material={m.shell} />
        {/* rear I/O shield and expansion slot covers */}
        <mesh position={[tray + 0.09, 0.62, -D / 2 + T + 0.002]} material={m.darkMetal}>
          <boxGeometry args={[0.12, 0.42, 0.004]} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0.05, -0.05 - i * 0.075, -D / 2 + T + 0.002]} material={m.metal}>
            <boxGeometry args={[0.38, 0.035, 0.004]} />
          </mesh>
        ))}
        <group ref={topPanel}>
          <RoundedBox args={[W, T, D]} radius={0.012} smoothness={2} position={[0, H / 2 - T / 2, 0]} material={m.shell} />
          <mesh position={[0.03, H / 2 + 0.001, -0.05]} rotation={[-Math.PI / 2, 0, 0]} material={m.mesh}>
            <planeGeometry args={[W - 0.24, D - 0.4]} />
          </mesh>
        </group>
        {/* front: glass between two pillars, light strips up both edges, the wordmark on the bottom rail */}
        <group ref={frontPanel}>
          <mesh position={[0, 0, D / 2 - 0.004]} material={m.glass}>
            <planeGeometry args={[W - 0.02, H - 0.02]} />
          </mesh>
          <RoundedBox args={[0.035, H, 0.035]} radius={0.01} smoothness={2} position={[W / 2 - 0.0175, 0, D / 2 - 0.0175]} material={m.shell} />
          <RoundedBox args={[0.05, H, 0.035]} radius={0.01} smoothness={2} position={[-W / 2 + 0.025, 0, D / 2 - 0.0175]} material={m.shell} />
          <RoundedBox args={[W, 0.06, 0.035]} radius={0.01} smoothness={2} position={[0, -H / 2 + 0.03, D / 2 - 0.0175]} material={m.shell} />
          <mesh position={[W / 2 - 0.0175, 0, D / 2 + 0.001]} material={m.rgb}>
            <boxGeometry args={[0.008, H - 0.16, 0.004]} />
          </mesh>
          <mesh position={[-W / 2 + 0.03, 0, D / 2 + 0.001]} material={m.rgbAccent}>
            <boxGeometry args={[0.008, H - 0.16, 0.004]} />
          </mesh>
          <mesh position={[0, -H / 2 + 0.03, D / 2 + 0.002]} material={m.logo} scale={[0.3, 0.075, 1]}>
            <planeGeometry />
          </mesh>
        </group>
        {/* the tempered-glass side panel in its frame */}
        <group ref={sidePanel}>
          <mesh position={[W / 2 - 0.004, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.glass}>
            <planeGeometry args={[D - 0.02, H - 0.02]} />
          </mesh>
          {[H / 2 - 0.025, -H / 2 + 0.025].map((y) => (
            <mesh key={`h${y}`} position={[W / 2 - 0.002, y, 0]} rotation={[0, Math.PI / 2, 0]} material={m.frame}>
              <planeGeometry args={[D - 0.02, 0.05]} />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={`v${s}`} position={[W / 2 - 0.002, 0, s * (D / 2 - 0.035)]} rotation={[0, Math.PI / 2, 0]} material={m.frame}>
              <planeGeometry args={[0.05, H - 0.02]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* the build's own light spilling onto the parts */}
      <pointLight position={[0.15, 0.35, 0.2]} color={rgbColor} intensity={2.2} distance={2.6} decay={1.6} />
      <pointLight position={[0.2, -0.45, 0.5]} color={m.base.accent} intensity={1.2} distance={1.8} decay={1.6} />

      <group {...part("motherboard")}>
        <mesh position={[tray, 0.25, -0.2]} rotation={[0, Math.PI / 2, 0]} material={m.pcb}>
          <boxGeometry args={[1.32, 1.32, 0.018]} />
        </mesh>
        {/* VRM heatsinks, the I/O cover with its light bar, the chipset heatsink with the wordmark, a PCIe slot and DIMM slots */}
        <RoundedBox args={[0.07, 0.12, 0.42]} radius={0.01} position={[tray + 0.045, 0.82, -0.42]} material={m.darkMetal} />
        <RoundedBox args={[0.07, 0.4, 0.1]} radius={0.01} position={[tray + 0.045, 0.55, -0.74]} material={m.darkMetal} />
        <RoundedBox args={[0.09, 0.42, 0.14]} radius={0.015} position={[tray + 0.055, 0.62, -0.8]} material={m.plastic} />
        <mesh position={[tray + 0.101, 0.62, -0.735]} material={m.rgbAccent}>
          <boxGeometry args={[0.004, 0.36, 0.008]} />
        </mesh>
        <RoundedBox args={[0.035, 0.22, 0.24]} radius={0.01} position={[tray + 0.025, -0.18, 0.18]} material={m.darkMetal} />
        <mesh position={[tray + 0.044, -0.18, 0.18]} rotation={[0, Math.PI / 2, 0]} material={m.logoRgb}>
          <planeGeometry args={[0.2, 0.05]} />
        </mesh>
        <mesh position={[tray + 0.016, 0, -0.22]} material={m.darkMetal}>
          <boxGeometry args={[0.008, 0.06, 0.42]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[tray + 0.016, 0.52, i * 0.045]} material={m.plastic}>
            <boxGeometry args={[0.012, 0.6, 0.016]} />
          </mesh>
        ))}
      </group>

      <group {...part("cooler")}>
        {/* AIO pump on the CPU, the radiator and its two fans under the roof, and the two hoses between them */}
        <mesh position={[tray + 0.06, 0.55, -0.36]} rotation={[0, 0, Math.PI / 2]} material={m.darkMetal}>
          <cylinderGeometry args={[0.13, 0.135, 0.09, 48]} />
        </mesh>
        <mesh position={[tray + 0.107, 0.55, -0.36]} rotation={[0, Math.PI / 2, 0]} material={m.emblem}>
          <circleGeometry args={[0.11, 48]} />
        </mesh>
        <mesh position={[tray + 0.106, 0.55, -0.36]} rotation={[0, Math.PI / 2, 0]} material={m.rgb}>
          <torusGeometry args={[0.118, 0.008, 10, 64]} />
        </mesh>
        <mesh position={[tray + 0.112, 0.55, -0.36]} rotation={[0, Math.PI / 2, 0]} material={m.glow} scale={0.55}>
          <planeGeometry />
        </mesh>
        <RoundedBox args={[0.5, 0.06, 1.12]} radius={0.01} position={[0.04, H / 2 - T - 0.05, -0.12]} material={m.darkMetal} />
        {[-0.4, 0.16].map((z) => (
          <Fan key={z} position={[0.04, H / 2 - T - 0.11, z]} rotation={[Math.PI / 2, 0, 0]} scale={0.98} mats={m} geo={fan} />
        ))}
        <Cable points={HOSE_A} material={m.cable} />
        <Cable points={HOSE_B} material={m.cable} />
      </group>

      <group {...part("ram")}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[tray + 0.085, 0.52, i * 0.045]}>
            <RoundedBox args={[0.15, 0.58, 0.014]} radius={0.004} smoothness={2} material={m.darkMetal} />
            <mesh position={[0.006, 0.305, 0]} material={i % 2 ? m.rgbAccent : m.rgb}>
              <boxGeometry args={[0.14, 0.03, 0.016]} />
            </mesh>
          </group>
        ))}
      </group>

      <group {...part("gpu")}>
        <group position={[tray + 0.24, -0.08, -0.3]}>
          <RoundedBox args={[0.44, 0.14, 1.05]} radius={0.03} smoothness={3} material={m.gpuShroud} />
          {/* shroud accents, backplate, top wordmark, the edge light strips, three fans and the bracket */}
          <mesh position={[0.221, 0.03, -0.3]} rotation={[0.35, 0, 0]} material={m.metal}>
            <boxGeometry args={[0.004, 0.02, 0.3]} />
          </mesh>
          <mesh position={[0.221, 0.03, 0.32]} rotation={[-0.35, 0, 0]} material={m.metal}>
            <boxGeometry args={[0.004, 0.02, 0.3]} />
          </mesh>
          <mesh position={[0.222, -0.062, 0]} material={m.rgbAccent}>
            <boxGeometry args={[0.004, 0.006, 1]} />
          </mesh>
          <mesh position={[0, 0.074, 0]} material={m.darkMetal}>
            <boxGeometry args={[0.42, 0.008, 1.02]} />
          </mesh>
          <mesh position={[0, 0.079, 0.1]} rotation={[-Math.PI / 2, 0, 0]} material={m.logo}>
            <planeGeometry args={[0.32, 0.08]} />
          </mesh>
          <mesh position={[0.222, 0, 0]} material={m.rgb}>
            <boxGeometry args={[0.004, 0.012, 0.96]} />
          </mesh>
          <mesh position={[0.223, -0.035, 0.05]} rotation={[0, Math.PI / 2, 0]} material={m.logoRgb}>
            <planeGeometry args={[0.46, 0.08]} />
          </mesh>
          {[-0.33, 0, 0.33].map((z) => (
            <Fan key={z} position={[0, -0.075, z]} rotation={[Math.PI / 2, 0, 0]} scale={0.62} mats={m} geo={fan} />
          ))}
          <mesh position={[-0.02, -0.02, -0.535]} material={m.metal}>
            <boxGeometry args={[0.42, 0.16, 0.01]} />
          </mesh>
          <mesh position={[0.05, -0.08, 0]} material={m.glow} rotation={[Math.PI / 2, 0, 0]} scale={[0.6, 1.2, 1]}>
            <planeGeometry />
          </mesh>
        </group>
        <Cable points={[[0.12, -0.02, 0.2], [0.14, -0.04, 0.3], [0.14, shroudTop + 0.02, 0.34]]} material={m.cable} />
      </group>

      <group {...part("psu")}>
        {/* the PSU shroud along the floor, with the wordmark on its side, a mesh vent, a light strip and the main cable */}
        <RoundedBox
          args={[innerW - 0.01, shroudTop + H / 2 - T, innerD - 0.6]}
          radius={0.02}
          smoothness={2}
          position={[0, (shroudTop + (-H / 2 + T)) / 2, -0.28]}
          material={m.shellInner}
        />
        <mesh position={[W / 2 - T - 0.008, (shroudTop + (-H / 2 + T)) / 2 + 0.02, -0.25]} rotation={[0, Math.PI / 2, 0]} material={m.logo}>
          <planeGeometry args={[0.72, 0.18]} />
        </mesh>
        <mesh position={[0.05, shroudTop + 0.002, 0.15]} rotation={[-Math.PI / 2, 0, 0]} material={m.mesh}>
          <planeGeometry args={[0.5, 0.42]} />
        </mesh>
        <mesh position={[W / 2 - T - 0.01, shroudTop - 0.02, -0.28]} material={m.rgb}>
          <boxGeometry args={[0.006, 0.01, innerD - 0.7]} />
        </mesh>
        <Cable points={[[tray + 0.09, shroudTop, 0.5], [tray + 0.08, -0.1, 0.5], [tray + 0.05, 0.3, 0.47]]} radius={0.03} material={m.cable} />
      </group>

      <group {...part("fans")}>
        {/* three intake fans behind the front glass (the middle one in the accent colour) and one exhaust */}
        {[0.6, 0.06, -0.48].map((y, i) => (
          <Fan key={y} position={[0, y, D / 2 - 1.4 * T - 0.06]} mats={m} geo={fan} ringMat={i === 1 ? m.rgbAccent : m.rgb} />
        ))}
        <Fan position={[0.06, 0.62, -D / 2 + T + 0.05]} mats={m} geo={fan} />
        <mesh position={[0, 0.06, D / 2 - 0.14]} material={m.glow} scale={[0.9, 1.9, 1]}>
          <planeGeometry />
        </mesh>
      </group>
    </group>
  );
}

const HOSE_A: [number, number, number][] = [
  [-W / 2 + T + 0.112, 0.62, -0.28],
  [0.12, 0.72, -0.1],
  [0.2, 0.86, 0.32],
  [0.2, H / 2 - T - 0.07, 0.42],
];
const HOSE_B: [number, number, number][] = [
  [-W / 2 + T + 0.112, 0.5, -0.27],
  [0.18, 0.62, -0.02],
  [0.27, 0.84, 0.36],
  [0.27, H / 2 - T - 0.07, 0.44],
];

/* ---------- scene helpers ---------- */

/** Eases the shown explode amount towards the target (0 closed, 1 open). */
function ExplodeDriver({ target, value, reducedMotion }: { target: React.RefObject<number>; value: React.RefObject<number>; reducedMotion: boolean }) {
  useFrame((_, delta) => {
    const goal = target.current;
    value.current = reducedMotion ? goal : THREE.MathUtils.damp(value.current, goal, 4.5, Math.min(delta, 0.05));
    if (Math.abs(value.current - goal) < 0.001) value.current = goal;
  });
  return null;
}

/** The camera: a slow idle sway around the case, mouse parallax, drag to turn, and it pulls back when the build opens. */
function CameraRig({ wrapRef, enableDrag, reducedMotion, explodeRef }: { wrapRef: React.RefObject<HTMLDivElement | null>; enableDrag: boolean; reducedMotion: boolean; explodeRef: React.RefObject<number> }) {
  const { camera, size } = useThree();
  const s = useRef({ yaw: 0, pitch: 0, dragging: false, lastX: 0, lastY: 0, mx: 0, my: 0, smx: 0, smy: 0, t: 0 });
  const target = useMemo(() => new THREE.Vector3(0, -0.02, 0), []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const st = s.current;
    const down = (e: PointerEvent) => {
      if (!enableDrag || e.pointerType !== "mouse" || e.button !== 0) return;
      st.dragging = true;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      st.mx = ((e.clientX - r.left) / r.width) * 2 - 1;
      st.my = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (!st.dragging) return;
      st.yaw -= (e.clientX - st.lastX) * 0.006;
      st.pitch = THREE.MathUtils.clamp(st.pitch + (e.clientY - st.lastY) * 0.004, -0.35, 0.45);
      st.lastX = e.clientX;
      st.lastY = e.clientY;
    };
    const up = () => (st.dragging = false);
    const leave = () => {
      st.mx = 0;
      st.my = 0;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      el.removeEventListener("pointerleave", leave);
    };
  }, [wrapRef, enableDrag]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const st = s.current;
    const e = explodeRef.current;
    if (!st.dragging) st.t += dt * (1 - 0.7 * e);
    st.smx = THREE.MathUtils.damp(st.smx, st.mx, 3, dt);
    st.smy = THREE.MathUtils.damp(st.smy, st.my, 3, dt);
    // let go and it drifts back to the hero angle
    if (!st.dragging) {
      st.yaw = THREE.MathUtils.damp(st.yaw, 0, 0.6, dt);
      st.pitch = THREE.MathUtils.damp(st.pitch, 0, 0.8, dt);
    }
    const yaw = 0.8 + (reducedMotion ? 0 : 0.42 * Math.sin(st.t * 0.32)) + st.yaw + 0.12 * st.smx;
    const pitch = 0.24 + st.pitch + 0.05 * st.smy + 0.12 * e;
    const dist = (size.width < 520 ? 7.4 : 6.6) + 1.6 * e;
    camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(target);
  });
  return null;
}

type CardEls = {
  cards: React.RefObject<Partial<Record<CasePartKey, HTMLElement | null>>>;
  lines: React.RefObject<Partial<Record<CasePartKey, SVGLineElement | null>>>;
  dots: React.RefObject<Partial<Record<CasePartKey, SVGCircleElement | null>>>;
};

/**
 * Pins each part's card beside it: projects the part's anchor to the screen every frame, puts the card on the side of
 * the case the part is on, stacks cards on each side so they never overlap, and draws the leader line. Writes straight
 * to the DOM (no React state per frame).
 */
function CardLayout({ explodeRef, cards, lines, dots, enabled }: { explodeRef: React.RefObject<number>; enabled: boolean } & CardEls) {
  const anchorGroup = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  const centre = useMemo(() => new THREE.Vector3(), []);
  const wasShown = useRef(false);

  useFrame(() => {
    if (!enabled) return;
    const e = explodeRef.current;
    const shown = Math.max(0, Math.min((e - 0.6) / 0.3, 1));
    if (shown === 0 && !wasShown.current) return;
    wasShown.current = shown > 0;
    const parent = anchorGroup.current?.parent;
    if (!parent) return;
    const { width: w, height: h } = size;
    centre.set(0, 0, 0);
    parent.localToWorld(centre).project(camera);
    const cx = ((centre.x + 1) / 2) * w;
    const cy = ((1 - centre.y) / 2) * h;

    const placed = PART_KEYS.map((key) => {
      const { off, anchor } = EXPLODE[key];
      v.set(anchor[0] + off[0] * e, anchor[1] + off[1] * e, anchor[2] + off[2] * e);
      parent.localToWorld(v).project(camera);
      const ax = ((v.x + 1) / 2) * w;
      const ay = ((1 - v.y) / 2) * h;
      const right = ax >= cx;
      const el = cards.current[key];
      const cw = el?.offsetWidth || 190;
      const ch = el?.offsetHeight || 52;
      const px = Math.min(Math.max(right ? ax + 46 : ax - 46 - cw, 6), w - cw - 6);
      const py = ay - ch / 2 - (ay < cy ? 18 : -18);
      return { key, ax, ay, px, py, w: cw, h: ch, right };
    });
    for (const side of [true, false]) {
      const col = placed.filter((p) => p.right === side).sort((a, b) => a.py - b.py);
      for (let i = 1; i < col.length; i++) if (col[i].py < col[i - 1].py + col[i - 1].h + 8) col[i].py = col[i - 1].py + col[i - 1].h + 8;
      const overflow = col.length ? col[col.length - 1].py + col[col.length - 1].h - (h - 60) : 0;
      if (overflow > 0) col.forEach((p) => (p.py -= overflow));
      col.forEach((p) => (p.py = Math.max(p.py, 6)));
    }
    for (const p of placed) {
      const card = cards.current[p.key];
      const line = lines.current[p.key];
      const dot = dots.current[p.key];
      if (card) {
        card.style.transform = `translate(${p.px}px, ${p.py}px)`;
        card.style.opacity = String(shown);
        card.style.pointerEvents = shown > 0.9 ? "auto" : "none";
        card.inert = shown < 0.9;
      }
      if (line) {
        line.setAttribute("x1", String(p.ax));
        line.setAttribute("y1", String(p.ay));
        line.setAttribute("x2", String(p.right ? p.px : p.px + p.w));
        line.setAttribute("y2", String(p.py + p.h / 2));
        line.setAttribute("opacity", String(shown));
      }
      if (dot) {
        dot.setAttribute("cx", String(p.ax));
        dot.setAttribute("cy", String(p.ay));
        dot.setAttribute("opacity", String(shown));
      }
    }
  });
  return <group ref={anchorGroup} />;
}

/** A soft pool of the lighting colour on the floor under the case. */
function FloorGlow({ color }: { color: string }) {
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const map = useMemo(() => radialGlow("floor", 0.25), []);
  const t = useRef(0);
  useFrame((_, delta) => {
    t.current += delta;
    if (mat.current) mat.current.opacity = 0.32 + 0.06 * Math.sin(t.current * 1.6);
  });
  return (
    <mesh position={[0, -1.115, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.6, 3.6]} />
      <meshBasicMaterial ref={mat} map={map} color={color} transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

const subscribeReduced = (on: () => void) => {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", on);
  return () => mq.removeEventListener("change", on);
};
const useReducedMotion = () =>
  useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );

/* ---------- the component ---------- */

/** `controls`: extra controls shown beside the explore button (the hero's lighting colours). */
export default function CaseScene({ rgbColor = "#2f7dff", parts, text, controls }: { rgbColor?: string; parts: CasePart[]; text: CaseSceneText; controls?: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [inView, setInView] = useState(true);
  // the scene renders only in the browser (loaded with ssr: false), so the device can be read up front
  const [touch] = useState(() => window.matchMedia("(hover: none)").matches);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 1.75));
  const reducedMotion = useReducedMotion();
  const target = useRef(0);
  const explode = useRef(0);
  const hovered = useRef<CasePartKey | null>(null);
  const tip = useRef<HTMLDivElement>(null);
  const cards = useRef<Partial<Record<CasePartKey, HTMLElement | null>>>({});
  const lines = useRef<Partial<Record<CasePartKey, SVGLineElement | null>>>({});
  const dots = useRef<Partial<Record<CasePartKey, SVGCircleElement | null>>>({});
  const byKey = useMemo(() => Object.fromEntries(parts.map((p) => [p.key, p])) as Record<CasePartKey, CasePart>, [parts]);

  useEffect(() => {
    target.current = open ? 1 : 0;
  }, [open]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    // stop rendering while scrolled away
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => {
      io.disconnect();
      window.removeEventListener("keydown", esc);
    };
  }, []);

  const onPartOver = useCallback(
    (key: CasePartKey) => {
      hovered.current = key;
      if (wrap.current) wrap.current.style.cursor = "pointer";
      const p = byKey[key];
      if (tip.current) {
        tip.current.textContent = (explode.current > 0.5 && p?.title) || p?.label || "";
        tip.current.style.opacity = "1";
      }
    },
    [byKey]
  );
  const onPartOut = useCallback((key: CasePartKey) => {
    if (hovered.current === key) hovered.current = null;
    if (wrap.current) wrap.current.style.cursor = "";
    if (tip.current) tip.current.style.opacity = "0";
  }, []);
  // a click (not the end of a drag) opens the build; once it's open, a click on a part follows its card's link
  const onPartClick = useCallback(
    (key: CasePartKey, dragDistance: number) => {
      if (dragDistance > 6) return;
      if (explode.current > 0.5) cards.current[key]?.querySelector("a")?.click();
      else setOpen(true);
    },
    []
  );

  return (
    <div
      ref={wrap}
      className="relative h-full w-full select-none"
      role="group"
      aria-label={text.canvasLabel}
      onPointerMove={(e) => {
        const r = wrap.current?.getBoundingClientRect();
        if (tip.current && r) tip.current.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px) translate(-50%, -160%)`;
      }}
    >
      <Canvas
        dpr={dpr}
        frameloop={inView ? "always" : "never"}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        camera={{ position: [5.2, 1.5, 3], fov: 30, near: 0.1, far: 40 }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.2;
        }}
        onPointerMissed={(e) => e.button === 0 && setOpen(false)}
        style={{ touchAction: touch ? "pan-y" : "none" }}
        aria-hidden="true"
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(Math.min(window.devicePixelRatio || 1, 1.75))} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[5, 6, 4]} intensity={2.2} />
        <directionalLight position={[-4, 3, -5]} intensity={0.7} color="#ff9a4a" />
        <directionalLight position={[2, -2, 6]} intensity={0.5} color="#9fb4ff" />
        {/* a tiny studio for reflections: a big soft box overhead, a strip key, a fill in the lighting colour and an orange rim */}
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={3} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[8, 8, 1]} />
          <Lightformer form="rect" intensity={2.6} position={[5, 1, 3]} rotation-y={-Math.PI / 3} scale={[2, 6, 1]} />
          <Lightformer form="rect" intensity={1.6} color={rgbColor} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[3, 6, 1]} />
          <Lightformer form="ring" intensity={2} color="#ff8a2a" position={[0, 1, -6]} scale={3} />
        </Environment>
        <group position={[0, -0.02, 0]}>
          <ExplodeDriver target={target} value={explode} reducedMotion={reducedMotion} />
          <PCCase rgbColor={rgbColor} explodeRef={explode} hoveredRef={hovered} reducedMotion={reducedMotion} onPartOver={onPartOver} onPartOut={onPartOut} onPartClick={onPartClick} />
          <CardLayout explodeRef={explode} cards={cards} lines={lines} dots={dots} enabled={!touch} />
        </group>
        <ContactShadows position={[0, -1.12, 0]} scale={6} blur={2.6} opacity={0.7} far={2.5} resolution={512} frames={1} color="#000000" />
        <FloorGlow color={rgbColor} />
        <CameraRig wrapRef={wrap} enableDrag={!touch} reducedMotion={reducedMotion} explodeRef={explode} />
      </Canvas>

      <div className="pointer-events-none absolute inset-0 z-10">
        {/* leader lines and dots (drawn by CardLayout) */}
        <svg className="absolute inset-0 hidden h-full w-full overflow-visible sm:block" aria-hidden="true">
          {PART_KEYS.map((key) => (
            <g key={key}>
              <line ref={(el) => void (lines.current[key] = el)} stroke={rgbColor} strokeOpacity={0.75} strokeWidth={1.2} opacity={0} />
              <circle ref={(el) => void (dots.current[key] = el)} r={4} fill={rgbColor} stroke="white" strokeWidth={1.5} opacity={0} />
            </g>
          ))}
        </svg>
        {/* the part cards, positioned by CardLayout (desktop) */}
        {PART_KEYS.map((key) => {
          const p = byKey[key];
          if (!p) return null;
          return (
            <div
              key={key}
              ref={(el) => void (cards.current[key] = el)}
              // physical left: CardLayout positions in screen pixels in either direction
              className="absolute top-0 left-0 hidden opacity-0 sm:block"
              style={{ transform: "translate(-9999px,-9999px)" }}
              inert
            >
              <PartCard part={p} color={rgbColor} browse={text.browse} />
            </div>
          );
        })}
        {/* hover tooltip that follows the pointer */}
        <div
          ref={tip}
          aria-hidden="true"
          className="absolute top-0 left-0 hidden rounded-full border border-white/15 bg-[rgba(10,12,18,0.88)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white opacity-0 shadow-lg backdrop-blur-md transition-opacity duration-150 sm:block"
        />

        <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-2 sm:bottom-5">
          {!open && !touch ? (
            <span className="hidden items-center gap-1.5 text-[10px] font-semibold tracking-[0.18em] text-soft uppercase sm:flex">
              <Rotate3d className="size-3" aria-hidden="true" /> {text.dragHint}
            </span>
          ) : null}
          <div className="flex flex-wrap items-center justify-center gap-2">
          {controls}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-pressed={open}
            className="pointer-events-auto inline-flex min-h-10 items-center gap-2 rounded-full border border-white/12 bg-[rgba(10,12,18,0.78)] px-4 py-2 text-xs font-bold tracking-[0.14em] text-white/90 uppercase shadow-lg backdrop-blur-md transition-all hover:border-brand/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {open ? <X className="size-3.5" aria-hidden="true" /> : <Layers className="size-3.5 text-brand" aria-hidden="true" />}
            {open ? text.close : text.explore}
          </button>
          </div>
        </div>

        {/* phones: the parts as a row of chips instead of pinned cards */}
        <div
          className={`no-scrollbar absolute inset-x-0 bottom-16 flex gap-2 overflow-x-auto px-4 pb-1 transition-all duration-500 sm:hidden ${open ? "pointer-events-auto translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
          inert={!open}
        >
          {PART_KEYS.map((key) => {
            const p = byKey[key];
            if (!p) return null;
            return (
              <Link key={key} href={p.href} className="flex shrink-0 items-center gap-2 rounded-full border border-white/12 bg-[rgba(10,12,18,0.85)] py-1.5 ps-1.5 pe-3 text-[11px] font-semibold text-white backdrop-blur-md">
                <span className="flex size-7 items-center justify-center overflow-hidden rounded-full bg-white/10">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt="" width={28} height={28} className="size-full object-cover" />
                  ) : (
                    <span className="size-2 rounded-full" style={{ background: rgbColor }} />
                  )}
                </span>
                {p.label}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function PartCard({ part, color, browse }: { part: CasePart; color: string; browse: string }) {
  return (
    <Link
      href={part.href}
      className="group flex max-w-[230px] items-center gap-2.5 rounded-2xl border border-white/12 bg-[rgba(9,11,16,0.86)] py-1.5 ps-1.5 pe-3.5 shadow-[0_16px_36px_-16px_rgba(0,0,0,0.9)] backdrop-blur-md transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-brand/70 focus-visible:outline-2 focus-visible:outline-brand"
    >
      <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/[0.06]">
        {part.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={part.image} alt="" width={40} height={40} loading="lazy" className="size-full object-cover" />
        ) : (
          <span className="size-2.5 rounded-full" style={{ background: color, boxShadow: `0 0 12px ${color}` }} />
        )}
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] font-bold tracking-[0.14em] text-brand uppercase">{part.label}</span>
        <span className="block truncate text-[12px] font-semibold text-white/90">{part.title ?? browse}</span>
        {part.price ? <span className="block text-[11px] font-bold text-white/55">{part.price}</span> : null}
      </span>
    </Link>
  );
}
