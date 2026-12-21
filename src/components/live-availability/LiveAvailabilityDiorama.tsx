import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getSharedVoxelKit } from "@/world/voxelCache";
import { WORLD_PALETTE } from "@/world/palette";
import { WorldLightingRig } from "@/world/WorldLightingRig";
import { FitCamera } from "@/world/FitCamera";
import type { LiveStatus } from "@/data/liveAvailabilityData";

export interface LiveAvailabilitySceneProps {
  statusRef: MutableRefObject<LiveStatus>;
  pulseTimeRef: MutableRefObject<number>;
  matchStageRef: MutableRefObject<0 | 1 | 2 | 3 | 4>;
}

/** Tiny procedural canvas textures for in-world wooden signs & scroll */
function makeSignTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function useLiveDioramaTextures() {
  return useMemo(() => {
    const itemCard = makeSignTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = "#2b211a";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = WORLD_PALETTE.panelBorder;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = WORLD_PALETTE.text;
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "center";
      ctx.fillText("Engg Maths", w / 2, 52);
      ctx.fillStyle = WORLD_PALETTE.lantern;
      ctx.font = "bold 26px monospace";
      ctx.fillText("Rs 200", w / 2, 92);
    });

    const soldBoard = makeSignTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = "#5c1f20";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#d9534f";
      ctx.lineWidth = 12;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      // subtle crack lines
      ctx.strokeStyle = "rgba(255, 224, 182, 0.35)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(28, 12);
      ctx.lineTo(54, 48);
      ctx.lineTo(42, 74);
      ctx.moveTo(222, 110);
      ctx.lineTo(198, 78);
      ctx.lineTo(212, 54);
      ctx.stroke();
      ctx.fillStyle = "#f4efe6";
      ctx.font = "bold 56px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SOLD", w / 2, h / 2 + 2);
    });

    const questScroll = makeSignTexture(256, 192, (ctx, w, h) => {
      ctx.fillStyle = "#eadbc0";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#8a6642";
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = "#d9534f";
      ctx.beginPath();
      ctx.arc(w / 2, 24, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3a2515";
      ctx.font = "bold 20px monospace";
      ctx.textAlign = "center";
      ctx.fillText("WANTED", w / 2, 62);
      ctx.font = "bold 18px monospace";
      ctx.fillText("Sci. Calculator", w / 2, 98);
      ctx.fillStyle = "#7a4a2b";
      ctx.font = "bold 22px monospace";
      ctx.fillText("Budget Rs 700", w / 2, 142);
    });

    const rajputanaSign = makeSignTexture(256, 72, (ctx, w, h) => {
      ctx.fillStyle = "#4d331f";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#9b6a3a";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = "#f4efe6";
      ctx.font = "bold 30px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("RAJPUTANA", w / 2, h / 2 + 2);
    });

    return { itemCard, soldBoard, questScroll, rajputanaSign };
  }, []);
}

const SPARK_COUNT = 18;
const SAND_COUNT = 12;
const DUST_COUNT = 16;
const FIREFLY_COUNT = 24;

