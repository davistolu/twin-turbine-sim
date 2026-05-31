# Digital Twin Plant Control & Efficiency Application

A sophisticated, fully client-side power plant digital twin simulator with real-time 3D visualization, advanced simulation engine, and genetic algorithm optimization—all running entirely in the browser.

## Overview

This application provides an interactive digital twin simulator of a power/process plant system. Engineers and operators can:

- **Adjust Parameters**: Control fuel flow, air ratios, steam conditions, pump/turbine speeds, and valve openings in real-time
- **Monitor Metrics**: Track thermal efficiency, heat rate, power output, and detailed system state
- **Visualize 3D Plant**: See a responsive 3D model that updates to parameter changes with temperature-based coloring, rotating turbines, and animated flows
- **Analyze Performance**: View real-time charts of efficiency trends, power output, heat rate, and comparative analysis
- **Optimize Automatically**: Run a genetic algorithm to find optimal parameters for maximum efficiency or minimum heat rate

## Architecture

### Project Structure

```
src/
├── simulation/              # Core simulation engine (no dependencies on UI)
│   ├── models/             # Component models (boiler, turbine, pump, efficiency, heat rate)
│   ├── simulationEngine.ts # Main orchestrator function
│   ├── scenarios.ts        # Preset operating configurations
│   ├── types.ts           # TypeScript interfaces
│   ├── utils.ts           # Helper functions
│   └── optimization/      # Genetic algorithm
│       ├── genetic.ts     # GA implementation
│       └── worker.ts      # Web Worker entry point
├── store/                  # Zustand global state management
│   └── plantStore.ts      # Centralized application state
├── hooks/                  # Custom React hooks
│   ├── useSimulation.ts   # Simulation control
│   ├── useOptimization.ts # Optimization management
│   └── useChartData.ts    # Chart data formatting
├── components/             # React components
│   ├── Dashboard.tsx      # Main layout coordinator
│   ├── ControlPanel.tsx   # Left sidebar - parameter controls
│   ├── MetricsPanel.tsx   # Right sidebar - KPI cards
│   ├── PlantViewer.tsx    # Center - 3D visualization
│   ├── ChartsPanel.tsx    # Bottom - analytics charts
│   └── OptimizationPanel.tsx # GA control panel
├── modules/               # Feature-specific components
│   ├── Controls/         # Slider and parameter controls
│   │   ├── SliderControl.tsx
│   │   └── ParameterGroup.tsx
│   └── Plant3D/          # React Three Fiber scene
│       ├── PlantScene.tsx
│       ├── Boiler.tsx
│       ├── Turbine.tsx
│       ├── Pump.tsx
│       ├── Pipes.tsx
│       ├── Valves.tsx
│       └── CoolingUnit.tsx
├── utils/                 # Utilities
│   └── constants.ts      # Physical constants and defaults
└── app/
    ├── page.tsx         # Main entry point
    └── layout.tsx       # Root layout
```

## Key Features

### 1. Deterministic Simulation Engine

The core `simulatePlant()` function in `/src/simulation/simulationEngine.ts` orchestrates five modular models:

- **Boiler Model**: Fuel combustion, heat transfer, and steam generation
  - Efficiency curves based on air-to-fuel ratio and fuel flow
  - Temperature and pressure calculations
  
- **Turbine Model**: Steam expansion and power extraction
  - Isentropic efficiency calculations
  - Pressure ratio effects
  - Valve partition logic
  
- **Pump Model**: Feedwater circulation
  - Driven by turbine shaft power
  - Pressure differential management
  - Cavitation prevention logic
  
- **Efficiency Model**: Overall system performance
  - Gross and net efficiency calculations
  - Component losses breakdown
  - Energy balance verification
  
- **Heat Rate Model**: Primary KPI (BTU/kWh)
  - Inverse of efficiency
  - Load-dependent calculation
  - Trend tracking

**All calculations use realistic physics equations** without randomness—every simulation is deterministic and reproducible.

### 2. Global State Management (Zustand)

`/src/store/plantStore.ts` manages:

