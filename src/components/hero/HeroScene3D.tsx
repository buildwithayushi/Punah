import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import * as THREE from "three";
import { createVoxelTextures } from "./voxel/voxelTextures";

interface HeroScene3DProps {
  scrollProgressRef: MutableRefObject<number>;
  isMobile: boolean;
  enableBloom: boolean;
}

type BlockType =
  | "snow"
  | "dirt"
  | "stone"
  | "ice"
  | "wallPink"
  | "wallRed"
  | "dome"
  | "wood"
  | "leaf"
  | "lantern"
  | "awningA"
  | "awningB";

type VoxelCoord = [number, number, number, BlockType];

const BLOCK_SIZE = 0.32;

/**
 * Generates the floating voxel campus island procedurally and culls
 * interior blocks that are surrounded on all 6 sides so GPU work stays tiny.
 */
function buildCampusIsland(isMobile: boolean): Record<BlockType, [number, number, number][]> {
  const map = new Map<string, BlockType>();
  const key = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const set = (x: number, y: number, z: number, t: BlockType) => {
    map.set(key(x, y, z), t);
  };

  const radius = isMobile ? 5 : 7;

  // 1. Floating island body: snow top, dirt band, tapering stone rock bottom
  for (let x = -radius; x <= radius; x++) {
    for (let z = -radius; z <= radius; z++) {
      const dist = Math.sqrt(x * x + z * z);
      const edgeNoise = Math.sin(x * 1.1) * 0.55 + Math.cos(z * 0.9) * 0.55;
      if (dist > radius + edgeNoise * 0.45) continue;

      const isPond =
        x >= 2 && x <= 4 && z >= 2 && z <= 4 && dist < radius - 0.5;
      set(x, 0, z, isPond ? "ice" : "snow");
      set(x, -1, z, "dirt");

      const depth = Math.max(
        1,
        Math.round((radius - dist) * 0.95 + Math.sin(x * 1.7 + z * 1.3) * 0.8)
      );
      for (let d = 2; d <= depth + 1; d++) {
        set(x, -d, z, "stone");
      }
    }
  }

  // Small floating rock chunks underneath the island
  const floaters: [number, number, number][] = [
    [-4, -6, 3],
    [-4, -7, 3],
    [4, -6, -2],
    [0, -8, 1],
    [2, -7, 4],
  ];
  floaters.forEach(([x, y, z]) => set(x, y, z, "stone"));

  // 2. Heritage Campus Clock Tower (centerpiece: rose-pink walls, deep-red trim, dome)
  for (let y = 1; y <= 6; y++) {
    for (let x = -2; x <= 0; x++) {
      for (let z = -2; z <= 0; z++) {
        const isCorner = (x === -2 || x === 0) && (z === -2 || z === 0);
        const isTrim = y === 3 || y === 6 || isCorner;
        set(x, y, z, isTrim ? "wallRed" : "wallPink");
      }
    }
  }
  // Clock face lantern accent on front and right faces
  set(-1, 5, 0, "lantern");
  set(0, 5, -1, "lantern");

  // Dome spire
  for (let x = -2; x <= 0; x++) {
    for (let z = -2; z <= 0; z++) {
      set(x, 7, z, "dome");
    }
  }
  set(-1, 8, -1, "dome");
  set(-1, 9, -1, "lantern");

  // 3. Small hostel side wing
  for (let y = 1; y <= 2; y++) {
    for (let x = 1; x <= 3; x++) {
      for (let z = -2; z <= -1; z++) {
        set(x, y, z, y === 2 ? "wallRed" : "wallPink");
      }
    }
  }
  set(2, 3, -2, "snow");
  set(3, 3, -2, "snow");
  set(1, 3, -2, "snow");

  // 4. Market stall with orange/white striped awning + warm lantern
  set(-4, 1, 2, "wood");
  set(-4, 2, 2, "wood");
  set(-2, 1, 2, "wood");
  set(-2, 2, 2, "wood");
  set(-4, 3, 2, "awningA");
  set(-3, 3, 2, "awningB");
  set(-2, 3, 2, "awningA");
  set(-3, 2, 2, "lantern");

  // 5. Voxel pine trees with snow tops
  const trees: [number, number][] = isMobile
    ? [[-4, -2]]
    : [
        [-4, -3],
        [-5, 1],
        [4, -4],
      ];
  trees.forEach(([tx, tz]) => {
    set(tx, 1, tz, "wood");
    set(tx, 2, tz, "wood");
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        set(tx + dx, 3, tz + dz, "leaf");
      }
    }
    set(tx, 4, tz, "leaf");
    set(tx + 1, 4, tz, "leaf");
    set(tx - 1, 4, tz, "leaf");
    set(tx, 4, tz + 1, "leaf");
    set(tx, 4, tz - 1, "leaf");
    set(tx, 5, tz, "snow");
  });

  // Campus path lantern posts
  set(1, 1, 1, "wood");
  set(1, 2, 1, "lantern");
  set(-1, 1, 4, "wood");
  set(-1, 2, 4, "lantern");

  // 6. Hidden-face / interior block culling
  const grouped: Record<BlockType, [number, number, number][]> = {
    snow: [],
    dirt: [],
    stone: [],
    ice: [],
    wallPink: [],
    wallRed: [],
    dome: [],
    wood: [],
    leaf: [],
    lantern: [],
    awningA: [],
    awningB: [],
  };

  map.forEach((type, k) => {
    const [x, y, z] = k.split(",").map(Number);
    const hasAllNeighbors =
      map.has(key(x + 1, y, z)) &&
      map.has(key(x - 1, y, z)) &&
      map.has(key(x, y + 1, z)) &&
      map.has(key(x, y - 1, z)) &&
      map.has(key(x, y, z + 1)) &&
      map.has(key(x, y, z - 1));
    if (!hasAllNeighbors) {
      grouped[type].push([x, y, z]);
    }
  });

  return grouped;
}

