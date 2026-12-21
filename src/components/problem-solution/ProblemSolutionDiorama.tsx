import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getSharedVoxelKit } from "@/world/voxelCache";
import { WORLD_PALETTE } from "@/world/palette";
import { WorldLightingRig } from "@/world/WorldLightingRig";
import { RECOGNIZABLE_PROPS } from "@/components/hero/voxel/VoxelProps";

interface DioramaProps {
  progressRef: MutableRefObject<number>;
}

const STALL_SLOTS: { x: number; z: number; propIndex: number; status: "available" | "reserved" | "sold" }[] = [
  { x: -2.4, z: -0.7, propIndex: 0, status: "available" }, // Books
  { x: 0.0, z: -0.7, propIndex: 1, status: "reserved" }, // Calculator
  { x: 2.4, z: -0.7, propIndex: 5, status: "available" }, // Cycle
  { x: -2.4, z: 1.5, propIndex: 2, status: "sold" }, // Kettle
  { x: 0.0, z: 1.5, propIndex: 4, status: "available" }, // Backpack
  { x: 2.4, z: 1.5, propIndex: 3, status: "available" }, // Laptop
];

const HOSTEL_HOUSES = [
  { x: -3.2, z: -3.4, roof: "roofDeep" as const }, // Limbdi
  { x: -1.1, z: -3.6, roof: "roofWarm" as const }, // GSMC
  { x: 1.1, z: -3.6, roof: "stoneDark" as const }, // Rajputana
  { x: 3.2, z: -3.4, roof: "woodDark" as const }, // P.C. Ray
];

const BUBBLE_OFFSETS: [number, number, number][] = [
  [-0.75, 0.35, 0.72],
  [0.68, 0.38, 0.68],
  [0.0, 0.68, 0.56],
  [-0.55, 0.94, 0.42],
  [0.52, 0.98, 0.42],
  [0.0, 1.28, 0.52],
  [-0.25, 1.52, 0.62],
  [0.28, 1.58, 0.32],
];

/**
 * Pure R3F scene mounted inside a drei <View> (uses the ONE shared world Canvas).
 * Reuses the hero's pixel textures, baked per-face vertex shading, and prop builders.
 */
