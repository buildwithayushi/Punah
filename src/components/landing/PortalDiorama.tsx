import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getSharedVoxelKit } from "@/world/voxelCache";
import { WORLD_PALETTE } from "@/world/palette";
import { WorldLightingRig } from "@/world/WorldLightingRig";
import { FitCamera } from "@/world/FitCamera";

interface PortalSceneProps {
  boostRef: MutableRefObject<boolean>;
  launchingRef: MutableRefObject<boolean>;
}

const VORTEX_COUNT = 240;
const ORBIT_BLOCKS = 14;

/**
 * Original voxel stone gate arch (~7 blocks wide x 9 tall) with the SpotDeal pin
 * emblem on the keystone, 240 additive swirling vortex particles (orange -> rose -> green),
 * orbiting stone/ember blocks, spilled ground glow, and distant floating islands.
 */
export function PortalSceneContent({ boostRef, launchingRef }: PortalSceneProps) {
  const { camera, invalidate } = useThree();
  const kit = useMemo(() => getSharedVoxelKit(), []);

  const vortexGeoRef = useRef<THREE.BufferGeometry>(null);
  const vortexPointsRef = useRef<THREE.Points>(null);
  const orbitGroupRef = useRef<THREE.Group>(null);
  const spillLightRef = useRef<THREE.PointLight>(null);

  // Precompute 240 spiral vortex particles with orange -> rose -> green gradient colors
  const { positions, colors, seeds } = useMemo(() => {
    const pos = new Float32Array(VORTEX_COUNT * 3);
    const col = new Float32Array(VORTEX_COUNT * 3);
    const s = new Float32Array(VORTEX_COUNT * 3); // radius, angle, speed

    const cOrange = new THREE.Color(WORLD_PALETTE.flame);
    const cRose = new THREE.Color(WORLD_PALETTE.rose);
    const cGreen = new THREE.Color(WORLD_PALETTE.ctaGreen);
    const tmp = new THREE.Color();

    for (let i = 0; i < VORTEX_COUNT; i++) {
      const r = 0.15 + Math.pow((i * 37) % 100 / 100, 0.72) * 1.45;
      const a = (i / VORTEX_COUNT) * Math.PI * 10;
      const spd = 0.8 + ((i * 19) % 100) / 100 * 1.1;
      s[i * 3] = r;
      s[i * 3 + 1] = a;
      s[i * 3 + 2] = spd;

      pos[i * 3] = Math.cos(a) * r * 0.85;
      pos[i * 3 + 1] = 1.9 + Math.sin(a) * r * 1.12;
      pos[i * 3 + 2] = (((i * 23) % 100) / 100 - 0.5) * 0.4;

      const t = r / 1.6;
      if (t < 0.5) tmp.copy(cOrange).lerp(cRose, t * 2);
      else tmp.copy(cRose).lerp(cGreen, (t - 0.5) * 2);
      col[i * 3] = tmp.r;
      col[i * 3 + 1] = tmp.g;
      col[i * 3 + 2] = tmp.b;
    }

    return { positions: pos, colors: col, seeds: s };
  }, []);

  // Generate 7-wide x 9-tall stone arch blocks
  const archBlocks = useMemo(() => {
    const blocks: { x: number; y: number; dark: boolean }[] = [];
    const step = 0.48;
    // Left & right pillars (height 7)
    for (let y = 0; y < 7; y++) {
      blocks.push({ x: -3 * step, y: 0.24 + y * step, dark: y % 2 === 0 });
      blocks.push({ x: 3 * step, y: 0.24 + y * step, dark: y % 2 === 1 });
    }
    // Curved shoulder blocks
    blocks.push({ x: -2 * step, y: 0.24 + 7 * step, dark: false });
    blocks.push({ x: 2 * step, y: 0.24 + 7 * step, dark: false });
    // Top lintel row
    blocks.push({ x: -1 * step, y: 0.24 + 8 * step, dark: true });
    blocks.push({ x: 0, y: 0.24 + 8 * step, dark: false });
    blocks.push({ x: 1 * step, y: 0.24 + 8 * step, dark: true });
    return blocks;
  }, []);

  const orbitBlocks = useMemo(
    () =>
      Array.from({ length: ORBIT_BLOCKS }, (_, i) => ({
        angle: (i / ORBIT_BLOCKS) * Math.PI * 2,
        radius: 2.35 + (i % 3) * 0.22,
        yOffset: 1.9 + Math.sin(i * 1.4) * 1.3,
        scale: 0.16 + (i % 3) * 0.05,
      })),
    []
  );

  const spinAccum = useRef(0);
  const camZ = useRef(6.8);

  useEffect(() => {
    camera.position.set(0, 2.0, 6.8);
    camera.lookAt(0, 1.9, 0);
    const id = window.setInterval(() => invalidate(), 33);
    return () => window.clearInterval(id);
  }, [camera, invalidate]);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const boost = boostRef.current ? 2.8 : 1.0;
    spinAccum.current += dt * boost;

    // Vortex particles swirl continuously (accelerate on hover/focus)
    if (vortexGeoRef.current) {
      const posAttr = vortexGeoRef.current.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < VORTEX_COUNT; i++) {
        const r = seeds[i * 3];
        const a = seeds[i * 3 + 1] + spinAccum.current * seeds[i * 3 + 2];
        const pulse = 1 + Math.sin(t * 2.5 + i * 0.3) * 0.05;
        posAttr.setXYZ(
          i,
          Math.cos(a) * r * 0.85 * pulse,
          1.95 + Math.sin(a) * r * 1.15 * pulse,
          Math.sin(a * 0.5 + t) * 0.18 + (boostRef.current ? Math.sin(t * 8 + i) * 0.14 : 0)
        );
      }
      posAttr.needsUpdate = true;
    }

    // Orbiting stone/ember blocks
    if (orbitGroupRef.current) {
      orbitGroupRef.current.rotation.y = spinAccum.current * 0.4;
      orbitGroupRef.current.rotation.z = Math.sin(t * 0.5) * 0.08;
    }

    // Spilled ground glow brightens on hover
    if (spillLightRef.current) {
      const target = boostRef.current ? 8.5 : 5.0 + Math.sin(t * 3) * 0.6;
      spillLightRef.current.intensity = THREE.MathUtils.lerp(
        spillLightRef.current.intensity,
        target,
        dt * 6
      );
    }

    // Click push-through camera animation
    const targetZ = launchingRef.current ? 1.6 : 6.8;
    camZ.current = THREE.MathUtils.lerp(camZ.current, targetZ, dt * (launchingRef.current ? 7 : 3));
    camera.position.set(Math.sin(t * 0.35) * 0.25, 2.0 + Math.cos(t * 0.3) * 0.08, camZ.current);
    camera.lookAt(0, 1.9, 0);
  });

  return (
    <group>
      <FitCamera size={[5.8, 4.6, 3.2]} target={[0, 2.05, 0]} padding={1.12} elevationDeg={8} />
      <fogExp2 attach="fog" args={[WORLD_PALETTE.bgWarm, 0.03]} />
      <WorldLightingRig mode="golden" />

      {/* Ground terrace + spilled glow path */}
      <mesh geometry={kit.boxGeo} material={kit.materials.dirtDark} position={[0, -0.22, 0]} scale={[8.8, 0.32, 4.2]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.grass} position={[0, 0.02, 0]} scale={[9.0, 0.18, 4.4]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0, 0.13, 0.8]} scale={[3.4, 0.08, 1.8]} />

      {/* Distant floating voxel islands */}
      <group position={[-4.6, 2.5, -3.2]}>
        <mesh geometry={kit.boxGeo} material={kit.materials.dirtDark} scale={[1.6, 0.6, 1.2]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.grass} position={[0, 0.36, 0]} scale={[1.7, 0.2, 1.3]} />
      </group>
      <group position={[4.5, 3.0, -3.6]}>
        <mesh geometry={kit.boxGeo} material={kit.materials.dirtDark} scale={[1.4, 0.55, 1.1]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.grass} position={[0, 0.34, 0]} scale={[1.5, 0.2, 1.2]} />
      </group>

      {/* Stone Gate Arch (7 blocks wide x 9 tall) with carved & mossy blocks + amber lantern rim */}
      <group>
        {archBlocks.map((b, i) => (
          <mesh
            key={i}
            geometry={kit.boxGeo}
            material={
              i % 7 === 0
                ? kit.materials.grass
                : b.dark
                ? kit.materials.stoneDark
                : kit.materials.stone
            }
            position={[b.x, b.y, 0]}
            scale={[0.48, 0.48, 0.58]}
          />
        ))}
        {/* Amber lantern rim accents lining inner arch corners */}
        <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[-1.12, 1.4, 0.31]} scale={[0.14, 0.36, 0.08]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[1.12, 1.4, 0.31]} scale={[0.14, 0.36, 0.08]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[-1.12, 2.8, 0.31]} scale={[0.14, 0.36, 0.08]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[1.12, 2.8, 0.31]} scale={[0.14, 0.36, 0.08]} />

        {/* SpotDeal pin emblem on the keystone */}
        <group position={[0, 0.24 + 8 * 0.48 + 0.08, 0.36]}>
          <mesh geometry={kit.boxGeo} material={kit.materials.flame} scale={[0.38, 0.38, 0.18]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[0, 0.04, 0.08]} scale={[0.18, 0.18, 0.12]} />
          <mesh geometry={kit.boxGeo} material={kit.materials.rose} position={[0, -0.26, 0]} scale={[0.18, 0.2, 0.14]} />
        </group>
      </group>

      {/* Soft additive glowing vortex core (no harsh pinwheel/checker) */}
      <mesh position={[0, 1.95, -0.08]} scale={[1.15, 1.48, 0.18]}>
        <sphereGeometry args={[1, 20, 20]} />
        <meshBasicMaterial
          color={WORLD_PALETTE.flame}
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, 1.95, -0.04]} scale={[0.68, 0.92, 0.15]}>
        <sphereGeometry args={[1, 16, 16]} />
        <meshBasicMaterial
          color={WORLD_PALETTE.lantern}
          transparent
          opacity={0.34}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* 240 Additive Swirling Vortex Particles */}
      <points ref={vortexPointsRef}>
        <bufferGeometry ref={vortexGeoRef}>
          <bufferAttribute
            attach="attributes-position"
            count={VORTEX_COUNT}
            array={positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={VORTEX_COUNT}
            array={colors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.18}
          vertexColors
          transparent
          opacity={0.92}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* Orbiting Floating Voxel Blocks */}
      <group ref={orbitGroupRef} position={[0, 0, 0]}>
        {orbitBlocks.map((ob, i) => (
          <mesh
            key={i}
            geometry={kit.boxGeo}
            material={i % 3 === 0 ? kit.materials.lantern : i % 2 === 0 ? kit.materials.stone : kit.materials.rose}
            position={[
              Math.cos(ob.angle) * ob.radius,
              ob.yOffset,
              Math.sin(ob.angle) * ob.radius * 0.45,
            ]}
            scale={[ob.scale, ob.scale, ob.scale]}
          />
        ))}
      </group>

      {/* Spilled Warm Portal Light */}
      <pointLight
        ref={spillLightRef}
        position={[0, 1.8, 1.3]}
        color={WORLD_PALETTE.flame}
        intensity={5.0}
        distance={8}
      />
      <pointLight position={[0, 0.5, 1.6]} color={WORLD_PALETTE.ctaGreen} intensity={2.2} distance={5} />
    </group>
  );
}
