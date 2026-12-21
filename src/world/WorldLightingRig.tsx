import { WORLD_PALETTE } from "./palette";

/**
 * Consistent warm lighting rig reused by every below-hero diorama View.
 * Prevents murky near-black regions with a lifted warm ambient + plum ground bounce
 * and one low warm directional sun key.
 */
export function WorldLightingRig({
  mode = "golden",
}: {
  mode?: "storm" | "golden";
}) {
  const isStorm = mode === "storm";
  return (
    <>
      <ambientLight
        intensity={isStorm ? 0.58 : 0.62}
        color={isStorm ? "#d8c4d8" : "#ffe6c8"}
      />
      <hemisphereLight
        args={[
          isStorm ? "#6d4c7d" : WORLD_PALETTE.goldenHorizon,
          isStorm ? "#2a1626" : "#3a2330",
          isStorm ? 0.85 : 0.95,
        ]}
      />
      <directionalLight
        position={[6, 5, 5]}
        intensity={isStorm ? 1.15 : 1.75}
        color={isStorm ? WORLD_PALETTE.stormFlash : "#ffd19e"}
      />
      <directionalLight
        position={[-5, 3, -4]}
        intensity={isStorm ? 0.55 : 0.65}
        color={isStorm ? "#ff6f91" : WORLD_PALETTE.goldenRose}
      />
    </>
  );
}
