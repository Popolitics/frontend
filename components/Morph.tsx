"use client";

import type { CSSProperties } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { morphKeyframes, morphPath, type MorphName } from "@/lib/morphs";

/**
 * Organic shape from the morph library (lib/morphs.ts).
 * Animated by default (slow, looping "breathing"), still when
 * prefers-reduced-motion is set. The SVG stretches to its container.
 */
export default function Morph({
  name,
  color,
  opacity = 1,
  animate = true,
  duration = 14,
  className = "",
  style,
}: {
  name: MorphName;
  color: string;
  opacity?: number;
  animate?: boolean;
  /** Breathing cycle in seconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const reduced = useReducedMotion();

  const frames = morphKeyframes(name);
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
      style={{ overflow: "visible", ...style }}
    >
      <path d={morphPath(name)} fill={color} opacity={opacity}>
        {animate && !reduced && (
          <animate
            attributeName="d"
            dur={`${duration}s`}
            repeatCount="indefinite"
            values={frames.join(";")}
            calcMode="spline"
            keyTimes="0;0.333;0.666;1"
            keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1"
          />
        )}
      </path>
    </svg>
  );
}
