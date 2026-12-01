"use client";

import * as React from "react";
import { motion } from "motion/react";

import { cn } from "@/lib/utils";

export interface HoverExpandItem {
  label: string;
  /** e.g. country, year, category */
  sublabel?: string;
  image: string;
  imageAlt?: string;
  /** short descriptor shown when expanded */
  description?: string;
}

export interface HoverExpandProps {
  items: HoverExpandItem[];
  /**
   * Row height when collapsed, in pixels.
   * @default 68
   */
  collapsedHeight?: number;
  /**
   * Row height when expanded, in pixels.
   * @default 320
   */
  expandedHeight?: number;
  className?: string;
}

export function HoverExpand({
  items,
  collapsedHeight = 68,
  expandedHeight = 320,
  className,
}: HoverExpandProps) {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);
  // A touch screen never fires a hover, so the row opens on a tap instead. The
  // same press closes it again, which keeps every row reachable on a phone.
  const [tappedIndex, setTappedIndex] = React.useState<number | null>(null);

  return (
    <div className={cn("flex flex-col w-full", className)}>
      <div className="w-full border-t border-current opacity-15" />

      {items.map((item, i) => {
        const isHovered = hoveredIndex === i;
        const isTapped = tappedIndex === i;
        const isOpen = isHovered || isTapped;
        const isOtherHovered = hoveredIndex !== null && !isHovered && !isTapped;
        const rowIndex = String(i + 1).padStart(2, "0");
        // A sublabel that simply repeats the row number would print the same
        // digits twice, so ignore it and keep the generated index only.
        const sublabel = item.sublabel === rowIndex ? undefined : item.sublabel;

        return (
          <React.Fragment key={item.label}>
            <motion.div
              className="relative w-full overflow-hidden cursor-default"
              animate={{
                height: isOpen ? expandedHeight : collapsedHeight,
                opacity: isOtherHovered ? 0.38 : 1,
              }}
              transition={{
                height: {
                  type: "spring",
                  stiffness: 280,
                  damping: 32,
                  mass: 0.9,
                },
                opacity: { duration: 0.22, ease: "easeOut" },
              }}
              onHoverStart={() => setHoveredIndex(i)}
              onHoverEnd={() => setHoveredIndex(null)}
              onClick={() => setTappedIndex((current) => (current === i ? null : i))}
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setTappedIndex((current) => (current === i ? null : i));
                }
              }}
            >
              <motion.div
                className="absolute inset-0 w-full h-full"
                initial={false}
                animate={{
                  opacity: isOpen ? 1 : 0,
                  scale: isOpen ? 1 : 1.06,
                }}
                transition={{
                  opacity: { duration: 0.45, ease: [0.23, 1, 0.32, 1] },
                  scale: { duration: 0.55, ease: [0.23, 1, 0.32, 1] },
                }}
              >
                <img
                  src={item.image}
                  alt={item.imageAlt ?? ""}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
              </motion.div>

              <div className="absolute inset-0 flex items-end px-5 pb-4">
                <div className="flex w-full flex-col items-start justify-between gap-1 sm:flex-row sm:items-end sm:gap-4">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
                    <motion.span
                      className="text-xs tabular-nums shrink-0 opacity-40"
                      animate={{
                        color: isOpen ? "#ffffff" : "currentColor",
                        opacity: isOpen ? 0.5 : 0.4,
                      }}
                      transition={{ duration: 0.2 }}
                    >
                      {rowIndex}
                    </motion.span>

                    <motion.span
                      className="min-w-0 font-semibold tracking-tight truncate"
                      style={{ fontSize: "clamp(1.1rem, 2.2vw, 1.5rem)" }}
                      animate={{
                        color: isOpen ? "#ffffff" : "currentColor",
                      }}
                      transition={{ duration: 0.2 }}
                    >
                      {item.label}
                    </motion.span>

                    {item.description && isOpen && (
                      <span className="basis-full text-sm text-white/70 sm:hidden">
                        — {item.description}
                      </span>
                    )}

                    {item.description && (
                      <motion.span
                        className="hidden text-sm text-white/70 truncate sm:block"
                        initial={{ opacity: 0, x: -8 }}
                        animate={{
                          opacity: isOpen ? 1 : 0,
                          x: isOpen ? 0 : -8,
                        }}
                        transition={{
                          duration: 0.3,
                          delay: isOpen ? 0.12 : 0,
                          ease: [0.23, 1, 0.32, 1],
                        }}
                      >
                        — {item.description}
                      </motion.span>
                    )}
                  </div>

                  {sublabel && (
                    <motion.span
                      className="text-xs tracking-widest uppercase shrink-0"
                      animate={{
                        color: isOpen
                          ? "rgba(255,255,255,0.55)"
                          : "currentColor",
                        opacity: isOpen ? 1 : 0.45,
                      }}
                      transition={{ duration: 0.2 }}
                    >
                      {sublabel}
                    </motion.span>
                  )}
                </div>
              </div>
            </motion.div>

            <div className="w-full border-t border-current opacity-15" />
          </React.Fragment>
        );
      })}
    </div>
  );
}
