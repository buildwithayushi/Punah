import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

interface CampusDealLineSceneProps {
  isMobile: boolean;
  reduced: boolean;
  fallback: ReactNode;
}

type DealTag = "For sale" | "Wanted";

interface PodItem {
  id: "bicycle" | "books" | "calculator" | "drafter" | "labcoat" | "lamp";
  label: string;
  tag: DealTag;
  color: string;
  accent: string;
}

const ALL_PODS: PodItem[] = [
  { id: "calculator", label: "Sci. Calculator", tag: "For sale", color: "#E6E4FF", accent: "#FCAF20" },
  { id: "bicycle", label: "Bicycle", tag: "For sale", color: "#3DE5C0", accent: "#FCAF20" },
  { id: "books", label: "Book stack", tag: "Wanted", color: "#FCAF20", accent: "#3DE5C0" },
  { id: "drafter", label: "Mini drafter", tag: "Wanted", color: "#7CECD6", accent: "#3DE5C0" },
  { id: "labcoat", label: "Lab coat", tag: "For sale", color: "#F6F5FF", accent: "#FCAF20" },
  { id: "lamp", label: "Table lamp", tag: "Wanted", color: "#3DE5C0", accent: "#3DE5C0" },
];

const TRACK_LEN = 12.6;
const TRACK_ANGLE = Math.PI * 0.22; // Diagonal top-left to bottom-right
const PAUSE_ZONE = 0.08;
const CYCLE_SECONDS = 24;

/** Smoothly slows velocity right around s=0.5 (the Spot pad center) */
function easedTrackProgress(u: number): { s: number; spotWeight: number } {
  // Periodic warped curve that lingers cleanly at s = 0.5
  const wrapped = ((u % 1) + 1) % 1;
  const dist = Math.abs(wrapped - 0.5);
  // Gaussian pause bump: slows travel smoothly near the center pad
  const slow = Math.exp(-Math.pow(dist / PAUSE_ZONE, 2));
  // Subtle eased offset pulling toward center while passing
  const pull = (0.5 - wrapped) * 0.055 * slow;
  const s = wrapped + pull;
  // Spot activation weight (0..1)
  const spotWeight = Math.max(0, 1 - dist / 0.072);
  return { s, spotWeight: spotWeight * spotWeight * (3 - 2 * spotWeight) };
}

