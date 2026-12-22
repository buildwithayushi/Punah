import { useMemo, useRef, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox, Float, Environment, Lightformer } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";

export type TimeOfDay = "golden" | "night";

/** Preserved export signature for compatibility with callers. */
export const TIME_OF_DAY: TimeOfDay = "night";

interface HeroScene3DProps {
  scrollProgressRef: MutableRefObject<number>;
  isMobile: boolean;
  enableBloom: boolean;
  paused?: boolean;
  theme?: TimeOfDay;
  userYawRef?: MutableRefObject<number>;
}

/** Sleek minimalist laptop silhouette with glowing cool-blue screen */
function MinimalLaptop({ position, rotation }: { position: [number, number, number]; rotation: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      {/* Aluminum-slate base */}
      <RoundedBox args={[2.1, 0.08, 1.42]} radius={0.03} smoothness={4} position={[0, 0, 0]}>
        <meshStandardMaterial color="#18243A" metalness={0.78} roughness={0.28} />
      </RoundedBox>
      {/* Subtle keyboard deck inset */}
      <mesh position={[0, 0.044, -0.04]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.68, 0.72]} />
        <meshStandardMaterial color="#0A1120" roughness={0.7} metalness={0.2} />
      </mesh>
      {/* Trackpad */}
      <mesh position={[0, 0.044, 0.48]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.56, 0.28]} />
        <meshStandardMaterial color="#24395B" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Hinged lid */}
      <group position={[0, 0.04, -0.68]} rotation={[-0.32, 0, 0]}>
        <RoundedBox args={[2.1, 1.38, 0.06]} radius={0.03} smoothness={4} position={[0, 0.69, 0]}>
          <meshStandardMaterial color="#1D2D47" metalness={0.82} roughness={0.24} />
        </RoundedBox>
        {/* Display panel */}
        <mesh position={[0, 0.69, 0.034]}>
          <planeGeometry args={[1.92, 1.2]} />
          <meshStandardMaterial color="#070E1C" roughness={0.18} metalness={0.4} />
        </mesh>
        {/* Minimal UI bars on screen (subtle steel-blue emissive glow) */}
        <mesh position={[-0.45, 0.88, 0.036]}>
          <planeGeometry args={[0.72, 0.1]} />
          <meshStandardMaterial color="#A7B6CB" emissive="#375B87" emissiveIntensity={1.25} toneMapped={false} />
        </mesh>
        <mesh position={[-0.25, 0.64, 0.036]}>
          <planeGeometry args={[1.12, 0.06]} />
          <meshStandardMaterial color="#375B87" emissive="#375B87" emissiveIntensity={0.85} />
        </mesh>
        <mesh position={[0.42, 0.44, 0.036]}>
          <planeGeometry args={[0.68, 0.34]} />
          <meshStandardMaterial color="#24395B" emissive="#375B87" emissiveIntensity={0.75} />
        </mesh>
      </group>
    </group>
  );
}