function ShelfScene({
  position,
  statusRef,
  pulseTimeRef,
  textures,
}: {
  position: [number, number, number];
  statusRef: MutableRefObject<LiveStatus>;
  pulseTimeRef: MutableRefObject<number>;
  textures: ReturnType<typeof useLiveDioramaTextures>;
}) {
  const kit = useMemo(() => getSharedVoxelKit(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const bookGroupRef = useRef<THREE.Group>(null);
  const flagRef = useRef<THREE.Group>(null);
  const flagBannerRef = useRef<THREE.Mesh>(null);
  const hourglassRef = useRef<THREE.Group>(null);
  const sandMeshRef = useRef<THREE.InstancedMesh>(null);
  const soldBoardRef = useRef<THREE.Group>(null);
  const dustMeshRef = useRef<THREE.InstancedMesh>(null);
  const sparkMeshRef = useRef<THREE.InstancedMesh>(null);
  const statusLightRef = useRef<THREE.PointLight>(null);

  const smoothFlagY = useRef(1.56);
  const smoothSoldY = useRef(2.8);

  const sparks = useMemo(
    () =>
      Array.from({ length: SPARK_COUNT }, (_, i) => ({
        angle: (i / SPARK_COUNT) * Math.PI * 2,
        radius: 0.55 + (i % 3) * 0.2,
        speed: 0.9 + (i % 4) * 0.22,
        yBase: 0.45 + (i % 5) * 0.18,
      })),
    []
  );

  const dusts = useMemo(
    () =>
      Array.from({ length: DUST_COUNT }, (_, i) => ({
        dirX: Math.cos((i / DUST_COUNT) * Math.PI * 2) * (0.4 + (i % 3) * 0.25),
        dirZ: Math.sin((i / DUST_COUNT) * Math.PI * 2) * 0.45 + 0.35,
        dirY: 0.18 + (i % 4) * 0.12,
      })),
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const status = statusRef.current;
    const sincePulse = Math.max(0, (performance.now() - pulseTimeRef.current) / 1000);

    // Flagpole height & waving motion
    const targetFlagY = status === "available" ? 1.56 : status === "reserved" ? 1.0 : 0.55;
    smoothFlagY.current = THREE.MathUtils.lerp(smoothFlagY.current, targetFlagY, dt * 6);
    if (flagRef.current) {
      flagRef.current.position.y = smoothFlagY.current + Math.sin(t * 2.8) * 0.035;
    }
    if (flagBannerRef.current) {
      flagBannerRef.current.rotation.y = Math.sin(t * 4.2) * 0.16;
    }

    // Book idle sway & sold slump
    if (bookGroupRef.current) {
      const targetRotZ = status === "sold" ? -0.14 : 0;
      const targetY = status === "sold" ? 0.28 : 0.36 + Math.sin(t * 1.9) * 0.03;
      bookGroupRef.current.position.y = THREE.MathUtils.lerp(
        bookGroupRef.current.position.y,
        targetY,
        dt * 5
      );
      bookGroupRef.current.rotation.z = THREE.MathUtils.lerp(
        bookGroupRef.current.rotation.z,
        targetRotZ,
        dt * 6
      );
      bookGroupRef.current.rotation.y = Math.sin(t * 0.8) * 0.14;
      const targetScale = status === "sold" ? 0.92 : 1.0;
      bookGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(bookGroupRef.current.scale.x, targetScale, dt * 6)
      );
    }

    // Reserved amber hourglass + falling sand grains
    if (hourglassRef.current) {
      const targetS = status === "reserved" ? 1 : 0.001;
      const nextS = THREE.MathUtils.lerp(hourglassRef.current.scale.x, targetS, dt * 7);
      hourglassRef.current.scale.setScalar(Math.max(0.001, nextS));
      hourglassRef.current.position.y = 1.48 + Math.sin(t * 2.5) * 0.06;
      hourglassRef.current.rotation.y = t * 0.9;
    }
    if (sandMeshRef.current) {
      for (let i = 0; i < SAND_COUNT; i++) {
        const show = status === "reserved";
        const fall = ((t * 1.8 + i * 0.24) % 1);
        dummy.position.set(
          Math.sin(i * 3.1) * 0.03,
          show ? 1.66 - fall * 0.42 : -10,
          Math.cos(i * 2.2) * 0.03
        );
        dummy.scale.setScalar(show ? 0.055 : 0.001);
        dummy.updateMatrix();
        sandMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      sandMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Sold red board slam down + dust puff burst
    const targetSoldY = status === "sold" ? 0.56 : 3.2;
    smoothSoldY.current = THREE.MathUtils.lerp(smoothSoldY.current, targetSoldY, dt * 10);
    if (soldBoardRef.current) {
      soldBoardRef.current.position.y = smoothSoldY.current;
      soldBoardRef.current.visible = smoothSoldY.current < 2.85 || status === "sold";
      soldBoardRef.current.rotation.z =
        status === "sold" ? -0.1 + Math.sin(t * 2.0) * 0.015 : 0;
    }
    if (dustMeshRef.current) {
      const dustActive = status === "sold" && sincePulse < 1.2;
      for (let i = 0; i < DUST_COUNT; i++) {
        const d = dusts[i];
        const p = Math.min(1, sincePulse / 1.1);
        const s = dustActive ? (1 - p) * 0.14 : 0.001;
        dummy.position.set(
          -0.25 + d.dirX * (0.2 + p * 1.1),
          0.16 + d.dirY * (p * 1.1),
          0.4 + d.dirZ * p * 0.5
        );
        dummy.scale.setScalar(Math.max(0.001, s));
        dummy.updateMatrix();
        dustMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      dustMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Available sparkle ring around the book
    if (sparkMeshRef.current) {
      const showSparks = status === "available";
      for (let i = 0; i < SPARK_COUNT; i++) {
        const sp = sparks[i];
        const ang = sp.angle + t * sp.speed;
        const bob = Math.sin(t * 3 + i) * 0.12;
        dummy.position.set(
          -0.25 + Math.cos(ang) * sp.radius,
          sp.yBase + bob,
          Math.sin(ang) * sp.radius * 0.8
        );
        const s = showSparks ? 0.055 + (Math.sin(t * 5 + i) * 0.5 + 0.5) * 0.045 : 0.001;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        sparkMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      sparkMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    // Reactive point light color
    if (statusLightRef.current) {
      const targetColor =
        status === "available"
          ? WORLD_PALETTE.ctaGreen
          : status === "reserved"
          ? WORLD_PALETTE.lantern
          : WORLD_PALETTE.rose;
      statusLightRef.current.color.lerp(new THREE.Color(targetColor), dt * 6);
      statusLightRef.current.intensity =
        (status === "sold" ? 1.8 : 4.2) + Math.sin(t * 4) * 0.45;
    }
  });

  return (
    <group position={position}>
      {/* Terrace grass base + dirt rim */}
      <mesh geometry={kit.boxGeo} material={kit.materials.dirtDark} position={[0, -0.58, 0]} scale={[3.4, 0.34, 2.2]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.grass} position={[0, -0.34, 0]} scale={[3.5, 0.18, 2.3]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[-1.32, -0.18, 0.72]} scale={[0.42, 0.16, 0.42]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.grassLight} position={[1.25, -0.19, -0.7]} scale={[0.38, 0.18, 0.38]} />

      {/* Warm wooden shelf counter */}
      <mesh geometry={kit.boxGeo} material={kit.materials.wood} position={[-0.1, 0.02, 0]} scale={[2.45, 0.28, 1.28]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-1.02, -0.16, 0.36]} scale={[0.24, 0.36, 0.24]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0.82, -0.16, 0.36]} scale={[0.24, 0.36, 0.24]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-1.02, -0.16, -0.36]} scale={[0.24, 0.36, 0.24]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0.82, -0.16, -0.36]} scale={[0.24, 0.36, 0.24]} />

      {/* Small wooden lantern post on the left corner */}
      <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-1.22, 0.42, -0.58]} scale={[0.14, 1.45, 0.14]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[-1.22, 1.15, -0.58]} scale={[0.28, 0.28, 0.28]} />

      {/* Voxel Engineering Mathematics Book Stack */}
      <group ref={bookGroupRef} position={[-0.25, 0.36, 0]}>
        {/* Bottom thick book */}
        <mesh geometry={kit.boxGeo} material={kit.materials.roofWarm} scale={[1.05, 0.34, 0.78]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.snow} position={[0.02, 0, 0.38]} scale={[0.94, 0.26, 0.05]} />
        {/* Top textbook */}
        <mesh geometry={kit.boxGeo} material={kit.materials.grassLight} position={[0.06, 0.28, -0.02]} rotation={[0, 0.18, 0]} scale={[0.82, 0.22, 0.62]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.snow} position={[0.06, 0.28, 0.28]} rotation={[0, 0.18, 0]} scale={[0.74, 0.15, 0.04]} />
        {/* Bookmark ribbon */}
        <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[-0.18, 0.14, 0.41]} scale={[0.08, 0.38, 0.04]} />
      </group>

      {/* Canvas-textured Item Info Sign on shelf front */}
      <mesh position={[-0.25, 0.03, 0.68]}>
        <planeGeometry args={[1.15, 0.56]} />
        <meshBasicMaterial map={textures.itemCard} />
      </mesh>

      {/* Flagpole + Green Flag */}
      <mesh geometry={kit.boxGeo} material={kit.materials.stone} position={[0.86, 0.96, 0]} scale={[0.1, 1.72, 0.1]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[0.86, 1.84, 0]} scale={[0.18, 0.18, 0.18]} />
      <group ref={flagRef} position={[0.86, 1.56, 0]}>
        <mesh
          ref={flagBannerRef}
          geometry={kit.boxGeo}
          material={kit.materials.ctaGreen}
          position={[0.32, 0, 0]}
          scale={[0.58, 0.34, 0.07]}
        />
      </group>

      {/* Reserved Hourglass (appears above the book) */}
      <group ref={hourglassRef} position={[-0.25, 1.48, 0]} scale={0.001}>
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, 0.34, 0]} scale={[0.48, 0.08, 0.48]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, -0.34, 0]} scale={[0.48, 0.08, 0.48]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.ice} position={[0, 0.14, 0]} scale={[0.32, 0.28, 0.32]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.lantern} position={[0, -0.14, 0]} scale={[0.32, 0.28, 0.32]} />
      </group>
      <instancedMesh ref={sandMeshRef} args={[kit.boxGeo, kit.materials.lantern, SAND_COUNT]} position={[-0.25, 0, 0]} />

      {/* Sold red slamming board */}
      <group ref={soldBoardRef} position={[-0.25, 3.2, 0.56]}>
        <mesh>
          <boxGeometry args={[1.42, 0.72, 0.1]} />
          <meshStandardMaterial color="#4a191a" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0.055]}>
          <planeGeometry args={[1.38, 0.68]} />
          <meshBasicMaterial map={textures.soldBoard} />
        </mesh>
      </group>

      {/* Dust puff & sparkle instances */}
      <instancedMesh ref={dustMeshRef} args={[kit.boxGeo, kit.materials.stone, DUST_COUNT]} />
      <instancedMesh ref={sparkMeshRef} args={[kit.boxGeo, kit.materials.ctaGreen, SPARK_COUNT]} />

      <pointLight ref={statusLightRef} position={[0.2, 1.35, 1.1]} color={WORLD_PALETTE.ctaGreen} intensity={4} distance={6.5} />
    </group>
  );
}

