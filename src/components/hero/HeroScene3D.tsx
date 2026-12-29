import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Float,
  Lightformer,
  OrbitControls,
  RoundedBox,
  Sparkles,
} from '@react-three/drei';
import * as THREE from 'three';
export type PunahSceneCategory = 'kitchen' | 'electronics' | 'accessories' | 'books';

import { ArrowUpRight, Rotate3d } from 'lucide-react';
import {
  createBookCoverTexture,
  createBrassTexture,
  createBrushedMetalTexture,
  createInductionGlassTexture,
  createSandstoneTextures,
} from '../../three/textures';

export interface SceneItemMeta {
  id: string;
  name: string;
  subtitle: string;
  campusNote: string;
  category: PunahSceneCategory;
}

const SCENE_ITEMS: Record<string, SceneItemMeta> = {
  kettle: {
    id: 'kettle',
    name: 'Electric Kettle',
    subtitle: 'Brushed Steel • 1.5L',
    campusNote: '2 AM Limbdi & DG chai essential',
    category: 'kitchen',
  },
  induction: {
    id: 'induction',
    name: 'Induction Cooktop',
    subtitle: '2100W Ceramic Glass',
    campusNote: 'Late-night Maggi & oats hero',
    category: 'kitchen',
  },
  lamp: {
    id: 'lamp',
    name: 'Brass Study Lamp',
    subtitle: 'Articulated Heritage Shade',
    campusNote: 'Calm glow for end-sem marathons',
    category: 'accessories',
  },
  books: {
    id: 'books',
    name: 'B.Tech Textbooks',
    subtitle: 'Hardcover Reference Stack',
    campusNote: 'Passed down after LTC & ABLT exams',
    category: 'books',
  },
  tiffin: {
    id: 'tiffin',
    name: 'Steel Tiffin Stack',
    subtitle: '3-Tier Food-Grade Dabba',
    campusNote: 'Mess pack-ups & library nights',
    category: 'kitchen',
  },
  headphones: {
    id: 'headphones',
    name: 'ANC Headphones',
    subtitle: 'Studio Wireless • Brass Yoke',
    campusNote: 'Focus mode in lively hostel wings',
    category: 'electronics',
  },
};

/* ---------------- Rising Steam Wisps ---------------- */
const SteamWisps: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const puffs = useRef<THREE.Mesh[]>([]);
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    puffs.current.forEach((mesh, i) => {
      if (!mesh) return;
      const phase = ((t * 0.45 + i * 0.34) % 1);
      mesh.position.y = phase * 0.58;
      mesh.position.x = Math.sin(t * 1.4 + i * 2) * 0.045 * phase;
      const s = 0.35 + phase * 1.25;
      mesh.scale.set(s, s, s);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(phase * Math.PI) * 0.24;
    });
  });

  return (
    <group position={position}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} ref={(el) => { if (el) puffs.current[i] = el; }}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshBasicMaterial color="#F7EFE0" transparent opacity={0.18} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------- Sculpted Indo-Gothic Sandstone Archway ---------------- */
const IndoGothicArch: React.FC<{
  sandstoneMap: THREE.CanvasTexture;
  sandstoneBump: THREE.CanvasTexture;
  brassTex: THREE.CanvasTexture;
}> = ({ sandstoneMap, sandstoneBump, brassTex }) => {
  const archGeometry = useMemo(() => {
    const outer = new THREE.Shape();
    outer.moveTo(-2.35, 0);
    outer.lineTo(-2.35, 2.25);
    outer.quadraticCurveTo(-2.35, 3.05, 0, 3.45);
    outer.quadraticCurveTo(2.35, 3.05, 2.35, 2.25);
    outer.lineTo(2.35, 0);
    outer.closePath();

    // Pointed Indo-Gothic arch cutout inspired by BENCO / BHU sandstone corridors
    const hole = new THREE.Path();
    hole.moveTo(-1.72, 0);
    hole.lineTo(-1.72, 1.58);
    hole.bezierCurveTo(-1.72, 2.32, -0.78, 2.75, 0, 3.02);
    hole.bezierCurveTo(0.78, 2.75, 1.72, 2.32, 1.72, 1.58);
    hole.lineTo(1.72, 0);
    hole.closePath();
    outer.holes.push(hole);

    const extrude = new THREE.ExtrudeGeometry(outer, {
      depth: 0.34,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.045,
      bevelThickness: 0.045,
    });
    extrude.center();
    return extrude;
  }, []);

  useEffect(() => () => archGeometry.dispose(), [archGeometry]);

  return (
    <group position={[0, 1.62, -1.95]}>
      {/* Main carved Chunar sandstone archway */}
      <mesh geometry={archGeometry} castShadow receiveShadow>
        <meshStandardMaterial
          map={sandstoneMap}
          bumpMap={sandstoneBump}
          bumpScale={0.032}
          roughness={0.82}
          metalness={0.04}
          color="#C9A882"
        />
      </mesh>

      {/* Stepped flanking pilasters */}
      {[-2.12, 2.12].map((x) => (
        <group key={x} position={[x, -0.42, 0.2]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.38, 2.52, 0.22]} />
            <meshStandardMaterial
              map={sandstoneMap}
              bumpMap={sandstoneBump}
              bumpScale={0.025}
              roughness={0.8}
              color="#B8936C"
            />
          </mesh>
          {/* Brass capital ring */}
          <mesh position={[0, 1.24, 0]}>
            <boxGeometry args={[0.46, 0.08, 0.28]} />
            <meshStandardMaterial map={brassTex} roughness={0.28} metalness={0.88} />
          </mesh>
          {/* Plinth base block */}
          <mesh position={[0, -1.24, 0]}>
            <boxGeometry args={[0.48, 0.16, 0.32]} />
            <meshStandardMaterial color="#551B2B" roughness={0.5} metalness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Crown keystone brass lotus finial */}
      <group position={[0, 1.82, 0.12]}>
        <mesh castShadow>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.92} />
        </mesh>
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[0.18, 0.24, 0.08, 16]} />
          <meshStandardMaterial map={brassTex} roughness={0.26} metalness={0.88} />
        </mesh>
      </group>

      {/* Subtle warm golden sunbeam disk glowing through the arch */}
      <mesh position={[0, 0.05, -0.22]}>
        <circleGeometry args={[1.66, 48]} />
        <meshBasicMaterial color="#D99B4E" transparent opacity={0.14} />
      </mesh>
    </group>
  );
};

