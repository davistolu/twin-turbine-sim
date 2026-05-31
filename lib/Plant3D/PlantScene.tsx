'use client';

/**
 * Main 3D plant scene using React Three Fiber
 * Visualizes the power plant in real-time with responsive components
 */

import React, { Suspense, useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree, extend } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { Vector3, Color, Group } from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { useSimulationResults } from '@/hooks/useSimulation';
import { Boiler } from './Boiler';
import { Turbine } from './Turbine';
import { Pump } from './Pump';
import { Pipes } from './Pipes';
import { Valves } from './Valves';
import { CoolingUnit } from './CoolingUnit';

/**
 * Main scene content - all 3D objects
 */
function SceneContent() {
  const results = useSimulationResults();
  const groupRef = useRef<Group>(null);

  if (!results) {
    return (
      <mesh>
        <boxGeometry args={[2, 2, 2]} />
        <meshStandardMaterial color="#1db8d8" />
      </mesh>
    );
  }

  return (
    <group ref={groupRef}>
      {/* Lighting */}
      <ambientLight intensity={0.6} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />
      <pointLight position={[-10, -5, 8]} intensity={0.3} color="#1db8d8" />

      {/* Plant Components */}
      <group scale={[0.8, 0.8, 0.8]}>
        <group position={[0, 0, 0]}>
          <Boiler
            temperature={results.temperatures.boiler}
            pressure={results.pressures.boiler}
            steamFlow={results.componentStates.boiler.massFlow}
          />
        </group>

        <group position={[4, 0, 0]}>
          <Turbine
            position={[0, 0, 0]}
            rotationSpeed={results.componentStates.turbine.massFlow || 0}
            temperature={results.temperatures.steam}
          />
        </group>

        <group position={[-4, -1, 0]}>
          <Pump
            position={[0, 0, 0]}
            rotationSpeed={results.componentStates.pump.massFlow || 0}
            pressure={results.pressures.boiler}
          />
        </group>
      </group>

      <Pipes steamFlow={results.componentStates.turbine.massFlow || 0} />

      <Valves
        mainSteamOpening={0.95}
        bypassOpening={0.05}
        pressureFlow={results.pressures.steam / 100}
      />

      <CoolingUnit
        waterFlow={0} // Would come from parameters
        outletTemp={results.temperatures.condenser}
      />

      {/* Ground plane for reference */}
      <mesh position={[0, -3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#0a0a0a" />
      </mesh>
    </group>
  );
}

/**
 * Loading fallback
 */
function LoadingPlaceholder() {
  return (
    <mesh>
      <boxGeometry args={[2, 2, 2]} />
      <meshStandardMaterial color="#1db8d8" />
    </mesh>
  );
}

/**
 * Main scene component
 */
export function PlantScene() {
  // Extend THREE with TextGeometry for 3D text rendering
  extend({ TextGeometry });

  return (
    <div className="w-full h-full bg-gradient-to-b from-slate-900 to-slate-950 overflow-hidden">
      <Canvas
        camera={{ position: [10, 6, 10], fov: 60 }}
        gl={{
          antialias: true,
          alpha: false,
          stencil: false,
          depth: true,
          premultipliedAlpha: false,
        }}
        dpr={[1, 2]}
        shadows
        className="w-full h-full"
      >
        <color attach="background" args={['#0a0a0a']} />

        {/* Camera controls */}
        <PerspectiveCamera makeDefault position={[8, 5, 8]} fov={50} />
        <OrbitControls
          autoRotate={false}
          autoRotateSpeed={2}
          enableZoom={true}
          enablePan={true}
        />

        {/* Environment for realistic reflections */}
        <Environment preset="night" />

        {/* Scene content */}
        <Suspense fallback={<LoadingPlaceholder />}>
          <SceneContent />
        </Suspense>
      </Canvas>
    </div>
  );
}
