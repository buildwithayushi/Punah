import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getSharedVoxelKit } from "@/world/voxelCache";
import { WORLD_PALETTE } from "@/world/palette";
import { WorldLightingRig } from "@/world/WorldLightingRig";
import { FitCamera } from "@/world/FitCamera";

interface StatsTowersProps {
  startRef: MutableRefObject<boolean>;
}

const TOWERS = [
  { id: "listings", x: -3.0, blocks: 6, colorKey: "flame" as const, emblem: "crate" as const },
  { id: "students", x: -1.0, blocks: 10, colorKey: "rose" as const, emblem: "student" as const },
  { id: "matched", x: 1.0, blocks: 4, colorKey: "ctaGreen" as const, emblem: "link" as const },
  { id: "reused", x: 3.0, blocks: 5, colorKey: "lantern" as const, emblem: "recycle" as const },
];

const FIREFLY_COUNT = 22;

/**
 * Four proportional 3D voxel block towers standing on a grass-and-snow strip
 * inside the shared <View> Canvas. Each builds block by block once scrolled into view
 * and is topped with an original voxel emblem (crate, student head, link, recycle sign).
 */
export function StatsTowersSceneContent({ startRef }: StatsTowersProps) {
  const { camera, invalidate } = useThree();
  const kit = useMemo(() => getSharedVoxelKit(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const buildProgressRef = useRef(0);
  const blockRefs = useRef<(THREE.Mesh | null)[][]>([[], [], [], []]);
  const emblemRefs = useRef<(THREE.Group | null)[]>([]);
  const fireflyRef = useRef<THREE.InstancedMesh>(null);

  const fireflies = useMemo(
    () =>
      Array.from({ length: FIREFLY_COUNT }, (_, i) => ({
        x: ((i * 41) % 86) / 10 - 4.3,
        y: 0.4 + ((i * 29) % 34) / 10,
        z: ((i * 17) % 24) / 10 - 1.2,
        phase: i * 0.85,
      })),
    []
  );

  useEffect(() => {
    camera.position.set(0, 2.35, 7.6);
    camera.lookAt(0, 1.4, 0);
    const id = window.setInterval(() => invalidate(), 36);
    return () => window.clearInterval(id);
  }, [camera, invalidate]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (startRef.current) {
      buildProgressRef.current = Math.min(1, buildProgressRef.current + dt * 0.72);
    }
    const p = buildProgressRef.current;

    // Gentle camera breathing sway
    camera.position.x = Math.sin(t * 0.32) * 0.24;
    camera.lookAt(0, 1.4, 0);

    TOWERS.forEach((tower, tIdx) => {
      const colRefs = blockRefs.current[tIdx];
      for (let b = 0; b < tower.blocks; b++) {
        const mesh = colRefs[b];
        if (!mesh) continue;
        const start = (tIdx * 0.08) + (b / tower.blocks) * 0.65;
        const local = THREE.MathUtils.clamp((p - start) / 0.18, 0, 1);
        const ease = 1 - Math.pow(1 - local, 3);
        const s = Math.max(0.001, ease);
        mesh.scale.set(0.92 * s, 0.34 * s, 0.92 * s);
      }

      const emblem = emblemRefs.current[tIdx];
      if (emblem) {
        const topY = tower.blocks * 0.39 + 0.56;
        const show = THREE.MathUtils.clamp((p - (0.55 + tIdx * 0.08)) / 0.25, 0, 1);
        emblem.scale.setScalar(Math.max(0.001, show));
        emblem.position.y = topY + Math.sin(t * 2.2 + tIdx * 1.3) * 0.09;
        emblem.rotation.y = t * 0.85 + tIdx;
      }
    });

    if (fireflyRef.current) {
      for (let i = 0; i < FIREFLY_COUNT; i++) {
        const f = fireflies[i];
        dummy.position.set(
          f.x + Math.sin(t * 0.9 + f.phase) * 0.26,
          f.y + Math.cos(t * 0.7 + f.phase) * 0.18,
          f.z
        );
        const s = 0.05 + (Math.sin(t * 3.8 + i) * 0.5 + 0.5) * 0.05;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        fireflyRef.current.setMatrixAt(i, dummy.matrix);
      }
      fireflyRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <FitCamera size={[9.4, 5.2, 2.8]} target={[0, 2.0, 0]} padding={1.12} elevationDeg={16} />
      <fogExp2 attach="fog" args={[WORLD_PALETTE.bgWarm, 0.032]} />
      <WorldLightingRig mode="golden" />

      {/* Grass-and-snow ground strip */}
      <mesh geometry={kit.boxGeo} material={kit.materials.dirtDark} position={[0, -0.34, 0]} scale={[9.6, 0.38, 2.8]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.grass} position={[0, -0.06, 0]} scale={[9.8, 0.2, 3.0]} />
      {/* Subtle snow patches on top edges */}
      <mesh geometry={kit.boxGeo} material={kit.materials.snow} position={[-3.7, 0.06, 0.6]} scale={[1.2, 0.08, 0.85]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.snow} position={[2.2, 0.06, -0.65]} scale={[1.6, 0.08, 0.9]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.snow} position={[0.1, 0.06, 0.92]} scale={[1.3, 0.07, 0.6]} />

      {/* Four Voxel Towers */}
      {TOWERS.map((tower, tIdx) => (
        <group key={tower.id} position={[tower.x, 0.06, 0]}>
          {/* Stone plinth base */}
          <mesh geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[0, 0.06, 0]} scale={[1.18, 0.16, 1.18]} />

          {/* Stacked voxel blocks */}
          {Array.from({ length: tower.blocks }).map((_, b) => (
            <mesh
              key={b}
              ref={(el) => {
                blockRefs.current[tIdx][b] = el;
              }}
              geometry={kit.boxGeo}
              material={kit.materials[tower.colorKey]}
              position={[0, 0.28 + b * 0.39, 0]}
              scale={[0.001, 0.001, 0.001]}
            />
          ))}

          {/* Floating Voxel Emblem */}
          <group
            ref={(el) => {
              emblemRefs.current[tIdx] = el;
            }}
            position={[0, tower.blocks * 0.39 + 0.56, 0]}
            scale={0.001}
          >
            {tower.emblem === "crate" && (
              <group>
                <mesh geometry={kit.boxGeo} material={kit.materials.wood} scale={[0.56, 0.52, 0.56]} />
                <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, 0, 0]} scale={[0.6, 0.1, 0.6]} />
              </group>
            )}
            {tower.emblem === "student" && (
              <group>
                <mesh geometry={kit.boxGeo} material={kit.materials.snow} scale={[0.52, 0.52, 0.52]} />
                <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, 0.28, 0]} scale={[0.56, 0.16, 0.56]} />
                <mesh geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[-0.12, 0.04, 0.27]} scale={[0.09, 0.09, 0.04]} />
                <mesh geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[0.12, 0.04, 0.27]} scale={[0.09, 0.09, 0.04]} />
              </group>
            )}
            {tower.emblem === "link" && (
              <group>
                <mesh geometry={kit.boxGeo} material={kit.materials.ice} position={[-0.14, 0, 0]} rotation={[0, 0, 0.55]} scale={[0.38, 0.16, 0.16]} />
                <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[0.14, 0, 0]} rotation={[0, 0, 0.55]} scale={[0.38, 0.16, 0.16]} />
              </group>
            )}
            {tower.emblem === "recycle" && (
              <group>
                <mesh geometry={kit.boxGeo} material={kit.materials.ctaGreen} position={[0, 0.18, 0]} scale={[0.42, 0.12, 0.12]} />
                <mesh geometry={kit.boxGeo} material={kit.materials.grassLight} position={[-0.16, -0.08, 0]} rotation={[0, 0, -1.05]} scale={[0.42, 0.12, 0.12]} />
                <mesh geometry={kit.boxGeo} material={kit.materials.ctaGreen} position={[0.16, -0.08, 0]} rotation={[0, 0, 1.05]} scale={[0.42, 0.12, 0.12]} />
              </group>
            )}
          </group>
        </group>
      ))}

      {/* Warm drifting fireflies */}
      <instancedMesh
        ref={fireflyRef}
        args={[kit.boxGeo, kit.materials.lantern, FIREFLY_COUNT]}
      />
    </group>
  );
}
