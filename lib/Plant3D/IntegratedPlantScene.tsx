"use client"

/**
 * Integrated Power Plant 3D Scene
 * Realistic, detailed power plant digital twin visualization
 * Visual style matched to reference diagram screenshot
 */

import React, { Suspense, useRef, useMemo, useState, useCallback, useEffect } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import {
  OrbitControls,
  Text,
  Box,
  Cylinder,
  Sphere,
  Html,
  Line,
  MeshDistortMaterial,
  Torus,
  Cone,
  RoundedBox,
} from "@react-three/drei"
import * as THREE from "three"
import {
  Activity,
  AlertTriangle,
  Zap,
  Thermometer,
  Gauge,
  Wind,
  Droplets,
  Settings,
  TrendingUp,
} from "lucide-react"
import { useSimulationResults } from "@/hooks/useSimulation"
import { usePlantStore, selectOptimizationState } from "@/lib/store/plantStore"
import { useCentralizedSimulation } from "@/lib/simulation/centralizedSimulationManager"
import { PlantParameters } from "../simulation/types"

// ─────────────────────────────────────
// TYPES
// ─────────────────────────────────────
interface SimulationResults {
  efficiency: number
  powerOutput: number
  fuelConsumption: number
  heatRate: number
  temperatures: {
    boiler: number
    turbine?: number
    condenser: number
  }
  componentStates: {
    boiler: { efficiency?: number; massFlow?: number }
    turbine: { efficiency?: number; massFlow?: number }
    pump: { efficiency?: number; massFlow: number }
    condenser?: { efficiency?: number }
  }
  environmental: {
    co2Emissions: number
  }
}

// ─────────────────────────────────────
// HELPERS
// ─────────────────────────────────────
function healthColor(health: number): string {
  if (health > 80) return "#22c55e"
  if (health > 60) return "#f59e0b"
  if (health > 40) return "#f97316"
  return "#ef4444"
}

// ─────────────────────────────────────
// STEAM PARTICLES — animated inside Canvas
// ─────────────────────────────────────
function SteamParticles({
  position,
  count = 20,
  color = "#e2e8f0",
  spread = 0.4,
}: {
  position: [number, number, number]
  count?: number
  color?: string
  spread?: number
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const particles = useMemo(
    () =>
      Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * spread,
        z: (Math.random() - 0.5) * spread,
        y: Math.random() * 3,
        speed: 0.3 + Math.random() * 0.5,
        size: 0.04 + Math.random() * 0.08,
        phase: Math.random() * Math.PI * 2,
      })),
    [count, spread]
  )

  useFrame((state) => {
    if (!meshRef.current) return
    const t = state.clock.getElapsedTime()
    particles.forEach((p, i) => {
      const life = ((t * p.speed + p.phase) % 1)
      dummy.position.set(
        position[0] + p.x + Math.sin(t * 0.5 + p.phase) * 0.1,
        position[1] + life * 3,
        position[2] + p.z
      )
      const scale = p.size * (1 + life * 1.5) * (1 - life * 0.8)
      dummy.scale.setScalar(scale)
      dummy.rotation.y = t + p.phase
      dummy.updateMatrix()
      meshRef.current!.setMatrixAt(i, dummy.matrix)
    })
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color={color} transparent opacity={0.25} depthWrite={false} />
    </instancedMesh>
  )
}

// ─────────────────────────────────────
// ROTATING TURBINE BLADES
// ─────────────────────────────────────
function TurbineBlades({ rpm = 3000 }: { rpm?: number }) {
  const groupRef = useRef<THREE.Group>(null)
  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.z += (rpm / 60) * Math.PI * 2 * delta * 0.05
    }
  })
  return (
    <group ref={groupRef}>
      {Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2
        return (
          <mesh key={i} rotation={[0, 0, angle]} castShadow>
            <boxGeometry args={[1.4, 0.06, 0.18]} />
            <meshStandardMaterial color="#b0c4de" metalness={0.95} roughness={0.1} />
          </mesh>
        )
      })}
      {/* Hub */}
      <mesh castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.35, 16]} />
        <meshStandardMaterial color="#708090" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  )
}