/** Stack of three rounded hardcover textbooks */
function BookStack({ position, rotation }: { position: [number, number, number]; rotation: [number, number, number] }) {
  const books: { w: number; h: number; d: number; y: number; rotY: number; color: string }[] = [
    { w: 1.48, h: 0.24, d: 1.04, y: 0, rotY: 0.06, color: "#1C2B45" },
    { w: 1.36, h: 0.22, d: 0.96, y: 0.23, rotY: -0.14, color: "#2D496E" },
    { w: 1.22, h: 0.2, d: 0.88, y: 0.44, rotY: 0.1, color: "#375B87" },
  ];
  return (
    <group position={position} rotation={rotation}>
      {books.map((b, i) => (
        <group key={i} position={[0, b.y, 0]} rotation={[0, b.rotY, 0]}>
          <RoundedBox args={[b.w, b.h, b.d]} radius={0.03} smoothness={3}>
            <meshStandardMaterial color={b.color} roughness={0.48} metalness={0.18} />
          </RoundedBox>
          {/* Crisp slate page edge */}
          <mesh position={[0, 0, b.d / 2 - 0.015]}>
            <boxGeometry args={[b.w - 0.08, b.h - 0.05, 0.03]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.85} metalness={0} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Minimalist over-ear headphones */
function MinimalHeadphones({ position, rotation }: { position: [number, number, number]; rotation: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      {/* Arch headband */}
      <mesh rotation={[0, 0, 0]}>
        <torusGeometry args={[0.56, 0.055, 20, 48, Math.PI]} />
        <meshStandardMaterial color="#24395B" metalness={0.68} roughness={0.28} />
      </mesh>
      {/* Left earcup */}
      <group position={[-0.56, -0.06, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.24, 0.22, 0.16, 28]} />
          <meshStandardMaterial color="#162238" metalness={0.72} roughness={0.26} />
        </mesh>
        <mesh position={[0, -0.08, 0]}>
          <torusGeometry args={[0.17, 0.045, 16, 28]} />
          <meshStandardMaterial color="#375B87" roughness={0.55} metalness={0.25} />
        </mesh>
      </group>
      {/* Right earcup */}
      <group position={[0.56, -0.06, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.24, 0.22, 0.16, 28]} />
          <meshStandardMaterial color="#162238" metalness={0.72} roughness={0.26} />
        </mesh>
        <mesh position={[0, -0.08, 0]}>
          <torusGeometry args={[0.17, 0.045, 16, 28]} />
          <meshStandardMaterial color="#375B87" roughness={0.55} metalness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

/** Studio desk lamp with subtle cool-white emissive bulb */
function MinimalDeskLamp({ position, rotation }: { position: [number, number, number]; rotation: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      {/* Weighted base */}
      <mesh position={[0, 0, 0]}>
        <cylinderGeometry args={[0.38, 0.42, 0.08, 32]} />
        <meshStandardMaterial color="#172338" metalness={0.8} roughness={0.26} />
      </mesh>
      {/* Stem */}
      <mesh position={[0, 0.48, -0.08]} rotation={[0.18, 0, 0]}>
        <cylinderGeometry args={[0.032, 0.036, 0.96, 16]} />
        <meshStandardMaterial color="#375B87" metalness={0.75} roughness={0.28} />
      </mesh>
      {/* Articulated shade */}
      <group position={[0, 0.94, 0.06]} rotation={[0.55, 0, 0]}>
        <mesh>
          <coneGeometry args={[0.34, 0.36, 32, 1, false]} />
          <meshStandardMaterial color="#1D2D47" metalness={0.72} roughness={0.3} />
        </mesh>
        {/* Glowing bulb */}
        <mesh position={[0, -0.16, 0]}>
          <sphereGeometry args={[0.09, 20, 20]} />
          <meshStandardMaterial
            color="#E2E8F0"
            emissive="#A7B6CB"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Subtle drifting dust motes for depth */
function StudioParticles({ count, paused }: { count: number; paused: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 10;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 6;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (paused || !ref.current) return;
    ref.current.rotation.y = state.clock.getElapsedTime() * 0.03;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#A7B6CB"
        size={0.035}
        transparent
        opacity={0.45}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

function StudioCluster({
  scrollProgressRef,
  isMobile,
  paused = false,
  userYawRef,
}: {
  scrollProgressRef: MutableRefObject<number>;
  isMobile: boolean;
  paused?: boolean;
  userYawRef?: MutableRefObject<number>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const smoothedScroll = useRef(0);
  const { camera, pointer } = useThree();

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    smoothedScroll.current = THREE.MathUtils.lerp(
      smoothedScroll.current,
      scrollProgressRef.current,
      dt * 4.0
    );
    const p = smoothedScroll.current;

    if (groupRef.current && !paused) {
      const dragYaw = userYawRef?.current ?? 0;
      const targetRotY = -0.22 + Math.sin(t * 0.25) * 0.08 + pointer.x * 0.22 + p * 0.6 + dragYaw;
      const targetRotX = 0.06 - pointer.y * 0.12;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY, dt * 3.8);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, dt * 2.8);
      groupRef.current.position.y = Math.sin(t * 0.75) * 0.12;
    }

    if (ringRef.current && !paused) {
      ringRef.current.rotation.z = t * 0.09;
    }

    const baseZ = isMobile ? 8.2 : 7.6;
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, THREE.MathUtils.lerp(baseZ, 4.9, p), dt * 3.5);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, THREE.MathUtils.lerp(0.85, 0.35, p), dt * 3.5);
    camera.lookAt(0, 0, 0);
  });

  const scale = isMobile ? 0.78 : 0.92;

  return (
    <>
      <StudioParticles count={isMobile ? 45 : 95} paused={paused} />

      <group ref={groupRef} scale={scale}>
        {/* Sleek orbiting halo rings */}
        <mesh ref={ringRef} rotation={[1.18, 0.24, 0]}>
          <torusGeometry args={[2.85, 0.012, 16, 128]} />
          <meshStandardMaterial
            color="#375B87"
            emissive="#375B87"
            emissiveIntensity={0.65}
            transparent
            opacity={0.58}
          />
        </mesh>
        <mesh rotation={[0.92, -0.45, 0.3]}>
          <torusGeometry args={[2.15, 0.008, 12, 96]} />
          <meshStandardMaterial color="#A7B6CB" transparent opacity={0.28} />
        </mesh>

        {/* Central glowing frosted orb anchor */}
        <mesh position={[0, -0.08, -0.4]}>
          <sphereGeometry args={[0.56, 36, 36]} />
          <meshStandardMaterial
            color="#101B2E"
            emissive="#24395B"
            emissiveIntensity={0.85}
            metalness={0.85}
            roughness={0.18}
          />
        </mesh>

        {/* Primary hero object: sleek laptop */}
        <Float speed={paused ? 0 : 1.4} rotationIntensity={0.16} floatIntensity={0.35}>
          <MinimalLaptop position={[0.15, 0.1, 0.25]} rotation={[0.14, -0.42, 0.05]} />
        </Float>

        {/* Stack of hardcover books */}
        <Float speed={paused ? 0 : 1.2} rotationIntensity={0.2} floatIntensity={0.32}>
          <BookStack position={[-1.65, -0.82, 0.4]} rotation={[0.12, 0.55, -0.08]} />
        </Float>

        {/* Minimalist over-ear headphones */}
        <Float speed={paused ? 0 : 1.6} rotationIntensity={0.22} floatIntensity={0.38}>
          <MinimalHeadphones position={[1.75, 0.92, -0.25]} rotation={[0.18, -0.62, -0.22]} />
        </Float>

        {/* Studio desk lamp */}
        <Float speed={paused ? 0 : 1.3} rotationIntensity={0.18} floatIntensity={0.3}>
          <MinimalDeskLamp position={[1.45, -1.05, 0.2]} rotation={[0.04, -0.7, 0.08]} />
        </Float>
      </group>
    </>
  );
}

export default function HeroScene3D({
  scrollProgressRef,
  isMobile,
  enableBloom,
  paused = false,
  userYawRef,
}: HeroScene3DProps) {
  return (
    <Canvas
      camera={{ position: [0, 0.85, isMobile ? 8.2 : 7.6], fov: 40 }}
      dpr={isMobile ? [1, 1.25] : [1, 1.5]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      <fog attach="fog" args={["#040915", 8, 20]} />
      <ambientLight intensity={0.45} color="#A7B6CB" />
      <directionalLight position={[5, 6, 5]} intensity={1.35} color="#E2E8F0" />
      <directionalLight position={[-6, 3, -3]} intensity={1.1} color="#375B87" />
      <pointLight position={[2, -1, 3]} intensity={3.2} distance={10} decay={2} color="#375B87" />

      {/* Lightweight procedural studio reflections */}
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={1.8} color="#A7B6CB" position={[0, 5, 4]} scale={[8, 2, 1]} />
        <Lightformer intensity={1.3} color="#375B87" position={[-6, 2, -2]} rotation={[0, Math.PI / 2, 0]} scale={[6, 4, 1]} />
        <Lightformer intensity={0.8} color="#E2E8F0" position={[6, 1, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[4, 3, 1]} />
      </Environment>

      <StudioCluster
        scrollProgressRef={scrollProgressRef}
        isMobile={isMobile}
        paused={paused}
        userYawRef={userYawRef}
      />

      {enableBloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1.1} intensity={0.36} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