function QuestBoardScene({
  position,
  matchStageRef,
  textures,
}: {
  position: [number, number, number];
  matchStageRef: MutableRefObject<0 | 1 | 2 | 3 | 4>;
  textures: ReturnType<typeof useLiveDioramaTextures>;
}) {
  const kit = useMemo(() => getSharedVoxelKit(), []);
  const scrollRef = useRef<THREE.Group>(null);
  const windowMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const courierRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const boardLightRef = useRef<THREE.PointLight>(null);

  const courierX = useRef(0.95);
  const scrollScale = useRef(0.86);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const stage = matchStageRef.current;

    // 1. Scroll pins to board with a thump on stage >= 1
    const targetScrollScale = stage >= 1 ? 1.05 : 0.86;
    scrollScale.current = THREE.MathUtils.lerp(scrollScale.current, targetScrollScale, dt * 8);
    if (scrollRef.current) {
      scrollRef.current.scale.setScalar(scrollScale.current);
      scrollRef.current.rotation.z =
        stage >= 1 ? Math.sin(t * 2.2) * 0.025 : -0.04;
    }

    // 2. Rajputana window lights up bright when stage >= 2 (else gentle idle)
    if (windowMatRef.current) {
      const targetEmissive = stage >= 2 ? 2.1 : 0.45 + Math.sin(t * 1.4) * 0.12;
      windowMatRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        windowMatRef.current.emissiveIntensity,
        targetEmissive,
        dt * 6
      );
    }

    // 3. Courier runs along dirt path toward quest board on stage >= 2
    const targetX =
      stage === 0 || stage === 1
        ? 0.88 + Math.sin(t * 1.1) * 0.08
        : stage === 2
        ? -0.05
        : -0.62;
    courierX.current = THREE.MathUtils.lerp(courierX.current, targetX, dt * 3.4);
    const moving = Math.abs(courierX.current - targetX) > 0.06 || stage === 2;

    if (courierRef.current) {
      courierRef.current.position.x = courierX.current;
      courierRef.current.position.y =
        -0.02 + (moving ? Math.abs(Math.sin(t * 10)) * 0.08 : Math.sin(t * 2.4) * 0.02);
      courierRef.current.rotation.y = stage >= 2 ? -Math.PI * 0.18 : 0.1;
    }
    if (leftLegRef.current && rightLegRef.current) {
      const swing = moving ? Math.sin(t * 11) * 0.45 : 0;
      leftLegRef.current.rotation.x = swing;
      rightLegRef.current.rotation.x = -swing;
    }

    // 4. Quest board glows warmly when match arrives (stage >= 3)
    if (boardLightRef.current) {
      const targetInt = stage >= 3 ? 5.2 : 1.6 + Math.sin(t * 2) * 0.25;
      boardLightRef.current.intensity = THREE.MathUtils.lerp(
        boardLightRef.current.intensity,
        targetInt,
        dt * 6
      );
    }
  });

  return (
    <group position={position}>
      {/* Lush grassy yard + dirt courier path */}
      <mesh geometry={kit.boxGeo} material={kit.materials.dirtDark} position={[0.1, -0.58, 0]} scale={[4.4, 0.34, 2.25]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.grass} position={[0.1, -0.34, 0]} scale={[4.5, 0.18, 2.35]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.dirt} position={[0.05, -0.22, 0.26]} scale={[3.6, 0.1, 0.88]} />
      {/* Small campus bushes & flower dots */}
      <mesh geometry={kit.boxGeo} material={kit.materials.grassLight} position={[-1.78, -0.1, 0.56]} scale={[0.36, 0.3, 0.36]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.rose} position={[-1.74, 0.08, 0.58]} scale={[0.1, 0.1, 0.1]} />
      <mesh geometry={kit.boxGeo} material={kit.materials.grassLight} position={[0.32, -0.12, -0.78]} scale={[0.52, 0.32, 0.42]} />

      {/* Big Wooden Quest Notice Board */}
      <group position={[-1.12, 0.66, -0.08]}>
        {/* Frame posts & canopy */}
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-0.56, -0.34, 0]} scale={[0.16, 1.48, 0.16]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0.56, -0.34, 0]} scale={[0.16, 1.48, 0.16]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.wood} scale={[1.38, 1.04, 0.16]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.roofWarm} position={[0, 0.62, 0.08]} scale={[1.6, 0.18, 0.54]} />
        {/* Parchment Quest Scroll */}
        <group ref={scrollRef} position={[0, 0.02, 0.1]}>
          <mesh>
            <planeGeometry args={[1.0, 0.74]} />
            <meshBasicMaterial map={textures.questScroll} />
          </mesh>
        </group>
      </group>

      {/* Voxel Rajputana Hostel Mini-Building */}
      <group position={[1.45, 0.68, -0.18]}>
        <mesh geometry={kit.boxGeo} material={kit.materials.stone} scale={[1.28, 1.65, 1.1]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.roofDeep} position={[0, 0.96, 0]} scale={[1.44, 0.36, 1.24]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.roofWarm} position={[0, 1.2, 0]} scale={[0.92, 0.22, 0.86]} />
        {/* Arch doorway */}
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[-0.2, -0.5, 0.56]} scale={[0.38, 0.64, 0.08]} />
        {/* Glowing Window */}
        <mesh position={[0.28, 0.16, 0.57]}>
          <boxGeometry args={[0.38, 0.34, 0.06]} />
          <meshStandardMaterial
            ref={windowMatRef}
            color={WORLD_PALETTE.lantern}
            emissive={WORLD_PALETTE.lantern}
            emissiveIntensity={0.5}
            toneMapped={false}
          />
        </mesh>
        {/* Wooden Name Sign: RAJPUTANA */}
        <mesh position={[0, 0.64, 0.58]}>
          <planeGeometry args={[1.04, 0.28]} />
          <meshBasicMaterial map={textures.rajputanaSign} />
        </mesh>
      </group>

      {/* Original Voxel Courier Character holding glowing calculator box */}
      <group ref={courierRef} position={[0.88, -0.02, 0.28]}>
        {/* Legs */}
        <mesh ref={leftLegRef} geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[-0.08, 0.04, 0]} scale={[0.11, 0.24, 0.11]} />
        <mesh ref={rightLegRef} geometry={kit.boxGeo} material={kit.materials.stoneDark} position={[0.08, 0.04, 0]} scale={[0.11, 0.24, 0.11]} />
        {/* Tunic body */}
        <mesh geometry={kit.boxGeo} material={kit.materials.roofWarm} position={[0, 0.32, 0]} scale={[0.28, 0.34, 0.2]} />
        {/* Head + cap */}
        <mesh geometry={kit.boxGeo} material={kit.materials.snow} position={[0, 0.62, 0]} scale={[0.26, 0.26, 0.26]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.woodDark} position={[0, 0.77, 0]} scale={[0.28, 0.09, 0.28]} />
        {/* Glowing calculator box carried in front */}
        <mesh geometry={kit.boxGeo} material={kit.materials.ctaGreen} position={[-0.28, 0.34, 0.06]} scale={[0.24, 0.2, 0.18]} />
        <mesh geometry={kit.boxGeo} material={kit.materials.ice} position={[-0.3, 0.36, 0.16]} scale={[0.12, 0.07, 0.03]} />
      </group>

      <pointLight ref={boardLightRef} position={[-0.95, 1.05, 0.85]} color={WORLD_PALETTE.lantern} intensity={1.8} distance={6} />
    </group>
  );
}