/* ---------------- Gently Swinging Heritage Corridor Brass Lantern ---------------- */
const HangingBrassLantern: React.FC<{ brassTex: THREE.CanvasTexture }> = ({ brassTex }) => {
  const swingRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!swingRef.current) return;
    const t = state.clock.getElapsedTime();
    swingRef.current.rotation.z = Math.sin(t * 0.72) * 0.045;
    swingRef.current.rotation.x = Math.cos(t * 0.54) * 0.02;
  });

  return (
    <group position={[0, 3.05, -1.6]} ref={swingRef}>
      {/* Brass chain rod */}
      <mesh position={[0, -0.28, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.56, 12]} />
        <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.94} />
      </mesh>
      {/* Top canopy dome */}
      <mesh position={[0, -0.62, 0]} castShadow>
        <coneGeometry args={[0.16, 0.14, 24]} />
        <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.92} />
      </mesh>
      {/* Glowing warm diya glass core */}
      <mesh position={[0, -0.78, 0]}>
        <cylinderGeometry args={[0.095, 0.085, 0.22, 24]} />
        <meshStandardMaterial
          color="#FFF0C4"
          emissive="#FFB142"
          emissiveIntensity={2.3}
          roughness={0.15}
        />
      </mesh>
      {/* Lower finial bowl */}
      <mesh position={[0, -0.94, 0]}>
        <coneGeometry args={[0.11, 0.12, 24]} />
        <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.92} />
      </mesh>
      <pointLight position={[0, -0.82, 0]} intensity={3.2} distance={5.2} decay={2} color="#FFCA76" />
    </group>
  );
};

/* ---------------- Smooth Cinematic Camera Rig ---------------- */
type CameraPreset = 'showcase' | 'closeup' | 'overview';

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  showcase: { pos: [-0.95, 1.92, 6.25], target: [0.25, 0.12, 0] },
  closeup: { pos: [0.05, 0.92, 4.15], target: [0.45, -0.1, 0.1] },
  overview: { pos: [-0.35, 3.85, 5.1], target: [0.65, -0.3, -0.1] },
};

const ResponsiveStageWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { size } = useThree();
  const isDesktop = size.width >= 1024;
  const xOffset = isDesktop ? 1.15 : 0;
  const scale = isDesktop ? 1 : size.width < 520 ? 0.68 : 0.84;
  const yOffset = isDesktop ? 0.08 : -0.15;

  return (
    <group position={[xOffset, yOffset, 0]} scale={[scale, scale, scale]}>
      {children}
    </group>
  );
};

const CameraRig: React.FC<{ preset: CameraPreset; controlsRef: React.RefObject<any> }> = ({
  preset,
  controlsRef,
}) => {
  const { camera, size } = useThree();
  const isDesktop = size.width >= 1024;
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const userInteracted = useRef(false);

  useEffect(() => {
    userInteracted.current = false;
  }, [preset, isDesktop]);

  useFrame((_, delta) => {
    if (userInteracted.current) return;
    const cfg = CAMERA_PRESETS[preset];
    if (isDesktop) {
      desiredPos.set(...cfg.pos);
      desiredTarget.set(...cfg.target);
    } else {
      // Symmetrical centered framing for phones & tablets
      desiredPos.set(0, preset === 'overview' ? 3.9 : preset === 'closeup' ? 1.0 : 1.75, preset === 'closeup' ? 4.4 : 6.6);
      desiredTarget.set(0, 0.1, 0);
    }
    const step = Math.min(1, delta * 3.4);
    camera.position.lerp(desiredPos, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget, step);
      controlsRef.current.update();
    }
  });

  useEffect(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    const stop = () => { userInteracted.current = true; };
    ctrl.addEventListener('start', stop);
    return () => ctrl.removeEventListener('start', stop);
  }, [controlsRef]);

  return null;
};

