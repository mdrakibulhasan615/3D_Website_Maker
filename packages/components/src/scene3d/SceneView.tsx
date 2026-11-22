/** The Three.js part of Scene3D. Loaded lazily, so pages without 3D never download it. */
import { Component, Suspense, useRef, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bounds, OrbitControls, useGLTF } from "@react-three/drei";
import type { Group } from "three";
import type { Scene3DProps } from "../primitives/Scene3D";

const FINISH = {
  matte: { metalness: 0, roughness: 0.9 },
  glossy: { metalness: 0.1, roughness: 0.2 },
  metal: { metalness: 1, roughness: 0.25 },
} as const;

function Lights({ preset }: { preset: Scene3DProps["lighting"] }) {
  if (preset === "soft") {
    return (
      <>
        <ambientLight intensity={1.1} />
        <directionalLight position={[2, 3, 4]} intensity={0.8} />
      </>
    );
  }
  if (preset === "dramatic") {
    return (
      <>
        <ambientLight intensity={0.15} />
        <directionalLight position={[5, 2, 2]} intensity={3} />
        <directionalLight position={[-4, 1, -3]} intensity={1.5} color="#818cf8" />
      </>
    );
  }
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <directionalLight position={[-3, -2, -4]} intensity={0.5} />
    </>
  );
}

function Spinner({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (enabled && ref.current) ref.current.rotation.y += delta * 0.5;
  });
  return <group ref={ref}>{children}</group>;
}

function Shape({ shape, color, finish }: Pick<Scene3DProps, "shape" | "color" | "finish">) {
  return (
    <mesh rotation={[0.4, 0, 0]}>
      {shape === "sphere" && <sphereGeometry args={[1.2, 64, 64]} />}
      {shape === "box" && <boxGeometry args={[1.6, 1.6, 1.6]} />}
      {shape === "icosahedron" && <icosahedronGeometry args={[1.3, 0]} />}
      {shape === "torus" && <torusGeometry args={[1, 0.38, 48, 128]} />}
      {(shape === "torusKnot" || shape === "model") && <torusKnotGeometry args={[0.9, 0.3, 200, 32]} />}
      <meshStandardMaterial color={color} {...FINISH[finish]} />
    </mesh>
  );
}

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  // Bounds frames the camera around any model, whatever units it was made in.
  return (
    <Bounds fit clip observe margin={1.2}>
      <primitive object={scene} />
    </Bounds>
  );
}

/** A broken or unreachable model URL shows the default shape instead of crashing the page. */
class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default function SceneView({
  shape,
  modelUrl,
  color,
  finish,
  lighting,
  autoRotate,
  orbit,
  interactive,
}: Scene3DProps & { interactive: boolean }) {
  const fallback = <Shape shape={shape} color={color} finish={finish} />;
  return (
    <Canvas
      // Redraw every frame only while something moves; otherwise render on demand.
      frameloop={autoRotate ? "always" : "demand"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 4.5], fov: 45 }}
      gl={{ alpha: true, antialias: true }}
      style={{ width: "100%", height: "100%" }}
      // R3F only sizes the canvas via CSS when `canvas instanceof HTMLCanvasElement`, which is false
      // inside the editor's iframe (a different JS realm) — so set the CSS size ourselves.
      onCreated={({ gl }) => Object.assign(gl.domElement.style, { width: "100%", height: "100%" })}
    >
      <Lights preset={lighting} />
      <Spinner enabled={autoRotate}>
        {shape === "model" && modelUrl ? (
          <ModelBoundary key={modelUrl} fallback={fallback}>
            <Suspense fallback={null}>
              <Model url={modelUrl} />
            </Suspense>
          </ModelBoundary>
        ) : (
          fallback
        )}
      </Spinner>
      {interactive && orbit && <OrbitControls enableZoom={false} enablePan={false} />}
    </Canvas>
  );
}