// ─────────────────────────────────────
// PIPE SEGMENT
// ─────────────────────────────────────
function Pipe({
  start,
  end,
  radius = 0.18,
  color = "#8B4513",
}: {
  start: [number, number, number]
  end: [number, number, number]
  radius?: number
  color?: string
}) {
  const mid = useMemo(
    () => new THREE.Vector3((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2),
    [start, end]
  )
  const length = useMemo(
    () => new THREE.Vector3(...start).distanceTo(new THREE.Vector3(...end)),
    [start, end]
  )
  const dir = useMemo(() => {
    const d = new THREE.Vector3(...end).sub(new THREE.Vector3(...start)).normalize()
    return d
  }, [start, end])
  const quat = useMemo(() => {
    const q = new THREE.Quaternion()
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    return q
  }, [dir])

  return (
    <mesh position={mid} quaternion={quat} castShadow>
      <cylinderGeometry args={[radius, radius, length, 12]} />
      <meshStandardMaterial color={color} metalness={0.6} roughness={0.4} />
    </mesh>
  )
}

// ─────────────────────────────────────
// PIPE FLANGE
// ─────────────────────────────────────
function Flange({
  position,
  rotation,
  color = "#5a4a3a",
}: {
  position: [number, number, number]
  rotation?: [number, number, number]
  color?: string
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow>
      <cylinderGeometry args={[0.28, 0.28, 0.08, 16]} />
      <meshStandardMaterial color={color} metalness={0.75} roughness={0.3} />
    </mesh>
  )
}

// ─────────────────────────────────────
// STEAM GENERATOR (large heat exchanger like the screenshot)
// Tall vertical unit with many heat exchange tubes
// ─────────────────────────────────────
function BoilerUnit({
  position,
  temperature,
  health,
}: {
  position: [number, number, number]
  temperature: number
  health: number
}) {
  const glowColor = healthColor(health)
  const pulseRef = useRef<THREE.PointLight>(null)
  useFrame((state) => {
    if (pulseRef.current) {
      pulseRef.current.intensity = 1.0 + Math.sin(state.clock.getElapsedTime() * 1.8) * 0.3
    }
  })

  // Tube bundle rows - many vertical tubes like the screenshot heat exchanger
  const tubeRows = useMemo(() => {
    const tubes = []
    for (let col = 0; col < 6; col++) {
      for (let row = 0; row < 10; row++) {
        tubes.push({ x: col * 0.32 - 0.8, z: row * 0.24 - 1.08 })
      }
    }
    return tubes
  }, [])

  return (
    <group position={position}>
      {/* Outer shell - tall rectangular boiler/heat exchanger body */}
      <mesh position={[0, 4.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 8.0, 3.2]} />
        <meshStandardMaterial color="#c8b89a" metalness={0.3} roughness={0.7} />
      </mesh>

      {/* Dark front face panel */}
      <mesh position={[0, 4.0, 1.62]}>
        <boxGeometry args={[2.82, 8.0, 0.04]} />
        <meshStandardMaterial color="#a09070" metalness={0.4} roughness={0.6} />
      </mesh>

      {/* Heat exchange tube bundle visible on front */}
      {tubeRows.map((t, i) => (
        <mesh key={i} position={[t.x, 4.0, 1.65]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 7.6, 8]} />
          <meshStandardMaterial color="#708090" metalness={0.85} roughness={0.2} />
        </mesh>
      ))}

      {/* Top drum / header */}
      <mesh position={[0, 8.5, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.85, 0.85, 3.2, 20]} />
        <meshStandardMaterial color="#8faacc" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Bottom header */}
      <mesh position={[0, -0.1, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.7, 0.7, 3.2, 20]} />
        <meshStandardMaterial color="#8faacc" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Steam outlet nozzle at top */}
      <mesh position={[0.6, 9.5, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.28, 2.0, 12]} />
        <meshStandardMaterial color="#8B7355" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Feedwater inlet nozzle */}
      <mesh position={[-0.6, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 1.2, 12]} />
        <meshStandardMaterial color="#4682B4" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Horizontal support straps */}
      {[1.5, 3.5, 5.5, 7.0].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} castShadow>
          <boxGeometry args={[2.9, 0.15, 3.3]} />
          <meshStandardMaterial color="#8B7355" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}

      {/* Burner / combustion chamber at bottom */}
      <mesh position={[0, -1.0, 0]} castShadow>
        <boxGeometry args={[2.6, 2.0, 2.8]} />
        <meshStandardMaterial color="#4a3a2a" metalness={0.5} roughness={0.7} />
      </mesh>

      {/* Burner flame glow */}
      <pointLight ref={pulseRef} position={[0, -0.5, 2]} color="#ff6600" intensity={1.0} distance={7} />

      {/* Structural support legs */}
      {[[-1.1, -1.4], [1.1, -1.4]].map(([x, z], i) => (
        <mesh key={i} position={[x, -2.2, 0]} castShadow>
          <boxGeometry args={[0.2, 2.0, 0.2]} />
          <meshStandardMaterial color="#556677" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}

      {/* Steam plume from top */}
      <SteamParticles position={[0.6, 11.5, 0]} count={12} color="#ddeeff" spread={0.3} />

      {/* Label */}
      <Html position={[0, 12.5, 0]} center distanceFactor={18}>
        <div
          style={{
            background: "rgba(15,23,42,0.92)",
            border: `1px solid ${glowColor}`,
            borderRadius: 8,
            padding: "6px 12px",
            textAlign: "center",
            fontFamily: "monospace",
            minWidth: 140,
            boxShadow: `0 0 12px ${glowColor}44`,
          }}
        >
          <div style={{ color: glowColor, fontSize: 10, fontWeight: 700, letterSpacing: 2 }}>STEAM GENERATOR</div>
          <div style={{ color: "#f97316", fontSize: 14, fontWeight: 800 }}>{temperature.toFixed(0)}°C</div>
          <div style={{ color: "#64748b", fontSize: 9 }}>EFF {health.toFixed(0)}%</div>
        </div>
      </Html>
    </group>
  )
}

// ─────────────────────────────────────
// TURBINE UNIT — matches screenshot multi-stage drum turbine
// ─────────────────────────────────────
function TurbineUnit({
  position,
  powerMW,
  health,
  turbineSpeedPct = 100,
}: {
  position: [number, number, number]
  powerMW: number
  health: number
  turbineSpeedPct?: number
}) {
  const glowColor = healthColor(health)

  return (
    <group position={position}>
      {/* Common base pedestal */}
      <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
        <boxGeometry args={[6.5, 0.45, 2.4]} />
        <meshStandardMaterial color="#6b7c8a" metalness={0.7} roughness={0.4} />
      </mesh>

      {/* HP turbine - small conical casing */}
      <mesh position={[-2.2, 1.4, 0]} castShadow>
        <cylinderGeometry args={[0.7, 1.0, 2.4, 20]} />
        <meshStandardMaterial color="#8faacc" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* HP turbine end caps */}
      <mesh position={[-2.2, 2.65, 0]} castShadow>
        <cylinderGeometry args={[0.72, 0.72, 0.12, 20]} />
        <meshStandardMaterial color="#6a8aaa" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[-2.2, 0.16, 0]} castShadow>
        <cylinderGeometry args={[1.02, 1.02, 0.12, 20]} />
        <meshStandardMaterial color="#6a8aaa" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* HP blade disks */}
      <group position={[-2.2, 1.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <TurbineBlades rpm={Math.round(3000 * (turbineSpeedPct / 100))} />
      </group>

      {/* LP turbine - larger cylindrical casing */}
      <mesh position={[0.8, 1.6, 0]} castShadow>
        <cylinderGeometry args={[1.1, 1.15, 2.8, 20]} />
        <meshStandardMaterial color="#8faacc" metalness={0.8} roughness={0.25} />
      </mesh>
      {/* LP turbine rings */}
      {[-0.9, 0, 0.9].map((y, i) => (
        <mesh key={i} position={[0.8, 1.6 + y, 0]} castShadow>
          <cylinderGeometry args={[1.16, 1.16, 0.1, 20]} />
          <meshStandardMaterial color="#5a7a9a" metalness={0.85} roughness={0.2} />
        </mesh>
      ))}
      {/* LP blade disks */}
      <group position={[0.8, 1.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <TurbineBlades rpm={Math.round(1500 * (turbineSpeedPct / 100))} />
      </group>

      {/* Main shaft connecting HP to LP */}
      <mesh position={[-0.7, 1.5, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 3.0, 12]} />
        <meshStandardMaterial color="#b0b8c8" metalness={0.95} roughness={0.05} />
      </mesh>

      {/* Steam inlet elbow pipe from top of HP */}
      <mesh position={[-2.2, 3.3, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.24, 1.0, 12]} />
        <meshStandardMaterial color="#8B4513" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* LP exhaust downward */}
      <mesh position={[0.8, 0.0, 0]} castShadow>
        <cylinderGeometry args={[0.4, 0.4, 0.9, 12]} />
        <meshStandardMaterial color="#4682B4" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Label */}
      <Html position={[0, 5.0, 0]} center distanceFactor={18}>
        <div
          style={{
            background: "rgba(15,23,42,0.92)",
            border: `1px solid ${glowColor}`,
            borderRadius: 8,
            padding: "6px 12px",
            textAlign: "center",
            fontFamily: "monospace",
            minWidth: 140,
            boxShadow: `0 0 12px ${glowColor}44`,
          }}
        >
          <div style={{ color: glowColor, fontSize: 10, fontWeight: 700, letterSpacing: 2 }}>STEAM TURBINE</div>
          <div style={{ color: "#38bdf8", fontSize: 14, fontWeight: 800 }}>{powerMW.toFixed(1)} MW</div>
          <div style={{ color: "#64748b", fontSize: 9 }}>EFF {health.toFixed(0)}%</div>
        </div>
      </Html>
    </group>
  )
}