- **Parameters**: Current control values (11 parameters affecting plant behavior)
- **Simulation Results**: Latest calculation outputs and metrics
- **History**: Last 100 simulation points for charting
- **Optimization State**: GA progress, best parameters found
- **Baseline**: Snapshot for comparison analysis
- **UI State**: Active tabs, pause status, debug mode

**Benefits**: No prop drilling, efficient selectors prevent unnecessary re-renders, debounced updates avoid excessive recalculation.

### 3. Real-Time 3D Visualization (React Three Fiber)

`/src/modules/Plant3D/PlantScene.tsx` renders an interactive 3D plant with:

- **Boiler**: Box geometry with dome top, temperature-responsive coloring (blue→red), steam outlet nozzle
- **Turbine**: Cylindrical casing with 3 rotating blades on shared shaft, steam inlet/outlet
- **Pump**: Cylindrical housing with 4-blade impeller, inlet/outlet ports, pressure indicator
- **Pipes**: Connecting steam, feedwater, exhaust, and condensate lines with animated flow particles
- **Valves**: Main steam and bypass control valves with handle position indicators and pressure gauge
- **Cooling Unit**: Cooling tower with rotating fan, water inlet/outlet, heat rejection visualization

**Features**:
- Temperature mapping: Component color = temperature (HSL gradient)
- Pressure effects: Size and glow intensity respond to system pressure
- Flow visualization: Animated cyan particles show steam/water movement
- Real-time updates: Every parameter change triggers 3D refresh
- Smooth camera control: Orbit controls for inspection

### 4. Dynamic Dashboard Layout

Three-column + bottom panel layout:

- **Left Panel** (300px): Parameter control sliders grouped by system (Fuel, Steam, Turbomachinery, Valves, Cooling)
- **Center**: 3D plant visualization with full interactivity
- **Right Panel** (350px): Real-time KPI cards, system state, baseline comparison
- **Bottom Panel** (320px height): Real-time charts showing efficiency, power, heat rate, and comparison trends

All panels are responsive and hideable on mobile.

### 5. Genetic Algorithm Optimization

`/src/simulation/optimization/genetic.ts` implements a complete GA:

**Algorithm**:
- Population size: 40 individuals
- Generations: 75
- Mutation rate: 10%
- Crossover rate: 80%
- Selection: Tournament (size 3)
- Crossover: Linear blend between parents
- Mutation: Gaussian perturbation within limits

**Objectives**:
- Maximize efficiency (primary KPI)
- Minimize heat rate (inverse optimization)

**Execution**:
- Runs in Web Worker to avoid UI blocking
- Progress updates every 5 generations
- Returns best individual after completion
- Parameters automatically loaded into simulation

### 6. Five Preset Scenarios

Quick-load configurations for different operating states:

1. **Normal Operation**: Balanced, well-tuned plant (~38.5% efficiency)
2. **Low Efficiency**: Unoptimized parameters (~28.5% efficiency) - challenge scenario
3. **High Load**: Maximum fuel/pressure, reduced efficiency (~35.5%)
4. **Fault State**: Simulates degradation—fouling, leaks, bearing wear (~32% efficiency)
5. **Optimized**: GA-optimized parameters (~41.2% efficiency)

## Physics & Equations

### Boiler Efficiency Curve

```
η_boiler = 0.88 * exp(-(AFR - 1.2)² / 0.16) * (1 - (fuel - 35)² / 1600 * 0.1)
```

Peaks at AFR ≈ 1.2, penalizes extreme fuel flows.

### Turbine Power

```
Power = (flow * isentropic_enthalpy * efficiency) / 3.6
```

Where isentropic enthalpy ≈ 3400 + log(pressure_ratio) * 200 (simplified).

### Overall Efficiency

```
η = (Power_out - Power_pump) / Fuel_input * 100%
```

### Heat Rate (BTU/kWh)

```
HR = 3412.14 / (efficiency as %)
```

Lower is better; typical range 8000-12000 for coal plants.

## User Interactions

### Parameter Adjustment

1. Use slider controls on left panel
2. Or direct numeric input
3. Changes debounced 100ms for performance
4. Simulation runs automatically
5. 3D, charts, and metrics update in real-time

