'use client';

import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const ready = () => true;
const preparing = () => false;

/** Keeps scripts-dependent form controls disabled until their client handlers are available. */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, ready, preparing);
}
