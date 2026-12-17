import { createContext, useContext, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { MotionValue } from "motion/react";
import { PhoneScreen, TerminalScreen, TERMINAL_KEYS, pressedKey, type Scene } from "./heroScene.tsx";

/**
 * The hero's phone and card terminal as a small real-time 3D scene: physical
 * materials, a studio light rig made of local light panels (nothing is fetched),
 * and a soft contact shadow. The screens are the same React components the
 * rest of the site uses, placed on the glass with CSS 3D transforms.
 *
 * Loaded lazily, and only on wide screens without reduced motion.
 */

/**
 * The scene is modelled in metres-ish units and drawn 100 times larger. drei's
 * Html reads world units as CSS pixels for the camera distance, and a camera
 * only five units away puts the screens almost on the CSS perspective plane,
 * where a fraction of a pixel in layout moves them by a hundred. At 520 units
 * away the screens stay on the glass.
 */
const WORLD = 100;

// drei's Html with `transform` draws 1 CSS px as 1/40 of a world unit.
const PX = 1 / 40;

type Props = {
  scene: Scene;
  px: MotionValue<number>;
  py: MotionValue<number>;
  onAdvance: () => void;
};

// Html is mounted into this element, so its target never changes after mount.
const Portal = createContext<RefObject<HTMLDivElement | null> | null>(null);

export default function DeviceScene({ scene, px, py, onAdvance }: Props) {
  const portal = useRef<HTMLDivElement>(null);
  return (
    <div ref={portal} className="relative size-full">
      <Portal.Provider value={portal}>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0.15 * WORLD, 5.2 * WORLD], fov: 26, near: 0.1 * WORLD, far: 20 * WORLD }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
          onClick={onAdvance}
          style={{ cursor: "pointer" }}
        >
          <group scale={WORLD}>
            <Rig px={px} py={py}>
              <Terminal scene={scene} />
              <Phone scene={scene} />
            </Rig>
            <ContactShadows
              frames={1}
              position={[0, -1.12, 0]}
              scale={6}
              blur={2.6}
              opacity={0.75}
              far={2.2}
              resolution={512}
            />
          </group>
          <ambientLight intensity={0.15} />
          <directionalLight position={[2.5, 4, 3]} intensity={1.4} />
          <Environment resolution={256}>
            <Lightformer
              form="rect"
              intensity={3}
              position={[0, 4, 2]}
              scale={[6, 1.2, 1]}
              rotation-x={Math.PI / 2}
            />
            <Lightformer
              form="rect"
              intensity={2}
              position={[-4, 1, 2]}
              scale={[1.5, 5, 1]}
              rotation-y={Math.PI / 2}
            />
            <Lightformer
              form="rect"
              intensity={1.2}
              color="#7dd3fc"
              position={[4, 0.5, 1]}
              scale={[1.5, 4, 1]}
              rotation-y={-Math.PI / 2}
            />
            <Lightformer form="ring" intensity={0.4} color="#a5f3fc" position={[0, 0, -4]} scale={3} />
          </Environment>
        </Canvas>
      </Portal.Provider>
    </div>
  );
}

/** Turns the whole group a few degrees towards the pointer and lets it float. */
function Rig({
  px,
  py,
  children,
}: {
  px: MotionValue<number>;
  py: MotionValue<number>;
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, px.get() * 0.45, 0.08);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, py.get() * 0.22, 0.08);
    g.position.y = Math.sin(t * 0.9) * 0.025;
  });
  return <group ref={ref}>{children}</group>;
}

const titanium = {
  color: "#4a4d53",
  metalness: 0.95,
  roughness: 0.28,
  clearcoat: 0.6,
  clearcoatRoughness: 0.2,
};

function Phone({ scene }: { scene: Scene }) {
  const portal = useContext(Portal)!;
  const W = 0.86;
  const H = 1.78;
  const D = 0.085;
  const screenW = 242;
  const screenH = 518;
  const scale = (W - 0.06) / (screenW * PX);
  return (
    <group position={[-0.52, 0.02, 0.45]} rotation={[0.02, 0.24, -0.035]}>
      {/* Frame */}
      <RoundedBox args={[W, H, D]} radius={0.12} smoothness={8}>
        <meshPhysicalMaterial {...titanium} />
      </RoundedBox>
      {/* Front glass */}
      <RoundedBox args={[W - 0.02, H - 0.02, 0.01]} radius={0.11} smoothness={8} position={[0, 0, D / 2]}>
        <meshPhysicalMaterial
          color="#050506"
          roughness={0.04}
          metalness={0.2}
          clearcoat={1}
          clearcoatRoughness={0.03}
        />
      </RoundedBox>
      {/* Side buttons */}
      <mesh position={[-W / 2 - 0.006, 0.38, 0]}>
        <boxGeometry args={[0.014, 0.16, 0.03]} />
        <meshPhysicalMaterial {...titanium} />
      </mesh>
      <mesh position={[-W / 2 - 0.006, 0.18, 0]}>
        <boxGeometry args={[0.014, 0.16, 0.03]} />
        <meshPhysicalMaterial {...titanium} />
      </mesh>
      <mesh position={[W / 2 + 0.006, 0.28, 0]}>
        <boxGeometry args={[0.014, 0.24, 0.03]} />
        <meshPhysicalMaterial {...titanium} />
      </mesh>
      <Html
        transform
        portal={portal as RefObject<HTMLElement>}
        position={[0, 0, D / 2 + 0.008]}
        scale={scale}
        pointerEvents="none"
        zIndexRange={[10, 0]}
      >
        <div
          className="relative flex flex-col overflow-hidden rounded-[34px] bg-[#0b0b0c] px-5 pb-6 pt-[58px] text-left text-text"
          style={{ width: screenW, height: screenH }}
        >
          <div className="absolute left-1/2 top-3 h-[26px] w-[84px] -translate-x-1/2 rounded-full bg-black" />
          <PhoneScreen scene={scene} />
          {/* Glare on the glass */}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgb(255_255_255/0.10)_0%,rgb(255_255_255/0.03)_28%,transparent_42%)]" />
        </div>
      </Html>
    </group>
  );
}

