import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getSharedVoxelKit } from "@/world/voxelCache";
import { WORLD_PALETTE } from "@/world/palette";
import { WorldLightingRig } from "@/world/WorldLightingRig";
import { FitCamera } from "@/world/FitCamera";
import { RECOGNIZABLE_PROPS } from "@/components/hero/voxel/VoxelProps";
import { getDioramaTextTextures } from "./dioramaTextures";

interface DioramaProps {
  progressRef: MutableRefObject<number>;
}

const RAIN_COUNT = 72;
const MINING_CUBE_COUNT = 96;
const FIREFLY_COUNT = 28;
const BUBBLE_COUNT = 16;

const STALL_SLOTS: {
  x: number;
  z: number;
  propIndex: number;
  roof: "roofWarm" | "roofDeep" | "wood" | "grass" | "rose" | "stone";
}[] = [
  { x: -2.6, z: -0.75, propIndex: 0, roof: "roofWarm" }, // Books
  { x: 0.0, z: -0.75, propIndex: 1, roof: "grass" }, // Calculator
  { x: 2.6, z: -0.75, propIndex: 5, roof: "wood" }, // Bicycle
  { x: -2.6, z: 1.55, propIndex: 2, roof: "roofDeep" }, // Kettle
  { x: 0.0, z: 1.55, propIndex: 4, roof: "rose" }, // Backpack
  { x: 2.6, z: 1.55, propIndex: 3, roof: "stone" }, // Laptop
];

const HOSTELS: {
  x: number;
  z: number;
  name: "Limbdi" | "GSMC" | "Rajputana" | "P.C. Ray";
  roof: "roofDeep" | "roofWarm" | "woodDark" | "stoneDark";
}[] = [
  { x: -3.45, z: -3.7, name: "Limbdi", roof: "roofDeep" },
  { x: -1.15, z: -3.9, name: "GSMC", roof: "roofWarm" },
  { x: 1.15, z: -3.9, name: "Rajputana", roof: "woodDark" },
  { x: 3.45, z: -3.7, name: "P.C. Ray", roof: "stoneDark" },
];

const FLOWERS: [number, number, string][] = [
  [-4.1, 0.4, "#ff7aa2"],
  [-3.8, -1.5, "#ffd23f"],
  [-1.9, 2.5, "#ff9e4f"],
  [2.1, 2.7, "#ff7aa2"],
  [4.0, 0.2, "#ffd23f"],
  [3.7, -1.8, "#ff9e4f"],
];

const BUBBLE_PILE: [number, number, number, number][] = Array.from(
  { length: BUBBLE_COUNT },
  (_, i) => {
    const ring = Math.floor(i / 5);
    const angle = (i * 1.45) % (Math.PI * 2);
    const rad = 0.28 + ring * 0.22 + (i % 3) * 0.08;
    return [
      Math.cos(angle) * rad,
      0.24 + ring * 0.34 + (i % 2) * 0.14,
      0.55 + Math.sin(angle) * rad * 0.72,
      ((i % 3) - 1) * 0.18,
    ];
  }
);

/**
 * Full-featured voxel village street diorama rendered inside the shared <View> Canvas.
 * Keeps continuous idle motion (rain, flickering flames, drifting clouds, fireflies,
 * live status flags, slow orbit) so no two frames 3s apart ever look identical.
 */