/* ---------------- Lathe-Sculpted Electric Kettle + Chai Kulhad ---------------- */
const ElectricKettleMesh: React.FC<{
  metalTex: THREE.CanvasTexture;
  brassTex: THREE.CanvasTexture;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onClick: () => void;
}> = ({ metalTex, brassTex, hovered, onHover, onClick }) => {
  const group = useRef<THREE.Group>(null);

  const bodyGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.16),
      new THREE.Vector2(0.36, 0.16),
      new THREE.Vector2(0.39, 0.26),
      new THREE.Vector2(0.37, 0.48),
      new THREE.Vector2(0.31, 0.78),
      new THREE.Vector2(0.27, 0.92),
      new THREE.Vector2(0.285, 0.96),
      new THREE.Vector2(0.245, 0.96),
    ];
    return new THREE.LatheGeometry(pts, 48);
  }, []);

  const spoutGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.28, 0.62, 0),
      new THREE.Vector3(0.42, 0.76, 0),
      new THREE.Vector3(0.49, 0.93, 0),
    ]);
    return new THREE.TubeGeometry(curve, 20, 0.055, 16, false);
  }, []);

  const handleGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.27, 0.88, 0),
      new THREE.Vector3(-0.52, 0.82, 0),
      new THREE.Vector3(-0.54, 0.48, 0),
      new THREE.Vector3(-0.37, 0.28, 0),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.042, 16, false);
  }, []);

  useEffect(() => () => {
    bodyGeo.dispose();
    spoutGeo.dispose();
    handleGeo.dispose();
  }, [bodyGeo, spoutGeo, handleGeo]);

  useFrame((_, delta) => {
    if (!group.current) return;
    const s = hovered ? 1.07 : 1;
    group.current.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, delta * 8));
  });

  return (
    <group
      ref={group}
      position={[-0.78, 0.02, 0.46]}
      rotation={[0, 0.48, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover('kettle');
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Heavy swivel power base */}
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.42, 0.11, 48]} />
        <meshStandardMaterial color="#1F1A17" roughness={0.36} metalness={0.4} />
      </mesh>
      {/* Glowing power switch tab */}
      <mesh position={[-0.36, 0.06, 0.14]} rotation={[0, -0.35, 0]}>
        <boxGeometry args={[0.06, 0.032, 0.12]} />
        <meshStandardMaterial color="#FF9F43" emissive="#FF8A2B" emissiveIntensity={hovered ? 3 : 1.7} />
      </mesh>
      {/* Heritage Maroon enamel collar */}
      <mesh position={[0, 0.145, 0]} castShadow>
        <cylinderGeometry args={[0.375, 0.39, 0.075, 48]} />
        <meshStandardMaterial color="#551B2B" roughness={0.28} metalness={0.35} />
      </mesh>
      {/* Brushed stainless contoured body */}
      <mesh geometry={bodyGeo} castShadow receiveShadow>
        <meshStandardMaterial map={metalTex} roughness={0.18} metalness={0.94} />
      </mesh>
      {/* Brass decorative waist ring */}
      <mesh position={[0, 0.23, 0]}>
        <cylinderGeometry args={[0.392, 0.388, 0.035, 48]} />
        <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.9} />
      </mesh>
      {/* Curved spout + steam */}
      <mesh geometry={spoutGeo} castShadow>
        <meshStandardMaterial map={metalTex} roughness={0.18} metalness={0.92} />
      </mesh>
      <SteamWisps position={[0.49, 0.96, 0]} />
      {/* Sculpted ergonomic handle */}
      <mesh geometry={handleGeo} castShadow>
        <meshStandardMaterial color="#231D1A" roughness={0.46} metalness={0.28} />
      </mesh>
      {/* Domed hinged lid */}
      <mesh position={[0, 0.965, 0]} castShadow>
        <sphereGeometry args={[0.25, 36, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
        <meshStandardMaterial color="#26201C" roughness={0.35} metalness={0.35} />
      </mesh>
      {/* Brass finial lid knob */}
      <mesh position={[0, 1.07, 0]} castShadow>
        <cylinderGeometry args={[0.048, 0.068, 0.07, 24]} />
        <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.92} />
      </mesh>
      {/* Illuminated teal water window */}
      <mesh position={[0, 0.56, 0.345]} rotation={[0.14, 0, 0]}>
        <boxGeometry args={[0.065, 0.44, 0.025]} />
        <meshStandardMaterial
          color="#6FA8A2"
          emissive="#466B68"
          emissiveIntensity={0.45}
          roughness={0.08}
          metalness={0.15}
        />
      </mesh>
      {/* Authentic terracotta Banaras chai kulhad right beside the kettle */}
      <group position={[0.52, 0, 0.36]}>
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.13, 0.085, 0.28, 32, 1, false]} />
          <meshStandardMaterial color="#9F5F42" roughness={0.88} metalness={0.04} />
        </mesh>
        <mesh position={[0, 0.26, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.115, 24]} />
          <meshStandardMaterial color="#6F3D24" roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
};

