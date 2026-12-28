import { useEffect } from "react";

interface PreloaderProps {
  onComplete: () => void;
}

/**
 * Second intro overlay intentionally disabled: keeps only the existing
 * CampusLoader bag animation during real loading states.
 */
export function Preloader({ onComplete }: PreloaderProps) {
  useEffect(() => {
    onComplete();
  }, [onComplete]);

  return null;
}