const keyTextures = new Map<string, THREE.CanvasTexture>();
function keyTexture(label: string, fg: string) {
  const id = `${label}-${fg}`;
  let tex = keyTextures.get(id);
  if (tex) return tex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = fg;
  ctx.font = '500 64px "Geist Variable", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 64, 68);
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  keyTextures.set(id, tex);
  return tex;
}

function Key({
  label,
  x,
  y,
  kind,
  pressed,
}: {
  label: string;
  x: number;
  y: number;
  kind: string;
  pressed: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const base = kind === "x" ? "#8a2c2c" : kind === "ok" ? "#1f7a4d" : "#3a3c42";
  const glyph = kind === "x" ? "✕" : kind === "ok" ? "✓" : label;
  const tex = useMemo(() => keyTexture(glyph, "#eef0f2"), [glyph]);
  const accent = useMemo(() => new THREE.Color("#38bdf8"), []);
  const baseColor = useMemo(() => new THREE.Color(base), [base]);
  useFrame(() => {
    const g = ref.current;
    if (g) g.position.z = THREE.MathUtils.lerp(g.position.z, pressed ? -0.012 : 0.012, 0.35);
    if (mat.current) mat.current.color.lerp(pressed ? accent : baseColor, 0.45);
  });
  return (
    <group ref={ref} position={[x, y, 0.012]}>
      <RoundedBox args={[0.22, 0.13, 0.04]} radius={0.02} smoothness={4}>
        <meshPhysicalMaterial
          ref={mat}
          color={base}
          roughness={0.45}
          clearcoat={0.4}
          clearcoatRoughness={0.4}
        />
      </RoundedBox>
      <mesh position={[0, 0, 0.021]}>
        <planeGeometry args={[0.13, 0.13]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

function Terminal({ scene }: { scene: Scene }) {
  const portal = useContext(Portal)!;
  const pressed = pressedKey(scene);
  const W = 1.02;
  const H = 1.62;
  const D = 0.16;
  const lcdW = 244;
  const lcdScale = (W - 0.16) / (lcdW * PX);
  return (
    <group position={[0.58, -0.12, -0.15]} rotation={[-0.08, -0.32, 0.03]}>
      <RoundedBox args={[W, H, D]} radius={0.1} smoothness={8}>
        <meshPhysicalMaterial
          color="#1c1d21"
          roughness={0.55}
          metalness={0.1}
          clearcoat={0.3}
          clearcoatRoughness={0.5}
        />
      </RoundedBox>
      {/* Screen bezel */}
      <RoundedBox args={[W - 0.1, 0.62, 0.02]} radius={0.05} smoothness={6} position={[0, 0.42, D / 2]}>
        <meshPhysicalMaterial color="#0d0e10" roughness={0.1} clearcoat={1} clearcoatRoughness={0.05} />
      </RoundedBox>
      <Html
        transform
        portal={portal as RefObject<HTMLElement>}
        position={[0, 0.42, D / 2 + 0.014]}
        scale={lcdScale}
        pointerEvents="none"
        zIndexRange={[9, 0]}
      >
        <div style={{ width: lcdW }} className="relative overflow-hidden rounded-[14px]">
          <TerminalScreen scene={scene} />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgb(255_255_255/0.35)_0%,transparent_35%)]" />
        </div>
      </Html>
      {/* Keypad */}
      <group position={[0, -0.33, D / 2]}>
        {TERMINAL_KEYS.map((k, i) => (
          <Key
            key={k}
            label={k}
            kind={k}
            x={((i % 3) - 1) * 0.27}
            y={0.24 - Math.floor(i / 3) * 0.17}
            pressed={k === pressed}
          />
        ))}
      </group>
      {/* Card slot */}
      <mesh position={[0, -H / 2 + 0.005, 0.01]}>
        <boxGeometry args={[0.6, 0.012, 0.02]} />
        <meshBasicMaterial color="#050506" />
      </mesh>
    </group>
  );
}
