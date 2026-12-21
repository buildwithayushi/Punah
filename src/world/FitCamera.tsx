import { useEffect } from "react";
import { useThree } from "@react-three/fiber";

interface FitCameraProps {
  /** World-space bounding box dimensions of the primary subject */
  size: [number, number, number];
  /** World-space center point the camera looks at */
  target?: [number, number, number];
  /** Padding factor (1.16 => ~8% padding on each side) */
  padding?: number;
  /** Slight vertical camera elevation angle in degrees */
  elevationDeg?: number;
  /** Optional slight horizontal yaw offset in degrees */
  azimuthDeg?: number;
}

/**
 * Computes camera distance from the subject bounding box and current viewport aspect
 * so every shared-canvas <View> scene fills its panel cleanly with ~8–10% padding
 * on both desktop and mobile (re-fits automatically on resize).
 */
export function FitCamera({
  size: [w, h, d],
  target = [0, 0, 0],
  padding = 1.16,
  elevationDeg = 16,
  azimuthDeg = 0,
}: FitCameraProps) {
  const { camera, size: viewport, invalidate } = useThree();

  useEffect(() => {
    const persp = camera as { fov?: number; near: number; far: number; position: { set: (x: number, y: number, z: number) => void }; lookAt: (x: number, y: number, z: number) => void; updateProjectionMatrix?: () => void };
    const vFov = ((persp.fov ?? 40) * Math.PI) / 180;
    const aspect = Math.max(0.4, viewport.width / Math.max(1, viewport.height));
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);

    const distH = ((h * padding) / 2) / Math.tan(vFov / 2);
    const distW = ((w * padding) / 2) / Math.tan(hFov / 2);
    const dist = Math.max(distH, distW) + d * 0.52;

    const elev = (elevationDeg * Math.PI) / 180;
    const azim = (azimuthDeg * Math.PI) / 180;
    const horiz = Math.cos(elev) * dist;

    persp.position.set(
      target[0] + Math.sin(azim) * horiz,
      target[1] + Math.sin(elev) * dist,
      target[2] + Math.cos(azim) * horiz
    );
    persp.lookAt(target[0], target[1], target[2]);
    persp.updateProjectionMatrix?.();
    invalidate();
  }, [camera, viewport.width, viewport.height, w, h, d, target[0], target[1], target[2], padding, elevationDeg, azimuthDeg, invalidate]);

  return null;
}
