'use client';

/**
 * Boiler component - main combustion chamber
 * Color responds to temperature (blue = cold, red = hot)
 */

import React, { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh } from 'three';
import { useRef } from 'react';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

export interface BoilerProps {
  temperature: number;
  pressure: number;
  steamFlow: number;
}

export function Boiler({ temperature, pressure, steamFlow }: BoilerProps) {
  const meshRef = useRef<Mesh>(null);

  // Color based on temperature (blue to red gradient)
  const color = useMemo(() => {
    const minTemp = 300;
    const maxTemp = 600;
    const ratio = Math.max(0, Math.min(1, (temperature - minTemp) / (maxTemp - minTemp)));
    
    // HSL: 240° (blue) to 0° (red)
    const hue = (1 - ratio) * 240;
    return `hsl(${hue}, 100%, 50%)`;
  }, [temperature]);

  // Slight scaling based on pressure
  const scale = useMemo(() => {
    const baseScale = 1;
    const pressureEffect = (pressure / 300) * 0.3; // 0-30% size increase
    return baseScale + pressureEffect;
  }, [pressure]);

  // Glow intensity from flow
  const emissiveIntensity = useMemo(() => {
    return (steamFlow / 100) * 0.5;
  }, [steamFlow]);

  useFrame((state) => {
    if (meshRef.current) {
      // Subtle pulsing based on temperature
      const pulse = Math.sin(state.clock.elapsedTime * 2) * 0.02;
      meshRef.current.position.z = pulse;
    }
  });

  return (
    <group position={[-2, 0, 0]}>
      {/* Boiler vessel */}
      <mesh ref={meshRef} castShadow receiveShadow>
        <boxGeometry args={[1.5, 2, 1.2]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveIntensity}
          metalness={0.3}
          roughness={0.6}
        />
      </mesh>

      {/* Boiler top dome */}
      <mesh position={[0, 1.1, 0]} castShadow>
        <sphereGeometry args={[0.75, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emissiveIntensity * 0.5}
          metalness={0.4}
          roughness={0.5}
        />
      </mesh>

      {/* Steam outlet nozzle */}
      <mesh position={[0.8, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.12, 0.5, 8]} />
        <meshStandardMaterial
          color={color}
          metalness={0.5}
          roughness={0.4}
        />
      </mesh>

      {/* Temperature indicator (glow) */}
      {temperature > 400 && (
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[1.2, 32, 32]} />
          <meshBasicMaterial
            color={color}
            transparent={true}
            opacity={0.1}
          />
        </mesh>
      )}

      {/* Info label in 3D space */}
      <group position={[0, -1.3, 0]}>
        <mesh scale={0.002}>
          <primitive object={new TextGeometry(`${temperature.toFixed(0)}°C`, {
            font: undefined as any,
            size: 100,
            curveSegments: 12,
          })} />
          <meshStandardMaterial color="#1db8d8" />
        </mesh>
      </group>
    </group>
  );
}
