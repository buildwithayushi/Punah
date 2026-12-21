import { useEffect, type MutableRefObject, type RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { View } from "@react-three/drei";
import { getSharedVoxelKit } from "./voxelCache";

interface SharedWorldCanvasProps {
  /** Scroll container / landing root so drei Views track pointer events cleanly */
  eventSource: RefObject<HTMLElement>;
}

/**
 * Prewarms the shared shader cache during idle time right after mount
 * so the first frame of any below-hero View paints without stalling.
 */
function ShaderPrewarmer() {
  const { gl, scene, camera } = useThree();

  useEffect(() => {
    const prewarm = () => {
      try {
        getSharedVoxelKit();
        gl.compile(scene, camera);
      } catch {
        // Ignore in restricted WebGL environments
      }
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(prewarm, { timeout: 600 });
      return () => win.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(prewarm, 180);
    return () => window.clearTimeout(timer);
  }, [gl, scene, camera]);

  return null;
}

/**
 * ONE shared R3F Canvas for all below-hero landing sections via drei <View.Port />.
 * Keeps WebGL contexts to 2 total (Hero + Shared World) and renders on demand only.
 */
export function SharedWorldCanvas({ eventSource }: SharedWorldCanvasProps) {
  return (
    <Canvas
      eventSource={eventSource as MutableRefObject<HTMLElement>}
      eventPrefix="client"
      frameloop="demand"
      dpr={[1, 1.5]}
      gl={{
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      }}
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        touchAction: "pan-y",
        zIndex: 25,
      }}
    >
      <ShaderPrewarmer />
      <View.Port />
    </Canvas>
  );
}
