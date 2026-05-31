'use client';

/**
 * Turbine component - rotating power extraction
 * Rotation speed responds to steam flow
 */

import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, Mesh } from 'three';

export interface TurbineProps {
  position: [number, number, number];
  rotationSpeed: number;
  temperature: number;
}

export function Turbine({ position, rotationSpeed, temperature }: TurbineProps) {
  const groupRef = useRef<Group>(null);
  const bladesRef = useRef<Mesh>(null);

  useFrame(() => {
    if (groupRef.current && bladesRef.current) {
      // Rotation based on steam flow
      const rotationFactor = (rotationSpeed / 100) * 0.1; // Normalized rotation
      bladesRef.current.rotation.x += rotationFactor;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Turbine casing */}
      <mesh castShadow>
        <cylinderGeometry args={[0.6, 0.6, 1.2, 16]} />
        <meshStandardMaterial
          color="#444"
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>

      {/* Rotating blades */}
      <group ref={bladesRef}>
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            position={[0, 0.3 - i * 0.3, 0]}
            castShadow
            rotation={[0, (i * Math.PI * 2) / 3, 0]}
          >
            <boxGeometry args={[0.1, 0.3, 0.5]} />
            <meshStandardMaterial
              color="#666"
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>

      {/* Turbine shaft */}
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 1.4, 8]} />
        <meshStandardMaterial
          color="#888"
          metalness={0.9}
          roughness={0.1}
        />
      </mesh>

      {/* Steam inlet */}
      <mesh position={[-0.7, 0.3, 0]} castShadow>
        <boxGeometry args={[0.2, 0.4, 0.3]} />
        <meshStandardMaterial
          color="#aaa"
          emissive="#1db8d8"
          emissiveIntensity={Math.min(0.5, rotationSpeed / 200)}
        />
      </mesh>

      {/* Outlet pipe */}
      <mesh position={[0.7, -0.3, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 0.4, 8]} />
        <meshStandardMaterial
          color="#999"
          metalness={0.6}
          roughness={0.4}
        />
      </mesh>

      {/* Rotation speed indicator (visual) */}
      {rotationSpeed > 50 && (
        <mesh position={[0, 0, 0.7]}>
          <torusGeometry args={[0.6, 0.05, 8, 16]} />
          <meshStandardMaterial
            color="#1db8d8"
            emissive="#1db8d8"
            emissiveIntensity={rotationSpeed / 100}
            transparent={true}
            opacity={0.6}
          />
        </mesh>
      )}
    </group>
  );
}
