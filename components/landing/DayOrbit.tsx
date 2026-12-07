"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls } from "@react-three/drei";
import { useMemo, useRef } from "react";
import type { Group, Mesh } from "three";
import * as THREE from "three";

const DOMAINS = [
  { color: "#1F7A66", radius: 1.55, speed: 0.18, size: 0.22, y: 0.05 },
  { color: "#3D5A80", radius: 1.95, speed: 0.13, size: 0.18, y: -0.15 },
  { color: "#C45C26", radius: 2.35, speed: 0.1, size: 0.2, y: 0.2 },
  { color: "#2A6F6F", radius: 2.75, speed: 0.08, size: 0.17, y: -0.05 },
  { color: "#B45309", radius: 3.15, speed: 0.06, size: 0.16, y: 0.12 },
] as const;

function OrbitingSphere({
  color,
  radius,
  speed,
  size,
  y,
  phase,
}: {
  color: string;
  radius: number;
  speed: number;
  size: number;
  y: number;
  phase: number;
}) {
  const ref = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * speed + phase;
    if (!ref.current) return;
    ref.current.position.x = Math.cos(t) * radius;
    ref.current.position.z = Math.sin(t) * radius;
    ref.current.position.y = y + Math.sin(t * 1.4) * 0.12;
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[size, 32, 32]} />
      <meshStandardMaterial color={color} roughness={0.35} metalness={0.15} emissive={color} emissiveIntensity={0.12} />
    </mesh>
  );
}

function Scene({ interactive }: { interactive: boolean }) {
  const group = useRef<Group>(null);
  const ringMats = useMemo(
    () =>
      DOMAINS.map(
        (d) =>
          new THREE.MeshStandardMaterial({
            color: d.color,
            transparent: true,
            opacity: 0.22,
            roughness: 0.8,
            metalness: 0.05,
          }),
      ),
    [],
  );

  useFrame(({ clock, pointer }) => {
    if (!group.current) return;
    const base = clock.getElapsedTime() * 0.05;
    group.current.rotation.y = base + (interactive ? pointer.x * 0.35 : 0);
    group.current.rotation.x = 0.28 + (interactive ? pointer.y * -0.18 : 0);
  });

  return (
    <>
      <color attach="background" args={["#0f1714"]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[4, 6, 2]} intensity={1.15} color="#f4fff9" />
      <pointLight position={[-3, -2, -2]} intensity={0.55} color="#2f9a82" />
      <group ref={group}>
        <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.35}>
          <mesh>
            <sphereGeometry args={[0.55, 48, 48]} />
            <meshStandardMaterial color="#1f7a66" roughness={0.25} metalness={0.35} emissive="#145a4b" emissiveIntensity={0.35} />
          </mesh>
        </Float>
        {DOMAINS.map((d, i) => (
          <mesh key={`ring-${d.color}`} rotation={[Math.PI / 2.2, 0, i * 0.15]} position={[0, d.y * 0.2, 0]}>
            <torusGeometry args={[d.radius, 0.012, 12, 96]} />
            <primitive object={ringMats[i]} attach="material" />
          </mesh>
        ))}
        {DOMAINS.map((d, i) => (
          <OrbitingSphere key={d.color} {...d} phase={i * 1.1} />
        ))}
      </group>
      {interactive ? <OrbitControls enableZoom={false} enablePan={false} maxPolarAngle={Math.PI / 1.7} minPolarAngle={Math.PI / 3.2} /> : null}
    </>
  );
}

export function DayOrbit({ interactive = true }: { interactive?: boolean }) {
  return (
    <Canvas
      className="landing-orbit-canvas"
      dpr={[1, 1.6]}
      camera={{ position: [0, 1.4, 6.2], fov: 42 }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
    >
      <Scene interactive={interactive} />
    </Canvas>
  );
}
