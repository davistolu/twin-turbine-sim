'use client';

/**
 * Pump component - feedwater circulation
 * Rotation represents flow rate
 */

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh } from 'three';

export interface PumpProps {
  position: [number, number, number];
  rotationSpeed: number;
  pressure: number;
}

export function Pump({ position, rotationSpeed, pressure }: PumpProps) {
  const impellerRef = useRef<Mesh>(null);
  const groupRef = useRef<Group>(null);

  useFrame(() => {
    if (impellerRef.current) {
      impellerRef.current.rotation.y += (rotationSpeed / 100) * 0.05;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Pump housing */}
      <mesh castShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.8, 16]} />
        <meshStandardMaterial
          color="#555"
          metalness={0.6}
          roughness={0.4}
        />
      </mesh>

      {/* Rotating impeller */}
      <group ref={impellerRef} position={[0, 0, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[
              Math.cos((i * Math.PI * 2) / 4) * 0.25,
              0,
              Math.sin((i * Math.PI * 2) / 4) * 0.25,
            ]}
            castShadow
          >
            <boxGeometry args={[0.15, 0.2, 0.1]} />
            <meshStandardMaterial
              color="#777"
              metalness={0.7}
              roughness={0.3}
            />
          </mesh>
        ))}
      </group>

      {/* Pump inlet */}
      <mesh position={[0, -0.5, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.3, 8]} />
        <meshStandardMaterial
          color="#666"
          metalness={0.5}
          roughness={0.5}
        />
      </mesh>

      {/* Pump outlet (pressurized) */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.22, 0.4, 8]} />
        <meshStandardMaterial
          color="#888"
          emissive="#fbbf24"
          emissiveIntensity={Math.min(0.6, (pressure / 300) * 0.8)}
          metalness={0.6}
          roughness={0.3}
        />
      </mesh>

      {/* Flow indicator */}
      {rotationSpeed > 40 && (
        <mesh position={[0.6, 0, 0]}>
          <sphereGeometry args={[0.15, 16, 16]} />
          <meshStandardMaterial
            color="#4ade80"
            emissive="#4ade80"
            emissiveIntensity={rotationSpeed / 100}
            transparent={true}
            opacity={0.7}
          />
        </mesh>
      )}
    </group>
  );
}
