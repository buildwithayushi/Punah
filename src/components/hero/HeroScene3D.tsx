import { useRef, useMemo, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import {
  BooksModel,
  LaptopModel,
  CalculatorModel,
  CycleModel,
  BackpackModel,
  CardboardBoxModel,
} from "@/components/hero/models/CampusModels";

interface HeroScene3DProps {
  scrollProgressRef: MutableRefObject<number>;
  isMobile: boolean;
  enableBloom: boolean;
}

interface OrbitItemConfig {
  id: string;
  angle: number;
  radius: number;
  yOffset: number;
  speed: number;
  rotSpeed: number;
  scatterScale: number;
  node: React.ReactNode;
}

function CentralOrb({
  scrollProgressRef,
}: {
  scrollProgressRef: MutableRefObject<number>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const p = scrollProgressRef.current;

    if (groupRef.current) {
      const pulse = 1 + Math.sin(t * 2.1) * 0.05;
      const s = pulse * (1 + p * 0.35);
      groupRef.current.scale.setScalar(s);
    }
    if (ring1Ref.current) {
      ring1Ref.current.rotation.z = t * 0.35 + p * 1.4;
      ring1Ref.current.rotation.x = Math.PI / 2.25 + Math.sin(t * 0.6) * 0.08;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.z = -t * 0.25 - p * 1.8;
      ring2Ref.current.rotation.y = Math.cos(t * 0.5) * 0.14;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Glowing central orb core */}
      <mesh>
        <icosahedronGeometry args={[0.62, 3]} />
        <meshStandardMaterial
          color="#ff7a18"
          emissive="#ff7a18"
          emissiveIntensity={1.65}
          roughness={0.18}
          metalness={0.35}
          toneMapped={false}
        />
      </mesh>

      {/* Outer translucent violet energy shell */}
      <mesh>
        <icosahedronGeometry args={[0.88, 2]} />
        <meshBasicMaterial
          color="#7c3aed"
          wireframe
          transparent
          opacity={0.38}
        />
      </mesh>

      {/* Primary tilted ring */}
      <mesh ref={ring1Ref} rotation={[Math.PI / 2.25, 0.2, 0]}>
        <torusGeometry args={[1.65, 0.018, 12, 96]} />
        <meshBasicMaterial
          color="#ff7a18"
          transparent
          opacity={0.75}
          toneMapped={false}
        />
      </mesh>

      {/* Secondary wide violet orbital ring */}
      <mesh ref={ring2Ref} rotation={[Math.PI / 2.6, -0.35, 0]}>
        <torusGeometry args={[2.55, 0.014, 12, 96]} />
        <meshBasicMaterial
          color="#a78bfa"
          transparent
          opacity={0.55}
          toneMapped={false}
        />
      </mesh>

      <pointLight color="#ff7a18" intensity={5.2} distance={10} decay={2} />
      <pointLight
        position={[-1.4, 1.1, 1.2]}
        color="#7c3aed"
        intensity={4.5}
        distance={10}
        decay={2}
      />
    </group>
  );
}

function OrbitingItems({
  scrollProgressRef,
  isMobile,
}: {
  scrollProgressRef: MutableRefObject<number>;
  isMobile: boolean;
}) {
  const itemRefs = useRef<(THREE.Group | null)[]>([]);
  const orbitGroupRef = useRef<THREE.Group>(null);
  const { pointer } = useThree();
  const smoothedScroll = useRef(0);

  const items: OrbitItemConfig[] = useMemo(
    () => [
      {
        id: "books",
        angle: 0.2,
        radius: 2.35,
        yOffset: 0.95,
        speed: 1.2,
        rotSpeed: 0.35,
        scatterScale: 4.8,
        node: <BooksModel />,
      },
      {
        id: "laptop",
        angle: 1.25,
        radius: 2.6,
        yOffset: -0.55,
        speed: 1.05,
        rotSpeed: 0.28,
        scatterScale: 5.2,
        node: <LaptopModel />,
      },
      {
        id: "calculator",
        angle: 2.35,
        radius: 2.25,
        yOffset: 1.15,
        speed: 1.45,
        rotSpeed: 0.42,
        scatterScale: 4.6,
        node: <CalculatorModel />,
      },
      {
        id: "cycle",
        angle: 3.4,
        radius: 2.75,
        yOffset: -0.35,
        speed: 0.95,
        rotSpeed: 0.24,
        scatterScale: 5.6,
        node: <CycleModel />,
      },
      {
        id: "backpack",
        angle: 4.45,
        radius: 2.4,
        yOffset: 0.72,
        speed: 1.3,
        rotSpeed: 0.32,
        scatterScale: 4.9,
        node: <BackpackModel />,
      },
      {
        id: "box",
        angle: 5.45,
        radius: 2.5,
        yOffset: -1.0,
        speed: 1.15,
        rotSpeed: 0.38,
        scatterScale: 5.1,
        node: <CardboardBoxModel />,
      },
    ],
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    smoothedScroll.current = THREE.MathUtils.lerp(
      smoothedScroll.current,
      scrollProgressRef.current,
      dt * 4.8
    );
    const p = smoothedScroll.current;

    // Gentle cursor parallax on the whole orbit cluster
    if (orbitGroupRef.current) {
      const targetRotY = pointer.x * (isMobile ? 0.12 : 0.38);
      const targetRotX = -pointer.y * (isMobile ? 0.08 : 0.24);
      orbitGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        orbitGroupRef.current.rotation.y,
        targetRotY,
        dt * 3.0
      );
      orbitGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        orbitGroupRef.current.rotation.x,
        targetRotX,
        dt * 3.0
      );
    }

    // Update each object's orbit, sin-wave bob, gentle spin, and scroll scatter
    items.forEach((item, idx) => {
      const g = itemRefs.current[idx];
      if (!g) return;

      const currentAngle = item.angle + t * 0.16;
      const radialBase = item.radius + p * item.scatterScale;

      const x = Math.cos(currentAngle) * radialBase;
      const z = Math.sin(currentAngle) * (radialBase * 0.72);
      const y =
        item.yOffset +
        Math.sin(t * item.speed + idx * 1.1) * 0.22 +
        Math.sign(item.yOffset || 1) * p * 2.2;

      g.position.set(x, y, z);
      g.rotation.y = t * item.rotSpeed + p * 1.4;
      g.rotation.x = Math.sin(t * 0.7 + idx) * 0.14;
      g.rotation.z = Math.cos(t * 0.6 + idx) * 0.1;
    });
  });

  // Shift focal center right (~8-10% further right) on desktop for clean headline breathing space.
  // On mobile, keep it centered behind and slightly lower than the text.
  const anchorX = isMobile ? 0 : 3.25;
  const anchorY = isMobile ? -0.65 : 0.1;

  return (
    <group ref={orbitGroupRef} position={[anchorX, anchorY, 0]}>
      <CentralOrb scrollProgressRef={scrollProgressRef} />

      {items.map((item, idx) => (
        <group
          key={item.id}
          ref={(el) => {
            itemRefs.current[idx] = el;
          }}
          scale={isMobile ? 0.68 : 0.92}
        >
          {item.node}
        </group>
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
    const targetZ = THREE.MathUtils.lerp(baseZ, 3.6, p);
    const targetX = pointer.x * (isMobile ? 0.18 : 0.55);
    const targetY = 0.25 + pointer.y * (isMobile ? 0.12 : 0.35);

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, dt * 3.2);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, dt * 3.2);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, dt * 3.8);
    camera.lookAt(isMobile ? 0 : 1.05, isMobile ? -0.15 : 0.08, 0);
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
      camera={{ position: [0, 0.25, isMobile ? 10.2 : 8.4], fov: 44 }}
      dpr={isMobile ? [1, 1.25] : [1, 1.6]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      {/* Subtle depth fog matching dark hero background */}
      <fog attach="fog" args={["#0a0a0f", 7, 19]} />

      {/* Soft violet + orange rim lighting */}
      <ambientLight intensity={0.42} color="#ddd6fe" />
      <directionalLight position={[6, 5, 4]} intensity={1.85} color="#ff7a18" />
      <directionalLight position={[-6, 3, -3]} intensity={1.45} color="#7c3aed" />
      <hemisphereLight args={["#7c3aed", "#0a0a0f", 0.5]} />

      <ScrollCameraRig
        scrollProgressRef={scrollProgressRef}
        isMobile={isMobile}
      />

      <OrbitingItems
        scrollProgressRef={scrollProgressRef}
        isMobile={isMobile}
      />

      {/* Glowing background particles */}
      <Sparkles
        count={isMobile ? 28 : 84}
        scale={[14, 7, 9]}
        size={isMobile ? 1.4 : 1.9}
        speed={0.28}
        opacity={0.58}
        color="#c4b5fd"
      />
      <Sparkles
        count={isMobile ? 14 : 42}
        scale={[12, 6, 8]}
        size={isMobile ? 1.2 : 1.7}
        speed={0.24}
        opacity={0.52}
        color="#ff9b54"
      />

      {/* Subtle selective bloom on desktop only */}
      {enableBloom && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={0.9}
            intensity={0.48}
          />
        </EffectComposer>
      )}
    </Canvas>
  );
}
