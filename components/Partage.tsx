import * as React from "react";
import type { ReactElement } from "react";

/**
 * Shared element between two pages (React <ViewTransition>, View
 * Transitions API): elements with the same `name` on the old and the new
 * page morph into each other during the navigation (e.g. an MP's mini card
 * in /deputes → the header of their page). Class "morph" (globals.css).
 * Falls back to plain rendering where ViewTransition does not exist (stable
 * React in tests, unsupported browsers simply do not animate).
 */
type VTProps = { name: string; share: string; default: string; children: ReactElement };
const VT = (React as unknown as { ViewTransition?: React.ComponentType<VTProps> }).ViewTransition;

export default function Partage({ name, children }: { name: string; children: ReactElement }) {
  if (!VT) return children;
  return (
    <VT name={name} share="morph" default="none">
      {children}
    </VT>
  );
}