function InstancedVoxelLayer({
  coords,
  geometry,
  material,
  buildProgressRef,
}: {
  coords: [number, number, number][];
  geometry: THREE.BoxGeometry;
  material: THREE.Material;
  buildProgressRef: MutableRefObject<number>;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const settledRef = useRef(false);

  const distances = useMemo(
    () => coords.map(([x, , z]) => Math.sqrt(x * x + z * z)),
    [coords]
  );

  useFrame(() => {
    const mesh = meshRef.current;
    if (!mesh || coords.length === 0) return;
    if (settledRef.current) return;

    const p = buildProgressRef.current;
    if (p >= 1) settledRef.current = true;

    for (let i = 0; i < coords.length; i++) {
      const [x, y, z] = coords[i];
      // Ripple wave rises outward from center of the island
      const delay = distances[i] * 0.055;
      const local = THREE.MathUtils.clamp((p - delay) / 0.45, 0, 1);
      const ease = 1 - Math.pow(1 - local, 3);
      const drop = (1 - ease) * 3.2;

      dummy.position.set(
        x * BLOCK_SIZE,
        (y - drop) * BLOCK_SIZE,
        z * BLOCK_SIZE
      );
      dummy.scale.setScalar(0.001 + ease * 0.999);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (coords.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, coords.length]}
      frustumCulled={false}
    />
  );
}

interface PropSpec {
  id: string;
  label: string;
  tag: string;
  pos: [number, number, number];
  blocks: VoxelCoord[];
}

const VOXEL_PROPS: PropSpec[] = [
  {
    id: "books",
    label: "Books",
    tag: "₹200",
    pos: [-3.1, 1.35, 1.4],
    blocks: [
      [0, 0, 0, "wallRed"],
      [1, 0, 0, "wallRed"],
      [0, 1, 0, "awningA"],
      [1, 1, 0, "dome"],
    ],
  },
  {
    id: "calc",
    label: "Calculator",
    tag: "₹600",
    pos: [3.2, 1.65, 1.1],
    blocks: [
      [0, 0, 0, "stone"],
      [0, 1, 0, "stone"],
      [0, 2, 0, "ice"],
    ],
  },
  {
    id: "kettle",
    label: "Kettle",
    tag: "Reserved",
    pos: [2.95, 0.25, -1.9],
    blocks: [
      [0, 0, 0, "snow"],
      [0, 1, 0, "snow"],
      [1, 1, 0, "stone"],
    ],
  },
  {
    id: "laptop",
    label: "Laptop",
    tag: "Available",
    pos: [-2.6, 0.45, -2.3],
    blocks: [
      [0, 0, 0, "stone"],
      [1, 0, 0, "stone"],
      [0, 1, -1, "ice"],
      [1, 1, -1, "ice"],
    ],
  },
  {
    id: "backpack",
    label: "Backpack",
    tag: "₹450",
    pos: [0.3, 2.55, 2.7],
    blocks: [
      [0, 0, 0, "wallPink"],
      [0, 1, 0, "wallRed"],
      [0, 0, 1, "awningA"],
    ],
  },
];

function FloatingVoxelProp({
  spec,
  index,
  buildProgressRef,
  materials,
  geometry,
  isMobile,
}: {
  spec: PropSpec;
  index: number;
  buildProgressRef: MutableRefObject<number>;
  materials: Record<BlockType, THREE.Material>;
  geometry: THREE.BoxGeometry;
  isMobile: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.getElapsedTime();
    const pop = THREE.MathUtils.clamp((buildProgressRef.current - 0.35 - index * 0.08) / 0.4, 0, 1);
    const ease = 1 - Math.pow(1 - pop, 3);

    ref.current.position.set(
      spec.pos[0] * ease,
      spec.pos[1] * ease + Math.sin(t * 1.4 + index * 1.2) * 0.14 + (hovered ? 0.22 : 0),
      spec.pos[2] * ease
    );
    ref.current.rotation.y = t * 0.45 + index;
    ref.current.scale.setScalar(0.01 + ease * (isMobile ? 0.72 : 0.92));
  });

  return (
    <group
      ref={ref}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      {spec.blocks.map(([bx, by, bz, bt], i) => (
        <mesh
          key={i}
          geometry={geometry}
          material={materials[bt]}
          position={[bx * 0.24, by * 0.24, bz * 0.24]}
          scale={0.75}
        />
      ))}

      {hovered && !isMobile && (
        <Html center distanceFactor={9} position={[0.1, 0.75, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-[#38bdf8]/45 bg-[#04070f]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#e0f2fe] shadow-lg backdrop-blur-md">
            {spec.label} · {spec.tag}
          </div>
        </Html>
      )}
    </group>
  );
}

function CubeSnowfall({ count }: { count: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const drops = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 18,
        y: Math.random() * 10 - 3,
        z: (Math.random() - 0.5) * 14,
        speed: 0.4 + Math.random() * 0.65,
        size: 0.04 + Math.random() * 0.045,
      })),
    [count]
  );

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.05);
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      d.y -= d.speed * dt;
      if (d.y < -4) d.y = 6.5;
      dummy.position.set(d.x, d.y, d.z);
      dummy.scale.setScalar(d.size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#e0f2fe" transparent opacity={0.8} />
    </instancedMesh>
  );
}