/** Crisp low-poly code-built student items — zero external model downloads */
function LowPolyItem({ id }: { id: PodItem["id"] }) {
  switch (id) {
    case "bicycle":
      return (
        <group position={[0, 0.28, 0]} scale={0.78}>
          {/* Wheels */}
          <mesh position={[-0.44, 0.08, 0]}>
            <torusGeometry args={[0.24, 0.045, 10, 22]} />
            <meshStandardMaterial color="#101228" roughness={0.6} />
          </mesh>
          <mesh position={[0.44, 0.08, 0]}>
            <torusGeometry args={[0.24, 0.045, 10, 22]} />
            <meshStandardMaterial color="#101228" roughness={0.6} />
          </mesh>
          {/* Mint frame tubes */}
          <mesh position={[-0.12, 0.22, 0]} rotation={[0, 0, -0.58]}>
            <cylinderGeometry args={[0.036, 0.036, 0.62, 8]} />
            <meshStandardMaterial color="#3EE6C1" metalness={0.35} roughness={0.3} />
          </mesh>
          <mesh position={[0.16, 0.24, 0]} rotation={[0, 0, 0.52]}>
            <cylinderGeometry args={[0.036, 0.036, 0.62, 8]} />
            <meshStandardMaterial color="#3EE6C1" metalness={0.35} roughness={0.3} />
          </mesh>
          <mesh position={[0.02, 0.42, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.034, 0.034, 0.62, 8]} />
            <meshStandardMaterial color="#3EE6C1" metalness={0.35} roughness={0.3} />
          </mesh>
          {/* Seat & Handlebar */}
          <RoundedBox args={[0.22, 0.06, 0.14]} radius={0.02} position={[-0.24, 0.55, 0]}>
            <meshStandardMaterial color="#0B0A1F" roughness={0.5} />
          </RoundedBox>
          <mesh position={[0.38, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.028, 0.028, 0.42, 8]} />
            <meshStandardMaterial color="#F6F5FF" metalness={0.5} roughness={0.25} />
          </mesh>
          {/* Amber bell accent */}
          <mesh position={[0.38, 0.62, 0.14]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshStandardMaterial color="#FFB020" metalness={0.4} roughness={0.25} />
          </mesh>
        </group>
      );

    case "books":
      return (
        <group position={[0, 0.14, 0]} scale={0.9}>
          <RoundedBox args={[0.76, 0.15, 0.56]} radius={0.025} position={[0, 0, 0]} rotation={[0, 0.08, 0]}>
            <meshStandardMaterial color="#1C1A3A" roughness={0.45} />
          </RoundedBox>
          <RoundedBox args={[0.7, 0.14, 0.52]} radius={0.025} position={[0.02, 0.15, -0.02]} rotation={[0, -0.1, 0]}>
            <meshStandardMaterial color="#3EE6C1" roughness={0.38} />
          </RoundedBox>
          <RoundedBox args={[0.64, 0.13, 0.48]} radius={0.025} position={[-0.02, 0.29, 0.02]} rotation={[0, 0.06, 0]}>
            <meshStandardMaterial color="#F6F5FF" roughness={0.4} />
          </RoundedBox>
          {/* Amber bookmark tab */}
          <mesh position={[0.24, 0.34, 0.26]}>
            <boxGeometry args={[0.07, 0.06, 0.14]} />
            <meshStandardMaterial color="#FFB020" roughness={0.35} />
          </mesh>
        </group>
      );

    case "calculator":
      return (
        <group position={[0, 0.22, 0]} rotation={[-0.55, 0.2, 0]} scale={0.86}>
          <RoundedBox args={[0.56, 0.78, 0.12]} radius={0.05}>
            <meshStandardMaterial color="#E6E4FF" roughness={0.35} metalness={0.12} />
          </RoundedBox>
          <mesh position={[0, 0.22, 0.065]}>
            <boxGeometry args={[0.42, 0.19, 0.02]} />
            <meshStandardMaterial color="#12142D" emissive="#3EE6C1" emissiveIntensity={0.42} roughness={0.2} />
          </mesh>
          {/* Simple keypad grid */}
          {[-0.12, 0, 0.12].map((x) =>
            [-0.02, -0.15, -0.28].map((y) => (
              <RoundedBox
                key={`${x}-${y}`}
                args={[0.085, 0.085, 0.04]}
                radius={0.015}
                position={[x, y, 0.06]}
              >
                <meshStandardMaterial
                  color={x === 0.12 && y === -0.28 ? "#FFB020" : "#1C1A3A"}
                  roughness={0.4}
                />
              </RoundedBox>
            ))
          )}
        </group>
      );

    case "drafter":
      return (
        <group position={[0, 0.18, 0]} scale={0.88}>
          {/* Board clamp */}
          <RoundedBox args={[0.2, 0.12, 0.2]} radius={0.03} position={[-0.36, 0.04, -0.2]}>
            <meshStandardMaterial color="#FFB020" roughness={0.35} />
          </RoundedBox>
          {/* Arms */}
          <mesh position={[-0.16, 0.16, -0.02]} rotation={[0, -0.55, 0.1]}>
            <boxGeometry args={[0.52, 0.05, 0.08]} />
            <meshStandardMaterial color="#3EE6C1" metalness={0.35} roughness={0.3} />
          </mesh>
          <mesh position={[0.16, 0.22, 0.12]} rotation={[0, 0.45, -0.08]}>
            <boxGeometry args={[0.52, 0.05, 0.08]} />
            <meshStandardMaterial color="#F6F5FF" metalness={0.4} roughness={0.3} />
          </mesh>
          {/* Pivot disc */}
          <mesh position={[0.0, 0.2, 0.08]}>
            <cylinderGeometry args={[0.11, 0.11, 0.07, 16]} />
            <meshStandardMaterial color="#E8336D" roughness={0.35} />
          </mesh>
          {/* L-scale */}
          <mesh position={[0.3, 0.14, 0.18]}>
            <boxGeometry args={[0.42, 0.035, 0.09]} />
            <meshStandardMaterial color="#F6F5FF" roughness={0.3} />
          </mesh>
        </group>
      );

    case "labcoat":
      return (
        <group position={[0, 0.34, 0]} rotation={[0, 0.22, 0]} scale={0.82}>
          {/* Torso */}
          <RoundedBox args={[0.54, 0.72, 0.18]} radius={0.05}>
            <meshStandardMaterial color="#F6F5FF" roughness={0.62} />
          </RoundedBox>
          {/* Sleeves */}
          <RoundedBox args={[0.2, 0.52, 0.14]} radius={0.04} position={[-0.36, 0.06, 0]} rotation={[0, 0, -0.26]}>
            <meshStandardMaterial color="#E8E7FF" roughness={0.65} />
          </RoundedBox>
          <RoundedBox args={[0.2, 0.52, 0.14]} radius={0.04} position={[0.36, 0.06, 0]} rotation={[0, 0, 0.26]}>
            <meshStandardMaterial color="#E8E7FF" roughness={0.65} />
          </RoundedBox>
          {/* Teal pocket + amber pen accent */}
          <mesh position={[0.14, 0.12, 0.1]}>
            <boxGeometry args={[0.14, 0.13, 0.02]} />
            <meshStandardMaterial color="#3EE6C1" roughness={0.45} />
          </mesh>
          <mesh position={[0.14, 0.22, 0.1]}>
            <cylinderGeometry args={[0.02, 0.02, 0.12, 8]} />
            <meshStandardMaterial color="#FFB020" roughness={0.35} />
          </mesh>
        </group>
      );

    case "lamp":
      return (
        <group position={[0, 0.1, 0]} scale={0.88}>
          {/* Base */}
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[0.28, 0.32, 0.09, 20]} />
            <meshStandardMaterial color="#1C1A3A" metalness={0.35} roughness={0.35} />
          </mesh>
          {/* Stem */}
          <mesh position={[-0.08, 0.28, 0]} rotation={[0, 0, -0.24]}>
            <cylinderGeometry args={[0.032, 0.038, 0.54, 10]} />
            <meshStandardMaterial color="#3EE6C1" metalness={0.45} roughness={0.28} />
          </mesh>
          {/* Shade */}
          <mesh position={[0.08, 0.56, 0]} rotation={[0, 0, 0.65]}>
            <coneGeometry args={[0.24, 0.3, 18]} />
            <meshStandardMaterial color="#2A2758" metalness={0.3} roughness={0.35} />
          </mesh>
          {/* Warm glowing bulb */}
          <mesh position={[0.14, 0.48, 0]}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshStandardMaterial
              color="#FFF0C2"
              emissive="#FFB020"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
        </group>
      );
  }
}