/**
 * Shared-canvas R3F scene containing both The Shelf (left) and Quest Board (right).
 * Always animated with drifting fireflies, warm golden lighting, and camera sway.
 */
export function LiveAvailabilitySceneContent({
  statusRef,
  pulseTimeRef,
  matchStageRef,
}: LiveAvailabilitySceneProps) {
  const { camera, invalidate } = useThree();
  const kit = useMemo(() => getSharedVoxelKit(), []);
  const textures = useLiveDioramaTextures();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const fireflyRef = useRef<THREE.InstancedMesh>(null);

  const fireflies = useMemo(
    () =>
      Array.from({ length: FIREFLY_COUNT }, (_, i) => ({
        x: ((i * 37) % 100) / 10 - 5.0,
        y: 0.2 + ((i * 23) % 24) / 10,
        z: ((i * 19) % 30) / 10 - 1.5,
        phase: i * 0.75,
      })),
    []
  );

  useEffect(() => {
    camera.position.set(0, 1.85, 6.2);
    camera.lookAt(0, 0.38, 0);
    // Keep idle animation alive inside frameloop="demand"
    const id = window.setInterval(() => invalidate(), 36);
    return () => {
      window.clearInterval(id);
      textures.itemCard.dispose();
      textures.soldBoard.dispose();
      textures.questScroll.dispose();
      textures.rajputanaSign.dispose();
    };
  }, [camera, invalidate, textures]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    // Subtle breathing camera sway so two frames 3s apart visibly differ
    camera.position.x = Math.sin(t * 0.35) * 0.22;
    camera.position.y = 1.85 + Math.cos(t * 0.28) * 0.08;
    camera.lookAt(0, 0.38, 0);

    if (fireflyRef.current) {
      for (let i = 0; i < FIREFLY_COUNT; i++) {
        const f = fireflies[i];
        dummy.position.set(
          f.x + Math.sin(t * 0.9 + f.phase) * 0.26,
          f.y + Math.cos(t * 0.75 + f.phase) * 0.18,
          f.z + Math.sin(t * 0.5 + i) * 0.14
        );
        const s = 0.045 + (Math.sin(t * 4.2 + i) * 0.5 + 0.5) * 0.045;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        fireflyRef.current.setMatrixAt(i, dummy.matrix);
      }
      fireflyRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <FitCamera size={[8.8, 3.0, 2.8]} target={[-0.1, 0.45, 0]} padding={1.1} elevationDeg={18} />
      <fogExp2 attach="fog" args={[WORLD_PALETTE.bgWarm, 0.036]} />
      <WorldLightingRig mode="golden" />

      <ShelfScene
        position={[-2.35, -0.05, 0]}
        statusRef={statusRef}
        pulseTimeRef={pulseTimeRef}
        textures={textures}
      />
      <QuestBoardScene
        position={[2.0, -0.05, 0]}
        matchStageRef={matchStageRef}
        textures={textures}
      />

      {/* Ambient drifting fireflies across both scenes */}
      <instancedMesh
        ref={fireflyRef}
        args={[kit.boxGeo, kit.materials.lantern, FIREFLY_COUNT]}
      />
    </group>
  );
}
