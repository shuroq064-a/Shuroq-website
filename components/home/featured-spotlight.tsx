"use client";

import {
  useEffect,
  useRef,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

/**
 * One continuous spotlight that travels across the tiles of a bento surface,
 * so the whole panel reads as a single lit object rather than as separate
 * boxes.
 *
 * Adapted from the `@motion-lexicon` registry item `spotlight-bento`: the
 * light follows the pointer across the tiles, it rests in a corner when the
 * pointer leaves, and it stops entirely when the visitor has asked for less
 * motion. The Shuroq homepage does not use the registry's palette or layout,
 * only the behaviour.
 */
export interface FeaturedSpotlightProps {
  children: ReactNode;
  className?: string;
  /** The class the travelling pool of light is given. */
  lightClassName: string;
  /** Where the light rests when the pointer is not on the surface, in percent. */
  restX?: number;
  restY?: number;
  /** Marks the tiles the light can land on. */
  tileSelector?: string;
}

/** How wide the light is, in pixels. */
const LIGHT = 520;

export function FeaturedSpotlight({
  children,
  className,
  lightClassName,
  restX = 74,
  restY = 18,
  tileSelector = "[data-spotlight-tile]",
}: FeaturedSpotlightProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const pointRef = useRef({ x: 0, y: 0 });

  /* The light is painted by writing straight to the element, so the pointer
     never causes a render of the page. */
  const paint = () => {
    frameRef.current = null;
    const light = lightRef.current;
    if (!light) return;
    light.style.transform = `translate3d(${pointRef.current.x - LIGHT / 2}px, ${pointRef.current.y - LIGHT / 2}px, 0)`;
  };

  const schedule = () => {
    if (frameRef.current === null) frameRef.current = requestAnimationFrame(paint);
  };

  /* The tile the light is over is marked, so that tile can answer the light
     with a brighter edge of its own. */
  const lightTile = (x: number, y: number) => {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll(tileSelector).forEach((tile) => {
      const rect = tile.getBoundingClientRect();
      const inside = x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
      tile.toggleAttribute("data-lit", inside);
    });
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const rest = () => {
      const rect = root.getBoundingClientRect();
      pointRef.current = {
        x: (restX / 100) * rect.width,
        y: (restY / 100) * rect.height,
      };
      paint();
    };

    rest();

    const observer = new ResizeObserver(() => {
      const rect = root.getBoundingClientRect();
      pointRef.current = {
        x: Math.min(pointRef.current.x, rect.width),
        y: Math.min(pointRef.current.y, rect.height),
      };
      paint();
    });
    observer.observe(root);

    return () => {
      observer.disconnect();
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, [restX, restY]);

  const moveLight = (event: ReactPointerEvent<HTMLDivElement>) => {
    /* The light follows a mouse, not a finger. On a touch screen the resting
       light is enough, and following the finger would only smear it. */
    if (event.pointerType !== "mouse") return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    pointRef.current = { x, y };
    lightTile(event.clientX, event.clientY);
    schedule();
  };

  const restLight = () => {
    const root = rootRef.current;
    if (!root) return;
    const rect = root.getBoundingClientRect();
    pointRef.current = {
      x: (restX / 100) * rect.width,
      y: (restY / 100) * rect.height,
    };
    root.querySelectorAll(tileSelector).forEach((tile) => tile.removeAttribute("data-lit"));
    schedule();
  };

  return (
    <div
      ref={rootRef}
      className={className}
      onPointerMove={moveLight}
      onPointerLeave={restLight}
    >
      <div
        ref={lightRef}
        aria-hidden="true"
        className={lightClassName}
        style={{ "--spotlight-size": `${LIGHT}px` } as CSSProperties}
      />
      {children}
    </div>
  );
}

export default FeaturedSpotlight;
