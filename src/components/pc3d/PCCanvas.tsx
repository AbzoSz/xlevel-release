"use client";

import Image from "next/image";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { ArrowUpRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useFormat } from "@/lib/format";
import { BASE, EXPLODE, Rig, motionPrefs, readTone, useThemeEffect, type GlowByTone, type PartId, type Tone } from "./model";
import { BUILD_LABELS, SELECT_ALIAS, labelItem } from "./parts";
import { cn } from "cn";

const LIGHTS: Record<Tone, { key: string; rim: string }> = {
  dark: { key: "#ffe2c2", rim: "#f9a60e" },
  light: { key: "#eaf3ff", rim: "#f7c75c" },
};
/** one deep navy-black that grounds the case on both the dark page and the pearl one (the shadow renders without React) */
const SHADOW = "#020c1c";

/** the environment's rim ring: one warm gold between the dark (amber) and light (gold) rims, since the map renders once */
const RIM_ENV = "#f8b034";

const REST_YAW = -0.62;
const REST_PITCH = 0.08;

export type PCCanvasProps = {
  /** the lighting colour per theme; the scene follows the theme class on <html> by itself (warm key + amber rim in
   * dark mode, cool key + gold rim in light mode), recolouring in place without a React render */
  glows: GlowByTone;
  exploded: boolean;
  focus: PartId | null;
  onSelect: (id: PartId) => void;
  onReady?: () => void;
  reduced: boolean;
  /** high: pixel ratio up to 2 and live contact shadows; medium: up to 1.5 and shadows drawn once (src/lib/quality.ts) */
  quality: "high" | "medium";
};

/** Pointer drag turns the rig; when nobody is touching it, it sways and floats on its own. */
function Turntable({ children, exploded, reduced, dragRef }: { children: React.ReactNode; exploded: boolean; reduced: boolean; dragRef: React.RefObject<{ yaw: number; pitch: number; active: boolean; last: number }> }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    const { camera, pointer } = state;
    const g = ref.current;
    if (!g) return;
    const d = dragRef.current;
    const t = state.clock.elapsedTime;
    const idle = !d.active && performance.now() - d.last > 2500;
    if (idle && !reduced) {
      // ease the user's turn back toward a slow sway around the resting angle
      d.yaw = THREE.MathUtils.damp(d.yaw, Math.sin(t * 0.25) * 0.22, 0.8, dt);
      d.pitch = THREE.MathUtils.damp(d.pitch, 0, 0.8, dt);
    }
    const parallaxX = reduced || d.active ? 0 : pointer.x * 0.12;
    const parallaxY = reduced || d.active ? 0 : -pointer.y * 0.05;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, REST_YAW + (exploded ? 0.22 : 0) + d.yaw + parallaxX, 5, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, REST_PITCH + d.pitch + parallaxY, 5, dt);
    g.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.05;
    // pull the camera back so the exploded parts and their cards fit
    const z = exploded ? 7.6 : 5.6;
    camera.position.z = THREE.MathUtils.damp(camera.position.z, z, 3.5, dt);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, exploded ? 0.3 : 0, 3.5, dt);
    camera.lookAt(0, exploded ? -0.05 : 0, 0);
  });
  return <group ref={ref}>{children}</group>;
}

/** The text each part card shows, worked out outside the canvas: drei's <Html> mounts its own React root, where the
 * translation and locale context of the page don't reach. */
type CardText = { role: string; name: string; price: string; href: string };

function useCardTexts(): Record<string, CardText> {
  const t = useTranslations("heroBuild");
  const tc = useTranslations("common");
  const locale = useLocale();
  const { egp } = useFormat();
  return Object.fromEntries(
    BUILD_LABELS.map((l) => {
      const p = labelItem(l);
      return [l.id, { role: t(`parts.${l.id}`), name: p.name ?? t("psuFallback"), price: p.price === null ? tc("askForQuote") : egp(p.price), href: `/${locale}${p.href}` }];
    })
  );
}

function PartCard({ id, focus, text }: { id: PartId; focus: boolean; text: CardText }) {
  const l = BUILD_LABELS.find((x) => x.id === id)!;
  const pos = useMemo(() => {
    const b = BASE[id];
    const e = EXPLODE[id];
    return [b[0] + e[0] + l.anchor[0], b[1] + e[1] + l.anchor[1], b[2] + e[2] + l.anchor[2]] as [number, number, number];
  }, [id, l]);
  const p = labelItem(l);
  return (
    <Html position={pos} zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
      <div className={cn("pc-label", l.side === "left" && "pc-label--left", focus && "pc-label--focus")} style={{ "--dy": `${l.dy}px` } as React.CSSProperties}>
        <span className="pc-label__dot" aria-hidden="true" />
        <span className="pc-label__line" aria-hidden="true" />
        <a href={text.href} className="pc-label__card">
          {p.image ? (
            <Image src={p.image} alt="" width={56} height={56} className="pc-label__img" />
          ) : (
            <span className="pc-label__img pc-label__img--empty" aria-hidden="true" />
          )}
          <span className="min-w-0">
            <span className="pc-label__role">{text.role}</span>
            <span className="pc-label__name">{text.name}</span>
            <span className="pc-label__price">{text.price}</span>
          </span>
          <ArrowUpRight className="pc-label__go" aria-hidden="true" />
        </a>
      </div>
    </Html>
  );
}

