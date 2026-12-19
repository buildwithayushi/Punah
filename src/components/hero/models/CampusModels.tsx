/**
 * Modular stylized low-poly campus marketplace 3D objects.
 *
 * To replace any object with a real .glb model later:
 * 1. Drop the file into /public/models/<item>.glb
 * 2. Import { useGLTF } from "@react-three/drei"
 * 3. Replace the mesh group below with:
 *    const { scene } = useGLTF("/models/laptop.glb");
 *    return <primitive object={scene} scale={1} />;
 */

export function BooksModel() {
  return (
    <group scale={0.9}>
      {/* Bottom textbook */}
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[1.0, 0.22, 0.72]} />
        <meshStandardMaterial
          color="#7c3aed"
          roughness={0.42}
          metalness={0.18}
          flatShading
        />
      </mesh>
      {/* Pages inset */}
      <mesh position={[0, -0.2, 0.34]}>
        <boxGeometry args={[0.92, 0.16, 0.06]} />
        <meshStandardMaterial color="#f5f5f7" roughness={0.85} flatShading />
      </mesh>
      {/* Middle book */}
      <mesh position={[0.06, 0.04, -0.02]} rotation={[0, -0.28, 0]}>
        <boxGeometry args={[0.86, 0.18, 0.6]} />
        <meshStandardMaterial
          color="#ff7a18"
          roughness={0.4}
          metalness={0.16}
          flatShading
        />
      </mesh>
      <mesh position={[0.06, 0.04, 0.27]} rotation={[0, -0.28, 0]}>
        <boxGeometry args={[0.8, 0.12, 0.05]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.85} flatShading />
      </mesh>
      {/* Top thin guide */}
      <mesh position={[-0.08, 0.22, 0.05]} rotation={[0, 0.36, 0]}>
        <boxGeometry args={[0.66, 0.13, 0.46]} />
        <meshStandardMaterial
          color="#b6ff3b"
          roughness={0.35}
          metalness={0.1}
          emissive="#b6ff3b"
          emissiveIntensity={0.22}
          flatShading
        />
      </mesh>
    </group>
  );
}

export function LaptopModel() {
  return (
    <group scale={0.88} rotation={[0.12, -0.32, 0.08]}>
      {/* Base deck */}
      <mesh position={[0, -0.18, 0.15]}>
        <boxGeometry args={[1.18, 0.07, 0.8]} />
        <meshStandardMaterial
          color="#1e1b2e"
          roughness={0.28}
          metalness={0.7}
          flatShading
        />
      </mesh>
      {/* Keyboard inset */}
      <mesh position={[0, -0.14, 0.08]}>
        <boxGeometry args={[0.96, 0.02, 0.46]} />
        <meshStandardMaterial color="#0f0e17" roughness={0.6} flatShading />
      </mesh>
      {/* Trackpad */}
      <mesh position={[0, -0.14, 0.4]}>
        <boxGeometry args={[0.3, 0.015, 0.18]} />
        <meshStandardMaterial color="#2e2a45" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Open lid */}
      <group position={[0, -0.16, -0.25]} rotation={[-0.36, 0, 0]}>
        <mesh position={[0, 0.38, 0]}>
          <boxGeometry args={[1.18, 0.76, 0.06]} />
          <meshStandardMaterial
            color="#26213d"
            roughness={0.28}
            metalness={0.72}
            flatShading
          />
        </mesh>
        {/* Glowing screen */}
        <mesh position={[0, 0.38, 0.036]}>
          <boxGeometry args={[1.04, 0.64, 0.01]} />
          <meshStandardMaterial
            color="#7c3aed"
            emissive="#8b5cf6"
            emissiveIntensity={1.4}
            roughness={0.18}
          />
        </mesh>
        {/* Accent UI bar on screen */}
        <mesh position={[-0.14, 0.42, 0.044]}>
          <boxGeometry args={[0.56, 0.1, 0.008]} />
          <meshBasicMaterial color="#ff7a18" />
        </mesh>
        <mesh position={[-0.22, 0.27, 0.044]}>
          <boxGeometry args={[0.38, 0.06, 0.008]} />
          <meshBasicMaterial color="#b6ff3b" />
        </mesh>
      </group>
    </group>
  );
}

export function CalculatorModel() {
  return (
    <group scale={0.86} rotation={[-0.22, -0.28, 0.18]}>
      {/* Body */}
      <mesh>
        <boxGeometry args={[0.58, 0.92, 0.15]} />
        <meshStandardMaterial
          color="#1b1829"
          roughness={0.34}
          metalness={0.5}
          flatShading
        />
      </mesh>
      {/* LCD Display */}
      <mesh position={[0, 0.26, 0.08]}>
        <boxGeometry args={[0.44, 0.22, 0.02]} />
        <meshStandardMaterial
          color="#b6ff3b"
          emissive="#b6ff3b"
          emissiveIntensity={1.15}
          roughness={0.2}
        />
      </mesh>
      {/* Keypad matrix */}
      {[-0.14, 0, 0.14].map((x) =>
        [-0.04, -0.18, -0.32].map((y) => (
          <mesh key={`${x}-${y}`} position={[x, y, 0.082]}>
            <boxGeometry args={[0.095, 0.085, 0.036]} />
            <meshStandardMaterial
              color={x === 0.14 && y === -0.32 ? "#ff7a18" : "#4b4668"}
              emissive={x === 0.14 && y === -0.32 ? "#ff7a18" : "#000000"}
              emissiveIntensity={x === 0.14 && y === -0.32 ? 0.65 : 0}
              roughness={0.45}
              flatShading
            />
          </mesh>
        ))
      )}
    </group>
  );
}

