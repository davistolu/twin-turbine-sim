"use client"

/**
 * Simple Power Plant 3D Scene - Test Version
 */

import React, { Suspense, useRef } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls, Text, Box, Cylinder, Sphere } from "@react-three/drei"
import * as THREE from "three"

// Simple rotating cube for testing
function TestCube() {
  const meshRef = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.getElapsedTime()
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.5
    }
  })
  return (
    <mesh ref={meshRef} position={[0, 1, 0]} castShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#3b82f6" />
    </mesh>
  )
}

// Simple ground plane
function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
      <planeGeometry args={[10, 10]} />
      <meshStandardMaterial color="#1e293b" />
    </mesh>
  )
}

// Main scene content
function SceneContent() {
  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
      
      {/* Ground */}
      <Ground />
      
      {/* Test objects */}
      <TestCube />
      
      {/* Boiler representation */}
      <Box position={[3, 1, 0]} args={[2, 3, 2]} castShadow>
        <meshStandardMaterial color="#ff6b35" />
      </Box>
      
      {/* Turbine representation */}
      <Cylinder position={[6, 1, 0]} args={[1, 1, 2]} castShadow>
        <meshStandardMaterial color="#3b82f6" />
      </Cylinder>
      
      {/* Status text */}
      <Text position={[0, 3, 0]} fontSize={0.5} color="#ffffff">
        POWER PLANT SIMULATION
      </Text>
      
      <Text position={[0, 2, 0]} fontSize={0.3} color="#fbbf24">
        Test Scene - 3D Working
      </Text>
      
      {/* Camera controls */}
      <OrbitControls enablePan enableZoom enableRotate />
    </>
  )
}

export function SimplePlantScene() {
  return (
    <div style={{ width: "100%", height: "100%", background: "#060d19" }}>
      <Canvas
        shadows
        camera={{ position: [8, 6, 8], fov: 60 }}
        gl={{ antialias: true }}
        style={{ width: "100%", height: "100%" }}
      >
        <Suspense fallback={null}>
          <SceneContent />
        </Suspense>
      </Canvas>
    </div>
  )
}