function BlockyClouds() {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.x = Math.sin(state.clock.getElapsedTime() * 0.08) * 1.4;
    }
  });
  return (
    <group ref={ref} position={[0, 4.1, -3.5]}>
      {[
        [-3.2, 0, 0, 1.8, 0.35, 0.9],
        [2.6, 0.4, -1.2, 2.2, 0.38, 1.0],
        [-0.4, 0.9, -2.5, 1.6, 0.32, 0.85],
      ].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#b8d4f0" roughness={1} metalness={0} />
        </mesh>
      ))}
    </group>
  );
}

function VoxelWorld({
  scrollProgressRef,
  isMobile,
}: {
  scrollProgressRef: MutableRefObject<number>;
  isMobile: boolean;
}) {
  const islandGroupRef = useRef<THREE.Group>(null);
  const buildProgressRef = useRef(0);
  const smoothedScroll = useRef(0);
  const compiledRef = useRef(false);
  const { camera, gl, scene, pointer } = useThree();

  const textures = useMemo(() => createVoxelTextures(), []);
  const geometry = useMemo(() => new THREE.BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE), []);
  const grouped = useMemo(() => buildCampusIsland(isMobile), [isMobile]);

  // Precompile shaders once on mount so the island ripple-rise runs with zero first-frame stall
  useEffect(() => {
    if (!compiledRef.current) {
      compiledRef.current = true;
      try {
        gl.compile(scene, camera);
      } catch {
        // ignore compile errors in limited WebGL contexts
      }
    }
  }, [gl, scene, camera]);

  const materials = useMemo<Record<BlockType, THREE.Material>>(
    () => ({
      snow: new THREE.MeshStandardMaterial({ map: textures.snow, roughness: 0.95, metalness: 0 }),
      dirt: new THREE.MeshStandardMaterial({ map: textures.dirt, roughness: 0.96, metalness: 0 }),
      stone: new THREE.MeshStandardMaterial({ map: textures.stone, roughness: 0.95, metalness: 0 }),
      ice: new THREE.MeshStandardMaterial({ map: textures.ice, roughness: 0.45, metalness: 0.08 }),
      wallPink: new THREE.MeshStandardMaterial({ map: textures.wallPink, roughness: 0.9, metalness: 0 }),
      wallRed: new THREE.MeshStandardMaterial({ map: textures.wallRed, roughness: 0.9, metalness: 0 }),
      dome: new THREE.MeshStandardMaterial({ map: textures.dome, roughness: 0.86, metalness: 0.05 }),
      wood: new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.95, metalness: 0 }),
      leaf: new THREE.MeshStandardMaterial({ map: textures.leaf, roughness: 0.94, metalness: 0 }),
      awningA: new THREE.MeshStandardMaterial({ map: textures.awningA, roughness: 0.88, metalness: 0 }),
      awningB: new THREE.MeshStandardMaterial({ map: textures.awningB, roughness: 0.88, metalness: 0 }),
      lantern: new THREE.MeshStandardMaterial({
        color: "#ff9f43",
        emissive: "#ff9f43",
        emissiveIntensity: 2.0,
        toneMapped: false,
      }),
    }),
    [textures]
  );

  useEffect(() => {
    return () => {
      textures.dispose();
      geometry.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [textures, geometry, materials]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    // Advance ripple-build intro smoothly over ~1.4 seconds
    if (buildProgressRef.current < 1) {
      buildProgressRef.current = Math.min(buildProgressRef.current + dt * 0.72, 1);
    }

    smoothedScroll.current = THREE.MathUtils.lerp(
      smoothedScroll.current,
      scrollProgressRef.current,
      dt * 4.0
    );
    const p = smoothedScroll.current;

    // Gentle island rotation + mouse parallax tilt
    if (islandGroupRef.current) {
      const targetRotY = -0.58 + Math.sin(t * 0.16) * 0.14 + pointer.x * 0.18 + p * 0.75;
      const targetRotX = 0.08 - pointer.y * 0.08;
      islandGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        islandGroupRef.current.rotation.y,
        targetRotY,
        dt * 2.6
      );
      islandGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        islandGroupRef.current.rotation.x,
        targetRotX,
        dt * 2.6
      );
      islandGroupRef.current.position.y = (isMobile ? -0.95 : -0.35) + Math.sin(t * 0.9) * 0.12;
    }

    // Scroll-scrubbed camera dolly
    const baseZ = isMobile ? 10.6 : 8.8;
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, THREE.MathUtils.lerp(baseZ, 4.9, p), dt * 3.5);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, THREE.MathUtils.lerp(2.7, 1.4, p), dt * 3.5);
    camera.lookAt(isMobile ? 0 : 1.05, isMobile ? -0.25 : 0.25, 0);
  });

  const anchorX = isMobile ? 0 : 2.35;

  return (
    <>
      <BlockyClouds />
      <CubeSnowfall count={isMobile ? 45 : 130} />

      <group ref={islandGroupRef} position={[anchorX, -0.35, 0]}>
        {(Object.keys(grouped) as BlockType[]).map((type) => (
          <InstancedVoxelLayer
            key={type}
            coords={grouped[type]}
            geometry={geometry}
            material={materials[type]}
            buildProgressRef={buildProgressRef}
          />
        ))}

        {/* Warm lantern point lights against cool blue snow */}
        <pointLight position={[-0.95, 0.95, 0.65]} color="#ff9f43" intensity={5.5} distance={7} decay={2} />
        <pointLight position={[-0.3, 2.9, -0.3]} color="#ffb86c" intensity={4.0} distance={6} decay={2} />

        {/* Floating voxel marketplace props */}
        {VOXEL_PROPS.map((spec, idx) => (
          <FloatingVoxelProp
            key={spec.id}
            spec={spec}
            index={idx}
            buildProgressRef={buildProgressRef}
            materials={materials}
            geometry={geometry}
            isMobile={isMobile}
          />
        ))}
      </group>
    </>
  );
}

export default function HeroScene3D({
  scrollProgressRef,
  isMobile,
  enableBloom,
}: HeroScene3DProps) {
  return (
    <Canvas
      camera={{ position: [0, 2.7, isMobile ? 10.6 : 8.8], fov: 42 }}
      dpr={isMobile ? [1, 1.25] : [1, 1.5]}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      <fog attach="fog" args={["#04070f", 9, 22]} />
      <ambientLight intensity={0.55} color="#b8d4f0" />
      <directionalLight position={[6, 8, 5]} intensity={1.35} color="#e0f2fe" />
      <directionalLight position={[-6, 3, -4]} intensity={0.65} color="#38bdf8" />

      <VoxelWorld scrollProgressRef={scrollProgressRef} isMobile={isMobile} />

      {enableBloom && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur luminanceThreshold={1.05} intensity={0.42} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
