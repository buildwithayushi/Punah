import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";

export type PropStatus = "available" | "reserved" | "sold";

export interface VoxelPropDef {
  id: string;
  label: string;
  price: string;
  status: PropStatus;
  angle: number;
  radius: number;
  height: number;
  color: string;
  boxes: [number, number, number, string, number?][]; // [x, y, z, hex, emissive?]
}

const STATUS_STYLE: Record<PropStatus, { label: string; bg: string; text: string; border: string }> = {
  available: {
    label: "Available",
    bg: "bg-[#22c55e]/20",
    text: "text-[#4ade80]",
    border: "border-[#22c55e]/45",
  },
  reserved: {
    label: "Reserved",
    bg: "bg-[#f59e0b]/20",
    text: "text-[#fbbf24]",
    border: "border-[#f59e0b]/45",
  },
  sold: {
    label: "Sold",
    bg: "bg-[#ef4444]/20",
    text: "text-[#f87171]",
    border: "border-[#ef4444]/45",
  },
};

const S = 0.14;

/**
 * Six recognizable voxel campus marketplace props, each built from
 * bright, distinct voxels with subtle emissive trim.
 */
export const RECOGNIZABLE_PROPS: VoxelPropDef[] = [
  {
    id: "books",
    label: "Engg Maths Books",
    price: "₹200",
    status: "available",
    angle: 2.35,
    radius: 2.65,
    height: 1.55,
    color: "#a78bfa",
    boxes: [
      // Bottom purple book
      [-1, 0, -1, "#7c3aed"], [0, 0, -1, "#7c3aed"], [1, 0, -1, "#7c3aed"],
      [-1, 0, 0, "#7c3aed"], [0, 0, 0, "#f5f5f7"], [1, 0, 0, "#f5f5f7"],
      [-1, 0, 1, "#7c3aed"], [0, 0, 1, "#f5f5f7"], [1, 0, 1, "#f5f5f7"],
      // Middle orange book
      [-1, 1, 0, "#ff7a18"], [0, 1, 0, "#ff7a18"], [1, 1, 0, "#ff7a18"],
      [-1, 1, 1, "#ff7a18"], [0, 1, 1, "#fef3c7"], [1, 1, 1, "#fef3c7"],
      // Top cyan book
      [-1, 2, 0, "#38bdf8", 0.35], [0, 2, 0, "#38bdf8", 0.35], [0, 2, 1, "#e0f2fe"],
    ],
  },
  {
    id: "calc",
    label: "Casio fx-991EX",
    price: "₹600",
    status: "available",
    angle: 0.72,
    radius: 2.75,
    height: 1.65,
    color: "#4ade80",
    boxes: [
      // Body slate frame
      [-1, 0, 0, "#1e293b"], [0, 0, 0, "#1e293b"], [1, 0, 0, "#1e293b"],
      [-1, 1, 0, "#1e293b"], [0, 1, 0, "#1e293b"], [1, 1, 0, "#1e293b"],
      [-1, 2, 0, "#1e293b"], [0, 2, 0, "#1e293b"], [1, 2, 0, "#1e293b"],
      [-1, 3, 0, "#1e293b"], [0, 3, 0, "#1e293b"], [1, 3, 0, "#1e293b"],
      // Glowing green LCD display
      [-1, 3, 0.55, "#4ade80", 0.9], [0, 3, 0.55, "#86efac", 0.9], [1, 3, 0.55, "#4ade80", 0.9],
      // Keypad buttons
      [-1, 2, 0.55, "#94a3b8"], [0, 2, 0.55, "#94a3b8"], [1, 2, 0.55, "#ff7a18", 0.45],
      [-1, 1, 0.55, "#94a3b8"], [0, 1, 0.55, "#94a3b8"], [1, 1, 0.55, "#38bdf8", 0.35],
      [-1, 0, 0.55, "#94a3b8"], [0, 0, 0.55, "#94a3b8"], [1, 0, 0.55, "#ff7a18", 0.65],
    ],
  },
  {
    id: "kettle",
    label: "Electric Kettle",
    price: "₹420",
    status: "reserved",
    angle: -0.35,
    radius: 2.85,
    height: 0.35,
    color: "#fbbf24",
    boxes: [
      // Silver base
      [-1, 0, -1, "#334155"], [0, 0, -1, "#334155"], [1, 0, -1, "#334155"],
      [-1, 0, 0, "#334155"], [0, 0, 0, "#334155"], [1, 0, 0, "#334155"],
      // White/cyan kettle body
      [0, 1, 0, "#e2e8f0"], [1, 1, 0, "#e2e8f0"], [0, 2, 0, "#f8fafc"], [1, 2, 0, "#f8fafc"],
      [0, 3, 0, "#38bdf8", 0.35], [1, 3, 0, "#38bdf8", 0.35],
      // Spout (left)
      [-1, 2, 0, "#cbd5e1"], [-2, 3, 0, "#e0f2fe", 0.4],
      // Handle (right)
      [2, 2, 0, "#f59e0b"], [2, 1, 0, "#f59e0b"],
      // Lid knob
      [0.5, 4, 0, "#f59e0b", 0.5],
    ],
  },
  {
    id: "laptop",
    label: "Study Laptop",
    price: "₹18,500",
    status: "available",
    angle: -1.65,
    radius: 2.65,
    height: 0.85,
    color: "#38bdf8",
    boxes: [
      // Base deck
      [-1, 0, 0, "#334155"], [0, 0, 0, "#334155"], [1, 0, 0, "#334155"], [2, 0, 0, "#334155"],
      [-1, 0, 1, "#475569"], [0, 0, 1, "#1e293b"], [1, 0, 1, "#1e293b"], [2, 0, 1, "#475569"],
      [-1, 0, 2, "#64748b"], [0, 0, 2, "#64748b"], [1, 0, 2, "#64748b"], [2, 0, 2, "#64748b"],
      // Glowing upright screen
      [-1, 1, -0.3, "#38bdf8", 0.85], [0, 1, -0.3, "#7dd3fc", 0.85], [1, 1, -0.3, "#38bdf8", 0.85], [2, 1, -0.3, "#7dd3fc", 0.85],
      [-1, 2, -0.3, "#38bdf8", 0.85], [0, 2, -0.3, "#e0f2fe", 0.95], [1, 2, -0.3, "#7dd3fc", 0.85], [2, 2, -0.3, "#38bdf8", 0.85],
      [-1, 3, -0.3, "#1e293b"], [0, 3, -0.3, "#1e293b"], [1, 3, -0.3, "#1e293b"], [2, 3, -0.3, "#1e293b"],
    ],
  },
  {
    id: "backpack",
    label: "College Backpack",
    price: "₹450",
    status: "sold",
    angle: 1.55,
    radius: 2.7,
    height: 2.35,
    color: "#f472b6",
    boxes: [
      // Main body
      [-1, 0, 0, "#6d28d9"], [0, 0, 0, "#6d28d9"], [1, 0, 0, "#6d28d9"],
      [-1, 1, 0, "#7c3aed"], [0, 1, 0, "#7c3aed"], [1, 1, 0, "#7c3aed"],
      [-1, 2, 0, "#7c3aed"], [0, 2, 0, "#7c3aed"], [1, 2, 0, "#7c3aed"],
      // Top flap & handle
      [0, 3, 0, "#ec4899", 0.35],
      // Front orange pocket
      [-1, 0, 0.7, "#ff7a18", 0.3], [0, 0, 0.7, "#ff7a18", 0.3], [1, 0, 0.7, "#ff7a18", 0.3],
      [0, 1, 0.7, "#fbbf24", 0.45],
      // Straps (back)
      [-1, 1, -0.7, "#1e293b"], [1, 1, -0.7, "#1e293b"],
    ],
  },
  {
    id: "cycle",
    label: "Hero Sprint Cycle",
    price: "₹2,400",
    status: "available",
    angle: 3.15,
    radius: 2.85,
    height: 0.4,
    color: "#fb923c",
    boxes: [
      // Rear wheel
      [-2, 0, 0, "#e2e8f0"], [-3, 1, 0, "#e2e8f0"], [-2, 2, 0, "#e2e8f0"], [-1, 1, 0, "#e2e8f0"],
      [-2, 1, 0, "#ff7a18", 0.45],
      // Front wheel
      [2, 0, 0, "#e2e8f0"], [3, 1, 0, "#e2e8f0"], [2, 2, 0, "#e2e8f0"], [1, 1, 0, "#e2e8f0"],
      [2, 1, 0, "#38bdf8", 0.45],
      // Frame
      [-1, 2, 0, "#ff7a18"], [0, 2, 0, "#ff7a18"], [1, 2, 0, "#ff7a18"],
      [0, 1, 0, "#f97316"],
      // Seat & Handlebar
      [-1, 3, 0, "#1e293b"],
      [1, 3, 0, "#38bdf8", 0.4], [1, 3, 0.7, "#38bdf8", 0.4], [1, 3, -0.7, "#38bdf8", 0.4],
    ],
  },
];