// ─────────────────────────────────────
// GENERATOR UNIT — matches screenshot generator look
// ─────────────────────────────────────
function GeneratorUnit({
  position,
  powerMW,
  health,
  label = "GENERATOR",
}: {
  position: [number, number, number]
  powerMW: number
  health: number
  label?: string
}) {
  const glowColor = healthColor(health)
  const indicatorRef = useRef<THREE.Mesh>(null)
  useFrame((state) => {
    if (indicatorRef.current) {
      const mat = indicatorRef.current.material as THREE.MeshBasicMaterial
      mat.color.setStyle(
        Math.sin(state.clock.getElapsedTime() * 3) > 0 ? "#fbbf24" : "#f59e0b"
      )
    }
  })

  return (
    <group position={position}>
      {/* Generator body - rounded cylindrical housing */}
      <mesh position={[0, 1.4, 0]} castShadow>
        <cylinderGeometry args={[1.0, 1.0, 2.8, 24]} />
        <meshStandardMaterial color="#7ab8c8" metalness={0.65} roughness={0.4} />
      </mesh>

      {/* End bells */}
      <mesh position={[0, 2.85, 0]} castShadow>
        <cylinderGeometry args={[0.75, 1.02, 0.5, 20]} />
        <meshStandardMaterial color="#5a9aaa" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, -0.1, 0]} castShadow>
        <cylinderGeometry args={[1.02, 0.75, 0.5, 20]} />
        <meshStandardMaterial color="#5a9aaa" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Cooling fins around body */}
      {Array.from({ length: 10 }, (_, i) => {
        const angle = (i / 10) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(angle) * 1.05, 1.4, Math.sin(angle) * 1.05]} rotation={[0, angle, 0]} castShadow>
            <boxGeometry args={[0.08, 2.4, 0.22]} />
            <meshStandardMaterial color="#4a8898" metalness={0.7} roughness={0.4} />
          </mesh>
        )
      })}

      {/* Rotor shaft extension */}
      <mesh position={[0, 3.2, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.7, 12]} />
        <meshStandardMaterial color="#aab8c8" metalness={0.95} roughness={0.05} />
      </mesh>

      {/* Status light indicator (yellow circle like screenshot) */}
      <mesh ref={indicatorRef} position={[0.8, 1.4, 1.02]}>
        <sphereGeometry args={[0.18, 12, 12]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>

      {/* Base skid */}
      <mesh position={[0, -0.45, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.4, 0.3, 2.4]} />
        <meshStandardMaterial color="#4a5a6a" metalness={0.7} roughness={0.45} />
      </mesh>

      {/* Label */}
      <Html position={[0, 4.2, 0]} center distanceFactor={18}>
        <div
          style={{
            background: "rgba(15,23,42,0.92)",
            border: `1px solid ${glowColor}`,
            borderRadius: 8,
            padding: "5px 10px",
            textAlign: "center",
            fontFamily: "monospace",
            minWidth: 110,
            boxShadow: `0 0 10px ${glowColor}44`,
          }}
        >
          <div style={{ color: glowColor, fontSize: 10, fontWeight: 700, letterSpacing: 2 }}>{label}</div>
          <div style={{ color: "#facc15", fontSize: 13, fontWeight: 800 }}>{powerMW.toFixed(1)} MW</div>
        </div>
      </Html>
    </group>
  )
}

// ─────────────────────────────────────
// CONDENSER UNIT — large rectangular heat exchanger like screenshot
// ─────────────────────────────────────
function CondenserUnit({
  position,
  temperature,
  health,
}: {
  position: [number, number, number]
  temperature: number
  health: number
}) {
  const glowColor = healthColor(health)

  // Internal tube bundle
  const condenserTubes = useMemo(() => {
    const tubes = []
    for (let col = 0; col < 8; col++) {
      for (let row = 0; row < 5; row++) {
        tubes.push({ x: col * 0.38 - 1.33, y: row * 0.3 - 0.55 })
      }
    }
    return tubes
  }, [])

  return (
    <group position={position}>
      {/* Main shell - large rectangular box */}
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.2, 2.4, 3.0]} />
        <meshStandardMaterial color="#7ab8d8" metalness={0.55} roughness={0.45} />
      </mesh>

      {/* Front face with tube sheet visible */}
      <mesh position={[0, 1.2, 1.52]}>
        <boxGeometry args={[4.22, 2.42, 0.04]} />
        <meshStandardMaterial color="#5a98b8" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Tube bundle dots on front */}
      {condenserTubes.map((t, i) => (
        <mesh key={i} position={[t.x, 1.2 + t.y, 1.56]}>
          <cylinderGeometry args={[0.08, 0.08, 2.9, 8]} />
          <meshStandardMaterial color="#4a88a8" metalness={0.8} roughness={0.25} />
        </mesh>
      ))}

      {/* Top water box / steam inlet hood */}
      <mesh position={[0, 2.6, 0]} castShadow>
        <boxGeometry args={[3.8, 0.5, 2.8]} />
        <meshStandardMaterial color="#6aaac8" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Bottom hotwell */}
      <mesh position={[0, -0.2, 0]} castShadow>
        <boxGeometry args={[4.0, 0.6, 2.8]} />
        <meshStandardMaterial color="#3a78a8" metalness={0.65} roughness={0.4} />
      </mesh>

      {/* Cooling water inlet (front bottom) */}
      <mesh position={[1.8, 0.5, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 1.0, 12]} />
        <meshStandardMaterial color="#2a68a0" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Cooling water outlet */}
      <mesh position={[-1.8, 0.5, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 1.0, 12]} />
        <meshStandardMaterial color="#2a68a0" metalness={0.75} roughness={0.3} />
      </mesh>

      {/* Label */}
      <Html position={[0, 4.0, 0]} center distanceFactor={18}>
        <div
          style={{
            background: "rgba(15,23,42,0.92)",
            border: `1px solid ${glowColor}`,
            borderRadius: 8,
            padding: "6px 12px",
            textAlign: "center",
            fontFamily: "monospace",
            minWidth: 120,
            boxShadow: `0 0 12px ${glowColor}44`,
          }}
        >
          <div style={{ color: glowColor, fontSize: 10, fontWeight: 700, letterSpacing: 2 }}>CONDENSER</div>
          <div style={{ color: "#38bdf8", fontSize: 14, fontWeight: 800 }}>{temperature.toFixed(0)}°C</div>
          <div style={{ color: "#64748b", fontSize: 9 }}>EFF {health.toFixed(0)}%</div>
        </div>
      </Html>
    </group>
  )
}