/** 3D Location Pin popping above the active Spot pad */
function LocationPin({
  color,
  weight,
}: {
  color: string;
  weight: number;
}) {
  return (
    <group
      position={[0, 1.48 + weight * 0.35, 0]}
      scale={0.1 + weight * 0.9}
    >
      <mesh position={[0, 0.14, 0]}>
        <sphereGeometry args={[0.19, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.45}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, -0.06, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.14, 0.28, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.15}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.14, 0.15]}>
        <sphereGeometry args={[0.075, 12, 12]} />
        <meshStandardMaterial color="#0B0A1F" roughness={0.4} />
      </mesh>
    </group>
  );
}

function DealLineWorld({
  isMobile,
  reduced,
}: {
  isMobile: boolean;
  reduced: boolean;
}) {
  const pods = useMemo(
    () => (isMobile ? [ALL_PODS[0], ALL_PODS[1], ALL_PODS[2]] : ALL_PODS),
    [isMobile]
  );

  const podRefs = useRef<(THREE.Group | null)[]>([]);
  const padGlowRef = useRef<THREE.MeshStandardMaterial>(null);
  const padRingRef = useRef<THREE.MeshStandardMaterial>(null);
  const pinGroupRef = useRef<THREE.Group>(null);
  const worldRef = useRef<THREE.Group>(null);
  const progressRef = useRef(0.5);
  const [activePod, setActivePod] = useState<{
    index: number;
    tag: DealTag;
    label: string;
    color: string;
    weight: number;
  }>({
    index: 0,
    tag: pods[0].tag,
    label: pods[0].label,
    color: pods[0].tag === "For sale" ? "#FFB020" : "#3EE6C1",
    weight: 1,
  });
  const lastActiveRef = useRef(0);
  const lastWeightBucketRef = useRef(1);

  const { pointer } = useThree();

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (!reduced) {
      progressRef.current = (progressRef.current + dt / CYCLE_SECONDS) % 1;
    }

    let bestWeight = 0;
    let bestIdx = 0;

    pods.forEach((_pod, idx) => {
      const grp = podRefs.current[idx];
      if (!grp) return;

      const u = reduced
        ? (idx / pods.length + 0.5) % 1
        : (progressRef.current + idx / pods.length) % 1;
      const { s, spotWeight } = easedTrackProgress(u);

      // Travel along local X from -TRACK_LEN/2 to +TRACK_LEN/2
      const x = (s - 0.5) * TRACK_LEN;
      const floatBob = reduced ? 0 : Math.sin(t * 2.1 + idx * 1.3) * 0.055;
      const liftY = 0.34 + spotWeight * 0.42 + floatBob;

      // Soft scale fade at ends of track so looping is 100% seamless
      const edgeFade = Math.min(1, Math.min(s / 0.09, (1 - s) / 0.09));
      const scale = Math.max(0.001, edgeFade * (1 + spotWeight * 0.14));

      grp.position.set(x, liftY, 0);
      grp.scale.setScalar(scale);
      grp.rotation.y = reduced ? 0 : Math.sin(t * 0.9 + idx) * 0.18 + spotWeight * 0.35;

      if (spotWeight > bestWeight) {
        bestWeight = spotWeight;
        bestIdx = idx;
      }
    });

    const spotPod = pods[bestIdx];
    const glowHex = spotPod.tag === "For sale" ? "#FFB020" : "#3EE6C1";
    const glowColor = new THREE.Color(glowHex);

    if (padGlowRef.current) {
      padGlowRef.current.emissive.lerp(glowColor, 0.16);
      padGlowRef.current.emissiveIntensity =
        (isMobile ? 0.55 : 0.9) + bestWeight * (isMobile ? 1.1 : 1.9);
    }
    if (padRingRef.current) {
      padRingRef.current.emissive.lerp(glowColor, 0.16);
      padRingRef.current.emissiveIntensity =
        (isMobile ? 0.4 : 0.7) + bestWeight * (isMobile ? 0.9 : 1.5);
    }

    if (pinGroupRef.current) {
      const targetS = bestWeight > 0.25 ? 1 : 0;
      pinGroupRef.current.visible = bestWeight > 0.15;
      pinGroupRef.current.scale.setScalar(THREE.MathUtils.lerp(pinGroupRef.current.scale.x, targetS, 0.22));
    }

    // Subtle mouse parallax on desktop only
    if (worldRef.current && !isMobile && !reduced) {
      worldRef.current.rotation.y = THREE.MathUtils.lerp(
        worldRef.current.rotation.y,
        -TRACK_ANGLE + pointer.x * 0.08,
        0.06
      );
      worldRef.current.rotation.x = THREE.MathUtils.lerp(
        worldRef.current.rotation.x,
        pointer.y * 0.045,
        0.06
      );
    }

    // Throttle HTML tag updates to avoid per-frame React re-renders
    const bucket = bestWeight > 0.35 ? 1 : 0;
    if (bestIdx !== lastActiveRef.current || bucket !== lastWeightBucketRef.current) {
      lastActiveRef.current = bestIdx;
      lastWeightBucketRef.current = bucket;
      setActivePod({
        index: bestIdx,
        tag: spotPod.tag,
        label: spotPod.label,
        color: glowHex,
        weight: bucket,
      });
    }
  });

  return (
    <group
      ref={worldRef}
      position={[0.7, -0.35, 0]}
      rotation={[0, -TRACK_ANGLE, 0]}
    >
      {/* Sleek Conveyor Track Deck */}
      <RoundedBox args={[TRACK_LEN, 0.3, 1.96]} radius={0.08} position={[0, -0.15, 0]}>
        <meshStandardMaterial color="#25224E" metalness={0.35} roughness={0.38} />
      </RoundedBox>

      {/* Recessed Inner Track Lane */}
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[TRACK_LEN - 0.26, 0.03, 1.36]} />
        <meshStandardMaterial color="#181538" metalness={0.28} roughness={0.48} />
      </mesh>

      {/* Glowing Track Side Rails (amber left, mint right) */}
      <mesh position={[0, 0.055, 0.91]}>
        <boxGeometry args={[TRACK_LEN - 0.16, 0.065, 0.065]} />
        <meshStandardMaterial
          color="#FFB020"
          emissive="#FFB020"
          emissiveIntensity={isMobile ? 0.7 : 1.25}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.055, -0.91]}>
        <boxGeometry args={[TRACK_LEN - 0.16, 0.065, 0.065]} />
        <meshStandardMaterial
          color="#3EE6C1"
          emissive="#3EE6C1"
          emissiveIntensity={isMobile ? 0.7 : 1.25}
          toneMapped={false}
        />
      </mesh>

      {/* Center Glowing Hexagonal "Spot" Pad (aligned vertices, sits cleanly on deck) */}
      <group position={[0, 0.08, 0]}>
        <mesh position={[0, 0.03, 0]} rotation={[0, Math.PI / 6, 0]}>
          <cylinderGeometry args={[1.28, 1.38, 0.14, 6]} />
          <meshStandardMaterial color="#29255A" metalness={0.45} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.115, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.96, 1.18, 6]} />
          <meshStandardMaterial
            ref={padRingRef}
            color="#FFB020"
            emissive="#FFB020"
            emissiveIntensity={isMobile ? 0.65 : 1.15}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0.105, 0]} rotation={[0, Math.PI / 6, 0]}>
          <cylinderGeometry args={[0.95, 0.95, 0.04, 6]} />
          <meshStandardMaterial
            ref={padGlowRef}
            color="#2E2A64"
            emissive="#FFB020"
            emissiveIntensity={0.75}
            roughness={0.28}
          />
        </mesh>

      {/* Location-pin + Floating Tag ("For sale" / "Wanted") */}
        <group ref={pinGroupRef}>
          <LocationPin color={activePod.color} weight={activePod.weight} />
          {activePod.weight > 0 && (
            <Html
              position={[0, 2.55, 0]}
              center
              distanceFactor={10}
              style={{ pointerEvents: "none", userSelect: "none" }}
            >
              <div
                style={{
                  borderColor: activePod.color,
                  boxShadow: `0 0 20px -4px ${activePod.color}`,
                }}
                className="flex items-center gap-2 whitespace-nowrap rounded-full border bg-[#1C1A3A]/95 px-3 py-1 text-[11px] font-bold text-[#F6F5FF]"
              >
                <span
                  style={{ backgroundColor: activePod.color }}
                  className="h-2 w-2 rounded-full"
                />
                <span>{activePod.tag}</span>
                <span className="text-[#F6F5FF]/60 font-medium">
                  · {activePod.label}
                </span>
              </div>
            </Html>
          )}
        </group>
      </group>

      {/* Rounded Glossy Pods Traveling Seamlessly */}
      {pods.map((pod, idx) => (
        <group
          key={pod.id}
          ref={(el) => {
            podRefs.current[idx] = el;
          }}
        >
          {/* Pod Base */}
          <RoundedBox args={[1.18, 0.2, 1.18]} radius={0.09} position={[0, 0, 0]}>
            <meshStandardMaterial
              color="#302C68"
              metalness={0.42}
              roughness={0.22}
            />
          </RoundedBox>
          {/* Subtle glowing rim under pod */}
          <mesh position={[0, 0.105, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.42, 0.48, 24]} />
            <meshStandardMaterial
              color={pod.tag === "For sale" ? "#FFB020" : "#3EE6C1"}
              emissive={pod.tag === "For sale" ? "#FFB020" : "#3EE6C1"}
              emissiveIntensity={isMobile ? 0.5 : 0.9}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
          {/* Item sitting on pod */}
          <LowPolyItem id={pod.id} />
        </group>
      ))}
    </group>
  );
}