export function ProblemSolutionSceneContent({ progressRef }: DioramaProps) {
  const { camera, invalidate } = useThree();
  const kit = useMemo(() => getSharedVoxelKit(), []);
  const textTex = useMemo(() => getDioramaTextTextures(), []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorCache = useMemo(() => new Map<string, THREE.MeshStandardMaterial>(), []);

  const getColoredMat = (hex: string, emissive = 0) => {
    const k = `${hex}-${emissive}`;
    let m = colorCache.get(k);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: emissive > 0 ? hex : "#000000",
        emissiveIntensity: emissive,
        roughness: emissive > 0 ? 0.35 : 0.72,
        metalness: 0,
        vertexColors: true,
        toneMapped: emissive === 0,
      });
      colorCache.set(k, m);
    }
    return m;
  };

  useEffect(() => {
    return () => {
      colorCache.forEach((m) => m.dispose());
      colorCache.clear();
    };
  }, [colorCache]);

  // Refs
  const rainRef = useRef<THREE.InstancedMesh>(null);
  const miningRef = useRef<THREE.InstancedMesh>(null);
  const firefliesRef = useRef<THREE.InstancedMesh>(null);
  const bubblesRef = useRef<(THREE.Mesh | null)[]>([]);
  const stallsRef = useRef<(THREE.Group | null)[]>([]);
  const flagRefs = useRef<(THREE.Mesh | null)[]>([]);
  const dustRefs = useRef<(THREE.Mesh | null)[]>([]);
  const signRef = useRef<THREE.Group>(null);
  const signGlowRef = useRef<THREE.Mesh>(null);
  const campfireRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Group>(null);
  const sunRef = useRef<THREE.Mesh>(null);
  const lightningLightRef = useRef<THREE.PointLight>(null);
  const skyPlaneRef = useRef<THREE.MeshBasicMaterial>(null);
  const fogRef = useRef<THREE.FogExp2>(null);

  const rainSeeds = useMemo(
    () =>
      Array.from({ length: RAIN_COUNT }, (_, i) => ({
        x: ((i * 37) % 100) / 10 - 5,
        z: ((i * 53) % 80) / 10 - 4,
        phase: (i * 0.17) % 1,
        speed: 1.4 + (i % 5) * 0.25,
      })),
    []
  );

  const miningSeeds = useMemo(
    () =>
      Array.from({ length: MINING_CUBE_COUNT }, (_, i) => {
        const target = STALL_SLOTS[i % STALL_SLOTS.length];
        const a = (i * 2.399) % (Math.PI * 2);
        return {
          sx: Math.cos(a) * 0.8,
          sy: 0.5 + (i % 4) * 0.35,
          sz: 0.5 + Math.sin(a) * 0.6,
          tx: target.x + Math.cos(i) * 0.55,
          ty: 0.5 + (i % 5) * 0.28,
          tz: target.z + Math.sin(i) * 0.4,
          delay: (i % 12) * 0.035,
        };
      }),
    []
  );

  const fireflySeeds = useMemo(
    () =>
      Array.from({ length: FIREFLY_COUNT }, (_, i) => ({
        x: ((i * 29) % 90) / 10 - 4.5,
        y: 0.6 + ((i * 19) % 28) / 10,
        z: ((i * 41) % 60) / 10 - 3,
        speed: 0.8 + (i % 4) * 0.25,
        phase: i * 0.7,
      })),
    []
  );

  // Reusable colors for smooth storm -> golden hour sky interpolation
  const stormSky = useMemo(() => new THREE.Color(WORLD_PALETTE.stormHorizon), []);
  const goldenSky = useMemo(() => new THREE.Color(WORLD_PALETTE.goldenMid), []);
  const lightningColor = useMemo(() => new THREE.Color(WORLD_PALETTE.stormFlash), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const p = progressRef.current;

    const stormP = THREE.MathUtils.clamp(p / 0.3, 0, 1);
    const shiftP = THREE.MathUtils.clamp((p - 0.28) / 0.32, 0, 1);
    const marketP = THREE.MathUtils.clamp((p - 0.52) / 0.3, 0, 1);

    // Smooth camera orbit path
    const orbit = Math.sin(t * 0.22) * 0.55 * marketP;
    const camX = THREE.MathUtils.lerp(0.65, 1.15 * Math.sin(marketP * 0.85), marketP) + orbit;
    const camY = THREE.MathUtils.lerp(2.15, 4.0, shiftP) + Math.sin(t * 0.35) * 0.08;
    const camZ = THREE.MathUtils.lerp(5.85, 8.3, shiftP) - marketP * 0.7;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(0, 0.72, -0.45);

    // Sky + fog crossfade from storm plum-maroon -> golden hour amber
    const flash =
      p > 0.05 && p < 0.22 ? Math.max(0, Math.sin((p - 0.05) * 90) * 0.85) : 0;
    tempColor.copy(stormSky).lerp(goldenSky, shiftP);
    if (flash > 0.55) tempColor.lerp(lightningColor, 0.55);

    if (skyPlaneRef.current) {
      skyPlaneRef.current.color.copy(tempColor);
    }
    if (fogRef.current) {
      fogRef.current.color.copy(tempColor);
    }
    if (lightningLightRef.current) {
      lightningLightRef.current.intensity = flash > 0.55 ? 8.5 : 0;
    }

    // Rising sun behind hills
    if (sunRef.current) {
      sunRef.current.position.y = THREE.MathUtils.lerp(-2.4, 3.2, shiftP);
      sunRef.current.scale.setScalar(0.85 + shiftP * 0.65);
    }

    // Drifting blocky clouds
    if (cloudsRef.current) {
      cloudsRef.current.position.x = Math.sin(t * 0.14) * 1.6;
    }

    // Rain streaks (active in Beat 1, fade out during Shift)
    if (rainRef.current) {
      const rainVis = Math.max(0, 1 - shiftP * 1.6);
      rainSeeds.forEach((r, i) => {
        const fall = ((t * r.speed + r.phase) % 1) * 6.5;
        dummy.position.set(r.x, 5.2 - fall, r.z);
        dummy.rotation.set(0, 0, -0.14);
        dummy.scale.set(0.03 * rainVis, 0.55 * rainVis, 0.03 * rainVis);
        dummy.updateMatrix();
        rainRef.current!.setMatrixAt(i, dummy.matrix);
      });
      rainRef.current.instanceMatrix.needsUpdate = true;
    }

    // Signpost buries & flickers in Beat 1, clears during Shift
    if (signRef.current) {
      signRef.current.position.y = -shiftP * 0.9;
      signRef.current.scale.setScalar(Math.max(0.01, 1 - shiftP * 0.98));
    }
    if (signGlowRef.current) {
      const mat = signGlowRef.current.material as THREE.MeshStandardMaterial;
      const flicker = stormP > 0.45 ? (Math.sin(t * 28) > 0 ? 0.25 : 1.1) : 1.25;
      mat.emissiveIntensity = flicker * (1 - shiftP);
    }

    // 16 speech-bubble blocks fall & pile around signpost
    bubblesRef.current.forEach((mesh, i) => {
      if (!mesh) return;
      const delay = i * 0.045;
      const drop = THREE.MathUtils.clamp((stormP - delay) / 0.42, 0, 1);
      const easeDrop = 1 - Math.pow(1 - drop, 3);
      const [bx, by, bz, rz] = BUBBLE_PILE[i];
      const burst = shiftP * 2.5;
      mesh.position.set(
        bx + Math.sign(bx || 1) * burst,
        THREE.MathUtils.lerp(4.4, by, easeDrop) + shiftP * 1.4,
        bz + burst * 0.4
      );
      mesh.rotation.set(0, (i % 2 === 0 ? 0.14 : -0.14) + shiftP * 0.8, rz);
      mesh.scale.setScalar(Math.max(0.001, easeDrop * (1 - shiftP * 1.15)));
    });

    // 96 mining burst cubes flying in parabolic arcs from pile -> stalls
    if (miningRef.current) {
      miningSeeds.forEach((m, i) => {
        const local = THREE.MathUtils.clamp((shiftP - m.delay) / 0.72, 0, 1);
        const arc = Math.sin(local * Math.PI) * 2.2;
        const vis = shiftP > 0.02 && shiftP < 0.98 && local > 0 && local < 1 ? 1 : 0;
        dummy.position.set(
          THREE.MathUtils.lerp(m.sx, m.tx, local),
          THREE.MathUtils.lerp(m.sy, m.ty, local) + arc,
          THREE.MathUtils.lerp(m.sz, m.tz, local)
        );
        dummy.rotation.set(t * 2 + i, t * 1.8, i);
        dummy.scale.setScalar(vis * (0.14 + Math.sin(local * Math.PI) * 0.1));
        dummy.updateMatrix();
        miningRef.current!.setMatrixAt(i, dummy.matrix);
      });
      miningRef.current.instanceMatrix.needsUpdate = true;
    }

    // Campfire lights up during Shift & flickers forever
    if (campfireRef.current) {
      const fScale = THREE.MathUtils.clamp((p - 0.34) / 0.25, 0.001, 1);
      campfireRef.current.scale.setScalar(fScale);
    }
    if (flameRef.current) {
      flameRef.current.scale.y = 0.85 + Math.sin(t * 10) * 0.24;
    }

    // 6 distinct wooden stalls pop in with live cycling flags & dust puffs
    const cycleSlot = Math.floor(t / 2.8) % STALL_SLOTS.length;
    stallsRef.current.forEach((g, i) => {
      if (!g) return;
      const delay = i * 0.06;
      const pop = THREE.MathUtils.clamp((marketP - delay) / 0.38, 0, 1);
      const ease = 1 - Math.pow(1 - pop, 3);
      g.scale.setScalar(Math.max(0.001, ease));
      g.position.y = (1 - ease) * -0.9;

      const flag = flagRefs.current[i];
      if (flag) {
        const statusCycle = (i + cycleSlot) % 3;
        const mat = flag.material as THREE.MeshBasicMaterial;
        if (statusCycle === 0) {
          mat.color.set(WORLD_PALETTE.available);
          flag.rotation.z = Math.sin(t * 3 + i) * 0.08;
          flag.position.y = 1.9 + Math.abs(Math.sin(t * 2 + i)) * 0.06;
        } else if (statusCycle === 1) {
          mat.color.set(WORLD_PALETTE.reserved);
          flag.rotation.z = Math.sin(t * 6 + i) * 0.14;
          flag.position.y = 1.88;
        } else {
          mat.color.set(WORLD_PALETTE.sold);
          flag.rotation.z = -0.55;
          flag.position.y = 1.72;
        }
      }

      const dust = dustRefs.current[i];
      if (dust) {
        const isSold = (i + cycleSlot) % 3 === 2;
        const pulse = (t * 0.8 + i * 0.3) % 1;
        dust.scale.setScalar(isSold ? 0.2 + pulse * 0.45 : 0.001);
        dust.position.y = 0.95 + pulse * 0.5;
      }
    });

    // Warm drifting fireflies in golden hour
    if (firefliesRef.current) {
      const fVis = Math.max(0, marketP);
      fireflySeeds.forEach((f, i) => {
        dummy.position.set(
          f.x + Math.sin(t * f.speed + f.phase) * 0.45,
          f.y + Math.cos(t * f.speed * 0.9 + f.phase) * 0.3,
          f.z + Math.sin(t * 0.6 + f.phase) * 0.35
        );
        const twinkle = 0.06 + (Math.sin(t * 3.5 + i) * 0.5 + 0.5) * 0.07;
        dummy.scale.setScalar(fVis * twinkle);
        dummy.updateMatrix();
        firefliesRef.current!.setMatrixAt(i, dummy.matrix);
      });
      firefliesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  // Ensure smooth demand-loop ticking so idle rain/fireflies/flags stay alive
  useEffect(() => {
    const id = window.setInterval(() => invalidate(), 33);
    return () => window.clearInterval(id);
  }, [invalidate]);

  return (
    <group>
      <FitCamera size={[8.8, 4.4, 6.4]} target={[0, 0.8, -0.5]} padding={1.12} elevationDeg={22} />
      <fogExp2 ref={fogRef} attach="fog" args={[WORLD_PALETTE.stormHorizon, 0.048]} />
      <WorldLightingRig mode={progressRef.current > 0.4 ? "golden" : "storm"} />
      <pointLight ref={lightningLightRef} position={[0, 7, 2]} color={WORLD_PALETTE.stormFlash} intensity={0} distance={24} />

      {/* Backdrop sky plane crossfading smoothly storm -> golden hour */}
      <mesh position={[0, 2.5, -10.5]}>
        <planeGeometry args={[32, 16]} />
        <meshBasicMaterial ref={skyPlaneRef} color={WORLD_PALETTE.stormHorizon} />
      </mesh>

      {/* Rising golden sun disc */}
      <mesh ref={sunRef} position={[1.4, -2.4, -9.8]}>
        <circleGeometry args={[2.1, 24]} />
        <meshBasicMaterial color={WORLD_PALETTE.goldenHorizon} />
      </mesh>

      {/* Distant voxel hills */}
      {[
        [-5.2, 0.8, -7.2, 4.4, 2.4, 2.2],
        [0.0, 0.5, -7.8, 5.2, 1.9, 2.4],
        [5.4, 1.1, -7.2, 4.2, 2.8, 2.2],
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} geometry={kit.boxGeo} material={kit.materials.dirtDark} position={[x, y, z]} scale={[w, h, d]} />
      ))}

      {/* Drifting blocky clouds */}
      <group ref={cloudsRef} position={[0, 4.6, -6.2]}>
        {[
          [-3.2, 0, 0, 1.9, 0.36, 0.8],
          [2.8, 0.35, -0.8, 2.2, 0.4, 0.9],
        ].map(([x, y, z, w, h, d], i) => (
          <mesh key={i} geometry={kit.boxGeo} material={kit.materials.snow} position={[x, y, z]} scale={[w, h, d]} />
        ))}
      </group>

      {/* Village ground: grass edges, dirt foundation, cobbled central street */}
      <mesh geometry={kit.boxGeo} material={kit.materials.grass} position={[0, -0.15, -0.4]} scale={[10.4, 0.3, 9.2]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.dirt} position={[0, -0.58, -0.4]} scale={[10.4, 0.56, 9.2]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0, 0.02, 0.4]} scale={[2.2, 0.05, 6.8]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.ice} position={[-3.85, 0.03, 2.6]} scale={[1.35, 0.05, 1.1]} />

      {/* Small voxel flowers along grass edges */}
      {FLOWERS.map(([fx, fz, col], i) => (
        <mesh key={i} geometry={kit.boxGeo} material={getColoredMat(col)} position={[fx, 0.14, fz]} scale={[0.18, 0.22, 0.18]} />
      ))}

      {/* Wooden fences lining the street edges */}
      {[-4.35, 4.35].map((fx) =>
        [-1.8, 0.0, 1.8].map((fz) => (
          <group key={`${fx}-${fz}`} position={[fx, 0.35, fz]}>
            <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} scale={[0.16, 0.72, 0.16]} />
            <mesh geometry={kit.boxGeo} material={kit.materials.wood} position={[0, 0.1, 0.7]} scale={[0.08, 0.1, 1.4]} />
          </group>
        ))
      )}

      {/* Four Hostel Houses with warm lit windows & readable name signs */}
      {HOSTELS.map((h) => (
        <group key={h.name} position={[h.x, 0, h.z]}>
          <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0, 0.85, 0]} scale={[1.85, 1.7, 1.4]} />
          <mesh geometry={kit.boxGeo} material={kit.materials[h.roof]} position={[0, 1.9, 0]} scale={[2.02, 0.46, 1.56]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[-0.4, 0.9, 0.72]} scale={[0.38, 0.34, 0.06]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[0.4, 0.9, 0.72]} scale={[0.38, 0.34, 0.06]} />
          {/* Wooden Hostel Name Sign */}
          <mesh position={[0, 1.52, 0.76]}>
            <planeGeometry args={[1.38, 0.42]} />
            <meshBasicMaterial map={textTex.hostelSigns[h.name]} />
          </mesh>
        </group>
      ))}

      {/* Foreground Signpost with crisp listing card */}
      <group ref={signRef} position={[0, 0, 0.55]}>
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, 0.78, 0]} scale={[0.2, 1.56, 0.2]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.wood} position={[0, 1.32, 0.12]} scale={[1.95, 0.88, 0.14]} />
        <mesh position={[0, 1.32, 0.2]}>
          <planeGeometry args={[1.76, 0.76]} />
          <meshBasicMaterial map={textTex.signpostCard} />
        </mesh>
        <mesh ref={signGlowRef} geometry={kit.boxGeo} material={kit.materials.lantern} position={[0, 1.92, 0]} scale={[0.24, 0.24, 0.24]} />
      </group>

      {/* 16 Falling Speech-Bubble Blocks with readable chat messages */}
      {BUBBLE_PILE.map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            bubblesRef.current[i] = el;
          }}
        >
          <boxGeometry args={[0.96, 0.38, 0.22]} />
          <meshBasicMaterial map={textTex.bubbles[i % textTex.bubbles.length]} />
        </mesh>
      ))}

      {/* Instanced Rain Streaks (72) */}
      <instancedMesh ref={rainRef} args={[undefined, undefined, RAIN_COUNT]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={WORLD_PALETTE.stormFlash} transparent opacity={0.65} />
      </instancedMesh>

      {/* Instanced Mining Burst Cubes (96) */}
      <instancedMesh ref={miningRef} args={[kit.boxGeo, kit.materials.lantern, MINING_CUBE_COUNT]} />

      {/* Instanced Fireflies (28) */}
      <instancedMesh ref={firefliesRef} args={[kit.boxGeo, kit.materials.lantern, FIREFLY_COUNT]} />

      {/* Central Campfire (lights up in Beat 2) */}
      <group ref={campfireRef} position={[0, 0.12, 0.4]} scale={0.001}>
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, 0.08, 0]} scale={[0.62, 0.14, 0.16]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, 0.08, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.62, 0.14, 0.16]} />
        <mesh ref={flameRef} geometry={kit.boxGeo} material={kit.materials.flame} position={[0, 0.4, 0]} scale={[0.32, 0.56, 0.32]} />
        <pointLight position={[0, 0.9, 0]} color={WORLD_PALETTE.flame} intensity={4.8} distance={7} />
      </group>

      {/* 6 Distinct Wooden Marketplace Stalls with Real Multi-Color Hero Props */}
      {STALL_SLOTS.map((st, i) => {
        const propDef = RECOGNIZABLE_PROPS[st.propIndex];
        return (
          <group
            key={i}
            ref={(el) => {
              stallsRef.current[i] = el;
            }}
            position={[st.x, 0, st.z]}
            scale={0.001}
          >
            <mesh geometry={kit.boxGeo} material={kit.materials.wood} position={[0, 0.44, 0]} scale={[1.65, 0.88, 1.1]} />
            <mesh geometry={kit.boxGeo} material={kit.materials[st.roof]} position={[0, 1.54, 0]} scale={[1.82, 0.2, 1.24]} />
            <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-0.72, 0.98, 0.46]} scale={[0.12, 1.14, 0.12]} />
            <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0.72, 0.98, 0.46]} scale={[0.12, 1.14, 0.12]} />

            {/* Real recognizable voxel prop using its original bright palette */}
            <group position={[0, 1.05, 0]} scale={0.9}>
              {propDef.boxes.map(([bx, by, bz, hex, em], bi) => (
                <mesh
                  key={bi}
                  geometry={kit.unitGeo}
                  material={getColoredMat(hex, em ?? 0)}
                  position={[bx * 0.14, (by - 1) * 0.14, bz * 0.14]}
                />
              ))}
            </group>

            {/* Cycling Status Flag */}
            <mesh
              ref={(el) => {
                flagRefs.current[i] = el;
              }}
              position={[0.66, 1.9, 0.36]}
            >
              <boxGeometry args={[0.34, 0.22, 0.08]} />
              <meshBasicMaterial color={WORLD_PALETTE.available} />
            </mesh>

            {/* Dust puff on Sold */}
            <mesh
              ref={(el) => {
                dustRefs.current[i] = el;
              }}
              geometry={kit.boxGeo}
              material={kit.materials.snow}
              position={[0, 1.0, 0.35]}
              scale={0.001}
            />
          </group>
        );
      })}
    </group>
  );
}