export function ProblemSolutionSceneContent({ progressRef }: DioramaProps) {
  const { camera, invalidate } = useThree();
  const kit = useMemo(() => getSharedVoxelKit(), []);
  const lastProgress = useRef(-1);

  const bubbleRefs = useRef<(THREE.Mesh | null)[]>([]);
  const stallRefs = useRef<(THREE.Group | null)[]>([]);
  const campfireRef = useRef<THREE.Mesh>(null);
  const signRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const p = progressRef.current;

    const stormP = THREE.MathUtils.clamp(p / 0.34, 0, 1);
    const shiftP = THREE.MathUtils.clamp((p - 0.3) / 0.34, 0, 1);
    const marketP = THREE.MathUtils.clamp((p - 0.56) / 0.38, 0, 1);

    // Camera path: tight on signpost -> pulls back & rises -> slow orbit over square
    const camX = THREE.MathUtils.lerp(0.65, 1.35 * Math.sin(marketP * 0.95), marketP);
    const camY = THREE.MathUtils.lerp(2.2, 4.1, shiftP);
    const camZ = THREE.MathUtils.lerp(5.9, 8.2, shiftP) - marketP * 0.7;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(0, 0.68, -0.35);

    if (signRef.current) {
      signRef.current.scale.setScalar(Math.max(0.01, 1 - shiftP * 0.95));
      signRef.current.position.y = -shiftP * 0.8;
    }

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
        THREE.MathUtils.lerp(4.2, by, easeDrop) + shiftP * 1.35,
        bz + burst * 0.48
      );
      mesh.scale.setScalar(Math.max(0.001, easeDrop * (1 - shiftP)));
      mesh.rotation.y = shiftP * 1.15 + i * 0.3;
    });

    if (campfireRef.current) {
      const fireScale = THREE.MathUtils.clamp((p - 0.36) / 0.25, 0.001, 1);
      campfireRef.current.scale.set(fireScale, fireScale, fireScale);
    }

    stallRefs.current.forEach((g, i) => {
      if (!g) return;
      const delay = i * 0.08;
      const pop = THREE.MathUtils.clamp((marketP - delay) / 0.35, 0, 1);
      const ease = 1 - Math.pow(1 - pop, 3);
      g.scale.setScalar(Math.max(0.001, ease));
      g.position.y = (1 - ease) * -0.85;
    });

    if (Math.abs(p - lastProgress.current) > 0.0005) {
      lastProgress.current = p;
      invalidate();
    }
  });

  // Trigger demand re-renders whenever GSAP ScrollTrigger updates progressRef
  useEffect(() => {
    invalidate();
    const id = window.setInterval(() => {
      if (Math.abs(progressRef.current - lastProgress.current) > 0.001) {
        invalidate();
      }
    }, 32);
    return () => window.clearInterval(id);
  }, [progressRef, invalidate]);

  const statusMat = (st: "available" | "reserved" | "sold") =>
    st === "available"
      ? kit.materials.ctaGreen
      : st === "reserved"
      ? kit.materials.lantern
      : kit.materials.rose;

  return (
    <group>
      <fogExp2 attach="fog" args={[WORLD_PALETTE.stormHorizon, 0.055]} />
      <WorldLightingRig mode={progressRef.current > 0.4 ? "golden" : "storm"} />

      {/* Lush grassy village terrace + dirt foundation */}
      <mesh geometry={kit.boxGeo} material={kit.materials.grass} position={[0, -0.15, -0.4]} scale={[9.8, 0.3, 8.8]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.dirt} position={[0, -0.55, -0.4]} scale={[9.8, 0.5, 8.8]} />
      {/* Cobbled central path */}
      <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0, 0.02, 0.4]} scale={[1.7, 0.06, 6.4]} />
      {/* Small magic ice pond edge (under 5% accent) */}
      <mesh geometry={kit.boxGeo} material={kit.materials.ice} position={[-3.6, 0.02, 2.5]} scale={[1.2, 0.05, 1.0]} />

      {/* Four Hostel Houses in back */}
      {HOSTEL_HOUSES.map((h, i) => (
        <group key={i} position={[h.x, 0, h.z]}>
          <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0, 0.72, 0]} scale={[1.65, 1.45, 1.32]} />
          <mesh geometry={kit.boxGeo} material={kit.materials[h.roof]} position={[0, 1.65, 0]} scale={[1.82, 0.42, 1.5]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[0, 0.85, 0.68]} scale={[0.42, 0.32, 0.06]} />
        </group>
      ))}

      {/* Foreground Signpost (buried in Beat 1) */}
      <group ref={signRef} position={[0, 0, 0.55]}>
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, 0.72, 0]} scale={[0.18, 1.44, 0.18]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.wood} position={[0, 1.18, 0.12]} scale={[1.38, 0.62, 0.12]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.snow} position={[0, 1.18, 0.19]} scale={[1.14, 0.4, 0.04]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[0, 1.62, 0]} scale={[0.2, 0.2, 0.2]} />
      </group>

      {/* Falling Speech-Bubble Blocks (warm rose / muted stone — no pure primaries) */}
      {BUBBLE_OFFSETS.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            bubbleRefs.current[i] = el;
          }}
          geometry={kit.boxGeo}
          material={i % 2 === 0 ? kit.materials.roofDeep : kit.materials.stoneDark}
          scale={[0.64, 0.36, 0.42]}
        />
      ))}

      {/* Central Campfire (lights up in Beat 2) */}
      <mesh
        ref={campfireRef}
        geometry={kit.boxGeo}
        material={kit.materials.flame}
        position={[0, 0.32, 0.45]}
        scale={0.001}
      />

      {/* 6 Wooden Marketplace Stalls reusing Hero RECOGNIZABLE_PROPS */}
      {STALL_SLOTS.map((st, i) => {
        const propDef = RECOGNIZABLE_PROPS[st.propIndex];
        return (
          <group
            key={i}
            ref={(el) => {
              stallRefs.current[i] = el;
            }}
            position={[st.x, 0, st.z]}
            scale={0.001}
          >
            <mesh geometry={kit.boxGeo} material={kit.materials.wood} position={[0, 0.42, 0]} scale={[1.55, 0.84, 1.05]} />
            <mesh geometry={kit.boxGeo} material={kit.materials.roofWarm} position={[0, 1.5, 0]} scale={[1.7, 0.18, 1.2]} />
            <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-0.7, 0.96, 0.44]} scale={[0.12, 1.12, 0.12]} />
            <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0.7, 0.96, 0.44]} scale={[0.12, 1.12, 0.12]} />

            {/* Reused hero voxel product cluster */}
            <group position={[0, 1.02, 0]} scale={0.78}>
              {propDef.boxes.map(([bx, by, bz, , em], bi) => (
                <mesh
                  key={bi}
                  geometry={kit.unitGeo}
                  material={em ? kit.materials.lantern : kit.materials.snow}
                  position={[bx * 0.14, (by - 1) * 0.14, bz * 0.14]}
                />
              ))}
            </group>

            {/* Status flag on stall */}
            <mesh
              geometry={kit.boxGeo}
              material={statusMat(st.status)}
              position={[0.62, 1.88, 0.36]}
              scale={[0.3, 0.2, 0.08]}
            />
          </group>
        );
      })}
    </group>
  );
}