interface VoxelPropsRingProps {
  buildProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
}

export function VoxelPropsRing({ buildProgressRef, isMobile }: VoxelPropsRingProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [userInteracted, setUserInteracted] = useState(false);
  const [peekIndex, setPeekIndex] = useState(0);

  const unitGeo = useMemo(() => new THREE.BoxGeometry(S, S, S), []);

  // Auto-peek one prop label every 3.2s until the user interacts once
  useFrame((state) => {
    if (userInteracted || isMobile) return;
    const t = state.clock.getElapsedTime();
    if (t > 2.2) {
      const idx = Math.floor((t - 2.2) / 3.2) % RECOGNIZABLE_PROPS.length;
      if (idx !== peekIndex) setPeekIndex(idx);
    }
  });

  const activeId = hoveredId ?? (!userInteracted && !isMobile ? RECOGNIZABLE_PROPS[peekIndex]?.id : null);

  return (
    <group>
      {RECOGNIZABLE_PROPS.map((prop, idx) => (
        <SingleVoxelProp
          key={prop.id}
          prop={prop}
          index={idx}
          geometry={unitGeo}
          buildProgressRef={buildProgressRef}
          isMobile={isMobile}
          isActive={activeId === prop.id}
          onHover={() => {
            setUserInteracted(true);
            setHoveredId(prop.id);
          }}
          onLeave={() => setHoveredId((cur) => (cur === prop.id ? null : cur))}
        />
      ))}
    </group>
  );
}

