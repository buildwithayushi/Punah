import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getSharedVoxelKit } from "@/world/voxelCache";
import { WORLD_PALETTE } from "@/world/palette";
import { WorldLightingRig } from "@/world/WorldLightingRig";

function ShelfGroup({ position }: { position: [number, number, number] }) {
  const kit = useMemo(() => getSharedVoxelKit(), []);
  const flagRef = useRef<THREE.Mesh>(null);
  const bookRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (flagRef.current) {
      flagRef.current.position.y = 1.48 + Math.sin(t * 2.2) * 0.05;
    }
    if (bookRef.current) {
      bookRef.current.rotation.y = Math.sin(t * 0.7) * 0.14;
    }
  });

  return (
    <group position={position}>
      {/* Warm wooden shelf block */}
      <mesh geometry={kit.boxGeo} material={kit.materials.wood} position={[0, 0, 0]} scale={[2.3, 0.26, 1.15]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-0.85, -0.24, 0]} scale={[0.2, 0.28, 0.24]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0.85, -0.24, 0]} scale={[0.2, 0.28, 0.24]} />

      {/* Voxel Book stack */}
      <group ref={bookRef} position={[-0.25, 0.34, 0]}>
        <mesh geometry={kit.boxGeo} material={kit.materials.roofWarm} scale={[0.88, 0.38, 0.64]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.snow} position={[0, 0, 0.31]} scale={[0.8, 0.3, 0.06]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.grassLight} position={[0.06, 0.28, 0]} scale={[0.66, 0.2, 0.5]} />
      </group>

      {/* Flagpole + Available Green Flag */}
      <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0.78, 0.88, 0]} scale={[0.09, 1.52, 0.09]} />
      <mesh ref={flagRef} geometry={kit.boxGeo} material={kit.materials.ctaGreen} position={[1.05, 1.48, 0]} scale={[0.5, 0.28, 0.07]} />
      <pointLight position={[0.6, 1.2, 0.8]} color={WORLD_PALETTE.lantern} intensity={3.2} distance={5} />
    </group>
  );
}

function QuestBoardGroup({ position }: { position: [number, number, number] }) {
  const kit = useMemo(() => getSharedVoxelKit(), []);
  const courierRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (courierRef.current) {
      courierRef.current.position.x = 0.2 + Math.sin(t * 1.1) * 0.65;
      courierRef.current.position.y = 0.14 + Math.abs(Math.sin(t * 5.2)) * 0.05;
    }
  });

  return (
    <group position={position}>
      {/* Lush grassy strip + dirt courier path */}
      <mesh geometry={kit.boxGeo} material={kit.materials.grass} position={[0.1, -0.18, 0.1]} scale={[3.8, 0.2, 1.7]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.dirt} position={[0.1, -0.04, 0.2]} scale={[3.1, 0.1, 0.88]} />

      {/* Wooden Quest Notice Board */}
      <group position={[-0.95, 0.68, 0]}>
        <mesh geometry={kit.boxGeo} material={kit.materials.wood} scale={[1.1, 0.88, 0.14]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.snow} position={[0, 0.02, 0.09]} scale={[0.74, 0.56, 0.05]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-0.4, -0.56, 0]} scale={[0.12, 0.45, 0.12]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0.4, -0.56, 0]} scale={[0.12, 0.45, 0.12]} />
      </group>

      {/* Rajputana Hostel Mini Building */}
      <group position={[1.15, 0.64, -0.1]}>
        <mesh geometry={kit.boxGeo} material={kit.materials.stone} scale={[0.96, 1.28, 0.9]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.roofDeep} position={[0, 0.8, 0]} scale={[1.08, 0.34, 1.04]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[0, 0.18, 0.47]} scale={[0.3, 0.26, 0.05]} />
      </group>

      {/* Small Voxel Courier carrying glowing box */}
      <group ref={courierRef} position={[0.2, 0.14, 0.22]}>
        <mesh geometry={kit.boxGeo} material={kit.materials.roofWarm} position={[0, 0.22, 0]} scale={[0.24, 0.3, 0.18]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.snow} position={[0, 0.48, 0]} scale={[0.22, 0.22, 0.22]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.ctaGreen} position={[-0.22, 0.26, 0.05]} scale={[0.2, 0.18, 0.18]} />
      </group>
    </group>
  );
}

/**
 * Pure R3F scene mounted inside a drei <View> (shares the ONE world Canvas).
 * Runs gentle idle animation while keeping the WebGL context unified.
 */
export function LiveAvailabilitySceneContent() {
  const { camera, invalidate } = useThree();

  useEffect(() => {
    camera.position.set(0, 1.85, 5.5);
    camera.lookAt(0, 0.4, 0);
    // Keep subtle idle animation alive when mounted in viewport
    const id = window.setInterval(() => invalidate(), 40);
    return () => window.clearInterval(id);
  }, [camera, invalidate]);

  return (
    <group>
      <fogExp2 attach="fog" args={[WORLD_PALETTE.bgWarm, 0.048]} />
      <WorldLightingRig mode="golden" />
      <ShelfGroup position={[-2.1, -0.2, 0]} />
      <QuestBoardGroup position={[1.8, -0.2, 0]} />
    </group>
  );
}
