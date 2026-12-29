import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Sparkles } from "@react-three/drei";
import * as THREE from "three";

/**
 * Banaras / Man Singh Observatory inspired 3D Brass Armillary Sphere.
 * Rotates gracefully with cursor parallax behind the Illuminated Manifesto.
 */
function ArmillaryMesh() {
  const outerRef = useRef<THREE.Mesh>(null);
  const midRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (outerRef.current) {
      outerRef.current.rotation.y += dt * 0.18;
      outerRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.35) * 0.18;
    }
    if (midRef.current) {
      midRef.current.rotation.x += dt * 0.24;
      midRef.current.rotation.y -= dt * 0.14;
    }
    if (innerRef.current) {
      innerRef.current.rotation.z += dt * 0.32;
      innerRef.current.rotation.x = Math.cos(state.clock.elapsedTime * 0.45) * 0.25;
    }
    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        state.pointer.x * 0.35,
        0.04
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -state.pointer.y * 0.22,
        0.04
      );
    }
  });

  return (
    <group ref={groupRef}>
      <mesh ref={outerRef}>
        <torusGeometry args={[2.05, 0.032, 20, 96]} />
        <meshStandardMaterial color="#D6B16E" roughness={0.22} metalness={0.94} />
      </mesh>
      <mesh ref={midRef} rotation={[Math.PI / 3.4, 0.4, 0]}>
        <torusGeometry args={[1.62, 0.026, 20, 88]} />
        <meshStandardMaterial color="#B28A4A" roughness={0.26} metalness={0.9} />
      </mesh>
      <mesh ref={innerRef} rotation={[0.5, Math.PI / 4, 0.3]}>
        <torusGeometry args={[1.18, 0.02, 18, 72]} />
        <meshStandardMaterial color="#E6CFA0" roughness={0.2} metalness={0.95} />
      </mesh>
      <mesh position={[2.05, 0, 0]}>
        <sphereGeometry args={[0.075, 20, 20]} />
        <meshStandardMaterial color="#FFE5B0" emissive="#D49540" emissiveIntensity={1.6} />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial
          color="#F3D295"
          emissive="#C88A36"
          emissiveIntensity={1.35}
          roughness={0.24}
          metalness={0.85}
        />
      </mesh>
      <pointLight intensity={3.5} distance={6} decay={2} color="#FFD38A" />
      <Sparkles count={36} scale={5.2} size={1.8} speed={0.22} opacity={0.48} color="#E6CFA0" />
    </group>
  );
}

class OrbErrorBoundary extends Component<{ children: ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  render() {
    return this.state.err ? null : this.props.children;
  }
}

export function AmbientOrb3D() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [mountCanvas, setMountCanvas] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    onVis();
    document.addEventListener("visibilitychange", onVis);

    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setMountCanvas(true);
      setInView(true);
      return () => document.removeEventListener("visibilitychange", onVis);
    }
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        setInView(visible);
        if (visible) setMountCanvas(true);
      },
      { rootMargin: "250px" }
    );
    io.observe(el);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      io.disconnect();
    };
  }, []);

  const frameloop = inView && tabVisible ? "always" : "demand";

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-55"
    >
      <div className="h-[420px] w-[420px] sm:h-[580px] sm:w-[580px]">
        {mountCanvas ? (
          <OrbErrorBoundary>
            <Suspense fallback={null}>
              <Canvas
                frameloop={frameloop}
                dpr={[1, 1.5]}
                camera={{ position: [0, 0, 5.4], fov: 42 }}
                gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
              >
                <ambientLight intensity={0.38} color="#F5E4C4" />
                <directionalLight position={[4, 4, 4]} intensity={1.6} color="#FFE5B8" />
                <directionalLight position={[-4, -2, -3]} intensity={0.7} color="#6AA19B" />
                <Environment resolution={128} frames={1}>
                  <Lightformer form="circle" intensity={2.2} position={[0, 4, 3]} scale={4} color="#FFE5B8" />
                  <Lightformer form="rect" intensity={1.2} position={[-4, -2, -2]} scale={[6, 4, 1]} color="#CFA869" />
                </Environment>
                <ArmillaryMesh />
              </Canvas>
            </Suspense>
          </OrbErrorBoundary>
        ) : (
          <div className="h-full w-full rounded-full border border-brass/25 opacity-60" />
        )}
      </div>
    </div>
  );
}