/* ---------------- High-Detail Induction Cooktop ---------------- */
const InductionCooktopMesh: React.FC<{
  glassTex: THREE.CanvasTexture;
  brassTex: THREE.CanvasTexture;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onClick: () => void;
}> = ({ glassTex, brassTex, hovered, onHover, onClick }) => {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    const s = hovered ? 1.05 : 1;
    group.current.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, delta * 8));
  });

  return (
    <group
      ref={group}
      position={[0.42, 0.02, -0.58]}
      rotation={[0, -0.32, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover('induction');
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Brushed burgundy chassis */}
      <RoundedBox args={[1.52, 0.14, 1.24]} radius={0.055} smoothness={5} position={[0, 0.07, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#2A1D1B" roughness={0.34} metalness={0.38} />
      </RoundedBox>
      {/* Thin brass chamfer trim */}
      <RoundedBox args={[1.48, 0.02, 1.2]} radius={0.02} smoothness={4} position={[0, 0.135, 0]}>
        <meshStandardMaterial map={brassTex} roughness={0.25} metalness={0.88} />
      </RoundedBox>
      {/* Crisp ceramic glass top with CanvasTexture UI */}
      <mesh position={[0, 0.152, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.42, 1.14]} />
        <meshStandardMaterial
          map={glassTex}
          emissiveMap={glassTex}
          emissive="#FFB26B"
          emissiveIntensity={hovered ? 0.65 : 0.35}
          roughness={0.06}
          metalness={0.5}
        />
      </mesh>
    </group>
  );
};

/* ---------------- Spun-Metal Articulated Brass Study Lamp ---------------- */
const StudyLampMesh: React.FC<{
  brassTex: THREE.CanvasTexture;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onClick: () => void;
}> = ({ brassTex, hovered, onHover, onClick }) => {
  const group = useRef<THREE.Group>(null);
  const shadeGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.06, 0.24),
      new THREE.Vector2(0.11, 0.2),
      new THREE.Vector2(0.18, 0.08),
      new THREE.Vector2(0.32, -0.1),
      new THREE.Vector2(0.34, -0.12),
    ];
    return new THREE.LatheGeometry(pts, 40);
  }, []);
  useEffect(() => () => shadeGeo.dispose(), [shadeGeo]);

  useFrame((_, delta) => {
    if (!group.current) return;
    const s = hovered ? 1.05 : 1;
    group.current.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, delta * 8));
  });

  return (
    <group
      ref={group}
      position={[-1.12, 0.02, -0.58]}
      rotation={[0, 0.58, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover('lamp');
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Stepped architectural base */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.31, 0.37, 0.08, 48]} />
        <meshStandardMaterial color="#551B2B" roughness={0.28} metalness={0.38} />
      </mesh>
      <mesh position={[0, 0.095, 0]}>
        <cylinderGeometry args={[0.2, 0.25, 0.035, 40]} />
        <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.92} />
      </mesh>
      {/* Twin articulated brass lower rods */}
      {[-0.03, 0.03].map((z) => (
        <mesh key={z} position={[-0.12, 0.64, z]} rotation={[0, 0, 0.24]} castShadow>
          <cylinderGeometry args={[0.018, 0.02, 1.12, 16]} />
          <meshStandardMaterial map={brassTex} roughness={0.2} metalness={0.92} />
        </mesh>
      ))}
      {/* Knurled elbow joint */}
      <mesh position={[-0.25, 1.18, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.068, 0.068, 0.11, 24]} />
        <meshStandardMaterial color="#231D1A" roughness={0.35} metalness={0.6} />
      </mesh>
      {/* Upper arm */}
      <mesh position={[0.18, 1.5, 0]} rotation={[0, 0, -0.96]} castShadow>
        <cylinderGeometry args={[0.022, 0.025, 1.08, 16]} />
        <meshStandardMaterial map={brassTex} roughness={0.2} metalness={0.92} />
      </mesh>
      {/* Spun-metal maroon bell shade */}
      <group position={[0.64, 1.72, 0]} rotation={[0, 0, -0.45]}>
        <mesh geometry={shadeGeo} castShadow>
          <meshStandardMaterial color="#551B2B" roughness={0.25} metalness={0.42} side={THREE.DoubleSide} />
        </mesh>
        {/* Brass inner rim */}
        <mesh position={[0, -0.115, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.33, 0.014, 12, 40]} />
          <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.92} />
        </mesh>
        {/* Filament glowing bulb */}
        <mesh position={[0, -0.02, 0]}>
          <sphereGeometry args={[0.105, 20, 20]} />
          <meshStandardMaterial
            color="#FFF0C6"
            emissive="#FFBA55"
            emissiveIntensity={hovered ? 3.2 : 2.1}
          />
        </mesh>
        <pointLight
          position={[0, -0.25, 0]}
          intensity={hovered ? 5.2 : 3.4}
          distance={4.8}
          decay={2}
          color="#FFD696"
        />
      </group>
    </group>
  );
};