// ─────────────────────────────────────
// CONDENSATE PUMP — matches screenshot compact centrifugal pump
// ─────────────────────────────────────
function PumpUnit({
  position,
  massFlow,
  health,
  pumpSpeedPct = 85,
}: {
  position: [number, number, number]
  massFlow: number
  health: number
  pumpSpeedPct?: number
}) {
  const glowColor = healthColor(health)
  const impellerRef = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (impellerRef.current) {
      impellerRef.current.rotation.z += delta * 12 * (pumpSpeedPct / 100)
    }
  })

  return (
    <group position={position}>
      {/* Motor body */}
      <mesh position={[0.9, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.55, 1.7, 16]} />
        <meshStandardMaterial color="#7ab8c8" metalness={0.7} roughness={0.3} />
      </mesh>

      {/* Motor cooling fins */}
      {[-0.5, -0.25, 0, 0.25, 0.5].map((z, i) => (
        <mesh key={i} position={[0.9, 0.65, z]} castShadow>
          <boxGeometry args={[1.15, 0.06, 0.07]} />
          <meshStandardMaterial color="#5a9aaa" metalness={0.65} roughness={0.4} />
        </mesh>
      ))}

      {/* Pump volute casing — teal/blue like screenshot */}
      <mesh position={[-0.4, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.6, 0.6, 1.0, 20]} />
        <meshStandardMaterial color="#3a78a8" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Visible impeller ring */}
      <mesh ref={impellerRef} position={[-0.4, 0.55, 0]} castShadow>
        <torusGeometry args={[0.38, 0.07, 8, 8]} />
        <meshStandardMaterial color="#60c0d8" metalness={0.9} roughness={0.1} />
      </mesh>

      {/* Discharge nozzle upward */}
      <mesh position={[-0.4, 1.3, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.8, 10]} />
        <meshStandardMaterial color="#2a68a0" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Suction nozzle to left */}
      <mesh position={[-1.2, 0.55, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.9, 10]} />
        <meshStandardMaterial color="#2a68a0" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Base plate */}
      <mesh position={[0.25, 0.05, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.4, 0.14, 1.2]} />
        <meshStandardMaterial color="#4a5a6a" metalness={0.75} roughness={0.4} />
      </mesh>

      {/* Label */}
      <Html position={[0, 2.2, 0]} center distanceFactor={18}>
        <div
          style={{
            background: "rgba(15,23,42,0.92)",
            border: `1px solid ${glowColor}`,
            borderRadius: 8,
            padding: "5px 10px",
            textAlign: "center",
            fontFamily: "monospace",
            minWidth: 110,
            boxShadow: `0 0 10px ${glowColor}44`,
          }}
        >
          <div style={{ color: glowColor, fontSize: 10, fontWeight: 700, letterSpacing: 2 }}>COND. PUMP</div>
          <div style={{ color: "#06b6d4", fontSize: 13, fontWeight: 800 }}>{massFlow.toFixed(1)} kg/s</div>
        </div>
      </Html>
    </group>
  )
}

// ─────────────────────────────────────
// COOLING TOWER — mechanical-draft multi-cell like screenshot
// ─────────────────────────────────────
function CoolingTowerCell({ position, fanSpeedPct = 100 }: { 
  position: [number, number, number]
  fanSpeedPct?: number
}) {
  const fanRef = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (fanRef.current) fanRef.current.rotation.y += delta * 4 * (fanSpeedPct / 100)
  })

  return (
    <group position={position}>
      {/* Fill media / packing structure */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <boxGeometry args={[1.6, 2.4, 1.6]} />
        <meshStandardMaterial color="#7a9aaa" metalness={0.4} roughness={0.7} transparent opacity={0.85} />
      </mesh>

      {/* Louver inlet slats */}
      {[0.4, 0.8, 1.2, 1.6, 2.0].map((y, i) => (
        <mesh key={i} position={[0, y, 0.82]} castShadow>
          <boxGeometry args={[1.6, 0.06, 0.18]} />
          <meshStandardMaterial color="#5a7a8a" metalness={0.5} roughness={0.6} />
        </mesh>
      ))}

      {/* Fan deck */}
      <mesh position={[0, 2.55, 0]} castShadow>
        <boxGeometry args={[1.7, 0.12, 1.7]} />
        <meshStandardMaterial color="#4a6a7a" metalness={0.6} roughness={0.5} />
      </mesh>

      {/* Fan stack cylinder */}
      <mesh position={[0, 3.1, 0]} castShadow>
        <cylinderGeometry args={[0.65, 0.72, 1.1, 16]} />
        <meshStandardMaterial color="#3a5a6a" metalness={0.5} roughness={0.5} />
      </mesh>

      {/* Rotating fan blades */}
      <mesh ref={fanRef} position={[0, 2.9, 0]}>
        {Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * Math.PI * 2
          return null
        })}
        <torusGeometry args={[0.52, 0.04, 6, 5]} />
        <meshStandardMaterial color="#2a4a5a" metalness={0.7} roughness={0.35} />
      </mesh>

      {/* Basin */}
      <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.8, 0.16, 1.8]} />
        <meshStandardMaterial color="#3a5a78" metalness={0.5} roughness={0.55} />
      </mesh>

      {/* Water vapor plume */}
      <SteamParticles position={[0, 3.8, 0]} count={10} color="#d8e8f0" spread={0.5} />
    </group>
  )
}

function CoolingTower({ position, fanSpeedPct = 100 }: { 
  position: [number, number, number]
  fanSpeedPct?: number
}) {
  return (
    <group position={position}>
      {/* Multiple cell cooling tower like screenshot (3x2 grid) */}
      {[0, 2.0, 4.0].map((x, i) => (
        <group key={i}>
          <CoolingTowerCell position={[x, 0, 0]} fanSpeedPct={fanSpeedPct} />
          <CoolingTowerCell position={[x, 0, 2.2]} fanSpeedPct={fanSpeedPct} />
        </group>
      ))}

      {/* Common basin slab */}
      <mesh position={[2.0, -0.08, 1.1]} receiveShadow>
        <boxGeometry args={[6.8, 0.12, 4.8]} />
        <meshStandardMaterial color="#2a4050" metalness={0.4} roughness={0.7} />
      </mesh>

      {/* Label */}
      <Html position={[2.0, 5.5, 1.1]} center distanceFactor={18}>
        <div
          style={{
            background: "rgba(15,23,42,0.88)",
            border: "1px solid #38bdf8",
            borderRadius: 7,
            padding: "5px 10px",
            fontFamily: "monospace",
            fontSize: 10,
            color: "#38bdf8",
            fontWeight: 700,
            letterSpacing: 1.5,
            boxShadow: "0 0 10px #38bdf844",
          }}
        >
          COOLING TOWER
        </div>
      </Html>
    </group>
  )
}