function FirstFrame({ onReady }: { onReady?: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (!done.current) {
      done.current = true;
      requestAnimationFrame(() => onReady?.());
    }
  });
  return null;
}

/** The scene's lights, recoloured in place when the theme changes. */
function Lights({ glows }: { glows: GlowByTone }) {
  const key = useRef<THREE.DirectionalLight>(null);
  const side = useRef<THREE.DirectionalLight>(null);
  const point = useRef<THREE.PointLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  useThemeEffect(
    (tone) => {
      key.current?.color.set(LIGHTS[tone].key);
      rim.current?.color.set(LIGHTS[tone].rim);
      side.current?.color.set(glows[tone]);
      point.current?.color.set(glows[tone]);
    },
    [glows.dark, glows.light]
  );
  const first = readTone();
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight ref={key} position={[4, 6, 5]} intensity={2.1} color={LIGHTS[first].key} />
      <directionalLight ref={side} position={[-5, 2, -4]} intensity={1.2} color={glows[first]} />
      <pointLight ref={point} position={[0, 0.2, 0.2]} intensity={2.2} distance={3} color={glows[first]} />
      <directionalLight ref={rim} position={[3, 1, -5]} intensity={0.9} color={LIGHTS[first].rim} />
    </>
  );
}

export default function PCCanvas({ glows, exploded, focus, onSelect, onReady, reduced, quality }: PCCanvasProps) {
  const lowPower = quality !== "high";
  const [hovered, setHovered] = useState<PartId | null>(null);
  const [visible, setVisible] = useState(true);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ yaw: 0, pitch: 0, active: false, last: 0 });
  const cardTexts = useCardTexts();
  const t = useTranslations("heroBuild");

  useEffect(() => {
    motionPrefs.spin = reduced ? 0.15 : 1;
  }, [reduced]);

  // stop rendering when the hero is off screen or the tab is hidden
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // drag to turn: horizontal drags rotate, vertical swipes stay with the page
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    let sx = 0;
    let sy = 0;
    let lx = 0;
    let ly = 0;
    let decided: "turn" | "scroll" | null = null;
    const down = (e: PointerEvent) => {
      sx = lx = e.clientX;
      sy = ly = e.clientY;
      decided = e.pointerType === "mouse" ? "turn" : null;
      dragRef.current.active = true;
      dragRef.current.last = performance.now();
    };
    const move = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      if (!decided) {
        const dx = Math.abs(e.clientX - sx);
        const dy = Math.abs(e.clientY - sy);
        if (dx < 6 && dy < 6) return;
        decided = dx > dy ? "turn" : "scroll";
      }
      if (decided !== "turn") return;
      const d = dragRef.current;
      d.yaw = THREE.MathUtils.clamp(d.yaw + (e.clientX - lx) * 0.008, -1.3, 1.3);
      d.pitch = THREE.MathUtils.clamp(d.pitch + (e.clientY - ly) * 0.004, -0.25, 0.3);
      d.last = performance.now();
      lx = e.clientX;
      ly = e.clientY;
      el.dataset.dragging = "";
    };
    const up = () => {
      dragRef.current.active = false;
      dragRef.current.last = performance.now();
      delete el.dataset.dragging;
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      className={cn("pc-canvas", hovered && "pc-canvas--hover")}
      tabIndex={0}
      role="img"
      aria-label={t("canvasLabel")}
      onKeyDown={(e) => {
        const d = dragRef.current;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          d.yaw = THREE.MathUtils.clamp(d.yaw + (e.key === "ArrowRight" ? 0.25 : -0.25), -1.3, 1.3);
          d.last = performance.now();
        }
      }}
    >
      <Canvas
        dpr={lowPower ? [1, 1.5] : [1, 2]}
        frameloop={visible ? "always" : "never"}
        camera={{ position: [0, 0.3, 5.6], fov: 30, near: 0.1, far: 50 }}
        gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <Lights glows={glows} />
        <Suspense fallback={null}>
          {/* rendered once and never remounted (a theme switch would otherwise rebuild it mid-wipe), so its light-formers
              are neutral; the theme and lighting colours come from the real lights above, which update in place */}
          <Environment resolution={128} frames={1}>
            <Lightformer form="rect" intensity={2.4} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[6, 3, 1]} />
            <Lightformer form="rect" intensity={1.1} color="#f2f4f8" position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[3, 6, 1]} />
            <Lightformer form="ring" intensity={1.6} color={RIM_ENV} position={[3, 1, -5]} scale={3} />
          </Environment>
          <Turntable exploded={exploded} reduced={reduced} dragRef={dragRef}>
            <Rig
              glows={glows}
              exploded={exploded}
              hovered={hovered}
              onHover={setHovered}
              onSelect={(id) => onSelect(SELECT_ALIAS[id] ?? id)}
            />
            {exploded ? BUILD_LABELS.map((l) => <PartCard key={l.id} id={l.id} focus={focus === l.id} text={cardTexts[l.id]} />) : null}
          </Turntable>
          <ContactShadows position={[0, -1.28, 0]} scale={7} blur={2.6} opacity={0.75} far={2.4} resolution={lowPower ? 256 : 512} frames={lowPower ? 1 : Infinity} color={SHADOW} />
          <FirstFrame onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
  );
}
