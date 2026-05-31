'use client';

/**
 * Control valves component
 * Main steam valve and bypass valve visualization
 */

import React, { useMemo } from 'react';

export interface ValvesProps {
  mainSteamOpening: number; // 0-100
  bypassOpening: number; // 0-100
  pressureFlow: number; // 0-1
}

export function Valves({ mainSteamOpening, bypassOpening, pressureFlow }: ValvesProps) {
  // Color based on opening
  const mainValveColor = useMemo(() => {
    const ratio = mainSteamOpening / 100;
    if (ratio > 0.9) return '#4ade80';
    if (ratio > 0.7) return '#1db8d8';
    if (ratio > 0.5) return '#fbbf24';
    return '#ef4444';
  }, [mainSteamOpening]);

  const bypassValveColor = useMemo(() => {
    const ratio = bypassOpening / 100;
    if (ratio < 0.1) return '#4ade80';
    if (ratio < 0.2) return '#1db8d8';
    return '#ef4444';
  }, [bypassOpening]);

  return (
    <group>
      {/* Main steam valve */}
      <group position={[1.5, 1, 0]}>
        {/* Valve body */}
        <mesh castShadow>
          <boxGeometry args={[0.4, 0.3, 0.2]} />
          <meshStandardMaterial
            color="#555"
            metalness={0.7}
            roughness={0.3}
          />
        </mesh>

        {/* Valve stem */}
        <mesh position={[0, 0.3, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.3, 8]} />
          <meshStandardMaterial
            color={mainValveColor}
            emissive={mainValveColor}
            emissiveIntensity={0.6}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>

        {/* Valve handle indicating position */}
        <mesh position={[0, 0.5, 0]} rotation-z={(-mainSteamOpening / 100) * Math.PI}>
          <boxGeometry args={[0.08, 0.2, 0.08]} />
          <meshStandardMaterial
            color={mainValveColor}
            emissive={mainValveColor}
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>

      {/* Bypass valve */}
      <group position={[1.5, -0.5, 0]}>
        {/* Valve body */}
        <mesh castShadow>
          <boxGeometry args={[0.4, 0.3, 0.2]} />
          <meshStandardMaterial
            color="#444"
            metalness={0.6}
            roughness={0.4}
          />
        </mesh>

        {/* Valve stem */}
        <mesh position={[0, 0.3, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 0.3, 8]} />
          <meshStandardMaterial
            color={bypassValveColor}
            emissive={bypassValveColor}
            emissiveIntensity={0.6}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>

        {/* Valve handle */}
        <mesh position={[0, 0.5, 0]} rotation-z={(bypassOpening / 100) * Math.PI}>
          <boxGeometry args={[0.08, 0.2, 0.08]} />
          <meshStandardMaterial
            color={bypassValveColor}
            emissive={bypassValveColor}
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>

      {/* Pressure indicator gauge */}
      <group position={[2.5, 0, 0]}>
        {/* Gauge face */}
        <mesh position={[0, 0, 0.1]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.05, 16]} />
          <meshStandardMaterial
            color="#333"
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>

        {/* Needle */}
        <mesh position={[0, 0, 0.15]} rotation-z={-(pressureFlow * Math.PI)}>
          <boxGeometry args={[0.05, 0.25, 0.02]} />
          <meshStandardMaterial
            color="#fbbf24"
            emissive="#fbbf24"
            emissiveIntensity={0.5}
          />
        </mesh>
      </group>
    </group>
  );
}
