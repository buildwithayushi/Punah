import { useEffect, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface DioramaProps {
  progressRef: MutableRefObject<number>;
}

const STALL_ITEMS = [
  { x: -2.4, z: -0.6, color: "#a78bfa", status: "#22c55e" }, // Books
  { x: 0.0, z: -0.6, color: "#4ade80", status: "#f59e0b" }, // Calculator
  { x: 2.4, z: -0.6, color: "#ff7a18", status: "#22c55e" }, // Cycle
  { x: -2.4, z: 1.5, color: "#38bdf8", status: "#ef4444" }, // Kettle
  { x: 0.0, z: 1.5, color: "#f472b6", status: "#22c55e" }, // Drafter
  { x: 2.4, z: 1.5, color: "#fbbf24", status: "#22c55e" }, // Lamp
];

const HOSTEL_HOUSES = [
  { x: -3.2, z: -3.2, roof: "#9e3b4f" }, // Limbdi
  { x: -1.1, z: -3.4, roof: "#c86d7d" }, // GSMC
  { x: 1.1, z: -3.4, roof: "#1e3a8a" }, // Rajputana
  { x: 3.2, z: -3.2, roof: "#2563eb" }, // P.C. Ray
];

const BUBBLE_OFFSETS: [number, number, number][] = [
  [-0.7, 0.35, 0.7],
  [0.65, 0.35, 0.65],
  [0.0, 0.65, 0.55],
  [-0.55, 0.9, 0.4],
  [0.5, 0.95, 0.4],
  [0.0, 1.25, 0.5],
  [-0.25, 1.5, 0.6],
  [0.3, 1.55, 0.3],
];

/**
 * Demand-rendered R3F voxel village diorama driven by ScrollTrigger progress.
 * Calls invalidate() only when scroll progress changes.
 */
function VillageDioramaScene({ progressRef }: DioramaProps) {
  const { camera, invalidate } = useThree();
  const lastProgress = useRef(-1);
  const bubbleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const stallRefs = useRef<(THREE.Group | null)[]>([]);
  const campfireRef = useRef<THREE.Mesh>(null);
  const signRef = useRef<THREE.Group>(null);
  const sceneGroupRef = useRef<THREE.Group>(null);

  // Poll progressRef gently inside useFrame and drive positions deterministically
  useFrame(() => {
    const p = progressRef.current;

    // Beat 1: 0.0 -> 0.35 (Storm & burying bubbles)
    const stormP = THREE.MathUtils.clamp(p / 0.35, 0, 1);
    // Beat 2: 0.32 -> 0.65 (Shift & clear)
    const shiftP = THREE.MathUtils.clamp((p - 0.32) / 0.33, 0, 1);
    // Beat 3: 0.58 -> 1.0 (Marketplace Square)
    const marketP = THREE.MathUtils.clamp((p - 0.58) / 0.36, 0, 1);

    // Camera path: tight on signpost -> pulls back/rises -> slow orbit over square
    const camX = THREE.MathUtils.lerp(0.6, 1.2 * Math.sin(marketP * 0.9), marketP);
    const camY = THREE.MathUtils.lerp(2.1, 4.1, shiftP);
    const camZ = THREE.MathUtils.lerp(5.8, 8.2, shiftP) - marketP * 0.8;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(0, 0.65, -0.3);

    // Signpost dims & sinks slightly while buried, fades as stalls take over
    if (signRef.current) {
      signRef.current.scale.setScalar(Math.max(0.01, 1 - shiftP * 0.95));
      signRef.current.position.y = -shiftP * 0.8;
    }

    // Speech-bubble blocks fall & pile up in Beat 1, burst outward & vanish in Beat 2
    bubbleRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const delay = i * 0.08;
      const drop = THREE.MathUtils.clamp((stormP - delay) / 0.45, 0, 1);
      const easeDrop = 1 - Math.pow(1 - drop, 3);
      const [bx, by, bz] = BUBBLE_OFFSETS[i];

      const burst = shiftP * 2.8;
      const dirX = bx >= 0 ? 1 : -1;
      mesh.position.set(
        bx + dirX * burst,
        THREE.MathUtils.lerp(4.2, by, easeDrop) + shiftP * 1.4,
        bz + burst * 0.5
      );
      mesh.scale.setScalar(Math.max(0.001, easeDrop * (1 - shiftP)));
      mesh.rotation.y = shiftP * 1.2 + i * 0.3;
    });

    // Campfire lights up during Shift
    if (campfireRef.current) {
      const fireScale = THREE.MathUtils.clamp((p - 0.38) / 0.25, 0.001, 1);
      campfireRef.current.scale.set(fireScale, fireScale, fireScale);
    }

    // 6 wooden market stalls pop into place in Beat 3
    stallRefs.current.forEach((g, i) => {
      if (!g) return;
      const delay = i * 0.08;
      const pop = THREE.MathUtils.clamp((marketP - delay) / 0.35, 0, 1);
      const ease = 1 - Math.pow(1 - pop, 3);
      g.scale.setScalar(Math.max(0.001, ease));
      g.position.y = (1 - ease) * -0.9;
    });

    if (Math.abs(p - lastProgress.current) > 0.0005) {
      lastProgress.current = p;
      invalidate();
    }
  });

  // External listener to trigger demand render frames when ScrollTrigger scrubs
  useEffect(() => {
    const id = window.setInterval(() => {
      if (Math.abs(progressRef.current - lastProgress.current) > 0.001) {
        invalidate();
      }
    }, 32);
    return () => window.clearInterval(id);
  }, [progressRef, invalidate]);

  return (
    <group ref={sceneGroupRef}>
      {/* Cobbled street ground */}
      <mesh position={[0, -0.15, -0.4]}>
        <boxGeometry args={[9.4, 0.3, 8.6]} />
        <meshStandardMaterial color="#1f2937" roughness={0.95} />
      </mesh>
      {/* Center path strip */}
      <mesh position={[0, 0.01, 0.4]}>
        <boxGeometry args={[1.6, 0.04, 6.2]} />
        <meshStandardMaterial color="#475569" roughness={0.92} />
      </mesh>

      {/* Four Hostel Houses in the back */}
      {HOSTEL_HOUSES.map((h, i) => (
        <group key={i} position={[h.x, 0, h.z]}>
          <mesh position={[0, 0.7, 0]}>
            <boxGeometry args={[1.6, 1.4, 1.3]} />
            <meshStandardMaterial color="#334155" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <boxGeometry args={[1.76, 0.42, 1.46]} />
            <meshStandardMaterial color={h.roof} roughness={0.88} />
          </mesh>
          {/* Warm lit hostel window */}
          <mesh position={[0, 0.8, 0.67]}>
            <boxGeometry args={[0.42, 0.32, 0.04]} />
            <meshBasicMaterial color="#ffbf3f" />
          </mesh>
        </group>
      ))}

      {/* Foreground Signpost (buried in Beat 1) */}
      <group ref={signRef} position={[0, 0, 0.55]}>
        <mesh position={[0, 0.7, 0]}>
          <boxGeometry args={[0.16, 1.4, 0.16]} />
          <meshStandardMaterial color="#5c3d2e" roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.15, 0.12]}>
          <boxGeometry args={[1.25, 0.58, 0.1]} />
          <meshStandardMaterial color="#d97706" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.15, 0.18]}>
          <boxGeometry args={[1.05, 0.38, 0.02]} />
          <meshBasicMaterial color="#fef3c7" />
        </mesh>
      </group>

      {/* Falling Speech-Bubble Blocks (Beat 1) */}
      {BUBBLE_OFFSETS.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            bubbleRefs.current[i] = el;
          }}
        >
          <boxGeometry args={[0.62, 0.36, 0.42]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? "#ef4444" : "#94a3b8"}
            emissive={i % 2 === 0 ? "#991b1b" : "#1e293b"}
            emissiveIntensity={0.45}
            roughness={0.78}
          />
        </mesh>
      ))}

      {/* Central Campfire (lights up in Beat 2) */}
      <mesh ref={campfireRef} position={[0, 0.32, 0.45]} scale={0.001}>
        <boxGeometry args={[0.38, 0.52, 0.38]} />
        <meshStandardMaterial
          color="#ff9f43"
          emissive="#ff7a18"
          emissiveIntensity={1.8}
        />
      </mesh>

      {/* 6 Wooden Marketplace Stalls (Beat 3) */}
      {STALL_ITEMS.map((st, i) => (
        <group
          key={i}
          ref={(el) => {
            stallRefs.current[i] = el;
          }}
          position={[st.x, 0, st.z]}
          scale={0.001}
        >
          {/* Wooden counter */}
          <mesh position={[0, 0.4, 0]}>
            <boxGeometry args={[1.5, 0.8, 1.0]} />
            <meshStandardMaterial color="#6b4c3b" roughness={0.92} />
          </mesh>
          {/* Striped awning roof */}
          <mesh position={[0, 1.48, 0]}>
            <boxGeometry args={[1.65, 0.16, 1.15]} />
            <meshStandardMaterial color="#ff7a18" roughness={0.85} />
          </mesh>
          {/* Support posts */}
          <mesh position={[-0.68, 0.95, 0.42]}>
            <boxGeometry args={[0.1, 1.1, 0.1]} />
            <meshStandardMaterial color="#4a3023" />
          </mesh>
          <mesh position={[0.68, 0.95, 0.42]}>
            <boxGeometry args={[0.1, 1.1, 0.1]} />
            <meshStandardMaterial color="#4a3023" />
          </mesh>
          {/* Voxel product sitting on stall */}
          <mesh position={[0, 1.0, 0]}>
            <boxGeometry args={[0.48, 0.42, 0.42]} />
            <meshStandardMaterial
              color={st.color}
              emissive={st.color}
              emissiveIntensity={0.28}
              roughness={0.5}
            />
          </mesh>
          {/* Status flag pole on top */}
          <mesh position={[0.6, 1.85, 0.35]}>
            <boxGeometry args={[0.26, 0.18, 0.08]} />
            <meshBasicMaterial color={st.status} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function ProblemSolutionDiorama({ progressRef }: DioramaProps) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ position: [0.6, 2.1, 5.8], fov: 44 }}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      <fog attach="fog" args={["#0b1b2e", 8, 19]} />
      <ambientLight intensity={0.62} color="#fde68a" />
      <directionalLight position={[5, 7, 4]} intensity={1.55} color="#ffb86c" />
      <directionalLight position={[-5, 4, -3]} intensity={0.7} color="#38bdf8" />
      <VillageDioramaScene progressRef={progressRef} />
    </Canvas>
  );
}
