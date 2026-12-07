"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

const DayOrbit = dynamic(() => import("@/components/landing/DayOrbit").then((m) => m.DayOrbit), {
  ssr: false,
  loading: () => <div className="landing-orbit-fallback" aria-hidden />,
});

function subscribeReducedMotion(onStoreChange: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function getReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getWebGLCapable() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function DayOrbitLazy() {
  const reduceMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
  const capable = useSyncExternalStore(() => () => {}, getWebGLCapable, () => true);

  if (reduceMotion || !capable) {
    return <div className="landing-orbit-fallback" aria-hidden />;
  }

  return <DayOrbit interactive />;
}
