import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getSharedVoxelKit } from "@/world/voxelCache";
import { WORLD_PALETTE } from "@/world/palette";
import { WorldLightingRig } from "@/world/WorldLightingRig";
import { FitCamera } from "@/world/FitCamera";

interface TrustPathDioramaProps {
  progressRef: MutableRefObject<number>;
}

const PATH_BLOCKS = 16;
const STATIONS = [
  { y: 2.7, icon: "shield", threshold: 0.12 },
  { y: 0.9, icon: "bolt", threshold: 0.36 },
  { y: -0.9, icon: "key", threshold: 0.62 },
  { y: -2.7, icon: "flag", threshold: 0.85 },
] as const;

const FIREFLY_COUNT = 18;

/**
 * Pure R3F vertical voxel stone path strip mounted inside the shared <View> Canvas.
 * Builds block by block on scroll, lighting torches and floating voxel icons
 * (shield, lightning, key, flag) at each of the 4 trust stations.
 */
export function TrustPathSceneContent({ progressRef }: TrustPathDioramaProps) {
  const { camera, invalidate } = useThree();
  const kit = useMemo(() => getSharedVoxelKit(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const stoneRefs = useRef<(THREE.Mesh | null)[]>([]);
  const flameRefs = useRef<(THREE.Mesh | null)[]>([]);
  const iconRefs = useRef<(THREE.Group | null)[]>([]);
  const fireflyRef = useRef<THREE.InstancedMesh>(null);

  const fireflies = useMemo(
    () =>
      Array.from({ length: FIREFLY_COUNT }, (_, i) => ({
        x: ((i * 23) % 14) / 10 - 0.7,
        y: ((i * 31) % 60) / 10 - 3.0,
        z: ((i * 17) % 12) / 10 - 0.4,
        phase: i * 0.9,
      })),
    []
  );

  useEffect(() => {
    camera.position.set(0.2, 0, 7.6);
    camera.lookAt(0, 0, 0);
    const id = window.setInterval(() => invalidate(), 36);
    return () => window.clearInterval(id);
  }, [camera, invalidate]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const p = Math.max(0.08, progressRef.current);

    // 1. Stone path blocks build downward block by block
    stoneRefs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const start = (i / PATH_BLOCKS) * 0.9;
      const local = THREE.MathUtils.clamp((p - start) / 0.14, 0, 1);
      const ease = 1 - Math.pow(1 - local, 3);
      mesh.scale.set(0.62 * ease, 0.34 * ease, 0.56 * ease);
    });

    // 2. At each station: torch lights up & voxel icon floats/rotates
    STATIONS.forEach((st, idx) => {
      const lit = p >= st.threshold;
      const flame = flameRefs.current[idx];
      if (flame) {
        const flicker = 0.85 + Math.sin(t * 10 + idx * 2.1) * 0.22;
        flame.scale.setScalar(lit ? flicker : 0.001);
      }

      const icon = iconRefs.current[idx];
      if (icon) {
        const show = THREE.MathUtils.clamp((p - st.threshold) / 0.12, 0, 1);
        icon.scale.setScalar(Math.max(0.001, show));
        icon.rotation.y = t * 1.1 + idx;
        icon.position.y = st.y + 0.32 + Math.sin(t * 2.1 + idx) * 0.08;
      }
    });

    // 3. Drifting fireflies around lit torches
    if (fireflyRef.current) {
      fireflies.forEach((f, i) => {
        dummy.position.set(
          f.x + Math.sin(t * 1.1 + f.phase) * 0.22,
          f.y + Math.cos(t * 0.9 + f.phase) * 0.18,
          f.z
        );
        const s = 0.05 + (Math.sin(t * 4 + i) * 0.5 + 0.5) * 0.05;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        fireflyRef.current!.setMatrixAt(i, dummy.matrix);
      });
      fireflyRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <FitCamera size={[1.5, 6.8, 1.2]} target={[0, 0, 0]} padding={1.14} elevationDeg={0} />
      <fogExp2 attach="fog" args={[WORLD_PALETTE.bgDeep, 0.04]} />
      <WorldLightingRig mode="golden" />

      {/* Vertical stone path blocks */}
      {Array.from({ length: PATH_BLOCKS }).map((_, i) => {
        const y = 3.1 - (i / (PATH_BLOCKS - 1)) * 6.2;
        const xJitter = ((i % 2) - 0.5) * 0.14;
        return (
          <mesh
            key={i}
            ref={(el) => {
              stoneRefs.current[i] = el;
            }}
            geometry={kit.boxGeo}
            material={i % 3 === 0 ? kit.materials.stoneDark : kit.materials.stone}
            position={[xJitter, y, 0]}
          />
        );
      })}

      {/* Four Torch Stations + Floating Voxel Icons */}
      {STATIONS.map((st, idx) => (
        <group key={st.icon} position={[0, st.y, 0.45]}>
          {/* Wooden torch post */}
          <mesh
            geometry={kit.boxGeo}
            material={kit.materials.woodDark}
            position={[-0.36, -0.05, 0]}
            scale={[0.12, 0.46, 0.12]}
          />
          {/* Flickering emissive flame */}
          <mesh
            ref={(el) => {
              flameRefs.current[idx] = el;
            }}
            geometry={kit.boxGeo}
            material={idx % 2 === 0 ? kit.materials.flame : kit.materials.lantern}
            position={[-0.36, 0.25, 0]}
            scale={[0.16, 0.22, 0.16]}
          />

          {/* Floating Voxel Icon per station */}
          <group
            ref={(el) => {
              iconRefs.current[idx] = el;
            }}
            position={[0.38, 0.32, 0.15]}
            scale={0.001}
          >
            {st.icon === "shield" && (
              <mesh
                geometry={kit.boxGeo}
                material={kit.materials.ctaGreen}
                scale={[0.34, 0.4, 0.14]}
              />
            )}
            {st.icon === "bolt" && (
              <mesh
                geometry={kit.boxGeo}
                material={kit.materials.lantern}
                scale={[0.24, 0.44, 0.12]}
                rotation={[0, 0, 0.28]}
              />
            )}
            {st.icon === "key" && (
              <group>
                <mesh
                  geometry={kit.boxGeo}
                  material={kit.materials.ice}
                  position={[0, 0.12, 0]}
                  scale={[0.24, 0.24, 0.1]}
                />
                <mesh
                  geometry={kit.boxGeo}
                  material={kit.materials.ice}
                  position={[0, -0.14, 0]}
                  scale={[0.1, 0.3, 0.1]}
                />
              </group>
            )}
            {st.icon === "flag" && (
              <group>
                <mesh
                  geometry={kit.boxGeo}
                  material={kit.materials.wood}
                  position={[-0.14, 0, 0]}
                  scale={[0.08, 0.48, 0.08]}
                />
                <mesh
                  geometry={kit.boxGeo}
                  material={kit.materials.rose}
                  position={[0.06, 0.1, 0]}
                  scale={[0.32, 0.22, 0.08]}
                />
              </group>
            )}
          </group>
        </group>
      ))}

      {/* Drifting fireflies */}
      <instancedMesh
        ref={fireflyRef}
        args={[kit.boxGeo, kit.materials.lantern, FIREFLY_COUNT]}
      />
    </group>
  );
}
