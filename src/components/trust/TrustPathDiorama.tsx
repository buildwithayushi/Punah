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

const FLOOR_THRESHOLDS = [0.02, 0.28, 0.56, 0.80] as const;
const FLOOR_YS = [-2.25, -0.75, 0.75, 2.15] as const;
const FIREFLY_COUNT = 20;

/**
 * 4-floor Voxel Trust Tower rendered inside the shared <View> Canvas:
 *   Floor 1: Gate with recognizable Student ID card
 *   Floor 2: Live-status Beacon with pulsing lantern
 *   Floor 3: Reviews floor with rotating golden voxel star
 *   Floor 4: Moderation rooftop with waving flag
 * Uses ONLY getSharedVoxelKit() geometries/materials & WORLD_PALETTE tokens.
 */
export function TrustPathSceneContent({ progressRef }: TrustPathDioramaProps) {
  const { invalidate } = useThree();
  const kit = useMemo(() => getSharedVoxelKit(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const towerRef = useRef<THREE.Group>(null);
  const floorRefs = useRef<(THREE.Group | null)[]>([null, null, null, null]);
  const idCardRef = useRef<THREE.Group>(null);
  const beaconCoreRef = useRef<THREE.Mesh>(null);
  const starRef = useRef<THREE.Group>(null);
  const flagSegRefs = useRef<(THREE.Mesh | null)[]>([]);
  const highlightLightRef = useRef<THREE.PointLight>(null);
  const highlightRingRef = useRef<THREE.Mesh>(null);
  const fireflyRef = useRef<THREE.InstancedMesh>(null);

  const fireflies = useMemo(
    () =>
      Array.from({ length: FIREFLY_COUNT }, (_, i) => ({
        angle: (i / FIREFLY_COUNT) * Math.PI * 2,
        radius: 0.92 + (i % 3) * 0.22,
        y: -2.5 + ((i * 37) % 54) / 10,
        speed: 0.35 + (i % 4) * 0.12,
        phase: i * 0.9,
      })),
    []
  );

  useEffect(() => {
    const id = window.setInterval(() => invalidate(), 36);
    return () => window.clearInterval(id);
  }, [invalidate]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const p = Math.max(0.05, progressRef.current);

    // Subtle idle rotation/breathing of the whole tower
    if (towerRef.current) {
      towerRef.current.rotation.y = Math.sin(t * 0.42) * 0.16;
    }

    // Determine active floor (0..3) matching the scroll step in view
    let activeIdx = 0;
    for (let i = 0; i < FLOOR_THRESHOLDS.length; i++) {
      if (p >= FLOOR_THRESHOLDS[i]) activeIdx = i;
    }

    // Grow each floor smoothly on scroll
    floorRefs.current.forEach((group, i) => {
      if (!group) return;
      const start = FLOOR_THRESHOLDS[i];
      const local = THREE.MathUtils.clamp((p - start) / 0.18, 0, 1);
      const ease = 1 - Math.pow(1 - local, 3);
      // Floor 1 is always visible as the grounded base; upper floors pop in on scroll
      const s = i === 0 ? Math.max(0.92, ease) : Math.max(0.001, ease);
      group.scale.setScalar(s);
    });

    // Active floor highlight ring & moving warm spotlight
    const targetY = FLOOR_YS[activeIdx];
    if (highlightLightRef.current) {
      highlightLightRef.current.position.y = THREE.MathUtils.lerp(
        highlightLightRef.current.position.y,
        targetY + 0.35,
        dt * 6
      );
      highlightLightRef.current.intensity = 4.5 + Math.sin(t * 3.8) * 0.8;
    }
    if (highlightRingRef.current) {
      highlightRingRef.current.position.y = THREE.MathUtils.lerp(
        highlightRingRef.current.position.y,
        targetY - 0.16,
        dt * 6
      );
      const pulse = 1.0 + Math.sin(t * 4.2) * 0.04;
      highlightRingRef.current.scale.set(1.56 * pulse, 0.06, 1.46 * pulse);
    }

    // Floor 1: gentle sway on the hanging Student ID card
    if (idCardRef.current) {
      idCardRef.current.rotation.z = Math.sin(t * 1.9) * 0.07;
      idCardRef.current.rotation.y = Math.sin(t * 1.2) * 0.14;
    }

    // Floor 2: pulsing live-status beacon lantern
    if (beaconCoreRef.current) {
      const pulse = 0.88 + Math.sin(t * 4.8) * 0.2;
      beaconCoreRef.current.scale.set(0.42 * pulse, 0.5 * pulse, 0.42 * pulse);
    }

    // Floor 3: golden voxel star slowly rotating & bobbing
    if (starRef.current) {
      starRef.current.rotation.y = t * 1.25;
      starRef.current.position.y = 0.58 + Math.sin(t * 2.4) * 0.08;
    }

    // Floor 4: waving voxel moderation flag segments
    flagSegRefs.current.forEach((seg, idx) => {
      if (!seg) return;
      seg.position.z = Math.sin(t * 5.2 - idx * 0.85) * (0.04 + idx * 0.03);
    });

    // Ambient drifting fireflies orbiting the tower
    if (fireflyRef.current) {
      fireflies.forEach((f, i) => {
        const ang = f.angle + t * f.speed;
        dummy.position.set(
          Math.cos(ang) * f.radius,
          f.y + Math.sin(t * 1.3 + f.phase) * 0.14,
          Math.sin(ang) * f.radius * 0.65
        );
        const s = 0.045 + (Math.sin(t * 4.2 + i) * 0.5 + 0.5) * 0.04;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        fireflyRef.current!.setMatrixAt(i, dummy.matrix);
      });
      fireflyRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <FitCamera size={[2.2, 6.9, 2.0]} target={[0, 0.2, 0]} padding={1.12} elevationDeg={10} azimuthDeg={10} />
      <fogExp2 attach="fog" args={[WORLD_PALETTE.bgDeep, 0.032]} />
      <WorldLightingRig mode="golden" />

      <group ref={towerRef}>
        {/* Sliding active-floor highlight rim */}
        <mesh
          ref={highlightRingRef}
          geometry={kit.boxGeo}
          material={kit.materials.lantern}
          position={[0, FLOOR_YS[0] - 0.16, 0]}
          scale={[1.56, 0.06, 1.46]}
        />
        <pointLight
          ref={highlightLightRef}
          position={[0.6, FLOOR_YS[0] + 0.35, 1.3]}
          color={WORLD_PALETTE.lantern}
          intensity={4.5}
          distance={5.5}
        />

        {/* FLOOR 1: Gate with Student ID Card */}
        <group
          ref={(el) => {
            floorRefs.current[0] = el;
          }}
          position={[0, FLOOR_YS[0], 0]}
        >
          {/* Base plinth + grass trim */}
          <mesh geometry={kit.boxGeo} material={kit.materials.dirtDark} position={[0, -0.32, 0]} scale={[1.64, 0.2, 1.48]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.grass} position={[0, -0.18, 0]} scale={[1.7, 0.12, 1.54]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0, -0.06, 0]} scale={[1.48, 0.14, 1.32]} />

          {/* Gate arch pillars + lintel */}
          <mesh geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[-0.56, 0.56, 0]} scale={[0.26, 1.12, 0.34]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[0.56, 0.56, 0]} scale={[0.26, 1.12, 0.34]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.wood} position={[0, 1.18, 0]} scale={[1.44, 0.22, 0.42]} />

          {/* Hanging recognizable Student ID Card inside the gate */}
          <group ref={idCardRef} position={[0, 0.62, 0.12]}>
            {/* Lanyard strap */}
            <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, 0.4, 0]} scale={[0.08, 0.24, 0.06]} />
            {/* White/snow card body */}
            <mesh geometry={kit.boxGeo} material={kit.materials.snow} scale={[0.74, 0.56, 0.08]} />
            {/* Warm header stripe */}
            <mesh geometry={kit.boxGeo} material={kit.materials.roofWarm} position={[0, 0.2, 0.045]} scale={[0.7, 0.12, 0.04]} />
            {/* Avatar square */}
            <mesh geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[-0.18, -0.04, 0.045]} scale={[0.2, 0.22, 0.04]} />
            {/* Info text lines */}
            <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0.14, 0.02, 0.045]} scale={[0.28, 0.06, 0.04]} />
            <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0.14, -0.1, 0.045]} scale={[0.26, 0.05, 0.04]} />
            {/* Verified green badge corner */}
            <mesh geometry={kit.boxGeo} material={kit.materials.ctaGreen} position={[0.28, 0.2, 0.06]} scale={[0.18, 0.18, 0.06]} />
          </group>
        </group>

        {/* FLOOR 2: Live Status Beacon with Pulsing Lantern */}
        <group
          ref={(el) => {
            floorRefs.current[1] = el;
          }}
          position={[0, FLOOR_YS[1], 0]}
        >
          {/* Floor slab + corner posts */}
          <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0, -0.06, 0]} scale={[1.38, 0.16, 1.24]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-0.5, 0.55, -0.4]} scale={[0.16, 1.1, 0.16]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0.5, 0.55, -0.4]} scale={[0.16, 1.1, 0.16]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-0.5, 0.55, 0.4]} scale={[0.16, 1.1, 0.16]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0.5, 0.55, 0.4]} scale={[0.16, 1.1, 0.16]} />

          {/* Pulsing Lantern Beacon Housing */}
          <mesh geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[0, 0.12, 0]} scale={[0.64, 0.16, 0.64]} />
          <mesh
            ref={beaconCoreRef}
            geometry={kit.boxGeo}
            material={kit.materials.lantern}
            position={[0, 0.52, 0]}
            scale={[0.42, 0.5, 0.42]}
          />
          <mesh geometry={kit.boxGeo} material={kit.materials.flame} position={[0, 0.52, 0]} scale={[0.24, 0.28, 0.24]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, 0.88, 0]} scale={[0.66, 0.14, 0.66]} />
          {/* Live status side pips (green + amber) */}
          <mesh geometry={kit.boxGeo} material={kit.materials.ctaGreen} position={[-0.48, 0.34, 0.48]} scale={[0.16, 0.16, 0.16]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.flame} position={[0.48, 0.34, 0.48]} scale={[0.16, 0.16, 0.16]} />
        </group>

        {/* FLOOR 3: Reviews Floor with Golden Star */}
        <group
          ref={(el) => {
            floorRefs.current[2] = el;
          }}
          position={[0, FLOOR_YS[2], 0]}
        >
          {/* Warm wood-trimmed terrace */}
          <mesh geometry={kit.boxGeo} material={kit.materials.wood} position={[0, -0.06, 0]} scale={[1.34, 0.16, 1.2]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[0, 0.08, 0]} scale={[0.76, 0.12, 0.76]} />

          {/* Corner parapet blocks */}
          <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[-0.52, 0.2, 0.46]} scale={[0.18, 0.32, 0.18]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0.52, 0.2, 0.46]} scale={[0.18, 0.32, 0.18]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[-0.52, 0.2, -0.46]} scale={[0.18, 0.32, 0.18]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0.52, 0.2, -0.46]} scale={[0.18, 0.32, 0.18]} />

          {/* Recognizable 3D Golden Voxel Star */}
          <group ref={starRef} position={[0, 0.58, 0]}>
            <mesh geometry={kit.boxGeo} material={kit.materials.lantern} scale={[0.28, 0.74, 0.2]} />
            <mesh geometry={kit.boxGeo} material={kit.materials.lantern} scale={[0.74, 0.28, 0.2]} />
            <mesh geometry={kit.boxGeo} material={kit.materials.lantern} rotation={[0, 0, Math.PI / 4]} scale={[0.56, 0.56, 0.16]} />
            <mesh geometry={kit.boxGeo} material={kit.materials.flame} scale={[0.3, 0.3, 0.26]} />
          </group>
        </group>

        {/* FLOOR 4: Moderation Roof with Waving Flag */}
        <group
          ref={(el) => {
            floorRefs.current[3] = el;
          }}
          position={[0, FLOOR_YS[3], 0]}
        >
          {/* Roof cap + warm eave */}
          <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0, -0.1, 0]} scale={[1.3, 0.18, 1.16]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.roofDeep} position={[0, 0.08, 0]} scale={[1.44, 0.18, 1.3]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[0, 0.24, 0]} scale={[0.76, 0.18, 0.76]} />

          {/* Flagpole + golden finial */}
          <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-0.2, 0.92, 0]} scale={[0.11, 1.36, 0.11]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[-0.2, 1.66, 0]} scale={[0.2, 0.2, 0.2]} />

          {/* Multi-segment waving voxel flag */}
          {[0, 1, 2].map((segIdx) => (
            <mesh
              key={segIdx}
              ref={(el) => {
                flagSegRefs.current[segIdx] = el;
              }}
              geometry={kit.boxGeo}
              material={segIdx === 1 ? kit.materials.flame : kit.materials.rose}
              position={[-0.02 + segIdx * 0.22, 1.34, 0]}
              scale={[0.24, segIdx === 2 ? 0.34 : 0.44, 0.07]}
            />
          ))}
        </group>
      </group>

      {/* Drifting warm fireflies */}
      <instancedMesh
        ref={fireflyRef}
        args={[kit.boxGeo, kit.materials.lantern, FIREFLY_COUNT]}
      />
    </group>
  );
}

