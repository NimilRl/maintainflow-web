/**
 * @file useIsMounted.ts
 * @description React 19 compliant hook to detect client-side hydration.
 * Uses useSyncExternalStore per React 19 standards to avoid cascading renders
 * and satisfy react-hooks/set-state-in-effect.
 */
"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
