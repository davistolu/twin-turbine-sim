'use client';

/**
 * Cooling tower / condenser unit
 * Heat rejection to environment
 */

import React, { useMemo } from 'react';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

export interface CoolingUnitProps {
  waterFlow: number;
  outletTemp: number;
}

export function CoolingUnit({ waterFlow, outletTemp }: CoolingUnitProps) {
  // Color based on outlet temperature
  const coolingColor = useMemo(() => {
    if (outletTemp < 30) return '#4ade80'; // Green - efficient
    if (outletTemp < 40) return '#1db8d8'; // Cyan - normal
    if (outletTemp < 50) return '#fbbf24'; // Gold - warm
    return '#ef4444'; // Red - hot
  }, [outletTemp]);

  return (
    <group position={[5, -1, 0]}>
      {/* Cooling tower structure */}
      <group>
        {/* Tower shell - larger at top */}
        <mesh castShadow>
          <cylinderGeometry args={[0.8, 0.6, 2, 16]} />
          <meshStandardMaterial
            color="#666"
            metalness={0.4}
            roughness={0.6}
          />
        </mesh>

        {/* Internal fill material (air flow visualization) */}
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[1.4, 1.4, 1.4]} />
          <meshBasicMaterial
            color="#fff"
            transparent={true}
            opacity={0.05}
          />
        </mesh>
      </group>

      {/* Water inlet from turbine exhaust */}
      <mesh position={[0.9, 0.5, 0]} castShadow rotation-z={Math.PI / 6}>
        <cylinderGeometry args={[0.15, 0.15, 0.6, 8]} />
        <meshStandardMaterial
          color="#999"
          metalness={0.6}
          roughness={0.4}
        />
      </mesh>

      {/* Hot water indicator */}
      {outletTemp > 35 && (
        <mesh position={[0.7, 0.3, 0]}>
          <sphereGeometry args={[0.15, 16, 16]} />
          <meshStandardMaterial
            color={coolingColor}
            emissive={coolingColor}
            emissiveIntensity={0.7}
            transparent={true}
            opacity={0.6}
          />
        </mesh>
      )}

      {/* Cold water outlet */}
      <mesh position={[-0.9, -0.8, 0]} castShadow rotation-z={-Math.PI / 6}>
        <cylinderGeometry args={[0.12, 0.12, 0.5, 8]} />
        <meshStandardMaterial
          color="#4ade80"
          emissive="#4ade80"
          emissiveIntensity={0.3}
          metalness={0.5}
          roughness={0.5}
        />
      </mesh>

      {/* Fan (spinning, represents air flow) */}
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.4, 0.4, 0.1, 8]} />
        <meshStandardMaterial
          color="#555"
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>

      {/* Fan blades */}
      <group position={[0, 0.85, 0]} rotation-z={Math.sin(Date.now() * 0.005)}>
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            position={[Math.cos((i * Math.PI * 2) / 3) * 0.35, 0, Math.sin((i * Math.PI * 2) / 3) * 0.35]}
            rotation-y={(i * Math.PI * 2) / 3}
          >
            <boxGeometry args={[0.15, 0.05, 0.4]} />
            <meshStandardMaterial
              color="#777"
              metalness={0.6}
              roughness={0.4}
            />
          </mesh>
        ))}
      </group>

      {/* Temperature readout */}
      <mesh position={[0, -1.2, 0]} scale={0.002}>
        <primitive object={new TextGeometry(`${outletTemp.toFixed(0)}°C`, {
          font: undefined as any,
          size: 100,
        })} />
        <meshStandardMaterial color={coolingColor} />
      </mesh>
    </group>
  );
}
