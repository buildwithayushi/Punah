import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Tracks whether a section is currently visible in the viewport using IntersectionObserver.
 * Useful for pausing random demo timers or loops when the user scrolls away.
 */
export function useInView<T extends HTMLElement>(
  ref: RefObject<T | null>,
  options: IntersectionObserverInit = { threshold: 0.15 }
): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
    }, options);

    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, options.threshold, options.rootMargin]);

  return inView;
}

/**
 * Declarative setInterval hook.
 * Pass `delay = null` to pause the timer cleanly without unmounting your component.
 */
export function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef(callback);

  // Always keep the latest callback reference so timers don't read stale state
  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delay === null) return;
    const id = window.setInterval(() => savedCallback.current(), delay);
    return () => window.clearInterval(id);
  }, [delay]);
}
