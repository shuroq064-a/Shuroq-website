"use client";

import { Children, Fragment, isValidElement, useLayoutEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import styles from "./scroll-stack.module.css";

export interface ScrollStackItemProps {
  children?: ReactNode;
  itemClassName?: string;
  style?: CSSProperties;
}

export interface ScrollStackProps {
  children?: ReactNode;
  className?: string;
  /** Gap between the stacked cards while they scroll past. */
  itemDistance?: number;
  /** How far each card sits above the one it covers. */
  itemStackDistance?: number;
  /** Where the stack pins, in px from the top of the viewport. */
  stackPosition?: number;
  /** Scale lost per card that is covered. */
  itemScale?: number;
  /** Smallest scale the bottom card settles at. */
  baseScale?: number;
  /** How much each covered card darkens. */
  dimAmount?: number;
  /** Pixels of extra scroll kept after the last card. */
  holdDistance?: number;
  /** Smooth the page scroll while the stack is in view. Off keeps native scrolling. */
  smoothScroll?: boolean;
  /** Scroll with the window instead of an inner container. */
  useWindowScroll?: boolean;
}

interface StackSettings {
  itemDistance: number;
  itemStackDistance: number;
  stackPosition: number;
  itemScale: number;
  baseScale: number;
  dimAmount: number;
  holdDistance: number;
  smoothScroll: boolean;
}

const CARD_SHADOW = [
  "0 0 0 1px rgba(255, 255, 255 / 0.07)",
  "0 -12px 40px -16px rgb(0 0 0 / 0.35)",
  "0 24px 48px -24px rgb(0 0 0 / 0.4)",
].join(", ");

/**
 * Narrow screens do not stack.
 *
 * A stacked card has to fit inside the viewport for the pin to read, and a
 * card that carries a banner above its copy is taller than a phone screen.
 * Below this width the cards flow as one ordinary column instead, so every
 * card is read at its own size with nothing hidden behind the next one.
 */
const MOBILE_MAX_WIDTH = 900;

/** The gap between two cards when the stack is switched off. */
const FLOW_GAP = 18;

/**
 * Cards pin and stack as you scroll, settling back into a dimmed deck.
 *
 * Vendored from the @react-bits registry (ScrollStack), re-styled for the Shuroq
 * home page so the cards keep their own box treatment instead of the registry chrome.
 */
export function ScrollStackItem({ children, itemClassName = "", style }: ScrollStackItemProps) {
  return (
    <div className={`${styles.card} ${itemClassName}`.trim()} style={{ boxShadow: CARD_SHADOW, ...style }}>
      {children}
      <span aria-hidden="true" className={styles.dim} />
    </div>
  );
}

export function ScrollStack({
  children,
  className = "",
  itemDistance = 100,
  itemStackDistance = 24,
  stackPosition = 120,
  itemScale = 0.05,
  baseScale = 0.9,
  dimAmount = 0.16,
  holdDistance = 200,
  smoothScroll = false,
  useWindowScroll = false,
}: ScrollStackProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<StackSettings | null>(null);
  const scheduleRef = useRef<(() => void) | null>(null);
  const items = Children.toArray(children);

  useLayoutEffect(() => {
    settingsRef.current = {
      itemDistance,
      itemStackDistance,
      stackPosition,
      itemScale,
      baseScale,
      dimAmount,
      holdDistance,
      smoothScroll,
    };
    scheduleRef.current?.();
  });

  useLayoutEffect(() => {
    const root = rootRef.current;
    const inner = innerRef.current;
    const end = endRef.current;
    if (!root || !inner || !end) return undefined;

    const windowed = useWindowScroll;
    const target = windowed ? window : root;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const cache = new Map<string, string | number>();
    let frame = 0;
    let glide = 0;
    let rest = 0;
    let complete = false;
    let gliding = false;
    let pressed = false;
    let current = 0;
    let goal = 0;
    let written = 0;
    let last = 0;
    let points: number[] = [];
    let reach = 0;

    const readScroll = () => (windowed ? window.scrollY : root.scrollTop);
    const maxScroll = () =>
      windowed ? document.documentElement.scrollHeight - window.innerHeight : root.scrollHeight - root.clientHeight;
    const writeScroll = (value: number) => {
      written = value;
      target.scrollTo({ top: value, behavior: "instant" });
    };

    const write = <T extends string | number>(key: string, value: T, apply: (value: T) => void) => {
      if (cache.get(key) === value) return false;
      cache.set(key, value);
      apply(value);
      return true;
    };

    const update = () => {
      frame = 0;
      const raw = settingsRef.current;
      const slots = (Array.from(inner.children) as HTMLElement[]).filter((child) =>
        child.hasAttribute("data-stack-slot"),
      );
      if (!raw || !slots.length) return;

      /* Below the breakpoint the cards flow as a plain column: the stack is
         switched off entirely rather than tightened, because a card with a
         banner above its copy is taller than a phone screen and cannot be
         pinned legibly. */
      const flowing = window.innerWidth <= MOBILE_MAX_WIDTH;

      if (flowing) {
        /* Release every pinned position and every transform, then let the
           cards sit in normal flow with an even gap. */
        write("mode", "flow", () => {
          root.setAttribute("data-stack-mode", "flow");
        });
        write("padTop", 0, (value) => {
          inner.style.paddingTop = `${value}px`;
        });
        write("endHeight", 0, (value) => {
          end.style.height = `${value}px`;
        });
        write("stackTop", 0, (value) => {
          inner.style.setProperty("--stack-position", `${value}px`);
        });
        write("stackStep", 0, (value) => {
          inner.style.setProperty("--stack-step", `${value}px`);
        });
        /* The distance becomes the plain gap between one card and the next. */
        write("stackDistance", FLOW_GAP, (value) => {
          inner.style.setProperty("--stack-distance", `${value}px`);
        });
        slots.forEach((slot, i) => {
          const card = slot.firstElementChild as HTMLElement | null;
          if (!card) return;
          write(`transform${i}`, "", (value) => {
            card.style.transform = value;
          });
          write(`dim${i}`, "0", (value) => {
            card.style.setProperty("--scroll-stack-dim", value);
          });
        });
        points = [];
        reach = 0;
        complete = false;
        return;
      }

      write("mode", "stack", () => {
        root.setAttribute("data-stack-mode", "stack");
      });

      const settings = raw;

      const viewHeight = windowed ? window.innerHeight : root.clientHeight;
      const viewTop = windowed ? 0 : root.getBoundingClientRect().top + root.clientTop;
      const stackTop = settings.stackPosition;
      const offset = settings.itemStackDistance;
      const heights = slots.map((slot) => slot.offsetHeight);
      const tops = slots.map((slot) => slot.getBoundingClientRect().top);
      const lastPin = stackTop + (slots.length - 1) * offset;
      const padTop = windowed ? 0 : stackTop;
      const endHeight =
        settings.holdDistance + (windowed ? 0 : Math.max(0, viewHeight - lastPin - heights[heights.length - 1]));

      let moved = write("padTop", padTop, (value) => {
        inner.style.paddingTop = `${value}px`;
      });
      moved = write("endHeight", endHeight, (value) => {
        end.style.height = `${value}px`;
      }) || moved;
      /* The sticky offset follows the same responsive settings as the rest of
         the stack, so the cards pin where the maths expects them to. */
      moved = write("stackTop", settings.stackPosition, (value) => {
        inner.style.setProperty("--stack-position", `${value}px`);
      }) || moved;
      moved = write("stackStep", settings.itemStackDistance, (value) => {
        inner.style.setProperty("--stack-step", `${value}px`);
      }) || moved;
      moved = write("stackDistance", settings.itemDistance, (value) => {
        inner.style.setProperty("--stack-distance", `${value}px`);
      }) || moved;

      let flow = inner.getBoundingClientRect().top - viewTop + readScroll() + padTop;
      points = heights.map((height, i) => {
        const point = flow - stackTop - i * offset;
        flow += height + settings.itemDistance;
        return point;
      });
      reach = Math.max(40, (heights[0] + settings.itemDistance - offset) / 2);

      const depths = slots.map(() => 0);
      let lastCover = 0;
      for (let j = 1; j < slots.length; j++) {
        const pinBefore = viewTop + stackTop + (j - 1) * offset;
        const start = pinBefore + heights[j - 1];
        const span = Math.max(1, start - pinBefore - offset);
        const cover = Math.min(1, Math.max(0, (start - tops[j]) / span));
        for (let i = 0; i < j; i++) depths[i] += cover;
        lastCover = cover;
      }

      const dimStep = Math.min(Math.max(settings.dimAmount, 0), 1);
      slots.forEach((slot, i) => {
        const card = slot.firstElementChild as HTMLElement | null;
        if (!card) return;
        const depth = depths[i];
        const scale = Math.max(Math.min(settings.baseScale, 1), 1 - depth * settings.itemScale);
        const transform = depth < 0.0005 ? "" : `perspective(1200px) scale(${scale.toFixed(4)})`;
        write(`transform${i}`, transform, (value) => {
          card.style.transform = value;
        });
        const dim = 1 - Math.pow(1 - dimStep, depth);
        write(`dim${i}`, dim.toFixed(3), (value) => {
          card.style.setProperty("--scroll-stack-dim", value);
        });
      });

      const done = slots.length > 1 && lastCover >= 0.999;
      if (done !== complete) complete = done;

      if (moved) schedule();
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (Math.abs(readScroll() - written) > 2) {
        gliding = false;
        glide = 0;
        settleSoon();
        return;
      }
      current += (goal - current) * (1 - Math.pow(0.9, dt * 60));
      if (Math.abs(goal - current) < 0.5) current = goal;
      writeScroll(current);
      if (current === goal) {
        gliding = false;
        glide = 0;
        settleSoon();
        return;
      }
      glide = requestAnimationFrame(step);
    };

    const glideTo = (value: number) => {
      goal = Math.min(Math.max(value, 0), maxScroll());
      if (motion.matches) {
        writeScroll(goal);
        return;
      }
      if (gliding) return;
      gliding = true;
      current = readScroll();
      written = current;
      last = performance.now();
      glide = requestAnimationFrame(step);
    };

    const settle = () => {
      rest = 0;
      if (!settingsRef.current || gliding || pressed || !points.length) return;
      const now = readScroll();
      const nearest = points.reduce((best, point) => (Math.abs(point - now) < Math.abs(best - now) ? point : best));
      const gap = Math.abs(nearest - now);
      if (gap > 1 && gap < reach) glideTo(nearest);
    };

    const settleSoon = () => {
      window.clearTimeout(rest);
      rest = window.setTimeout(settle, 140);
    };

    const onScroll = () => {
      schedule();
      if (!gliding) settleSoon();
    };

    const onWheel = (input: Event) => {
      const event = input as WheelEvent;
      if (!settingsRef.current?.smoothScroll || motion.matches || event.defaultPrevented || event.ctrlKey) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const page = windowed ? window.innerHeight : root.clientHeight;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? page : 1);
      if (!delta) return;
      const base = gliding ? goal : readScroll();
      if ((delta < 0 && base <= 0) || (delta > 0 && base >= maxScroll() - 0.5)) return;
      event.preventDefault();
      window.clearTimeout(rest);
      glideTo(base + delta);
    };

    const onPress = () => {
      pressed = true;
      window.clearTimeout(rest);
    };

    const onRelease = () => {
      if (!pressed) return;
      pressed = false;
      settleSoon();
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    observer.observe(inner);
    target.addEventListener("scroll", onScroll, { passive: true });
    target.addEventListener("wheel", onWheel, { passive: false });
    target.addEventListener("pointerdown", onPress, { passive: true });
    window.addEventListener("pointerup", onRelease, { passive: true });
    window.addEventListener("pointercancel", onRelease, { passive: true });
    window.addEventListener("resize", schedule);
    scheduleRef.current = schedule;
    update();

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(glide);
      window.clearTimeout(rest);
      observer.disconnect();
      target.removeEventListener("scroll", onScroll);
      target.removeEventListener("wheel", onWheel);
      target.removeEventListener("pointerdown", onPress);
      window.removeEventListener("pointerup", onRelease);
      window.removeEventListener("pointercancel", onRelease);
      window.removeEventListener("resize", schedule);
      scheduleRef.current = null;
    };
  }, [useWindowScroll]);

  return (
    <div ref={rootRef} className={`${styles.root} ${className}`.trim()}>
      <div ref={innerRef} className={styles.inner}>
        {items.map((child, index) => {
          return (
            <Fragment key={isValidElement(child) ? (child.key ?? index) : index}>
              {index > 0 && (
                <div
                  aria-hidden="true"
                  style={{
                    height: `max(0px, calc(var(--stack-distance, ${itemDistance}px) - var(--stack-step, ${itemStackDistance}px) * ${items.length - index}))`,
                  }}
                />
              )}
              <div
                data-stack-slot=""
                className={styles.slot}
                style={{
                  /* The pin offset is driven by the stack's own settings, which
                     tighten on narrow screens. */
                  top: `calc(var(--stack-position, ${stackPosition}px) + var(--stack-step, ${itemStackDistance}px) * ${index})`,
                  marginBottom: `calc(var(--stack-step, ${itemStackDistance}px) * ${items.length - 1 - index})`,
                  zIndex: index + 1,
                }}
              >
                {child}
              </div>
            </Fragment>
          );
        })}
        <div ref={endRef} aria-hidden="true" />
      </div>
    </div>
  );
}

export default ScrollStack;