/* ---------------- Embossed Hardcover Textbooks ---------------- */
const TextbooksStackMesh: React.FC<{
  covers: THREE.CanvasTexture[];
  hovered: boolean;
  onHover: (id: string | null) => void;
  onClick: () => void;
}> = ({ covers, hovered, onHover, onClick }) => {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    const s = hovered ? 1.06 : 1;
    group.current.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, delta * 8));
  });

  const books = [
    { y: 0.085, h: 0.17, w: 1.02, d: 0.76, rot: -0.18, color: '#551B2B', tex: covers[0] },
    { y: 0.24, h: 0.14, w: 0.94, d: 0.7, rot: 0.05, color: '#395C59', tex: covers[1] },
    { y: 0.37, h: 0.12, w: 0.86, d: 0.64, rot: -0.08, color: '#8F6A32', tex: covers[2] },
  ];

  return (
    <group
      ref={group}
      position={[0.48, 0.02, 0.66]}
      rotation={[0, -0.2, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover('books');
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {books.map((b, idx) => (
        <group key={idx} position={[0, b.y, 0]} rotation={[0, b.rot, 0]}>
          <RoundedBox args={[b.w, b.h, b.d]} radius={0.015} smoothness={3} castShadow receiveShadow>
            <meshStandardMaterial color={b.color} roughness={0.62} metalness={0.12} />
          </RoundedBox>
          {/* Crisp top cover with embossed gold title */}
          <mesh position={[0, b.h / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[b.w - 0.04, b.d - 0.04]} />
            <meshStandardMaterial map={b.tex} roughness={0.58} metalness={0.16} />
          </mesh>
          {/* Cream page block */}
          <mesh position={[0.028, 0, 0.012]}>
            <boxGeometry args={[b.w - 0.032, b.h - 0.038, b.d - 0.038]} />
            <meshStandardMaterial color="#EFE3CE" roughness={0.86} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/* ---------------- 3-Tier Stainless Tiffin Dabba ---------------- */
const TiffinStackMesh: React.FC<{
  metalTex: THREE.CanvasTexture;
  brassTex: THREE.CanvasTexture;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onClick: () => void;
}> = ({ metalTex, brassTex, hovered, onHover, onClick }) => {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    const s = hovered ? 1.07 : 1;
    group.current.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, delta * 8));
  });

  const handleCurve = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.26, 0.85, 0),
      new THREE.Vector3(-0.24, 1.03, 0),
      new THREE.Vector3(0, 1.06, 0),
      new THREE.Vector3(0.24, 1.03, 0),
      new THREE.Vector3(0.26, 0.85, 0),
    ]);
    return new THREE.TubeGeometry(c, 24, 0.018, 12, false);
  }, []);
  useEffect(() => () => handleCurve.dispose(), [handleCurve]);

  return (
    <group
      ref={group}
      position={[1.24, 0.02, 0.14]}
      rotation={[0, -0.35, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover('tiffin');
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {[0.14, 0.42, 0.7].map((y, idx) => (
        <group key={idx} position={[0, y, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.26, 48]} />
            <meshStandardMaterial map={metalTex} roughness={0.16} metalness={0.94} />
          </mesh>
          <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.252, 0.015, 14, 48]} />
            <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.9} />
          </mesh>
        </group>
      ))}
      {/* Brass side clasp bars */}
      {[-0.262, 0.262].map((x) => (
        <mesh key={x} position={[x, 0.45, 0]} castShadow>
          <boxGeometry args={[0.024, 0.84, 0.055]} />
          <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.9} />
        </mesh>
      ))}
      <mesh geometry={handleCurve} castShadow>
        <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.92} />
      </mesh>
    </group>
  );
};