// ─────────────────────────────────────
// TRANSMISSION TOWER — lattice steel like screenshot
// ─────────────────────────────────────
function TransmissionTower({ position }: { position: [number, number, number] }) {
  // Lattice member definitions
  const members: Array<{ s: [number, number, number]; e: [number, number, number] }> = [
    // Main legs
    { s: [-1.0, 0, -0.5], e: [-0.4, 5, -0.2] },
    { s: [1.0, 0, -0.5], e: [0.4, 5, -0.2] },
    { s: [-1.0, 0, 0.5], e: [-0.4, 5, 0.2] },
    { s: [1.0, 0, 0.5], e: [0.4, 5, 0.2] },
    // Upper section
    { s: [-0.4, 5, -0.2], e: [-0.15, 9, -0.08] },
    { s: [0.4, 5, -0.2], e: [0.15, 9, -0.08] },
    { s: [-0.4, 5, 0.2], e: [-0.15, 9, 0.08] },
    { s: [0.4, 5, 0.2], e: [0.15, 9, 0.08] },
    // Horizontals
    { s: [-1.0, 0, -0.5], e: [1.0, 0, -0.5] },
    { s: [-1.0, 0, 0.5], e: [1.0, 0, 0.5] },
    { s: [-0.4, 5, -0.2], e: [0.4, 5, -0.2] },
    { s: [-0.4, 5, 0.2], e: [0.4, 5, 0.2] },
    { s: [-0.15, 9, -0.08], e: [0.15, 9, -0.08] },
    // Cross bracing lower
    { s: [-1.0, 0, -0.5], e: [1.0, 2.5, -0.5] },
    { s: [1.0, 0, -0.5], e: [-1.0, 2.5, -0.5] },
    { s: [-1.0, 2.5, -0.5], e: [1.0, 5, -0.5] },
    { s: [1.0, 2.5, -0.5], e: [-1.0, 5, -0.5] },
    // Cross arm at top
    { s: [-2.2, 8.5, 0], e: [2.2, 8.5, 0] },
    { s: [-1.5, 9.5, 0], e: [1.5, 9.5, 0] },
    { s: [-2.2, 8.5, 0], e: [-1.5, 9.5, 0] },
    { s: [2.2, 8.5, 0], e: [1.5, 9.5, 0] },
    // Vertical to cross arm
    { s: [0, 8, 0], e: [0, 10, 0] },
    { s: [-0.15, 9, 0], e: [0, 10, 0] },
    { s: [0.15, 9, 0], e: [0, 10, 0] },
  ]

  return (
    <group position={position}>
      {members.map((m, i) => (
        <Pipe key={i} start={m.s} end={m.e} radius={0.04} color="#607080" />
      ))}
      {/* Insulators at cross arms */}
      {[-2.2, -1.2, 0, 1.2, 2.2].map((x, i) => (
        <mesh key={i} position={[x, 8.3, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.4, 8]} />
          <meshStandardMaterial color="#d8c8a8" metalness={0.2} roughness={0.8} />
        </mesh>
      ))}
      {/* Label */}
      <Html position={[0, 11.5, 0]} center distanceFactor={18}>
        <div
          style={{
            background: "rgba(15,23,42,0.85)",
            border: "1px solid #94a3b8",
            borderRadius: 6,
            padding: "4px 8px",
            fontFamily: "monospace",
            fontSize: 9,
            color: "#94a3b8",
            letterSpacing: 1.5,
          }}
        >
          POWER LINE
        </div>
      </Html>
    </group>
  )
}