### Baseline Capture

1. Set parameters to desired condition
2. Click "Capture Baseline" button
3. Right metrics panel shows comparison with baseline
4. Charts include baseline overlay for reference

### Optimization

1. Click "Maximize Efficiency" or "Minimize Heat Rate"
2. GA runs in Web Worker (non-blocking UI)
3. Progress bar shows generation and fitness improvement
4. On completion, optimal parameters load automatically
5. Metrics show improvement % relative to baseline

### Scenario Loading

1. Select from 5 preset buttons in control panel
2. Parameters update instantly
3. Simulation recalculates
4. Visual state updates

## Technical Highlights

### Performance Optimizations

- **Debounced Simulation**: 100ms debounce prevents excessive recalculation
- **Web Worker**: GA runs off-main-thread for smooth UI
- **React Selectors**: Zustand selectors prevent unnecessary component re-renders
- **Dynamic Imports**: Three.js loaded only client-side (SSR-safe)
- **Canvas Optimization**: Antialiasing, appropriate DPR, culling

### Code Quality

- **Modular Architecture**: Simulation, state, and UI completely separated
- **Type Safety**: Full TypeScript with interfaces for all data structures
- **No Random Values**: Deterministic physics for reproducibility
- **Pure Functions**: Simulation models are pure—same input = same output
- **Comments**: Detailed JSDoc comments on all public functions

## Browser Requirements

- **Modern browser** with WebGL support (Chrome, Firefox, Safari, Edge)
- **Web Workers** for optimization (all modern browsers)
- **ES2020+** JavaScript support

## Getting Started

### Installation

```bash
# Install dependencies (auto-detected)
pnpm install

# Run dev server
pnpm dev

# Build for production
pnpm build
```

### Default Parameters

The application starts with "Normal Operation" scenario:
- Fuel: 35 kg/s
- AFR: 1.2
- Feedwater: 80 kg/s
- Steam Pressure: 150 bar
- Steam Temp: 500°C
- Turbine Speed: 85%
- Pump Speed: 80%
- Results in ~38.5% efficiency, 8850 BTU/kWh heat rate

### Exploration Tips

1. **Low Air-to-Fuel Ratio**: Move below 1.0 → poor combustion → low efficiency
2. **High Fuel Flow**: >50 kg/s → diminishing returns, heat rate worsens
3. **Turbine Speed Optimization**: Sweet spot at 85-95%
4. **Steam Pressure**: Moderate pressure (150-160 bar) is optimal
5. **Run Optimization**: GA typically finds 2-5% efficiency improvement in 30 seconds

## Limitations

- **Simplified Models**: Uses curve-fitted approximations instead of full IAPWS-IF97 steam tables
- **Steady-State Only**: No transient dynamics or ramp rates
- **No Mechanical Losses**: Simplified bearing friction and mechanical losses
- **Single Turbine Stage**: Represents multi-stage turbine as single unit
- **Linear Blend Crossover**: GA uses simple linear interpolation rather than domain-specific crossover

These simplifications balance realism with browser performance.

## Future Enhancements

1. Multi-stage turbine with detailed blade design
2. Real IAPWS-IF97 steam properties
3. Transient simulation with time-stepping
4. Equipment degradation modeling
5. Cost-benefit analysis for optimization
6. Export/import simulation sessions
7. Multiplayer collaborative tuning
8. Machine learning prediction layer

## Dependencies

### Core
- **Next.js 16**: React framework with App Router
- **React 19**: UI library
- **TypeScript**: Type safety
- **Tailwind CSS 4**: Utility CSS
- **shadcn/ui**: Component library

### Visualization
- **three.js**: 3D graphics engine
- **@react-three/fiber**: React renderer for Three.js
- **@react-three/drei**: Three.js helpers
- **recharts**: Chart library

### State & Optimization
- **zustand**: Lightweight state management
- **framer-motion**: Animation library (future use)

All dependencies are production-ready and widely used in production applications.

## License

This project is provided as an educational resource for digital twin development.

---

**Created with v0 - Advanced AI-Powered Application Builder**