/* ---------------- Floating Studio ANC Headphones ---------------- */
const HeadphonesMesh: React.FC<{
  brassTex: THREE.CanvasTexture;
  hovered: boolean;
  onHover: (id: string | null) => void;
  onClick: () => void;
}> = ({ brassTex, hovered, onHover, onClick }) => {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!group.current) return;
    const s = hovered ? 1.1 : 1;
    group.current.scale.lerp(new THREE.Vector3(s, s, s), Math.min(1, delta * 8));
  });

  return (
    <Float speed={1.9} rotationIntensity={0.26} floatIntensity={0.35}>
      <group
        ref={group}
        position={[0.82, 1.48, -0.2]}
        rotation={[0.22, -0.58, -0.14]}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
          onHover('headphones');
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
          onHover(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
      >
        {/* Padded leather headband */}
        <mesh castShadow>
          <torusGeometry args={[0.35, 0.04, 20, 48, Math.PI]} />
          <meshStandardMaterial color="#1F1A18" roughness={0.55} metalness={0.18} />
        </mesh>
        {/* Brass stitching crest */}
        <mesh position={[0, 0.005, 0]}>
          <torusGeometry args={[0.388, 0.009, 10, 48, Math.PI]} />
          <meshStandardMaterial map={brassTex} roughness={0.2} metalness={0.92} />
        </mesh>
        {/* Yokes + Cushioned Earcups */}
        {[-1, 1].map((side) => (
          <group key={side}>
            <mesh position={[side * 0.345, -0.05, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.22, 16]} />
              <meshStandardMaterial map={brassTex} roughness={0.2} metalness={0.92} />
            </mesh>
            {/* Outer shell */}
            <mesh position={[side * 0.31, -0.19, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.165, 0.145, 0.11, 36]} />
              <meshStandardMaterial color="#251F1C" roughness={0.3} metalness={0.45} />
            </mesh>
            {/* Plush ear cushion ring */}
            <mesh position={[side * 0.245, -0.19, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.12, 0.044, 18, 32]} />
              <meshStandardMaterial color="#171413" roughness={0.78} metalness={0.05} />
            </mesh>
            {/* Brushed brass emblem plate */}
            <mesh position={[side * 0.37, -0.19, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.11, 0.11, 0.015, 32]} />
              <meshStandardMaterial map={brassTex} roughness={0.22} metalness={0.92} />
            </mesh>
          </group>
        ))}
      </group>
    </Float>
  );
};

/* ---------------- Main Textured Campus Stage ---------------- */
const CampusStage: React.FC<{
  hoveredId: string | null;
  setHoveredId: (id: string | null) => void;
  onSelectCategory: (cat: PunahSceneCategory) => void;
}> = ({ hoveredId, setHoveredId, onSelectCategory }) => {
  const stageRef = useRef<THREE.Group>(null);

  const textures = useMemo(() => {
    const sandstone = createSandstoneTextures();
    const metalTex = createBrushedMetalTexture();
    const glassTex = createInductionGlassTexture();
    const brassTex = createBrassTexture();
    const covers = [
      createBookCoverTexture('THERMO', 'ME-201 • CORE', '#551B2B'),
      createBookCoverTexture('MECHANICS', 'EST. 1919 • BENCO', '#365855'),
      createBookCoverTexture('CALCULUS', 'MA-101 • HONORS', '#8B652E'),
    ];
    return { ...sandstone, metalTex, glassTex, brassTex, covers };
  }, []);

  useEffect(() => {
    return () => {
      textures.map.dispose();
      textures.bumpMap.dispose();
      textures.metalTex.dispose();
      textures.glassTex.dispose();
      textures.brassTex.dispose();
      textures.covers.forEach((c) => c.dispose());
    };
  }, [textures]);

  useFrame((state) => {
    if (!stageRef.current) return;
    const t = state.clock.getElapsedTime();
    const targetRotY = state.pointer.x * 0.24 + Math.sin(t * 0.25) * 0.1;
    const targetRotX = -state.pointer.y * 0.055;
    stageRef.current.rotation.y = THREE.MathUtils.lerp(stageRef.current.rotation.y, targetRotY, 0.045);
    stageRef.current.rotation.x = THREE.MathUtils.lerp(stageRef.current.rotation.x, targetRotX, 0.045);
  });

  return (
    <group ref={stageRef} position={[0, -0.78, 0]}>
      {/* Architectural Stepped Ghat-Inspired Chunar Sandstone Plinth */}
      <mesh position={[0, -0.2, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.24, 2.42, 0.36, 72]} />
        <meshStandardMaterial
          map={textures.map}
          bumpMap={textures.bumpMap}
          bumpScale={0.03}
          roughness={0.8}
          metalness={0.05}
        />
      </mesh>
      <mesh position={[0, 0.0, 0]} receiveShadow>
        <cylinderGeometry args={[2.12, 2.16, 0.04, 72]} />
        <meshStandardMaterial color="#EDE2D0" roughness={0.55} metalness={0.05} />
      </mesh>
      {/* Inlaid double brass compass rings */}
      <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.98, 2.05, 72]} />
        <meshStandardMaterial map={textures.brassTex} roughness={0.22} metalness={0.92} />
      </mesh>
      <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.76, 1.78, 72]} />
        <meshStandardMaterial map={textures.brassTex} roughness={0.28} metalness={0.82} />
      </mesh>
      {/* Deep Heritage Maroon pedestal step */}
      <mesh position={[0, -0.46, 0]} receiveShadow>
        <cylinderGeometry args={[2.62, 2.78, 0.22, 72]} />
        <meshStandardMaterial color="#421523" roughness={0.52} metalness={0.24} />
      </mesh>

      {/* Architectural Brass Astrolabe Horizon Rings (Eventide-inspired cosmic warmth) */}
      <group position={[0, 1.5, -2.55]}>
        <mesh rotation={[0, 0, 0]}>
          <ringGeometry args={[2.55, 2.58, 96]} />
          <meshStandardMaterial color="#CFA869" emissive="#B88332" emissiveIntensity={0.45} roughness={0.3} metalness={0.9} transparent opacity={0.45} />
        </mesh>
        <mesh rotation={[0, 0, 0]}>
          <ringGeometry args={[2.95, 2.97, 96]} />
          <meshStandardMaterial color="#E4CD9E" roughness={0.4} metalness={0.8} transparent opacity={0.22} />
        </mesh>
        <mesh position={[0, 0, -0.1]}>
          <circleGeometry args={[2.45, 64]} />
          <meshBasicMaterial color="#9E622A" transparent opacity={0.09} />
        </mesh>
      </group>

      {/* Carved 3D Indo-Gothic Sandstone Archway + Swinging Heritage Brass Lantern */}
      <IndoGothicArch
        sandstoneMap={textures.map}
        sandstoneBump={textures.bumpMap}
        brassTex={textures.brassTex}
      />
      <HangingBrassLantern brassTex={textures.brassTex} />

      {/* Curated Realistic Student Essentials */}
      <ElectricKettleMesh
        metalTex={textures.metalTex}
        brassTex={textures.brassTex}
        hovered={hoveredId === 'kettle'}
        onHover={setHoveredId}
        onClick={() => onSelectCategory('kitchen')}
      />
      <InductionCooktopMesh
        glassTex={textures.glassTex}
        brassTex={textures.brassTex}
        hovered={hoveredId === 'induction'}
        onHover={setHoveredId}
        onClick={() => onSelectCategory('kitchen')}
      />
      <StudyLampMesh
        brassTex={textures.brassTex}
        hovered={hoveredId === 'lamp'}
        onHover={setHoveredId}
        onClick={() => onSelectCategory('accessories')}
      />
      <TextbooksStackMesh
        covers={textures.covers}
        hovered={hoveredId === 'books'}
        onHover={setHoveredId}
        onClick={() => onSelectCategory('books')}
      />
      <TiffinStackMesh
        metalTex={textures.metalTex}
        brassTex={textures.brassTex}
        hovered={hoveredId === 'tiffin'}
        onHover={setHoveredId}
        onClick={() => onSelectCategory('kitchen')}
      />
      <HeadphonesMesh
        brassTex={textures.brassTex}
        hovered={hoveredId === 'headphones'}
        onHover={setHoveredId}
        onClick={() => onSelectCategory('electronics')}
      />

      {/* Warm golden-hour Banaras floating motes */}
      <Sparkles
        count={42}
        scale={[5.2, 3.4, 4.2]}
        position={[0, 1.35, 0]}
        size={2.1}
        speed={0.28}
        opacity={0.55}
        color="#EBD39D"
      />
    </group>
  );
};