// ─────────────────────────────────────
// TRANSFORMER YARD
// ─────────────────────────────────────
function TransformerYard({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {[0, 2.4, 4.8].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          {/* Main tank */}
          <mesh position={[0, 1.1, 0]} castShadow>
            <boxGeometry args={[1.7, 2.2, 1.3]} />
            <meshStandardMaterial color="#3a4a5a" metalness={0.75} roughness={0.35} />
          </mesh>
          {/* Radiator fins */}
          {[-0.35, 0, 0.35].map((z, j) => (
            <mesh key={j} position={[1.0, 1.1, z]} castShadow>
              <boxGeometry args={[0.1, 1.8, 0.25]} />
              <meshStandardMaterial color="#2a3a4a" metalness={0.7} roughness={0.4} />
            </mesh>
          ))}
          {/* HV bushings */}
          {[-0.3, 0.3].map((z, j) => (
            <mesh key={j} position={[0, 2.4, z]} castShadow>
              <cylinderGeometry args={[0.07, 0.12, 0.9, 10]} />
              <meshStandardMaterial color="#e8e0d0" metalness={0.2} roughness={0.7} />
            </mesh>
          ))}
          {/* Base */}
          <mesh position={[0, 0.06, 0]} receiveShadow castShadow>
            <boxGeometry args={[1.9, 0.14, 1.5]} />
            <meshStandardMaterial color="#2a3a4a" metalness={0.6} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

// ─────────────────────────────────────
// CONTROL ROOM BUILDING
// ─────────────────────────────────────
function ControlRoom({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow receiveShadow position={[0, 2, 0]}>
        <boxGeometry args={[4, 4, 3]} />
        <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.6} />
      </mesh>
      {/* Windows */}
      {[-1, 0, 1].map((x, i) => (
        <mesh key={i} position={[x, 2.5, 1.51]}>
          <boxGeometry args={[0.6, 0.8, 0.02]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.6} />
        </mesh>
      ))}
      {/* Roof lip */}
      <mesh position={[0, 4.15, 0]} castShadow>
        <boxGeometry args={[4.3, 0.2, 3.3]} />
        <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.5} />
      </mesh>
      <Html position={[0, 5.2, 0]} center distanceFactor={18}>
        <div
          style={{
            background: "rgba(15,23,42,0.85)",
            border: "1px solid #38bdf8",
            borderRadius: 6,
            padding: "4px 8px",
            fontFamily: "monospace",
            fontSize: 9,
            color: "#38bdf8",
            letterSpacing: 1.5,
            boxShadow: "0 0 10px #38bdf844",
          }}
        >
          CONTROL ROOM
        </div>
      </Html>
    </group>
  )
}

// ─────────────────────────────────────
// ANIMATED CAMERA RIG (inside Canvas)
// ─────────────────────────────────────
function CameraRig() {
  const { camera } = useThree()
  const [autoRotate] = useState(false)
  const targetRef = useRef(new THREE.Vector3(8, 3, 0))

  useFrame((state) => {
    if (!autoRotate) return
    const t = state.clock.getElapsedTime() * 0.04
    camera.position.x = 8 + Math.cos(t) * 22
    camera.position.z = Math.sin(t) * 18
    camera.position.y = 10 + Math.sin(t * 0.5) * 3
    camera.lookAt(targetRef.current)
  })

  return null
}

// ─────────────────────────────────────
// REAL-TIME SIMULATION ENGINE
// ─────────────────────────────────────
function RealTimeSimulationEngine({ results, isOptimizing }: {
  results: SimulationResults | null;
  isOptimizing: boolean;
}) {
  const [realTimeData, setRealTimeData] = useState<SimulationResults | null>(null);
  const frameCount = useRef(0);

  useFrame((state) => {
    if (!results) return;
    frameCount.current++;
    if (frameCount.current % 30 === 0) {
      const timeVariation = Math.sin(state.clock.getElapsedTime() * 0.1) * 0.02
      const noise = (Math.random() - 0.5) * 0.01
      const updatedResults: SimulationResults = {
        ...results,
        efficiency: Math.max(0, Math.min(100, results.efficiency + timeVariation + noise)),
        powerOutput: Math.max(0, results.powerOutput * (1 + timeVariation + noise * 0.5)),
        temperatures: {
          ...results.temperatures,
          boiler: results.temperatures.boiler + (Math.random() - 0.5) * 2,
          condenser: results.temperatures.condenser + (Math.random() - 0.5) * 1,
        },
      };
      setRealTimeData(updatedResults);
    }
  });

  return null;
}

// ─────────────────────────────────────
// SAFE ORBIT CONTROLS WRAPPER
// ─────────────────────────────────────
function SafeOrbitControls(props: any) {
  const { gl, camera } = useThree();
  const controlsRef = useRef<any>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    const controls = controlsRef.current;
    const element = gl.domElement;
    if (!controls || !element) return;

    const originalPointerDown = controls.onPointerDown;
    const originalPointerUp = controls.onPointerUp;

    controls.onPointerDown = (event: any) => {
      try {
        event.preventDefault(); event.stopPropagation();
        isDraggingRef.current = true;
        if (originalPointerDown && typeof originalPointerDown === 'function') {
          const orig = element.releasePointerCapture;
          element.releasePointerCapture = () => {};
          try { originalPointerDown.call(controls, event) } catch {}
          finally { element.releasePointerCapture = orig }
        }
      } catch {}
    };

    controls.onPointerUp = (event: any) => {
      try {
        event.preventDefault(); event.stopPropagation();
        isDraggingRef.current = false;
        if (originalPointerUp && typeof originalPointerUp === 'function') {
          const orig = element.releasePointerCapture;
          element.releasePointerCapture = () => {};
          try { originalPointerUp.call(controls, event) } catch {}
          finally { element.releasePointerCapture = orig }
        }
      } catch {}
    };

    const handleTouchStart = (e: TouchEvent) => {
      try {
        if (e.touches.length === 1) {
          const touch = e.touches[0];
          touchStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };
        }
      } catch {}
    };

    const handleTouchMove = (e: TouchEvent) => {
      try {
        if (e.touches.length === 1 && touchStartRef.current && controls) {
          const touch = e.touches[0];
          const deltaX = touch.clientX - touchStartRef.current.x;
          const deltaY = touch.clientY - touchStartRef.current.y;
          const timeDelta = Date.now() - touchStartRef.current.time;
          const isPanGesture = timeDelta > 100 && (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5);
          if (isPanGesture && controls.enablePan) {
            const vector = new THREE.Vector3(deltaX, -deltaY, 0);
            vector.unproject(camera);
            const dir = vector.sub(controls.target).normalize();
            const distance = controls.object.position.distanceTo(controls.target);
            const move = dir.multiplyScalar(distance * 0.01);
            controls.target.add(move);
            controls.object.position.add(move);
            controls.update();
          }
        }
      } catch {}
    };

    const handleTouchEnd = () => {
      touchStartRef.current = null;
      isDraggingRef.current = false;
    };

    const handlePointerCaptureError = (event: ErrorEvent) => {
      if (event.message && event.message.includes('releasePointerCapture')) {
        event.preventDefault(); event.stopPropagation();
      }
    };

    element.addEventListener('touchstart', handleTouchStart, { passive: false });
    element.addEventListener('touchmove', handleTouchMove, { passive: false });
    element.addEventListener('touchend', handleTouchEnd, { passive: false });
    window.addEventListener('error', handlePointerCaptureError);

    return () => {
      controls.onPointerDown = originalPointerDown;
      controls.onPointerUp = originalPointerUp;
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('error', handlePointerCaptureError);
    };
  }, [gl, camera]);

  return <OrbitControls ref={controlsRef} {...props} />;
}