export function CycleModel() {
  return (
    <group scale={0.78} rotation={[0.08, -0.32, 0.06]}>
      {/* Rear wheel */}
      <mesh position={[-0.6, -0.2, 0]}>
        <torusGeometry args={[0.35, 0.055, 8, 22]} />
        <meshStandardMaterial
          color="#e5e7eb"
          roughness={0.35}
          metalness={0.55}
          flatShading
        />
      </mesh>
      {/* Front wheel */}
      <mesh position={[0.6, -0.2, 0]}>
        <torusGeometry args={[0.35, 0.055, 8, 22]} />
        <meshStandardMaterial
          color="#e5e7eb"
          roughness={0.35}
          metalness={0.55}
          flatShading
        />
      </mesh>
      {/* Hubs */}
      <mesh position={[-0.6, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.12, 8]} />
        <meshStandardMaterial color="#ff7a18" emissive="#ff7a18" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0.6, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.12, 8]} />
        <meshStandardMaterial color="#7c3aed" emissive="#7c3aed" emissiveIntensity={0.8} />
      </mesh>
      {/* Lower frame tube */}
      <mesh position={[0, -0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 0.94, 6]} />
        <meshStandardMaterial color="#7c3aed" roughness={0.3} metalness={0.6} flatShading />
      </mesh>
      {/* Top bar */}
      <mesh position={[0.05, 0.16, 0]} rotation={[0, 0, 1.48]}>
        <cylinderGeometry args={[0.045, 0.045, 0.8, 6]} />
        <meshStandardMaterial color="#7c3aed" roughness={0.3} metalness={0.6} flatShading />
      </mesh>
      {/* Seat stay */}
      <mesh position={[-0.32, 0.08, 0]} rotation={[0, 0, 0.24]}>
        <cylinderGeometry args={[0.04, 0.04, 0.58, 6]} />
        <meshStandardMaterial color="#ff7a18" roughness={0.32} metalness={0.48} flatShading />
      </mesh>
      {/* Seat */}
      <mesh position={[-0.39, 0.37, 0]}>
        <boxGeometry args={[0.26, 0.07, 0.15]} />
        <meshStandardMaterial color="#181824" roughness={0.55} flatShading />
      </mesh>
      {/* Fork stem */}
      <mesh position={[0.46, 0.14, 0]} rotation={[0, 0, 0.3]}>
        <cylinderGeometry args={[0.042, 0.042, 0.78, 6]} />
        <meshStandardMaterial color="#ff7a18" roughness={0.32} metalness={0.48} flatShading />
      </mesh>
      {/* Handlebar */}
      <mesh position={[0.37, 0.49, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.46, 6]} />
        <meshStandardMaterial color="#b6ff3b" roughness={0.35} emissive="#b6ff3b" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

export function BackpackModel() {
  return (
    <group scale={0.82} rotation={[0.14, 0.38, -0.08]}>
      {/* Main compartment */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.72, 0.88, 0.36]} />
        <meshStandardMaterial
          color="#5b21b6"
          roughness={0.58}
          metalness={0.1}
          flatShading
        />
      </mesh>
      {/* Top rounded flap */}
      <mesh position={[0, 0.44, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.18, 0.18, 0.7, 8]} />
        <meshStandardMaterial color="#6d28d9" roughness={0.55} flatShading />
      </mesh>
      {/* Front pocket */}
      <mesh position={[0, -0.14, 0.22]}>
        <boxGeometry args={[0.56, 0.42, 0.14]} />
        <meshStandardMaterial
          color="#ff7a18"
          roughness={0.48}
          metalness={0.12}
          flatShading
        />
      </mesh>
      {/* Glowing zipper line */}
      <mesh position={[0, 0.05, 0.295]}>
        <boxGeometry args={[0.48, 0.03, 0.02]} />
        <meshBasicMaterial color="#fef08a" />
      </mesh>
      {/* Top handle */}
      <mesh position={[0, 0.62, -0.02]}>
        <torusGeometry args={[0.11, 0.026, 6, 12, Math.PI]} />
        <meshStandardMaterial color="#a1a1aa" roughness={0.4} />
      </mesh>
      {/* Shoulder straps */}
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.02, -0.22]}>
          <boxGeometry args={[0.11, 0.74, 0.07]} />
          <meshStandardMaterial color="#1f1b30" roughness={0.7} flatShading />
        </mesh>
      ))}
    </group>
  );
}

export function CardboardBoxModel() {
  return (
    <group scale={0.86} rotation={[0.24, -0.42, 0.1]}>
      {/* Main parcel cube */}
      <mesh>
        <boxGeometry args={[0.72, 0.58, 0.62]} />
        <meshStandardMaterial
          color="#c89666"
          roughness={0.78}
          metalness={0.05}
          flatShading
        />
      </mesh>
      {/* Packing tape strip on top */}
      <mesh position={[0, 0.295, 0]}>
        <boxGeometry args={[0.16, 0.02, 0.64]} />
        <meshStandardMaterial color="#ff9b54" roughness={0.4} flatShading />
      </mesh>
      {/* Shipping tape down front */}
      <mesh position={[0, 0.14, 0.315]}>
        <boxGeometry args={[0.16, 0.28, 0.02]} />
        <meshStandardMaterial color="#ff9b54" roughness={0.4} flatShading />
      </mesh>
      {/* Side shipping label sticker */}
      <mesh position={[0.18, -0.06, 0.316]}>
        <boxGeometry args={[0.22, 0.16, 0.01]} />
        <meshStandardMaterial color="#f5f5f7" roughness={0.85} />
      </mesh>
      {/* Subtle barcode/status dot on label */}
      <mesh position={[0.22, -0.04, 0.324]}>
        <boxGeometry args={[0.07, 0.03, 0.008]} />
        <meshBasicMaterial color="#b6ff3b" />
      </mesh>
    </group>
  );
}