/* ---------------- WebGL ErrorBoundary ---------------- */
class SceneErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/* ---------------- Exported HeroScene3D ---------------- */
interface HeroScene3DProps {
  onSelectCategory: (cat: PunahSceneCategory) => void;
}

export const HeroScene3D: React.FC<HeroScene3DProps> = ({ onSelectCategory }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [webglReady, setWebglReady] = useState(true);
  const [preset, setPreset] = useState<CameraPreset>('showcase');
  const [isVisible, setIsVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const hostRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    const el = hostRef.current;
    const onVis = () => setTabVisible(document.visibilityState === 'visible');
    onVis();
    document.addEventListener('visibilitychange', onVis);

    let io: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => setIsVisible(entries.some((e) => e.isIntersecting)),
        { rootMargin: '120px' }
      );
      io.observe(el);
    }

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      io?.disconnect();
    };
  }, []);

  const frameloop = isVisible && tabVisible ? 'always' : 'demand';

  const activeMeta = useMemo(
    () => (hoveredId ? SCENE_ITEMS[hoveredId] : null),
    [hoveredId]
  );

  const fallbackView = (
    <div className="relative h-full w-full overflow-hidden bg-maroon-deep">
      <img
        src="/images/hero-fallback.webp"
        alt="PUNAH curated student essentials on Chunar sandstone plinth"
        className="h-full w-full object-cover opacity-85"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#1D0A11]/90 via-[#1D0A11]/35 to-transparent" />
    </div>
  );

  return (
    <div
      ref={hostRef}
      data-cursor="DRAG 3D"
      className="relative h-full w-full select-none"
    >
      {/* Subtle architectural rim behind canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[8%] top-[12%] h-[68%] w-[58%] rounded-full bg-brass/15 blur-3xl"
      />

      <SceneErrorBoundary fallback={fallbackView}>
        {webglReady ? (
          <Suspense fallback={fallbackView}>
            <Canvas
              frameloop={frameloop}
              shadows
              dpr={[1, 1.5]}
              camera={{ position: [-0.95, 1.92, 6.25], fov: 36 }}
              gl={{
                antialias: true,
                alpha: true,
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.12,
                powerPreference: 'high-performance',
              }}
              onCreated={({ gl }) => {
                const canvas = gl.domElement;
                const onLost = (e: Event) => {
                  e.preventDefault();
                };
                const onRestored = () => {
                  setWebglReady(true);
                };
                canvas.addEventListener('webglcontextlost', onLost, false);
                canvas.addEventListener('webglcontextrestored', onRestored, false);
              }}
              className="h-full w-full"
            >
              {/* Golden-hour Varanasi key + Ganga river-teal rim lighting */}
              <ambientLight intensity={0.44} color="#F5E7D2" />
              <directionalLight
                position={[5.2, 6.8, 4.4]}
                intensity={2.25}
                color="#FFE5BA"
                castShadow
                shadow-mapSize={[1024, 1024]}
                shadow-bias={-0.0003}
              />
              <directionalLight position={[-4.8, 3.2, -3.2]} intensity={0.95} color="#8CC4BE" />
              <spotLight
                position={[0, 5.8, -3.5]}
                intensity={2.6}
                angle={0.58}
                penumbra={0.9}
                color="#DFAF60"
              />

              <Environment resolution={256} frames={1}>
                <Lightformer form="rect" intensity={2.8} position={[0, 6, 3]} scale={[12, 4, 1]} color="#FFF2DC" />
                <Lightformer form="circle" intensity={2.4} position={[-6, 3, 2]} scale={5} color="#CFA869" />
                <Lightformer form="rect" intensity={1.4} position={[6, 2, -3]} scale={[7, 5, 1]} color="#6BA19C" />
              </Environment>

              <ResponsiveStageWrapper>
                <CampusStage
                  hoveredId={hoveredId}
                  setHoveredId={setHoveredId}
                  onSelectCategory={onSelectCategory}
                />
                <ContactShadows
                  position={[0, -1.36, 0]}
                  frames={1}
                  resolution={256}
                  opacity={0.6}
                  scale={9}
                  blur={2.2}
                  far={3.5}
                  color="#14060B"
                />
              </ResponsiveStageWrapper>

              <CameraRig preset={preset} controlsRef={controlsRef} />

              <OrbitControls
                ref={controlsRef}
                enablePan={false}
                enableZoom={false}
                target={[0.25, 0.12, 0]}
                minPolarAngle={Math.PI * 0.22}
                maxPolarAngle={Math.PI * 0.48}
                minAzimuthAngle={-Math.PI * 0.48}
                maxAzimuthAngle={Math.PI * 0.48}
              />
            </Canvas>
          </Suspense>
        ) : (
          fallbackView
        )}
      </SceneErrorBoundary>

      {/* Bottom-Right Minimal Interactive Focus Control (hidden on tiny phones to prevent hero overlap) */}
      <div className="pointer-events-none hidden sm:flex absolute right-5 bottom-6 sm:right-10 flex-col items-end gap-2.5 z-20">
        {activeMeta && (
          <button
            onClick={() => onSelectCategory(activeMeta.category)}
            className="pointer-events-auto group flex items-center gap-3 rounded-xl border border-brass/55 bg-maroon-darker/95 px-4 py-2.5 text-left backdrop-blur-md shadow-brass transition-all"
          >
            <div>
              <div className="text-[9px] font-mono uppercase tracking-[0.22em] text-brass-pale">
                {activeMeta.campusNote}
              </div>
              <div className="font-editorial text-xl leading-tight text-ivory">
                {activeMeta.name}
              </div>
            </div>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-brass/50 text-brass-pale group-hover:bg-brass group-hover:text-maroon-deep transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </button>
        )}

        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-brass/30 bg-maroon-darker/70 p-1 backdrop-blur-md">
          {(['kettle', 'induction', 'books', 'headphones'] as const).map((key) => {
            const item = SCENE_ITEMS[key];
            return (
              <button
                key={key}
                onMouseEnter={() => setHoveredId(key)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelectCategory(item.category)}
                className={`rounded-full px-3 py-1 text-[10px] font-mono uppercase tracking-wider transition-all ${
                  hoveredId === key
                    ? 'bg-brass text-maroon-deep font-semibold'
                    : 'text-ivory/80 hover:text-ivory'
                }`}
              >
                {item.name.split(' ')[0]}
              </button>
            );
          })}
        </div>
        {/* Camera Preset Switcher (Showcase / Close-Up / Overview) */}
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-ivory/20 bg-maroon-darker/60 p-1 backdrop-blur-md">
          {(
            [
              { id: 'showcase', label: 'Hero' },
              { id: 'closeup', label: 'Close-Up' },
              { id: 'overview', label: 'Top' },
            ] as const
          ).map((cam) => (
            <button
              key={cam.id}
              onClick={() => setPreset(cam.id)}
              className={`rounded-full px-2.5 py-1 text-[9.5px] font-mono uppercase tracking-wider transition-all ${
                preset === cam.id
                  ? 'bg-ivory text-maroon-deep font-semibold'
                  : 'text-ivory/70 hover:text-ivory'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>

        <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-brass/25 bg-maroon-darker/70 px-3 py-1 font-mono text-[9.5px] uppercase tracking-[0.2em] text-ivory/80 backdrop-blur-md">
          <Rotate3d className="w-3 h-3 text-brass-light" />
          <span>Drag full stage to orbit</span>
        </div>
      </div>
    </div>
  );
};