// ─────────────────────────────────────
// SCENE INNER CONTENT (runs inside Canvas)
// ─────────────────────────────────────
function SceneContent({ results, parameters, isDayMode, isOptimizing }: {
  results: SimulationResults | null;
  parameters: PlantParameters | null;
  isDayMode: boolean;
  isOptimizing: boolean;
}) {
  const boilerHealth = results?.componentStates?.boiler?.efficiency ?? 82
  const turbineHealth = results?.componentStates?.turbine?.efficiency ?? 78
  const pumpHealth = results?.componentStates?.pump?.efficiency ?? 74
  const condenserHealth = results?.componentStates?.condenser?.efficiency ?? 80
  const boilerTemp = results?.temperatures?.boiler ?? 540
  const condenserTemp = results?.temperatures?.condenser ?? 38
  const powerMW = (results?.powerOutput ?? 280000) / 1000
  const massFlow = results?.componentStates?.pump?.massFlow ?? 220

  // Hot steam pipe color (red-brown like screenshot)
  const hotPipeColor = "#8B4513"
  // Cool/feed water pipe color (blue like screenshot)
  const coolPipeColor = "#2a68a0"

  return (
    <>
      {/* ── Lighting ── */}
      {isDayMode ? (
        <>
          <ambientLight intensity={2.0} color="#ffffff" />
          <directionalLight position={[25, 40, 15]} intensity={6.0} castShadow
            shadow-mapSize={[4096, 4096]} shadow-camera-far={80}
            shadow-camera-left={-35} shadow-camera-right={35}
            shadow-camera-top={25} shadow-camera-bottom={-10} color="#fffacd" />
          <pointLight position={[-5, 8, 5]} intensity={4.0} color="#fbbf24" distance={40} />
          <pointLight position={[25, 6, -5]} intensity={3.5} color="#60a5fa" distance={40} />
          <pointLight position={[10, 10, 8]} intensity={3.0} color="#ffffff" distance={50} />
        </>
      ) : (
        <>
          <ambientLight intensity={0.9} color="#4a5568" />
          <directionalLight position={[25, 30, 15]} intensity={2.5} castShadow
            shadow-mapSize={[4096, 4096]} shadow-camera-far={80}
            shadow-camera-left={-35} shadow-camera-right={35}
            shadow-camera-top={25} shadow-camera-bottom={-10} color="#fef3c7" />
          <pointLight position={[-5, 8, 5]} intensity={3.5} color="#f97316" distance={30} />
          <pointLight position={[25, 5, -5]} intensity={2.8} color="#38bdf8" distance={30} />
          <pointLight position={[10, 10, 8]} intensity={2.2} color="#ffffff" distance={40} />
        </>
      )}

      {/* ── Ground ── */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10, -0.01, 0]} receiveShadow>
        <planeGeometry args={[58, 40]} />
        <meshStandardMaterial color={isDayMode ? "#c8d8b8" : "#0f172a"} roughness={0.95} metalness={0.05} />
      </mesh>
      <gridHelper args={[58, 58, "#1e293b", "#1e293b"]} position={[10, 0, 0]} />

      {/* ══════════════════════════════
          LAYOUT (matches screenshot flow):
          Steam Generator (left) →
          HP Turbine → LP Turbine →
          Generator (top) + Generator (bottom) →
          Condenser (center-bottom) →
          Condensate Pump →
          Cooling Tower (right)
          Transmission tower (far right)
         ══════════════════════════════ */}

      {/* ── STEAM GENERATOR (far left) ── */}
      <BoilerUnit position={[-5, 0, 0]} temperature={boilerTemp} health={boilerHealth} />

      {/* ── Main steam pipe from generator top → HP turbine ── */}
      {/* Vertical rise from generator */}
      <Pipe start={[-4.4, 9.6, 0]} end={[-4.4, 11.0, 0]} radius={0.2} color={hotPipeColor} />
      {/* Horizontal run at height across to turbine */}
      <Pipe start={[-4.4, 11.0, 0]} end={[3.8, 11.0, 0]} radius={0.2} color={hotPipeColor} />
      {/* Drop down into HP turbine */}
      <Pipe start={[3.8, 11.0, 0]} end={[3.8, 4.2, 0]} radius={0.2} color={hotPipeColor} />
      <Flange position={[-4.4, 11.0, 0]} color="#6b4a2a" />
      <Flange position={[3.8, 11.0, 0]} color="#6b4a2a" />
      <Flange position={[3.8, 7.5, 0]} color="#6b4a2a" />

      {/* ── STEAM TURBINE (HP + LP stages) ── */}
      <TurbineUnit position={[5, 0, 0]} powerMW={(results?.powerOutput ?? 0) / 1000} health={turbineHealth} turbineSpeedPct={parameters?.turbineSpeed ?? 100} />

      {/* Cross-over pipe HP exhaust → LP inlet */}
      <Pipe start={[5.5, 2.8, 0]} end={[5.5, 6.5, 0]} radius={0.16} color={hotPipeColor} />
      <Pipe start={[5.5, 6.5, 0]} end={[7.2, 6.5, 0]} radius={0.16} color={hotPipeColor} />
      <Pipe start={[7.2, 6.5, 0]} end={[7.2, 2.4, 0]} radius={0.16} color={hotPipeColor} />
      <Flange position={[5.5, 6.5, 0]} color="#6b4a2a" />

      {/* ── Shaft to HP GENERATOR ── */}
      <Pipe start={[6.6, 1.5, 0]} end={[11.0, 1.5, 0]} radius={0.13} color="#aab8c8" />

      {/* ── HP GENERATOR ── */}
      <GeneratorUnit position={[12.5, 0, 0]} powerMW={(results?.powerOutput ?? 0) / 1000} health={turbineHealth} label="GENERATOR" />

      {/* ── LP Turbine second stage ── */}
      {/* (part of TurbineUnit already, the LP section) */}

      {/* ── LP exhaust down to condenser ── */}
      <Pipe start={[7.2, 0.5, 0]} end={[7.2, 0.5, -4.5]} radius={0.32} color="#5a9aaa" />
      <Pipe start={[7.2, 0.5, -4.5]} end={[10.5, 0.5, -4.5]} radius={0.32} color="#5a9aaa" />
      <Flange position={[7.2, 0.5, -4.5]} rotation={[Math.PI / 2, 0, 0]} color="#3a7a9a" />

      {/* ── CONDENSER (center bottom) ── */}
      <CondenserUnit position={[11.5, 0, -4.0]} temperature={condenserTemp} health={condenserHealth} />

      {/* ── Condensate from hotwell to pump ── */}
      <Pipe start={[11.0, 0.3, -3.0]} end={[11.0, 0.3, 2.0]} radius={0.15} color={coolPipeColor} />
      <Pipe start={[11.0, 0.3, 2.0]} end={[8.0, 0.3, 2.0]} radius={0.15} color={coolPipeColor} />
      <Flange position={[11.0, 0.3, 2.0]} rotation={[Math.PI / 2, 0, 0]} color="#1a5888" />

      {/* ── CONDENSATE PUMP ── */}
      <PumpUnit position={[7.0, 0, 2.0]} massFlow={massFlow} health={pumpHealth} pumpSpeedPct={parameters?.pumpSpeed ?? 85} />

      {/* ── Feed water return to steam generator ── */}
      <Pipe start={[6.6, 1.3, 2.0]} end={[6.6, 7.0, 2.0]} radius={0.14} color={coolPipeColor} />
      <Pipe start={[6.6, 7.0, 2.0]} end={[-5.0, 7.0, 2.0]} radius={0.14} color={coolPipeColor} />
      <Pipe start={[-5.0, 7.0, 2.0]} end={[-5.0, 1.2, 0.0]} radius={0.14} color={coolPipeColor} />
      <Flange position={[6.6, 7.0, 2.0]} color="#1a5888" />
      <Flange position={[-5.0, 7.0, 2.0]} color="#1a5888" />

      {/* ── Cooling water supply to condenser ── */}
      <Pipe start={[13.6, 0.5, -3.5]} end={[19.0, 0.5, -3.5]} radius={0.2} color={coolPipeColor} />
      <Pipe start={[19.0, 0.5, -3.5]} end={[19.0, 0.5, 0]} radius={0.2} color={coolPipeColor} />
      <Flange position={[19.0, 0.5, -3.5]} rotation={[Math.PI / 2, 0, 0]} color="#1a5888" />

      {/* Cooling water return */}
      <Pipe start={[9.4, 0.5, -3.5]} end={[8.0, 0.5, -3.5]} radius={0.2} color={coolPipeColor} />

      {/* ── COOLING TOWERS (right side) ── */}
      <CoolingTower position={[20, 0, -3]} fanSpeedPct={Math.min(100, Math.max(20, (parameters?.coolingWaterFlow ?? 8000) / 80))} />

      {/* ── TRANSFORMER YARD ── */}
      <TransformerYard position={[14.5, 0, 6.5]} />

      {/* HV cable from generator to transformer */}
      <Pipe start={[13.5, 2.8, 0]} end={[15.0, 2.8, 6.5]} radius={0.07} color="#d4a820" />
      <Pipe start={[14.5, 2.8, 6.5]} end={[16.9, 2.8, 6.5]} radius={0.07} color="#d4a820" />
      <Pipe start={[17.3, 2.8, 6.5]} end={[19.3, 2.8, 6.5]} radius={0.07} color="#d4a820" />

      {/* ── TRANSMISSION TOWER ── */}
      <TransmissionTower position={[26, 0, 4]} />

      {/* HV lines from transformer to tower */}
      <Pipe start={[19.5, 3.0, 6.5]} end={[24.8, 9.0, 4]} radius={0.04} color="#c0b060" />
      <Pipe start={[19.5, 3.0, 6.5]} end={[25.5, 8.5, 4]} radius={0.04} color="#c0b060" />

      {/* ── CONTROL ROOM ── */}
      <ControlRoom position={[-11, 0, 4]} />

      {/* ── Camera + Sim ── */}
      <CameraRig />
      <RealTimeSimulationEngine results={results} isOptimizing={isOptimizing} />

      <SafeOrbitControls
        enablePan enableZoom enableRotate
        maxPolarAngle={Math.PI / 2.05}
        minDistance={5} maxDistance={60}
        target={[8, 3, 0]}
        makeDefault touchAction="none"
        enableDamping dampingFactor={0.05}
        rotateSpeed={0.5} panSpeed={0.8} zoomSpeed={0.8}
      />
    </>
  )
}