/**
 * Layered 2.5D inline SVG fallback for low-end mobile / reduced motion.
 * Renders the same 4 recognizable floors (Gate+ID, Beacon, Star, Flag) using palette tokens.
 */
export function MobileTrustTowerFallback({ activeStep }: { activeStep: number }) {
  return (
    <div
      aria-hidden="true"
      className="relative mx-auto w-full max-w-[240px] overflow-hidden rounded-xl border border-[#5b4630]/80 bg-[#0b0a12] p-2"
    >
      <svg viewBox="0 0 180 280" className="mx-auto block h-[220px] w-auto">
        {/* Background dusk glow & twinkling stars */}
        <rect x="0" y="0" width="180" height="280" fill="#0b0a12" />
        <ellipse cx="90" cy={222 - activeStep * 52} rx="64" ry="34" fill="#ff9e4f" opacity="0.2" />
        <rect x="24" y="24" width="3" height="3" fill="#ffd23f" className="animate-twinkle" />
        <rect x="148" y="48" width="3" height="3" fill="#eef4f8" className="animate-twinkle" />
        <rect x="30" y="132" width="3" height="3" fill="#ff9e4f" className="animate-twinkle" />
        <rect x="146" y="176" width="3" height="3" fill="#ffd23f" className="animate-twinkle" />

        {/* Floor 4: Moderation Roof + Flag */}
        <g opacity={activeStep >= 3 ? 1 : 0.35}>
          <rect x="44" y="64" width="92" height="10" fill="#7a3842" />
          <rect x="52" y="74" width="76" height="8" fill="#6b7280" />
          <rect x="78" y="14" width="5" height="52" fill="#5a3720" />
          <rect x="76" y="10" width="9" height="8" fill="#ffd23f" />
          <rect x="83" y="18" width="38" height="22" fill="#ff6f91" />
          <rect x="96" y="18" width="12" height="22" fill="#ff8a2b" />
        </g>

        {/* Floor 3: Reviews Floor + Golden Star */}
        <g opacity={activeStep >= 2 ? 1 : 0.35}>
          <rect x="46" y="132" width="88" height="10" fill="#9b6a3a" />
          <rect x="64" y="124" width="52" height="8" fill="#505661" />
          <g transform="translate(90, 102)">
            <rect x="-6" y="-18" width="12" height="36" fill="#ffd23f" />
            <rect x="-18" y="-6" width="36" height="12" fill="#ffd23f" />
            <rect x="-10" y="-10" width="20" height="20" fill="#ff8a2b" />
          </g>
        </g>

        {/* Floor 2: Live Status Beacon + Lantern */}
        <g opacity={activeStep >= 1 ? 1 : 0.35}>
          <rect x="42" y="196" width="96" height="10" fill="#8a8f98" />
          <rect x="52" y="152" width="6" height="44" fill="#5a3720" />
          <rect x="122" y="152" width="6" height="44" fill="#5a3720" />
          <rect x="70" y="150" width="40" height="6" fill="#5a3720" />
          <rect x="74" y="156" width="32" height="32" fill="#ffd23f" className={activeStep === 1 ? "animate-pulse" : ""} />
          <rect x="82" y="164" width="16" height="16" fill="#ff8a2b" />
          <rect x="68" y="188" width="44" height="8" fill="#505661" />
          <rect x="54" y="178" width="8" height="8" fill="#2ecc5f" />
        </g>

        {/* Floor 1: Gate + Student ID Card */}
        <g opacity={1}>
          <rect x="30" y="256" width="120" height="12" fill="#4f9a2b" />
          <rect x="40" y="210" width="14" height="46" fill="#6b7280" />
          <rect x="126" y="210" width="14" height="46" fill="#6b7280" />
          <rect x="36" y="202" width="108" height="10" fill="#9b6a3a" />
          {/* ID card */}
          <rect x="66" y="218" width="48" height="30" fill="#eef4f8" stroke="#5b4630" strokeWidth="2" />
          <rect x="68" y="220" width="44" height="7" fill="#c87d52" />
          <rect x="72" y="230" width="12" height="14" fill="#505661" />
          <rect x="88" y="232" width="18" height="4" fill="#5a3720" />
          <rect x="88" y="239" width="14" height="3" fill="#8a8f98" />
          <rect x="104" y="218" width="10" height="10" fill="#2ecc5f" />
        </g>
      </svg>
    </div>
  );
}