function SingleVoxelProp({
  prop,
  index,
  geometry,
  buildProgressRef,
  isMobile,
  isActive,
  onHover,
  onLeave,
}: {
  prop: VoxelPropDef;
  index: number;
  geometry: THREE.BoxGeometry;
  buildProgressRef: React.MutableRefObject<number>;
  isMobile: boolean;
  isActive: boolean;
  onHover: () => void;
  onLeave: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.getElapsedTime();
    const pop = THREE.MathUtils.clamp((buildProgressRef.current - 0.35 - index * 0.06) / 0.42, 0, 1);
    const ease = 1 - Math.pow(1 - pop, 3);

    const a = prop.angle + t * 0.12;
    const r = (isMobile ? prop.radius * 0.72 : prop.radius) * ease;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * (r * 0.72);
    const y =
      prop.height * ease +
      Math.sin(t * 1.4 + index * 1.1) * 0.14 +
      (isActive ? 0.2 : 0);

    g.position.set(x, y, z);
    g.rotation.y = t * 0.55 + index;
    g.scale.setScalar(0.01 + ease * (isMobile ? 0.9 : 1.28) * (isActive ? 1.1 : 1));
  });

  const st = STATUS_STYLE[prop.status];

  return (
    <group
      ref={groupRef}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover();
      }}
      onPointerOut={onLeave}
      onClick={(e) => {
        e.stopPropagation();
        onHover();
      }}
    >
      {prop.boxes.map(([x, y, z, hex, emissive], i) => (
        <mesh key={i} geometry={geometry} position={[x * S, (y - 1) * S, z * S]}>
          <meshStandardMaterial
            color={hex}
            emissive={emissive ? hex : "#000000"}
            emissiveIntensity={emissive ?? 0}
            roughness={0.55}
            metalness={0.08}
          />
        </mesh>
      ))}

      {isActive && (
        <Html center distanceFactor={8.5} position={[0, 0.72, 0]}>
          <div className="pointer-events-none select-none whitespace-nowrap rounded-lg border-2 border-[#7dd3fc]/60 bg-[#060e20]/95 px-3 py-2 text-left shadow-[0_8px_28px_rgba(0,0,0,0.65),0_0_16px_rgba(56,189,248,0.28)] backdrop-blur-md">
            <div className="flex items-center justify-between gap-2.5">
              <span className="font-display text-sm font-bold text-[#f0f7ff]">
                {prop.label}
              </span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#94a3b8]">
                demo
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-display text-sm font-bold text-[#e0f2fe]">
                {prop.price}
              </span>
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${st.bg} ${st.text} ${st.border}`}
              >
                {st.label}
              </span>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
