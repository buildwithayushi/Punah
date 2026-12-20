import { useRef, useMemo, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";

interface HeroScene3DProps {
  scrollProgressRef: MutableRefObject<number>;
  isMobile: boolean;
  enableBloom: boolean;
}

/**
 * Central floating crystalline loot box with glowing cyan energy seam.
 * Uses pure procedural geometry + MeshPhysicalMaterial (no paid assets).
 */
function CryoLootBox({
  scrollProgressRef,
}: {
  scrollProgressRef: MutableRefObject<number>;
}) {
  const boxRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const p = scrollProgressRef.current;

    if (boxRef.current) {
      boxRef.current.position.y = Math.sin(t * 1.15) * 0.18;
      boxRef.current.rotation.y = t * 0.24 + p * 0.9;
      boxRef.current.rotation.x = Math.sin(t * 0.65) * 0.08;
    }
    if (lidRef.current) {
      // Subtle hover breath on lid, lifts slightly further as user scrolls
      lidRef.current.position.y = 0.56 + Math.sin(t * 1.8) * 0.05 + p * 0.45;
      lidRef.current.rotation.x = -0.14 - p * 0.5;
    }
    if (coreRef.current) {
      coreRef.current.rotation.y = -t * 0.85;
      coreRef.current.rotation.x = t * 0.4;
      const pulse = 1 + Math.sin(t * 2.4) * 0.08;
      coreRef.current.scale.setScalar(pulse * (1 + p * 0.35));
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.32 + p * 1.2;
    }
  });

  return (
    <group ref={boxRef}>
      {/* Base frosted crate */}
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[1.38, 1.05, 1.38]} />
        <meshPhysicalMaterial
          color="#0e2240"
          metalness={0.35}
          roughness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.1}
          reflectivity={0.9}
        />
      </mesh>

      {/* Glowing cyan energy rim between base and lid */}
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[1.44, 0.08, 1.44]} />
        <meshBasicMaterial color="#38bdf8" toneMapped={false} />
      </mesh>

      {/* Inner glowing crystal core visible as lid lifts */}
      <mesh ref={coreRef} position={[0, 0.42, 0]}>
        <octahedronGeometry args={[0.38, 0]} />
        <meshBasicMaterial color="#e0f2fe" toneMapped={false} />
      </mesh>

      {/* Floating top lid */}
      <group ref={lidRef} position={[0, 0.56, 0]}>
        <mesh>
          <boxGeometry args={[1.46, 0.24, 1.46]} />
          <meshPhysicalMaterial
            color="#15325c"
            metalness={0.4}
            roughness={0.15}
            clearcoat={1}
            clearcoatRoughness={0.08}
          />
        </mesh>
        {/* Top glowing emblem strip */}
        <mesh position={[0, 0.13, 0]}>
          <boxGeometry args={[0.62, 0.03, 0.62]} />
          <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
        </mesh>
      </group>

      {/* Thin angled orbital ice halo */}
      <mesh ref={ringRef} rotation={[Math.PI / 2.25, 0.22, 0]}>
        <torusGeometry args={[1.85, 0.015, 12, 96]} />
        <meshBasicMaterial
          color="#38bdf8"
          transparent
          opacity={0.72}
          toneMapped={false}
        />
      </mesh>

      <pointLight color="#38bdf8" intensity={6.5} distance={11} decay={2} />
      <pointLight
        position={[0, 1.1, 0.8]}
        color="#2563eb"
        intensity={4.2}
        distance={9}
        decay={2}
      />
    </group>
  );
}

interface ShardSpec {
  angle: number;
  radius: number;
  y: number;
  scale: number;
  speed: number;
  kind: "shard" | "cube";
  scatter: number;
}

