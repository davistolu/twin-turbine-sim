'use client';

/**
 * Pipe system component
 * Connects components with animated flow visualization
 */

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh } from 'three';

export interface PipesProps {
  steamFlow: number;
}

export function Pipes({ steamFlow }: PipesProps) {
  const flowParticlesRef = useRef<Mesh>(null);

  useFrame(() => {
    if (flowParticlesRef.current) {
      flowParticlesRef.current.rotation.z += (steamFlow / 100) * 0.02;
    }
  });

  return (
    <group>
      {/* Main steam line: Boiler to Turbine */}
      <mesh position={[0.5, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 5, 8]} rotation-z={Math.PI / 3} />
        <meshStandardMaterial
          color="#777"
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>

      {/* Feedwater line: Pump to Boiler */}
      <mesh position={[-2.5, -1, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 5, 8]} rotation-z={Math.PI / 4} />
        <meshStandardMaterial
          color="#666"
          metalness={0.6}
          roughness={0.4}
        />
      </mesh>

      {/* Exhaust line: Turbine to Condenser */}
      <mesh position={[3.5, -1.5, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 4, 8]} rotation-z={-Math.PI / 6} />
        <meshStandardMaterial
          color="#888"
          metalness={0.5}
          roughness={0.5}
        />
      </mesh>

      {/* Return condensate line */}
      <mesh position={[0, -2.5, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 6, 8]} />
        <meshStandardMaterial
          color="#555"
          metalness={0.4}
          roughness={0.6}
        />
      </mesh>

      {/* Animated flow particles */}
      <group ref={flowParticlesRef}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh
            key={i}
            position={[
              Math.sin((i * Math.PI * 2) / 5) * 0.3,
              Math.cos((i * Math.PI * 2) / 5) * 0.5,
              0,
            ]}
          >
            <sphereGeometry args={[0.08, 8, 8]} />
            <meshStandardMaterial
              color="#1db8d8"
              emissive="#1db8d8"
              emissiveIntensity={0.8}
              transparent={true}
              opacity={Math.min(1, steamFlow / 50)}
            />
          </mesh>
        ))}
      </group>

      {/* Insulation wrapping (subtle) */}
      <mesh position={[0.5, 0.5, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 5, 8]} rotation-z={Math.PI / 3} />
        <meshBasicMaterial
          color="#222"
          transparent={true}
          opacity={0.2}
        />
      </mesh>
    </group>
  );
}