/** Error Boundary so WebGL failures cleanly render the static fallback */
class SceneErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export default function CampusDealLineScene({
  isMobile,
  reduced,
  fallback,
}: CampusDealLineSceneProps) {
  const [contextLost, setContextLost] = useState(false);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) setSupported(false);
    } catch {
      setSupported(false);
    }
  }, []);

  if (!supported || contextLost) {
    return <>{fallback}</>;
  }

  return (
    <SceneErrorBoundary fallback={fallback}>
      <Canvas
        role="img"
        aria-label="Isometric 3D Campus Deal Line carrying student items through a glowing Spot pad"
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        camera={{
          position: isMobile ? [0, 5.2, 10.6] : [-0.4, 5.6, 10.2],
          fov: isMobile ? 38 : 34,
          near: 0.1,
          far: 60,
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            setContextLost(true);
          });
        }}
        className="h-full w-full"
      >
        <ambientLight intensity={0.95} color="#DCD8FF" />
        <directionalLight position={[6, 11, 7]} intensity={1.65} color="#F6F5FF" />
        <directionalLight position={[-6, 5, -5]} intensity={0.9} color="#3EE6C1" />
        <pointLight position={[0, 2.5, 1.6]} intensity={isMobile ? 1.8 : 2.8} distance={9} color="#FFB020" />
        <DealLineWorld isMobile={isMobile} reduced={reduced} />
      </Canvas>
    </SceneErrorBoundary>
  );
}