// ─────────────────────────────────────
// HUD OVERLAY (outside Canvas)
// ─────────────────────────────────────
function HUDOverlay({ results, isDayMode, setIsDayMode, isOptimizing }: {
  results: SimulationResults | null;
  isDayMode: boolean;
  setIsDayMode: (value: boolean) => void;
  isOptimizing: boolean;
}) {
  const metrics = results ? [
    { icon: <Zap size={14} />, label: "POWER OUTPUT", value: `${(results.powerOutput / 1000).toFixed(1)} MW`, color: "#facc15" },
    { icon: <TrendingUp size={14} />, label: "EFFICIENCY", value: `${results.efficiency.toFixed(1)}%`, color: "#22c55e" },
    { icon: <Thermometer size={14} />, label: "BOILER TEMP", value: `${results.temperatures.boiler.toFixed(0)}°C`, color: "#f97316" },
    { icon: <Gauge size={14} />, label: "HEAT RATE", value: `${results.heatRate.toFixed(0)}`, color: "#a78bfa", unit: "BTU/kWh" },
    { icon: <Wind size={14} />, label: "FUEL FLOW", value: `${results.fuelConsumption.toFixed(1)} kg/s`, color: "#fb923c" },
    { icon: <AlertTriangle size={14} />, label: "CO₂", value: `${results.environmental.co2Emissions.toFixed(1)} kg/h`, color: "#ef4444" },
  ] : []

  return (
    <div style={{ position: "absolute", top: 12, left: 12, right: 12, display: "flex", justifyContent: "space-between", alignItems: "flex-start", pointerEvents: "none", zIndex: 10, gap: 8 }}>
      {/* Title */}
      <div style={{ background: "rgba(15,23,42,0.9)", border: "1px solid rgba(56,189,248,0.35)", borderRadius: 10, padding: "8px 16px", backdropFilter: "blur(12px)", boxShadow: "0 0 24px rgba(56,189,248,0.12)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Activity size={16} color="#38bdf8" />
          <span style={{ color: "#f1f5f9", fontFamily: "monospace", fontWeight: 700, fontSize: 13, letterSpacing: 1.5 }}>
            POWER PLANT DIGITAL TWIN
          </span>
        </div>
        <div style={{ color: "#64748b", fontFamily: "monospace", fontSize: 10, marginTop: 2 }}>REAL-TIME SIMULATION</div>
        {isOptimizing && (
          <div style={{ color: "#22c55e", fontFamily: "monospace", fontSize: 9, marginTop: 2 }}>● OPTIMIZATION ACTIVE</div>
        )}
      </div>

      {/* Lighting Controls */}
      <div style={{ background: "rgba(15,23,42,0.95)", border: "1px solid #38bdf8", borderRadius: 8, padding: "8px 12px", backdropFilter: "blur(10px)", boxShadow: "0 0 20px rgba(56,189,248,0.3)", pointerEvents: "auto" }}>
        <div style={{ color: "#38bdf8", fontSize: 10, fontWeight: 700, marginBottom: 4, letterSpacing: 1 }}>LIGHTING MODE</div>
        <div style={{ display: "flex", gap: 4 }}>
          <button onClick={() => setIsDayMode(false)} style={{ background: isDayMode ? "transparent" : "#1e293b", border: `1px solid ${isDayMode ? "#64748b" : "#38bdf8"}`, color: isDayMode ? "#64748b" : "#38bdf8", borderRadius: 4, padding: "4px 8px", fontSize: 9, cursor: "pointer", fontFamily: "monospace", fontWeight: 600 }}>
            🌙 NIGHT
          </button>
          <button onClick={() => setIsDayMode(true)} style={{ background: isDayMode ? "#fbbf24" : "transparent", border: `1px solid ${isDayMode ? "#f59e0b" : "#64748b"}`, color: isDayMode ? "#1f2937" : "#64748b", borderRadius: 4, padding: "4px 8px", fontSize: 9, cursor: "pointer", fontFamily: "monospace", fontWeight: 600 }}>
            ☀️ DAY
          </button>
        </div>
      </div>

      {/* Metrics */}
      {results && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {metrics.map((m, i) => (
            <div key={i} style={{ background: "rgba(15,23,42,0.88)", border: `1px solid ${m.color}33`, borderRadius: 8, padding: "6px 10px", backdropFilter: "blur(10px)", textAlign: "right", minWidth: 90, boxShadow: `0 0 10px ${m.color}18` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4, justifyContent: "flex-end" }}>
                <span style={{ color: m.color }}>{m.icon}</span>
                <span style={{ color: "#94a3b8", fontFamily: "monospace", fontSize: 9, letterSpacing: 1 }}>{m.label}</span>
              </div>
              <div style={{ color: m.color, fontFamily: "monospace", fontWeight: 700, fontSize: 14 }}>{m.value}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────
// MAIN EXPORT
// ─────────────────────────────────────
export function IntegratedPlantScene() {
  const simulation = useCentralizedSimulation();
  const [isDayMode, setIsDayMode] = useState(false);
  const [isOptimizing, setisOptimizing] = useState(false);
  const optimizationState = usePlantStore(selectOptimizationState);

  useEffect(() => {
    setisOptimizing(optimizationState.isRunning);
  }, [optimizationState.isRunning]);

  return (
    <div style={{ width: "100%", height: "100%", position: "relative", background: isDayMode ? "#87ceeb" : "#060d19" }}>
      <Canvas
        shadows
        camera={{ position: [30, 14, 20], fov: 52, near: 0.1, far: 200 }}
        gl={{ preserveDrawingBuffer: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: isDayMode ? 1.3 : 1.1 }}
        style={{ width: "100%", height: "100%" }}
        dpr={[1, 2]}
      >
        <fog attach="fog" args={[isDayMode ? "#87ceeb" : "#060d19", 40, 85]} />
        <Suspense fallback={null}>
          <SceneContent results={simulation.results} parameters={simulation.parameters} isDayMode={isDayMode} isOptimizing={isOptimizing} />
        </Suspense>
      </Canvas>

      <HUDOverlay results={simulation.results} isDayMode={isDayMode} setIsDayMode={setIsDayMode} isOptimizing={isOptimizing} />
    </div>
  )
}
