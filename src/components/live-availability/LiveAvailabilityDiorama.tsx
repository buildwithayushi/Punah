import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface LiveAvailabilityDioramaProps {
  /** Which demo is active on mobile carousel or highlighted */
  mode?: "shelf" | "quest" | "both";
}

function ShelfDiorama({ position }: { position: [number, number, number] }) {
  const flagRef = useRef<THREE.Mesh>(null);
  const bookRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (flagRef.current) {
      flagRef.current.position.y = 1.45 + Math.sin(t * 2.2) * 0.05;
    }
    if (bookRef.current) {
      bookRef.current.rotation.y = Math.sin(t * 0.7) * 0.14;
    }
  });

  return (
    <group position={position}>
      {/* Wooden Shelf Block */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[2.2, 0.24, 1.1]} />
        <meshStandardMaterial color="#6b4c3b" roughness={0.92} />
      </mesh>
      {/* Support brackets */}
      <mesh position={[-0.85, -0.22, 0]}>
        <boxGeometry args={[0.18, 0.28, 0.22]} />
        <meshStandardMaterial color="#4a3023" roughness={0.95} />
      </mesh>
      <mesh position={[0.85, -0.22, 0]}>
        <boxGeometry args={[0.18, 0.28, 0.22]} />
        <meshStandardMaterial color="#4a3023" roughness={0.95} />
      </mesh>
      {/* Voxel Book ("Engineering Mathematics") */}
      <group ref={bookRef} position={[-0.25, 0.32, 0]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.86, 0.38, 0.62]} />
          <meshStandardMaterial color="#c86d7d" roughness={0.75} />
        </mesh>
        <mesh position={[0, 0, 0.3]}>
          <boxGeometry args={[0.78, 0.3, 0.06]} />
          <meshStandardMaterial color="#f5f7fa" roughness={0.9} />
        </mesh>
      </group>
      {/* Flagpole + Available Green Flag */}
      <mesh position={[0.75, 0.85, 0]}>
        <boxGeometry args={[0.08, 1.5, 0.08]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.5} />
      </mesh>
      <mesh ref={flagRef} position={[1.0, 1.45, 0]}>
        <boxGeometry args={[0.48, 0.28, 0.06]} />
        <meshBasicMaterial color="#22c55e" />
      </mesh>
      <pointLight position={[0.6, 1.2, 0.8]} color="#ffbf3f" intensity={2.8} distance={5} />
    </group>
  );
}

function QuestBoardDiorama({ position }: { position: [number, number, number] }) {
  const courierRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (courierRef.current) {
      // Gentle courier walk cycle between hostel and quest board
      courierRef.current.position.x = 0.2 + Math.sin(t * 1.1) * 0.65;
      courierRef.current.position.y = 0.12 + Math.abs(Math.sin(t * 5.2)) * 0.05;
    }
  });

  return (
    <group position={position}>
      {/* Dirt path */}
      <mesh position={[0.1, -0.06, 0.2]}>
        <boxGeometry args={[3.1, 0.12, 0.9]} />
        <meshStandardMaterial color="#5c3d2e" roughness={0.95} />
      </mesh>
      {/* Wooden Quest Notice Board */}
      <group position={[-0.95, 0.65, 0]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[1.05, 0.85, 0.12]} />
          <meshStandardMaterial color="#6b4c3b" roughness={0.92} />
        </mesh>
        {/* Parchment quest scroll */}
        <mesh position={[0, 0.02, 0.08]}>
          <boxGeometry args={[0.72, 0.56, 0.04]} />
          <meshBasicMaterial color="#fef3c7" />
        </mesh>
        {/* Board legs */}
        <mesh position={[-0.4, -0.55, 0]}>
          <boxGeometry args={[0.12, 0.45, 0.12]} />
          <meshStandardMaterial color="#4a3023" />
        </mesh>
        <mesh position={[0.4, -0.55, 0]}>
          <boxGeometry args={[0.12, 0.45, 0.12]} />
          <meshStandardMaterial color="#4a3023" />
        </mesh>
      </group>
      {/* Rajputana Hostel Mini Building */}
      <group position={[1.15, 0.62, -0.1]}>
        <mesh>
          <boxGeometry args={[0.92, 1.24, 0.88]} />
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.78, 0]}>
          <boxGeometry args={[1.04, 0.32, 1.0]} />
          <meshStandardMaterial color="#2563eb" roughness={0.85} />
        </mesh>
        {/* Lit golden window */}
        <mesh position={[0, 0.18, 0.46]}>
          <boxGeometry args={[0.28, 0.24, 0.04]} />
          <meshBasicMaterial color="#ffbf3f" />
        </mesh>
      </group>
      {/* Small Voxel Courier carrying calculator box */}
      <group ref={courierRef} position={[0.2, 0.12, 0.22]}>
        <mesh position={[0, 0.22, 0]}>
          <boxGeometry args={[0.22, 0.28, 0.18]} />
          <meshStandardMaterial color="#38bdf8" />
        </mesh>
        <mesh position={[0, 0.48, 0]}>
          <boxGeometry args={[0.2, 0.2, 0.2]} />
          <meshStandardMaterial color="#e2b49a" />
        </mesh>
        {/* Carried glowing box */}
        <mesh position={[-0.2, 0.26, 0.05]}>
          <boxGeometry args={[0.18, 0.16, 0.16]} />
          <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={0.5} />
        </mesh>
      </group>
    </group>
  );
}

export default function LiveAvailabilityDiorama({
  mode = "both",
}: LiveAvailabilityDioramaProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.8, mode === "both" ? 5.6 : 4.2], fov: 42 }}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      <fog attach="fog" args={["#0b1b2e", 7, 16]} />
      <ambientLight intensity={0.62} color="#fde68a" />
      <directionalLight position={[5, 6, 4]} intensity={1.5} color="#ffb86c" />
      <directionalLight position={[-4, 3, -3]} intensity={0.65} color="#3ec3ff" />

      {mode === "both" ? (
        <>
          <ShelfDiorama position={[-2.1, -0.2, 0]} />
          <QuestBoardDiorama position={[1.8, -0.2, 0]} />
        </>
      ) : mode === "shelf" ? (
        <ShelfDiorama position={[0, -0.2, 0]} />
      ) : (
        <QuestBoardDiorama position={[0, -0.2, 0]} />
      )}
    </Canvas>
  );
}