function CrystallineCluster({
  scrollProgressRef,
  isMobile,
}: {
  scrollProgressRef: MutableRefObject<number>;
  isMobile: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const itemRefs = useRef<(THREE.Mesh | null)[]>([]);
  const { pointer } = useThree();
  const smoothed = useRef(0);

  const specs: ShardSpec[] = useMemo(
    () => [
      { angle: 0.2, radius: 2.35, y: 0.95, scale: 0.56, speed: 1.1, kind: "shard", scatter: 4.5 },
      { angle: 1.1, radius: 2.75, y: -0.65, scale: 0.48, speed: 0.95, kind: "cube", scatter: 5.0 },
      { angle: 2.05, radius: 2.2, y: 1.25, scale: 0.52, speed: 1.35, kind: "shard", scatter: 4.2 },
      { angle: 3.1, radius: 2.85, y: -0.25, scale: 0.44, speed: 1.0, kind: "cube", scatter: 5.2 },
      { angle: 4.2, radius: 2.4, y: 0.65, scale: 0.6, speed: 1.2, kind: "shard", scatter: 4.6 },
      { angle: 5.2, radius: 2.65, y: -1.05, scale: 0.5, speed: 1.15, kind: "cube", scatter: 4.9 },
    ],
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    smoothed.current = THREE.MathUtils.lerp(
      smoothed.current,
      scrollProgressRef.current,
      dt * 4.5
    );
    const p = smoothed.current;

    if (groupRef.current) {
      const targetRotY = pointer.x * (isMobile ? 0.1 : 0.34);
      const targetRotX = -pointer.y * (isMobile ? 0.06 : 0.22);
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        dt * 3.0
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        dt * 3.0
      );
    }

    specs.forEach((s, idx) => {
      const mesh = itemRefs.current[idx];
      if (!mesh) return;
      const a = s.angle + t * 0.16;
      const r = s.radius + p * s.scatter;
      mesh.position.set(
        Math.cos(a) * r,
        s.y + Math.sin(t * s.speed + idx) * 0.2 + Math.sign(s.y || 1) * p * 1.8,
        Math.sin(a) * (r * 0.72)
      );
      mesh.rotation.y = t * 0.32 + idx * 0.5;
      mesh.rotation.x = Math.sin(t * 0.55 + idx) * 0.35;
    });
  });

  const anchorX = isMobile ? 0 : 2.95;
  const anchorY = isMobile ? -0.6 : 0.05;

  return (
    <group ref={groupRef} position={[anchorX, anchorY, 0]} scale={isMobile ? 0.68 : 0.96}>
      <CryoLootBox scrollProgressRef={scrollProgressRef} />

      {specs.map((s, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            itemRefs.current[idx] = el;
          }}
          scale={s.scale}
        >
          {s.kind === "shard" ? (
            <octahedronGeometry args={[0.9, 0]} />
          ) : (
            <boxGeometry args={[0.85, 0.85, 0.85]} />
          )}
          <meshPhysicalMaterial
            color={s.kind === "shard" ? "#7dd3fc" : "#1d4ed8"}
            metalness={0.28}
            roughness={0.12}
            clearcoat={1}
            clearcoatRoughness={0.06}
            emissive={s.kind === "shard" ? "#0ea5e9" : "#1e40af"}
            emissiveIntensity={s.kind === "shard" ? 0.28 : 0.18}
          />
        </mesh>
      ))}
    </group>
  );
}

function ScrollCameraRig({
  scrollProgressRef,
  isMobile,
}: {
  scrollProgressRef: MutableRefObject<number>;
  isMobile: boolean;
}) {
  const { camera, pointer } = useThree();
  const smoothed = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    smoothed.current = THREE.MathUtils.lerp(
      smoothed.current,
      scrollProgressRef.current,
      dt * 4.5
    );
    const p = smoothed.current;

    const baseZ = isMobile ? 10.2 : 8.4;
    const targetZ = THREE.MathUtils.lerp(baseZ, 3.8, p);
    const targetX = pointer.x * (isMobile ? 0.15 : 0.5);
    const targetY = 0.2 + pointer.y * (isMobile ? 0.1 : 0.3);

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, dt * 3.0);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, dt * 3.0);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, dt * 3.8);
    camera.lookAt(isMobile ? 0 : 1.0, isMobile ? -0.15 : 0.05, 0);
  });

  return null;
}

export default function HeroScene3D({
  scrollProgressRef,
  isMobile,
  enableBloom,
}: HeroScene3DProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.2, isMobile ? 10.2 : 8.4], fov: 44 }}
      dpr={isMobile ? [1, 1.25] : [1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      {/* Volumetric-style icy navy depth fog */}
      <fog attach="fog" args={["#04070f", 7, 20]} />

      {/* Procedural environment map for glossy crystalline reflections */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="ring"
          intensity={2.4}
          color="#38bdf8"
          position={[0, 6, 2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={12}
        />
        <Lightformer
          form="rect"
          intensity={2}
          color="#2563eb"
          position={[-6, 2, -2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[8, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#e0f2fe"
          position={[6, 4, 4]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[6, 6, 1]}
        />
      </Environment>

      <ambientLight intensity={0.38} color="#bae6fd" />
      <directionalLight position={[6, 5, 4]} intensity={1.8} color="#e0f2fe" />
      <directionalLight position={[-6, 3, -4]} intensity={1.4} color="#38bdf8" />

      <ScrollCameraRig scrollProgressRef={scrollProgressRef} isMobile={isMobile} />
      <CrystallineCluster scrollProgressRef={scrollProgressRef} isMobile={isMobile} />

      {/* Drifting snow-like ice particles */}
      <Sparkles
        count={isMobile ? 28 : 96}
        scale={[14, 7, 9]}
        size={isMobile ? 1.4 : 1.9}
        speed={0.22}
        opacity={0.72}
        color="#e0f2fe"
      />
      <Sparkles
        count={isMobile ? 14 : 46}
        scale={[12, 6, 8]}
        size={isMobile ? 1.2 : 1.7}
        speed={0.18}
        opacity={0.55}
        color="#38bdf8"
      />

      {enableBloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={0.92} intensity={0.42} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
